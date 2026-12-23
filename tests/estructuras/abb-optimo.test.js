import test from 'node:test';
import assert from 'node:assert/strict';
import optimo from '../../sitio/app/estructuras/arboles/abb-optimo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTE = 'frecuencias';

// ---- Referencia: construir todos los árboles posibles y quedarse con el más barato ----

/** Todos los árboles de búsqueda con esos datos, como lista de niveles por valor. */
function todosLosArboles(datos, nivel = 1) {
	if (datos.length === 0) {
		return [[]];
	}
	return datos.flatMap((d, r) => todosLosArboles(datos.slice(0, r), nivel + 1)
		.flatMap(izq => todosLosArboles(datos.slice(r + 1), nivel + 1).map(der => [...izq, nivel, ...der])));
}

const costeDe = (datos, niveles) => niveles.reduce((suma, nivel, i) => suma + nivel * datos[i].veces, 0);
const minimo = datos => Math.min(...todosLosArboles(datos).map(niveles => costeDe(datos, niveles)));

/** Lee el árbol sin fiarse del nivel apuntado en cada nodo. */
function leer(n, nivel = 1) {
	return n ? [...leer(n.izq, nivel + 1), { v: n.v, veces: n.veces, nivel, apuntado: n.nivel }, ...leer(n.der, nivel + 1)] : [];
}

const enOrden = mapa => [...mapa].sort((a, b) => a[0] - b[0]).map(([v, veces]) => ({ v, veces }));

function sesionCon(...veces) {
	const sesion = new Sesion(optimo, { variante: VARIANTE });
	veces.forEach((n, i) => sesion.ejecutar('poner', { valor: (i + 1) * 10, veces: n }));
	return sesion;
}

function conArbol(...veces) {
	const sesion = sesionCon(...veces);
	sesion.ejecutar('calcular');
	sesion.ejecutar('armar');
	return sesion;
}

const pasoDe = (sesion, clave) => sesion.traza.find(c => c.clave === clave);

// ---- Pruebas ------------------------------------------------------------------------

test('la referencia cuenta los árboles que hay', () => {
	assert.deepEqual([1, 2, 3, 4, 5].map(n => todosLosArboles(Array(n).fill({})).length), [1, 2, 5, 14, 42]);
});

test('al azar: los datos, cada casilla y el árbol coinciden con probar todos los árboles', () => {
	let tablas = 0;
	let arboles = 0;
	for (let semilla = 1; semilla <= 20; semilla++) {
		const esperado = new Map();
		alAzar(optimo, VARIANTE, { semilla, operaciones: 40, revisar({ modelo }, contexto, nombre, args) {
			if (nombre === 'poner' && (esperado.has(args.valor) || esperado.size < 7)) { esperado.set(args.valor, args.veces); }
			if (nombre === 'quitar') { esperado.delete(args.valor); }
			if (nombre === 'vaciar') { esperado.clear(); }
			const datos = enOrden(esperado);
			assert.deepEqual(modelo.datos.map(({ v, veces }) => ({ v, veces })), datos, contexto);
			if (nombre === 'calcular' && datos.length > 0) {
				tablas++;
				datos.forEach((_, i) => datos.slice(i).forEach((_, k) => {
					assert.equal(modelo.costeDe(i, i + k), minimo(datos.slice(i, i + k + 1)), `${contexto}: tramo ${i} a ${i + k}`);
				}));
			}
			if (modelo.arbol) {
				arboles++;
				const leido = leer(modelo.arbol);
				assert.deepEqual(leido.map(({ v, veces }) => ({ v, veces })), datos, contexto);
				assert.ok(leido.every(n => n.nivel === n.apuntado), contexto);
				assert.equal(costeDe(datos, leido.map(n => n.nivel)), minimo(datos), contexto);
			}
		} });
	}
	assert.ok(tablas >= 20 && arboles >= 20, `pocas comprobaciones: ${tablas} tablas y ${arboles} árboles`);
});

test('ejemplo conocido: 4, 2, 6 y 3 búsquedas cuestan 26, con el tercero de raíz', () => {
	const { modelo } = conArbol(4, 2, 6, 3);
	assert.equal(modelo.costeDe(0, 3), 26);
	assert.deepEqual(leer(modelo.arbol).map(n => n.nivel), [2, 3, 1, 2]);
});

test('se hace una suma por cada raíz de cada tramo de dos o más valores', () => {
	const sesion = sesionCon(5, 1, 4, 2, 3);
	sesion.ejecutar('calcular');
	// Tramos de 2, 3, 4 y 5 valores: 4·2 + 3·3 + 2·4 + 1·5.
	assert.equal(sesion.modelo.cuenta.calculos, 30);
});

test('el favorito arriba puede salir más caro', () => {
	const sesion = conArbol(10, 9, 8);
	sesion.ejecutar('comparar', { otro: 'voraz' });
	const { datos } = pasoDe(sesion, 'comparar.caro');
	assert.deepEqual([datos.mio, datos.suyo, datos.ahorro].map(d => Number(d.texto ?? d)), [45, 52, 7]);
});

test('ningún otro árbol gana al de la tabla, y las diferencias que se cuentan son ciertas', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(optimo, VARIANTE, { semilla: semilla + 100, revisar(sesion, contexto, nombre) {
			const caro = nombre === 'comparar' && pasoDe(sesion, 'comparar.caro');
			if (caro) {
				const [mio, suyo, ahorro] = ['mio', 'suyo', 'ahorro'].map(k => Number(caro.datos[k].texto ?? caro.datos[k]));
				assert.equal(mio, minimo(sesion.modelo.datos), contexto);
				assert.ok(ahorro > 0 && suyo - mio === ahorro, contexto);
			}
			assert.equal(sesion.modelo.otro, null, contexto);
			assert.equal(sesion.modelo.prueba, null, contexto);
		} });
	}
});

test('cambiar un dato borra la tabla y el árbol; repetirlo, no', () => {
	const sesion = conArbol(4, 2, 6);
	sesion.ejecutar('poner', { valor: 20, veces: 2 });
	assert.ok(sesion.modelo.tabla && sesion.modelo.arbol);
	sesion.ejecutar('poner', { valor: 20, veces: 15 });
	assert.equal(sesion.modelo.tabla, null);
	assert.equal(sesion.modelo.arbol, null);
});

test('los otros árboles son los que se anuncian, y el ahorro mayor está donde se dice', () => {
	const sesion = conArbol(30, 5, 3, 2, 1);
	const numero = d => Number(d.texto ?? d.v ?? d);
	// Niveles: 2 3 1 2 3 el más bajo; 1 2 3 4 5 los otros dos, porque las veces van de más a menos.
	for (const [otro, coste, valor, aqui, alli] of [['bajo', 85, 10, 1, 2], ['fila', 62, 30, 2, 3], ['voraz', 62, 30, 2, 3]]) {
		sesion.ejecutar('comparar', { otro });
		assert.equal(numero(pasoDe(sesion, 'comparar.caro').datos.suyo), coste, otro);
		const { datos } = pasoDe(sesion, 'comparar.donde');
		assert.deepEqual([datos.valor, datos.aqui, datos.alli].map(numero), [valor, aqui, alli], otro);
	}
});

test('repetir el cálculo avisa y llega al mismo resultado', () => {
	const sesion = conArbol(4, 2, 6);
	const antes = structuredClone(sesion.modelo.tabla);
	sesion.ejecutar('calcular');
	assert.ok(pasoDe(sesion, 'repite'));
	assert.deepEqual(sesion.modelo.tabla, antes);
	assert.equal(sesion.modelo.arbol, null);
});
