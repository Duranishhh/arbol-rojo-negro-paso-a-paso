import test from 'node:test';
import assert from 'node:assert/strict';
import merkle from '../../sitio/app/estructuras/sistemas/arbol-merkle/index.js';
import { resumirBloque, resumirPareja } from '../../sitio/app/estructuras/sistemas/arbol-merkle/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia es la definición de RFC 6962: la parte izquierda se queda con la
// mayor potencia de dos menor que el número de bloques. El modelo no parte así,
// sino que junta por rondas, y tiene que llegar al mismo sitio.

const SEMILLAS = 30;
const PALABRAS = ['uno', 'dos', 'tres', 'seis', 'siete', 'ocho', 'diez', 'once'];

function corteDe(n) {
	let corte = 1;
	while (corte * 2 < n) {
		corte *= 2;
	}
	return corte;
}

function raizDe(palabras) {
	if (palabras.length === 1) {
		return resumirBloque(palabras[0]);
	}
	const corte = corteDe(palabras.length);
	return resumirPareja(raizDe(palabras.slice(0, corte)), raizDe(palabras.slice(corte)));
}

/** Los hermanos que tocan a un bloque, de abajo arriba. */
function pruebaDe(palabras, posicion) {
	if (palabras.length === 1) {
		return [];
	}
	const corte = corteDe(palabras.length);
	return posicion < corte
		? [...pruebaDe(palabras.slice(0, corte), posicion), raizDe(palabras.slice(corte))]
		: [...pruebaDe(palabras.slice(corte), posicion - corte), raizDe(palabras.slice(0, corte))];
}

const con = palabras => {
	const sesion = new Sesion(merkle, { variante: 'resumenes' });
	sesion.ejecutar('construir', { palabras: palabras.join(' ') });
	return sesion;
};

const ultimo = sesion => sesion.traza.at(-1);
const bloquesDe = m => m.bloques.map(b => b.v);

function revisarArbol(m, palabras, contexto) {
	assert.deepEqual(bloquesDe(m), palabras, contexto);
	assert.equal(m.nodos().length, 2 * palabras.length - 1, contexto);
	for (const n of m.nodos()) {
		assert.equal(n.resumen, raizDe(palabras.slice(n.desde, n.hasta + 1)), `${contexto}: nodo de ${n.desde} a ${n.hasta}`);
	}
	assert.deepEqual([m.prueba, m.pedidos], [null, null], contexto);
}

test('todo sale igual que con la definición', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let palabras = null;
		let copia = null;
		alAzar(merkle, 'resumenes', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			palabras ??= bloquesDe(new Sesion(merkle, { variante: 'resumenes', parametros: sesion.parametros }).modelo);
			copia ??= [...palabras];
			const { clave, datos } = ultimo(sesion);
			if (nombre === 'construir') {
				palabras = args.palabras.split(' ');
				copia = [...palabras];
			}
			if (nombre === 'cambiar') {
				palabras[args.posicion] = args.palabra;
			}
			if (nombre === 'probar') {
				const cierto = palabras[args.posicion] === args.palabra;
				assert.equal(clave, cierto ? 'probar.vale' : 'probar.falla', contexto);
				assert.equal(datos.usados.texto, String(pruebaDe(palabras, args.posicion).length), contexto);
			}
			if (nombre === 'sincronizar') {
				const distintos = palabras.map((p, i) => (p === copia[i] ? null : i)).filter(i => i !== null);
				const mandados = sesion.traza.filter(c => c.clave === 'sincronizar.manda').map(c => Number(c.datos.posicion.texto));
				assert.deepEqual(mandados, distintos, contexto);
				assert.equal(clave, distintos.length ? 'sincronizar.fin' : 'sincronizar.iguales', contexto);
				copia = [...palabras];
			}
			assert.deepEqual(sesion.modelo.enLaOtra, copia, contexto);
			revisarArbol(sesion.modelo, palabras, contexto);
		} });
	}
});

test('la prueba de cada bloque, con todos los tamaños, son sus hermanos y reproduce la raíz', () => {
	for (let n = 1; n <= PALABRAS.length; n++) {
		const palabras = PALABRAS.slice(0, n);
		const sesion = con(palabras);
		for (let i = 0; i < n; i++) {
			sesion.ejecutar('probar', { posicion: i, palabra: palabras[i] });
			const juntas = sesion.traza.filter(c => ['probar.derecha', 'probar.izquierda'].includes(c.clave));
			assert.deepEqual(juntas.map(c => c.datos.hermano.texto), pruebaDe(palabras, i), `${n} bloques, el ${i}`);
			assert.equal(ultimo(sesion).datos.cuenta.texto, raizDe(palabras));
			assert.ok(juntas.length <= Math.ceil(Math.log2(n)));
			sesion.ejecutar('probar', { posicion: i, palabra: 'falso' });
			assert.equal(ultimo(sesion).clave, 'probar.falla');
		}
	}
});

test('cambiar un bloque rehace un resumen por nivel y ninguno más', () => {
	const sesion = con(PALABRAS);
	const antes = new Map(sesion.modelo.nodos().map(n => [n.id, n.resumen]));
	sesion.ejecutar('cambiar', { posicion: 5, palabra: 'nueve' });
	const cambiados = sesion.modelo.nodos().filter(n => n.resumen !== antes.get(n.id));
	assert.deepEqual(cambiados.map(n => [n.desde, n.hasta]), [[0, 7], [4, 7], [4, 5], [5, 5]]);
	assert.equal(ultimo(sesion).cuenta.calculos, 4);
});

test('con un bloque distinto se piden dos resúmenes por nivel además de la raíz', () => {
	const sesion = con(PALABRAS);
	sesion.ejecutar('cambiar', { posicion: 2, palabra: 'mil' });
	sesion.ejecutar('sincronizar', {});
	assert.equal(ultimo(sesion).cuenta.lecturas, 7);
	sesion.ejecutar('sincronizar', {});
	assert.equal(ultimo(sesion).cuenta.lecturas, 1);
});

test('el orden, la repetición del final y hacer pasar un padre por hoja cambian la raíz', () => {
	assert.notEqual(raizDe(['a', 'b']), raizDe(['b', 'a']));
	const conTres = con(['a', 'b', 'c']).modelo.raiz.resumen;
	assert.notEqual(conTres, con(['a', 'b', 'c', 'c']).modelo.raiz.resumen);
	const [a, b] = ['a', 'b'].map(resumirBloque);
	assert.notEqual(resumirBloque(`${a},${b}`), resumirPareja(a, b));
});

test('al construir, el contador va siempre a la par de los resúmenes que se ven', () => {
	for (let n = 1; n <= PALABRAS.length; n++) {
		const { traza } = con(PALABRAS.slice(0, n));
		const vistos = traza.map(c => [...c.figura.piezas.values()].filter(p => p.tipo === 'nodo').length);
		assert.equal(vistos.at(-1), 2 * n - 1);
		assert.deepEqual(traza.map(c => c.cuenta.calculos ?? 0), vistos, `${n} bloques`);
	}
});

test('durante una prueba, la descripción no cuenta lo que no se tiene', () => {
	const { modelo } = con(PALABRAS);
	modelo.prueba = { posicion: 2, recibido: { v: 'paz' }, hermanos: [], cuentas: {} };
	const frase = modelo.describir();
	assert.ok(frase.includes('paz') && frase.includes(modelo.raiz.resumen));
	assert.ok(!frase.includes('tres') && !frase.includes(modelo.raiz.izq.resumen));
});
