import test from 'node:test';
import assert from 'node:assert/strict';
import shell from '../../sitio/app/estructuras/ordenacion/ordenacion-shell/index.js';
import simple from '../../sitio/app/estructuras/ordenacion/ordenacion-simple/index.js';
import { SECUENCIAS } from '../../sitio/app/estructuras/ordenacion/ordenacion-shell/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const valores = datos => datos.map(d => d.v);
const ids = datos => datos.map(d => d.id);
const ascendente = lista => [...lista].sort((a, b) => a - b);
const cuenta = (claves, clave) => claves.filter(c => c === clave).length;
const inversiones = vs => vs.reduce((total, v, i) => total + vs.slice(0, i).filter(x => x > v).length, 0);

/** Ordena cada grupo por separado con el sort de siempre: otra forma de llegar a lo mismo. */
function ordenarGrupos(lista, salto) {
	const salida = [...lista];
	for (let g = 0; g < salto; g++) {
		const posiciones = lista.map((_, i) => i).filter(i => i % salto === g);
		ascendente(posiciones.map(i => lista[i])).forEach((v, k) => { salida[posiciones[k]] = v; });
	}
	return salida;
}

const estaOrdenadoA = (lista, salto) => lista.every((v, i) => i < salto || lista[i - salto] <= v);

function sesionCon(secuencia, lista) {
	const sesion = new Sesion(shell, { variante: 'saltos', parametros: { secuencia } });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function listasAlAzar(cuantas) {
	const azar = crearAzar(77);
	return Array.from({ length: cuantas }, (_, k) => Array.from({ length: azar.entre(2, 10) }, () => azar.entre(1, k % 3 === 0 ? 4 : 99)));
}

const NOMBRES = Object.keys(SECUENCIAS);

test('las series de saltos son las de los libros y acaban en 1', () => {
	assert.deepEqual(SECUENCIAS.mitades(8), [4, 2, 1]);
	assert.deepEqual(SECUENCIAS.mitades(10), [5, 2, 1]);
	assert.deepEqual(SECUENCIAS.mitades(3), [1]);
	assert.deepEqual(SECUENCIAS.mitades(100), [50, 25, 12, 6, 3, 1]);
	assert.deepEqual(SECUENCIAS.knuth(5), [1]);
	assert.deepEqual(SECUENCIAS.knuth(8), [4, 1]);
	assert.deepEqual(SECUENCIAS.knuth(10), [4, 1]);
	assert.deepEqual(SECUENCIAS.knuth(100), [40, 13, 4, 1]);
	for (const nombre of NOMBRES) {
		for (let n = 2; n <= 200; n++) {
			const saltos = SECUENCIAS[nombre](n);
			assert.equal(saltos.at(-1), 1);
			assert.ok(saltos[0] < n, `${nombre}, ${n}: el primer salto se sale del arreglo`);
			assert.ok(saltos.every((s, i) => i === 0 || s < saltos[i - 1]));
		}
	}
});

for (const secuencia of NOMBRES) {
	test(`${secuencia}: ordena siempre, de golpe o salto a salto`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let llegada = new Sesion(shell, { variante: 'saltos', parametros: { secuencia } }).modelo.casillas;
			alAzar(shell, 'saltos', { semilla, operaciones: 50, parametros: { secuencia }, revisar(sesion, contexto, nombre) {
				const { modelo: m } = sesion;
				if (nombre === 'cargar' || nombre === 'generar') {
					llegada = [...m.casillas];
					return;
				}
				assert.equal(m.mano, null, contexto);
				assert.deepEqual(ids(m.casillas).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
				if (nombre === 'ordenar') {
					assert.equal(m.terminado, true, contexto);
				}
				if (m.terminado) {
					assert.deepEqual(valores(m.casillas), ascendente(valores(llegada)), contexto);
				}
			} });
		}
	});

	test(`${secuencia}: cada salto deja ordenado cada grupo y no estropea los anteriores`, () => {
		for (const lista of listasAlAzar(60)) {
			const sesion = sesionCon(secuencia, lista);
			let esperado = lista;
			const hechos = [];
			for (const salto of SECUENCIAS[secuencia](lista.length)) {
				sesion.ejecutar('vuelta');
				esperado = ordenarGrupos(esperado, salto);
				hechos.push(salto);
				const ahora = valores(sesion.modelo.casillas);
				assert.deepEqual(ahora, esperado, `${lista}, salto ${salto}`);
				hechos.forEach(h => assert.ok(estaOrdenadoA(ahora, h), `${lista}: el salto de ${salto} estropea el de ${h}`));
			}
			assert.equal(sesion.modelo.terminado, true, `${lista}`);
		}
	});

	test(`${secuencia}: las cuentas que se dan al final son verdad`, () => {
		for (const lista of listasAlAzar(60)) {
			const sesion = sesionCon(secuencia, lista);
			sesion.ejecutar('ordenar');
			const claves = sesion.traza.map(c => c.clave);
			const fin = sesion.traza.find(c => c.clave === 'fin').datos;
			const corridos = cuenta(claves, 'grupo.saca') + cuenta(claves, 'grupo.corre');
			assert.equal(Number(fin.corridos.texto), corridos, `${lista}`);
			assert.equal(Number(fin.alReves.texto), inversiones(lista), `${lista}`);
			assert.ok(corridos <= inversiones(lista), `${lista}: corre más que la inserción`);

			// Lo que se promete que haría la inserción es lo que hace de verdad.
			const normal = new Sesion(simple, { variante: 'insercion' });
			normal.ejecutar('cargar', { valores: lista });
			normal.ejecutar('ordenar');
			assert.equal(cuenta(normal.traza.map(c => c.clave), 'insercion.corre'), inversiones(lista), `${lista}`);
		}
	});
}

