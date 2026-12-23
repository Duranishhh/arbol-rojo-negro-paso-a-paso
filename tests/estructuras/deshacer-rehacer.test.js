import test from 'node:test';
import assert from 'node:assert/strict';
import editor from '../../sitio/app/estructuras/pilas/deshacer-rehacer/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const MAX_PALABRAS = 8;

/**
 * Referencia: guarda copias enteras del documento en una lista y se mueve por
 * ella. Es la forma cara de hacer lo mismo, sin pilas ni acciones.
 */
class Copias {
	constructor(limite) {
		this.limite = limite;
		this.vaciar();
	}

	vaciar() {
		this.versiones = [[]];
		this.actual = 0;
	}

	get documento() {
		return this.versiones[this.actual];
	}

	nueva(documento) {
		this.versiones.length = this.actual + 1;
		this.versiones.push(documento);
		this.actual++;
		if (this.actual > this.limite) {
			this.versiones.shift();
			this.actual--;
		}
	}

	escribir({ valor }) {
		if (this.documento.length < MAX_PALABRAS) {
			this.nueva([...this.documento, valor]);
		}
	}

	borrar() {
		if (this.documento.length > 0) {
			this.nueva(this.documento.slice(0, -1));
		}
	}

	cambiar({ valor }) {
		if (this.documento.length > 0 && this.documento.at(-1) !== valor) {
			this.nueva([...this.documento.slice(0, -1), valor]);
		}
	}

	deshacer() {
		this.actual = Math.max(0, this.actual - 1);
	}

	rehacer() {
		this.actual = Math.min(this.versiones.length - 1, this.actual + 1);
	}
}

const hacer = (parametros, ...acciones) => {
	const sesion = new Sesion(editor, { parametros });
	acciones.forEach(([nombre, valor]) => sesion.ejecutar(nombre, valor === undefined ? {} : { valor }));
	return sesion;
};
const claves = sesion => sesion.traza.map(c => c.clave);
const palabras = m => m.documento.map(p => p.v);

test('el documento es el mismo que guardando copias enteras', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let copias = null;
		alAzar(editor, 'editor', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			copias ||= new Copias(modelo.limite);
			copias[nombre](args);
			assert.deepEqual(palabras(modelo), copias.documento, contexto);
			assert.equal(modelo.hechas.length, copias.actual, `${contexto}: acciones que se pueden deshacer`);
			assert.equal(modelo.deshechas.length, copias.versiones.length - 1 - copias.actual, `${contexto}: acciones que se pueden rehacer`);
			assert.equal(modelo.enCurso, null, contexto);
		} });
	}
});

test('deshacerlo todo y rehacerlo todo deja las cosas como estaban', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		const sesion = alAzar(editor, 'editor', { semilla, operaciones: 30 });
		const { modelo } = sesion;
		while (modelo.deshechas.length > 0) {
			sesion.ejecutar('rehacer');
		}
		const antes = palabras(modelo);
		const cuantas = modelo.hechas.length;
		for (let i = 0; i < cuantas; i++) {
			sesion.ejecutar('deshacer');
		}
		assert.deepEqual([modelo.hechas.length, modelo.deshechas.length], [0, cuantas], `semilla ${semilla}`);
		assert.deepEqual(palabras(modelo), modelo.partida.map(p => p.v), `semilla ${semilla}`);
		for (let i = 0; i < cuantas; i++) {
			sesion.ejecutar('rehacer');
		}
		assert.deepEqual(palabras(modelo), antes, `semilla ${semilla}`);
		assert.deepEqual([modelo.hechas.length, modelo.deshechas.length], [cuantas, 0], `semilla ${semilla}`);
	}
});

test('una acción nueva tira lo que se podía rehacer; rehacer, no', () => {
	const sesion = hacer({}, ['escribir', 'a'], ['escribir', 'b'], ['escribir', 'c'], ['deshacer'], ['deshacer'], ['rehacer']);
	assert.equal(sesion.modelo.deshechas.length, 1);
	sesion.ejecutar('escribir', { valor: 'd' });
	assert.ok(claves(sesion).includes('hacer.tira'));
	assert.deepEqual(palabras(sesion.modelo), ['a', 'b', 'd']);
	sesion.ejecutar('rehacer');
	assert.deepEqual(claves(sesion), ['rehacer.nada']);
	assert.deepEqual(palabras(sesion.modelo), ['a', 'b', 'd']);
});

test('la acción guarda lo necesario para recuperar lo borrado y lo cambiado', () => {
	assert.deepEqual(palabras(hacer({}, ['escribir', 'sol'], ['borrar'], ['deshacer']).modelo), ['sol']);
	assert.deepEqual(palabras(hacer({}, ['escribir', 'sol'], ['cambiar', 'mar'], ['deshacer']).modelo), ['sol']);
	assert.deepEqual(palabras(hacer({}, ['escribir', 'sol'], ['cambiar', 'mar'], ['deshacer'], ['rehacer']).modelo), ['mar']);
});

test('lo que no cambia nada no se apunta ni tira lo que se podía rehacer', () => {
	const igual = hacer({}, ['escribir', 'sol'], ['escribir', 'mar'], ['deshacer'], ['cambiar', 'sol']);
	assert.deepEqual(claves(igual), ['cambiar.igual']);
	assert.deepEqual([igual.modelo.hechas.length, igual.modelo.deshechas.length], [1, 1]);
	const vacio = hacer({}, ['escribir', 'sol'], ['deshacer'], ['borrar']);
	assert.deepEqual(claves(vacio), ['borrar.nada']);
	assert.equal(vacio.modelo.deshechas.length, 1);
});

test('con el historial lleno se olvida la más antigua y solo esa', () => {
	const sesion = hacer({ limite: 3 }, ['escribir', 'a'], ['escribir', 'b'], ['escribir', 'c'], ['escribir', 'd']);
	assert.ok(claves(sesion).includes('hacer.olvida'));
	['deshacer', 'deshacer', 'deshacer', 'deshacer'].forEach(nombre => sesion.ejecutar(nombre));
	assert.deepEqual(claves(sesion), ['deshacer.nada']);
	assert.deepEqual(palabras(sesion.modelo), ['a']);
});

test('deshacer cuesta lo mismo con una acción que con muchas', () => {
	const pocas = hacer({ limite: 6 }, ['escribir', 'a'], ['deshacer']);
	const muchas = hacer({ limite: 6 }, ...['a', 'b', 'c', 'd', 'e', 'f'].map(v => ['escribir', v]), ['deshacer']);
	assert.deepEqual(muchas.traza.at(-1).cuenta, pocas.traza.at(-1).cuenta);
});
