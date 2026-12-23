import test from 'node:test';
import assert from 'node:assert/strict';
import robinHood from '../../sitio/app/estructuras/hash/hash-robin-hood/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 40;
const NO_ESTA = ['buscar.parar', 'buscar.vacia', 'buscar.agotado'];

const valores = modelo => modelo.casillas.map(c => (c ? c.v : null));
const pasosDe = modelo => modelo.casillas.map(c => (c ? c.pasos : null));

// ---- Referencia -----------------------------------------------------------------
//
// Qué claves hay lo dice un conjunto. Dónde caen se calcula de otra manera: el
// sondeo lineal ocupa las mismas casillas, y dentro de ellas las claves tienen que
// quedar ordenadas por su casa.

function sondeoLineal(claves, m) {
	const tabla = Array(m).fill(null);
	for (const k of claves) {
		let i = k % m;
		while (tabla[i] !== null) { i = (i + 1) % m; }
		tabla[i] = k;
	}
	return tabla;
}

const distancias = tabla => tabla.map((k, i) => (k === null ? 0 : (i - k % tabla.length + tabla.length) % tabla.length));
const suma = numeros => numeros.reduce((s, n) => s + n, 0);

/** La casa de la clave que debe haber en cada casilla, o null. */
function casasEsperadas(claves, m) {
	const lineal = sondeoLineal(claves, m);
	const lejos = distancias(lineal);
	// Una casilla que nadie cruza viniendo de atrás: ahí empieza un racimo.
	const cruza = (i, k) => lejos[k] >= (k - i + m) % m + 1;
	const inicio = lineal.findIndex((_, i) => !lineal.some((k, j) => k !== null && cruza(i, j)));
	const enOrden = [...claves].map(k => (k % m - inicio + m) % m).sort((a, b) => a - b);
	const casas = Array(m).fill(null);
	for (let t = 0; t < m; t++) {
		if (lineal[(inicio + t) % m] !== null) { casas[(inicio + t) % m] = (enOrden.shift() + inicio) % m; }
	}
	return casas;
}

test('guarda las claves que debe, en el único reparto Robin Hood posible', () => {
	const visto = { si: 0, no: 0, llena: 0, movidas: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Set();
		alAzar(robinHood, 'robinHood', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const meter = k => { if (esperado.size < modelo.m) { esperado.add(k); } };
			const ultimo = sesion.traza.at(-1).clave;
			if (nombre === 'insertar') { meter(args.clave); }
			if (nombre === 'cargar') { args.claves.forEach(meter); }
			if (nombre === 'eliminar') { esperado.delete(args.clave); }
			if (nombre === 'vaciar') { esperado.clear(); }
			if (nombre === 'buscar') {
				const esta = esperado.has(args.clave);
				assert.ok(esta ? ultimo === 'buscar.si' : NO_ESTA.includes(ultimo), contexto);
				visto[esta ? 'si' : 'no']++;
			}
			visto.llena += ultimo === 'insertar.llena';
			visto.movidas += ultimo === 'insertar.recolocada';
			const tabla = valores(modelo);
			const ordenadas = lista => [...lista].sort((a, b) => a - b);
			assert.deepEqual(ordenadas(tabla.filter(k => k !== null)), ordenadas(esperado), contexto);
			assert.deepEqual(tabla.map(k => (k === null ? null : k % modelo.m)), casasEsperadas(esperado, modelo.m), contexto);
			assert.deepEqual(pasosDe(modelo).map(p => p ?? 0), distancias(tabla), contexto);
		} });
	}
	assert.ok(Object.values(visto).every(n => n > 0), JSON.stringify(visto));
});

