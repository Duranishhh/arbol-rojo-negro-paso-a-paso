import test from 'node:test';
import assert from 'node:assert/strict';
import costes from '../../sitio/app/estructuras/fundamentos/costes/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: hacer el trabajo de verdad, para todos los casos, y contar ---------

/** Búsqueda por mitades de los libros. Devuelve las posiciones que mira. */
function porMitades(valores, buscado) {
	const miradas = [];
	for (let a = 0, b = valores.length; a < b;) {
		const medio = Math.floor((a + b - 1) / 2);
		miradas.push(medio);
		if (valores[medio] === buscado) {
			return miradas;
		}
		[a, b] = valores[medio] < buscado ? [medio + 1, b] : [a, medio];
	}
	return miradas;
}

function unoAUno(valores, buscado) {
	return valores.slice(0, valores.indexOf(buscado) + 1);
}

/** El peor caso se saca probando con todos los datos, uno por uno. */
const PEOR = {
	constante: () => 1,
	logaritmico: valores => Math.max(...valores.map(v => porMitades(valores, v).length)),
	lineal: valores => Math.max(...valores.map(v => unoAUno(valores, v).length)),
	cuadratico: valores => {
		let cuenta = 0;
		valores.forEach(() => valores.forEach(() => { cuenta++; }));
		return cuenta;
	}
};

const seguidos = n => Array.from({ length: n }, (_, i) => i);
const ultimoPaso = (sesion, clave) => sesion.traza.filter(c => c.clave === clave).at(-1);

for (const [forma, peor] of Object.entries(PEOR)) {
	test(`${forma}: cada barra es el peor caso de su tamaño, contado a mano`, () => {
		for (let semilla = 1; semilla <= 25; semilla++) {
			const esperadas = new Map();
			let tamano = 4;
			alAzar(costes, forma, { semilla, operaciones: 30, revisar(sesion, contexto, nombre, args) {
				const { modelo } = sesion;
				const seMide = nombre === 'probar' || (nombre === 'doblar' && tamano < 32);
				tamano = nombre === 'vaciar' ? 4 : nombre === 'probar' ? args.tamano : seMide ? tamano * 2 : tamano;
				if (nombre === 'vaciar') {
					esperadas.clear();
				}
				const valores = modelo.datos.map(d => d.v);
				if (seMide) {
					esperadas.set(tamano, peor(valores));
					assert.equal(sesion.traza.at(-1).cuenta.miradas, esperadas.get(tamano), `${contexto}: el contador`);
				}
				assert.equal(valores.length, tamano, contexto);
				assert.equal(new Set(valores).size, tamano, `${contexto}: hay datos repetidos`);
				assert.deepEqual(modelo.barras.map(b => [b.n, b.miradas]), [...esperadas].sort((a, b) => a[0] - b[0]), contexto);
			} });
		}
	});

	test(`${forma}: la respuesta de cada pregunta es lo que acaba pasando`, () => {
		const sesion = new Sesion(costes, { variante: forma });
		sesion.ejecutar('probar', { tamano: 4 });
		for (const n of [8, 16, 32, 64]) {
			sesion.ejecutar('doblar');
			const { correcta, opciones } = sesion.traza[0].respuesta;
			assert.equal(Number(opciones[correcta].split(',')[0]), peor(seguidos(n)), `${n} datos`);
			assert.equal(new Set(opciones).size, opciones.length);
		}
		assert.equal(sesion.modelo.barras.length, 4);
	});

	test(`${forma}: la tabla de 10 y 1000 datos`, () => {
		const sesion = new Sesion(costes, { variante: forma });
		sesion.ejecutar('mil');
		const fila = Object.keys(PEOR).indexOf(forma);
		const celda = columna => sesion.traza.at(-1).figura.piezas.get(`t[${fila},${columna}]`).texto;
		assert.equal(Number(celda(0)), peor(seguidos(10)));
		assert.equal(celda(1), forma === 'cuadratico' ? 'un millón' : String(peor(seguidos(1000))));
		assert.equal(sesion.traza[1].respuesta, fila);
	});
}