test('cada comparación es entre dos del mismo grupo, separados por el salto', () => {
	for (const secuencia of NOMBRES) {
		for (const lista of listasAlAzar(30)) {
			const sesion = sesionCon(secuencia, lista);
			sesion.ejecutar('ordenar');
			let salto = 0;
			for (const { clave, figura, datos } of sesion.traza) {
				salto = clave === 'salto.grupos' ? Number(datos.salto.texto) : clave === 'salto.uno' ? 1 : salto;
				const barras = [...figura.piezas.values()].filter(p => p.tipo === 'barra');
				assert.equal(barras.length, lista.length, clave);
				const [a, b] = ['valor', 'otro'].map(k => barras.find(p => p.id === datos[k]?.id));
				if (clave.startsWith('grupo.') && b) {
					const casilla = figura.piezas.get('a[1]').x - figura.piezas.get('a[0]').x;
					assert.equal(Math.round(Math.abs(a.x - b.x) / casilla), salto, `${lista}, ${clave}`);
					assert.equal(figura.piezas.get('salto').texto, `salto de ${salto}`);
				}
			}
		}
	}
});

test('cada frase dice la verdad: quién es mayor, quién se mueve y qué grupos hay', () => {
	for (const secuencia of NOMBRES) {
		for (const lista of listasAlAzar(60)) {
			const sesion = sesionCon(secuencia, lista);
			sesion.ejecutar('ordenar');
			const valorDe = new Map(sesion.modelo.casillas.map(d => [d.id, d.v]));
			for (const { clave, datos, reglas, figura } of sesion.traza) {
				const contexto = `${secuencia}, ${lista}, ${clave}`;
				assert.ok(reglas.every(r => r.cumple), contexto);
				if (clave === 'salto.grupos') {
					const letras = datos.letras.texto.split(/, | y /);
					assert.equal(letras.length, Number(datos.salto.texto), contexto);
					assert.deepEqual([...new Set(lista.map((_, i) => figura.piezas.get(`letra${i}`).texto))], letras, contexto);
				}
				if (clave === 'salto.fin') {
					const vs = [...figura.piezas.values()].filter(p => p.tipo === 'barra').sort((a, b) => a.x - b.x).map(p => valorDe.get(p.id));
					assert.equal(Number(datos.quedan.texto), inversiones(vs), contexto);
					assert.equal(Number(datos.habia.texto), inversiones(lista), contexto);
				}
				if (clave.startsWith('grupo.') && datos.otro) {
					const seCorre = clave === 'grupo.saca' || clave === 'grupo.corre';
					const x = k => [...figura.piezas.values()].find(p => p.id === datos[k].id).x;
					assert.equal(valorDe.get(datos.otro.id) > valorDe.get(datos.valor.id), seCorre, contexto);
					assert.equal(x('otro') > x('valor'), seCorre, contexto);
				}
			}
		}
	}
});

test('el punto ciego de las mitades: los pares y los impares no se mezclan hasta el final', () => {
	const sesion = sesionCon('mitades', [10, 50, 20, 60, 30, 70, 40, 80]);
	sesion.ejecutar('vuelta');
	sesion.ejecutar('vuelta');
	assert.deepEqual(valores(sesion.modelo.casillas), [10, 50, 20, 60, 30, 70, 40, 80]);
	sesion.ejecutar('vuelta');
	assert.deepEqual(valores(sesion.modelo.casillas), [10, 20, 30, 40, 50, 60, 70, 80]);
});

test('un repetido puede adelantar a otro, y se dice', () => {
	const sesion = sesionCon('mitades', [30, 30, 12, 45]);
	sesion.ejecutar('ordenar');
	assert.deepEqual(sesion.modelo.casillas.map(d => d.texto ?? d.v), [12, '30b', '30a', 45]);
	assert.equal(sesion.traza.at(-1).clave, 'repetidos.cambian');

	// Con tres valores solo hay un salto, el de 1: no es suerte que respete a los iguales.
	const corta = sesionCon('mitades', [4, 4, 1]);
	corta.ejecutar('ordenar');
	assert.deepEqual(corta.modelo.casillas.map(d => d.texto ?? d.v), [1, '4a', '4b']);
	assert.equal(corta.traza.at(-1).clave, 'repetidos.conservan');
});

test('la vista en columnas también dibuja todos los pasos: cada grupo, en su columna', () => {
	for (const secuencia of NOMBRES) {
		for (const lista of [[62, 38, 55, 21, 17, 44, 10, 29], [9, 9, 8, 7, 6, 5, 4, 3, 2, 1], [2, 1], [3, 1, 2], [5]]) {
			const sesion = new Sesion(shell, { variante: 'saltos', parametros: { secuencia }, ajustes: { vista: 'columnas' } });
			sesion.ejecutar('cargar', { valores: lista });
			sesion.ejecutar('ordenar');
			for (const { clave, figura, datos } of sesion.traza) {
				const piezas = [...figura.piezas.values()];
				const sitios = piezas.filter(p => p.tipo === 'valor').map(p => `${p.x}, ${p.y}`);
				assert.equal(sitios.length, lista.length, clave);
				assert.equal(new Set(sitios).size, lista.length, `${clave}: dos valores en el mismo sitio`);
				if (clave === 'salto.grupos') {
					const salto = Number(datos.salto.texto);
					lista.forEach((_, i) => assert.equal(figura.piezas.get(`a[${i}]`).x, figura.piezas.get(`a[${i % salto}]`).x, clave));
				}
			}
		}
	}
});