test('frente al lineal: misma suma de pasos, máximo nunca mayor y búsquedas nunca más largas', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(robinHood, 'robinHood', { semilla, revisar({ modelo, traza }, contexto, nombre, args) {
			const claves = valores(modelo).filter(k => k !== null);
			const lineal = sondeoLineal(claves, modelo.m);
			const aqui = distancias(valores(modelo));
			const alli = distancias(lineal);
			assert.equal(suma(aqui), suma(alli), contexto);
			assert.ok(Math.max(...aqui) <= Math.max(...alli), contexto);
			if (nombre === 'buscar' && !claves.includes(args.clave)) {
				let hastaVacia = 1;
				while (hastaVacia < modelo.m && lineal[(args.clave + hastaVacia - 1) % modelo.m] !== null) { hastaVacia++; }
				assert.ok(traza.at(-1).cuenta.sondeos <= hastaVacia, contexto);
			}
			const suma2 = nombre === 'comparar' && traza.find(p => p.clave === 'comparar.suma');
			if (suma2) { assert.equal(Number(suma2.datos.total.texto), suma(aqui), contexto); }
		} });
	}
});

// ---- Los casos del libro --------------------------------------------------------

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(robinHood, { variante: 'robinHood', parametros });
	const vistos = [];
	for (const [nombre, clave] of acciones) {
		sesion.ejecutar(nombre, { clave });
		vistos.push(...sesion.traza.map(p => p.clave));
	}
	return { sesion, vistos, tabla: valores(sesion.modelo), pasos: pasosDe(sesion.modelo) };
}

const BASE = [8, 16, 9, 24].map(k => ['insertar', k]);

test('24 le quita el sitio a 9, y ninguna queda a más de 2 pasos', () => {
	const { tabla, pasos } = hacer(BASE);
	assert.deepEqual(tabla.slice(0, 5), [8, 16, 24, 9, null]);
	assert.deepEqual(pasos.slice(0, 4), [0, 1, 2, 2]);
	assert.equal(Math.max(...distancias(sondeoLineal([8, 16, 9, 24], 8))), 3);
});

test('buscar 32 se detiene en la casilla 3, sin llegar a una vacía', () => {
	const { sesion } = hacer([...BASE, ['buscar', 32]]);
	const ultimo = sesion.traza.at(-1);
	assert.equal(ultimo.clave, 'buscar.parar');
	assert.equal(ultimo.datos.i.texto, '3');
	assert.equal(ultimo.cuenta.sondeos, 4);
});

test('al eliminar 16 retroceden 24 y 9; una clave en su casa no se mueve', () => {
	const { tabla, pasos } = hacer([...BASE, ['insertar', 12], ['eliminar', 16]]);
	assert.deepEqual(tabla.slice(0, 5), [8, 24, 9, null, 12]);
	assert.deepEqual(pasos.slice(0, 5), [0, 1, 1, null, 0]);
});

test('en un empate nadie pierde el sitio', () => {
	const { vistos, tabla } = hacer([3, 11, 19, 27].map(k => ['insertar', k]));
	assert.ok(!vistos.includes('insertar.cambio'));
	assert.deepEqual(tabla.slice(3, 7), [3, 11, 19, 27]);
});

test('llena y con la misma casa: no cabe otra, y al eliminar la primera todas retroceden', () => {
	const ocho = Array.from({ length: 8 }, (_, i) => ['insertar', i * 8 + 5]);
	const { vistos } = hacer([...ocho, ['buscar', 69], ['insertar', 69]]);
	assert.ok(vistos.includes('buscar.agotado'));
	assert.equal(vistos.at(-1), 'insertar.llena');
	const { pasos } = hacer([...ocho, ['eliminar', 5]]);
	assert.deepEqual(pasos, [3, 4, 5, 6, null, 0, 1, 2]);
});

test('si la respuesta es mirar la siguiente casilla, de verdad se mira', () => {
	const mismaCasa = Array.from({ length: 8 }, (_, i) => ['insertar', i * 8 + 5]);
	const { sesion } = hacer([...mismaCasa, ['buscar', 69]]);
	const { traza } = sesion;
	assert.equal(traza.filter(p => p.clave === 'buscar.sigue').length, 7);
	assert.equal(traza.at(-1).clave, 'buscar.agotado');
	assert.equal(traza.at(-1).datos.i.texto, '4');
	assert.equal(traza.at(-1).cuenta.sondeos, 8);
});

test('en la tabla llena, la clave que no cabe no mueve a nadie', () => {
	const llena = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ['insertar', k]);
	assert.deepEqual(hacer([...llena, ['insertar', 15]]).tabla, [0, 1, 2, 3, 4, 5, 6, 7]);
});