test('la búsqueda por mitades mira las casillas que tiene que mirar', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(costes, 'logaritmico', { semilla, operaciones: 20, revisar(sesion, contexto) {
			const valores = sesion.modelo.datos.map(d => d.v);
			assert.deepEqual(valores, [...valores].sort((a, b) => a - b), contexto);
			const final = ultimoPaso(sesion, 'logaritmico.encuentra');
			if (final) {
				const miradas = sesion.traza.filter(c => c.clave === 'logaritmico.mira').map(c => Number(c.datos.medio.texto));
				assert.deepEqual([...miradas, Number(final.datos.buscado.texto)], porMitades(valores, valores.at(-1)).map(i => valores[i]), contexto);
			}
		} });
	}
});

test('comparar todos con todos acierta los puestos', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(costes, 'cuadratico', { semilla, operaciones: 20, revisar({ modelo }, contexto) {
			const ordenados = modelo.datos.map(d => d.v).sort((a, b) => a - b);
			modelo.datos.forEach(d => assert.equal(modelo.puesto(d), ordenados.indexOf(d.v) + 1, contexto));
		} });
	}
});

test('no se pregunta lo que ya está dibujado, ni se habla de repetir sin haber medido', () => {
	for (const forma of Object.keys(PEOR)) {
		const sesion = new Sesion(costes, { variante: forma });
		sesion.ejecutar('vaciar');
		sesion.ejecutar('doblar');
		assert.equal(sesion.traza[0].clave, 'doblar.primera');
		sesion.ejecutar('probar', { tamano: 4 });
		sesion.ejecutar('doblar');
		assert.equal(sesion.traza[0].clave, `doblar.${forma}`);
		assert.ok(!sesion.traza[0].respuesta, `${forma}: la barra de 8 datos ya estaba`);
	}
});

test('la búsqueda por mitades dice bien cuántos se descartan sin mirar', () => {
	for (const [tamano, sinMirar] of [[4, 1], [8, 4], [16, 11], [32, 26]]) {
		const sesion = new Sesion(costes, { variante: 'logaritmico' });
		sesion.ejecutar('probar', { tamano });
		const paso = ultimoPaso(sesion, 'logaritmico.encuentra');
		assert.equal(Number(paso.datos.sinMirar.texto ?? paso.datos.sinMirar), sinMirar);
	}
});

test('las barras siempre caben y solo encogen cuando hace falta', () => {
	for (const forma of Object.keys(PEOR)) {
		const sesion = new Sesion(costes, { variante: forma });
		for (const tamano of [4, 8, 16, 32, 8]) {
			const antes = sesion.modelo.escala;
			sesion.ejecutar('probar', { tamano });
			const { escala, barras } = sesion.modelo;
			assert.ok(barras.every(b => b.miradas <= escala), `${forma}, ${tamano} datos`);
			assert.equal(sesion.traza.some(c => c.clave === 'escala'), escala > antes);
		}
	}
});

test('con suerte basta una mirada y no se apunta en las barras', () => {
	for (const forma of ['logaritmico', 'lineal']) {
		const sesion = new Sesion(costes, { variante: forma });
		sesion.ejecutar('probar', { tamano: 32 });
		const antes = structuredClone(sesion.modelo.barras);
		sesion.ejecutar('suerte');
		assert.equal(sesion.traza.at(-1).cuenta.miradas, 1);
		assert.deepEqual(sesion.modelo.barras, antes);
		const valores = sesion.modelo.datos.map(d => d.v);
		const buscado = Number(sesion.traza[0].datos.dato.texto);
		assert.equal((forma === 'lineal' ? unoAUno : porMitades)(valores, buscado).length, 1);
	}
});

test('al doblar se conservan los datos que ya había', () => {
	const sesion = new Sesion(costes, { variante: 'lineal' });
	sesion.ejecutar('probar', { tamano: 8 });
	const antes = sesion.modelo.datos.map(d => d.id);
	sesion.ejecutar('doblar');
	assert.deepEqual(sesion.modelo.datos.slice(0, 8).map(d => d.id), antes);
});
