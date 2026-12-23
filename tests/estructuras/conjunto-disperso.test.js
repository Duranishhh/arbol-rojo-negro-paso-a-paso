import test from 'node:test';
import assert from 'node:assert/strict';
import disperso from '../../sitio/app/estructuras/conjuntos/conjunto-disperso/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

const VARIANTE = 'dosArreglos';
const SEMILLAS = 24;

function abrir(parametros = {}) {
	return new Sesion(disperso, { variante: VARIANTE, parametros });
}

/** Hace una operación y devuelve sus pasos. */
function hacer(sesion, nombre, valor) {
	sesion.ejecutar(nombre, valor === undefined ? {} : { valor });
	return sesion.traza;
}

/** Lo escrito en los dos arreglos, valga o no. */
const escrito = m => JSON.stringify([m.denso.map(d => d.v), m.disperso]);

/** La referencia: una lista en la que, al quitar, el último pasa a ocupar el hueco. */
function aplicar(lista, nombre, valor) {
	const donde = lista.indexOf(valor);
	if (nombre === 'anadir' && donde < 0) { lista.push(valor); }
	if (nombre === 'quitar' && donde >= 0) {
		const ultimo = lista.pop();
		if (donde < lista.length) { lista[donde] = ultimo; }
	}
	if (nombre === 'vaciar') { lista.length = 0; }
}

test('se comporta como un conjunto y los dos arreglos se dan la razón', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const lista = [];
		alAzar(disperso, VARIANTE, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo, traza } = sesion;
			const estaba = lista.includes(args.valor);
			aplicar(lista, nombre, args.valor);
			assert.deepEqual(modelo.valores, lista, contexto);
			lista.forEach((v, i) => assert.equal(modelo.disperso[v], i, `${contexto}: casilla del ${v}`));
			const final = traza.at(-1).clave;
			if (nombre === 'consultar') { assert.equal(final === 'consultar.esta', estaba, contexto); }
			if (nombre === 'anadir') { assert.equal(final === 'anadir.repetido', estaba, contexto); }
			if (nombre === 'quitar') { assert.equal(final === 'quitar.nada', !estaba, contexto); }
			if (nombre === 'elegir' && lista.length > 0) { assert.ok(lista.includes(Number(traza.at(-1).datos.valor.texto)), contexto); }
			if (nombre === 'recorrer' && lista.length > 0) { assert.equal(traza[0].datos.valores.texto, enumerar(lista), contexto); }
		} });
	}
});

test('la basura del principio no cambia ninguna respuesta', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const azar = crearAzar(semilla);
		const sesiones = ['ceros', 'basura'].map(memoria => abrir({ universo: 12, memoria }));
		const dentro = new Set();
		for (let k = 0; k < 60; k++) {
			const nombre = azar.elegir(['anadir', 'anadir', 'quitar', 'consultar', 'consultar']);
			const valor = azar.entero(12);
			sesiones.forEach(s => hacer(s, nombre, valor));
			if (nombre === 'anadir') { dentro.add(valor); }
			if (nombre === 'quitar') { dentro.delete(valor); }
			for (const { modelo } of sesiones) {
				for (let v = 0; v < 12; v++) {
					assert.equal(modelo.mirarCasilla(v) === 'esta', dentro.has(v), `semilla ${semilla}, paso ${k}, el ${v} con ${modelo.memoria}`);
				}
			}
			assert.deepEqual(sesiones[0].modelo.valores, sesiones[1].modelo.valores);
		}
	}
});

test('vaciar solo cambia la cuenta', () => {
	const sesion = abrir({ memoria: 'basura' });
	[6, 2, 7, 4].forEach(v => hacer(sesion, 'anadir', v));
	const antes = escrito(sesion.modelo);
	const traza = hacer(sesion, 'vaciar');
	assert.equal(traza.length, 1);
	assert.equal(traza[0].cuenta.accesos ?? 0, 0);
	assert.equal(sesion.modelo.cuantos, 0);
	assert.equal(escrito(sesion.modelo), antes);
	for (let v = 0; v < 10; v++) {
		assert.equal(hacer(sesion, 'consultar', v).at(-1).clave, 'consultar.vacio');
	}
});

test('al vaciar, la pregunta nunca ofrece dos veces la misma cantidad', () => {
	for (const cuantos of [1, 5, 6]) {
		const sesion = abrir({ universo: 6 });
		for (let v = 0; v < cuantos; v++) { hacer(sesion, 'anadir', v); }
		const { correcta, opciones } = sesion.modelo.preguntarBorradas(cuantos).respuesta;
		assert.equal(opciones[correcta], 'Ninguna');
		const cantidades = opciones.map(o => o.split(': ').at(-1));
		assert.equal(new Set(cantidades).size, opciones.length, `con ${cuantos}`);
	}
});

test('quitar uno que no es el último solo toca al último, y el orden de los demás se mantiene', () => {
	const sesion = abrir();
	[5, 1, 8, 4].forEach(v => hacer(sesion, 'anadir', v));
	const claves = hacer(sesion, 'quitar', 5).map(p => p.clave);
	assert.deepEqual(claves, ['quitar.esta', 'quitar.tapa', 'quitar.avisa', 'quitar.cuenta']);
	assert.deepEqual(sesion.modelo.valores, [4, 1, 8]);
	assert.equal(sesion.modelo.disperso[5], 0, 'la casilla del que se fue no se borra');
	assert.equal(hacer(sesion, 'consultar', 5).at(-1).clave, 'consultar.otro');
	assert.equal(hacer(sesion, 'consultar', 4).at(-1).clave, 'consultar.esta');
});

test('quitar el último no escribe en ninguna casilla', () => {
	const sesion = abrir();
	[3, 9, 6].forEach(v => hacer(sesion, 'anadir', v));
	const antes = escrito(sesion.modelo);
	assert.deepEqual(hacer(sesion, 'quitar', 6).map(p => p.clave), ['quitar.esta', 'quitar.ultimo']);
	assert.equal(escrito(sesion.modelo), antes);
	assert.equal(hacer(sesion, 'consultar', 6).at(-1).clave, 'consultar.fuera');
	hacer(sesion, 'quitar', 9);
	hacer(sesion, 'quitar', 3);
	assert.equal(sesion.modelo.cuantos, 0);
});

test('caben todos los números posibles y el trabajo no depende de cuántos haya', () => {
	const sesion = abrir({ universo: 16 });
	const accesos = nombre => valor => hacer(sesion, nombre, valor).at(-1).cuenta.accesos;
	const todos = Array.from({ length: 16 }, (_, i) => (i * 5) % 16);
	assert.ok(todos.map(accesos('anadir')).every(n => n <= 4));
	assert.deepEqual(sesion.modelo.valores, todos);
	assert.ok(todos.map(accesos('consultar')).every(n => n === 2));
	assert.ok(todos.map(accesos('quitar')).every(n => n <= 5));
	assert.equal(sesion.modelo.cuantos, 0);
});

test('al elegir uno al azar salen todos, más o menos las mismas veces', () => {
	const sesion = abrir();
	[7, 0, 9, 3].forEach(v => hacer(sesion, 'anadir', v));
	const veces = { 7: 0, 0: 0, 9: 0, 3: 0 };
	for (let k = 0; k < 400; k++) {
		veces[hacer(sesion, 'elegir').at(-1).datos.valor.texto]++;
	}
	assert.ok(Object.values(veces).every(n => n > 60 && n < 140), JSON.stringify(veces));
});
