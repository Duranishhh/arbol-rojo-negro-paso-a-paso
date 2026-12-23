import test from 'node:test';
import assert from 'node:assert/strict';
import lineal from '../../sitio/app/estructuras/hash/hash-lineal/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 16;
const MAX_CUBETAS = 16;
const MAX_PAGINAS = 3;

// ---- Referencia -------------------------------------------------------------------
//
// Cada cubeta es una sola lista, sin páginas: cuántas cuelgan se deduce de su largo.
// La dirección no usa rondas ni turno, solo cuántas cubetas hay: se calcula el resto
// entre el tamaño al que se llegará y, si esa cubeta aún no existe, se resta la mitad.

class Referencia {
	constructor({ cubetas, capacidad, disparo }) {
		Object.assign(this, { minimo: cubetas, capacidad, disparo });
		this.cubetas = Array.from({ length: cubetas }, () => []);
	}

	/** El tamaño que tendrá la tabla al acabar la ronda. */
	get final() {
		let tamano = this.minimo;
		while (tamano <= this.cubetas.length) { tamano *= 2; }
		return tamano;
	}

	donde(clave) {
		const i = clave % this.final;
		return i < this.cubetas.length ? i : i - this.final / 2;
	}

	carga(cubetas = this.cubetas.length) {
		return Math.round(100 * this.cubetas.flat().length / (cubetas * this.capacidad));
	}

	insertar(clave) {
		const cubeta = this.cubetas[this.donde(clave)];
		if (cubeta.includes(clave) || cubeta.length === MAX_PAGINAS * this.capacidad) {
			return;
		}
		const paginaNueva = cubeta.length > 0 && cubeta.length % this.capacidad === 0;
		cubeta.push(clave);
		const toca = this.disparo === 'desborda' ? paginaNueva : this.carga() > 80;
		if (toca && this.cubetas.length < MAX_CUBETAS) {
			// Con una cubeta más, se vuelve a colocar todo desde cero.
			const todas = this.cubetas.flat();
			this.cubetas = Array.from({ length: this.cubetas.length + 1 }, () => []);
			todas.forEach(k => this.cubetas[this.donde(k)].push(k));
		}
	}

	eliminar(clave) {
		const i = this.donde(clave);
		if (!this.cubetas[i].includes(clave)) {
			return;
		}
		this.cubetas[i] = this.cubetas[i].filter(k => k !== clave);
		while (this.cubetas.length > this.minimo && this.cubetas.at(-1).length === 0 && (this.disparo === 'desborda' || this.carga(this.cubetas.length - 1) <= 80)) {
			this.cubetas.pop();
		}
	}
}

const ordenar = lista => [...lista].sort((a, b) => a - b);

/** Las páginas de cada cubeta siguiendo los enlaces. */
function paginas(modelo) {
	return modelo.cubetas.map(primera => {
		const todas = [];
		for (let p = primera; p; p = p.sig) { todas.push(p.claves.map(d => d.v)); }
		return todas;
	});
}

const contenido = modelo => paginas(modelo).map(p => ordenar(p.flat()));

const COMBINACIONES = [2, 3, 4].flatMap(cubetas => [2, 4].flatMap(capacidad => ['desborda', 'ocupacion'].map(disparo => ({ cubetas, capacidad, disparo }))));

test('cada cubeta guarda lo mismo que en la referencia', () => {
	for (const parametros of COMBINACIONES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const referencia = new Referencia(parametros);
			alAzar(lineal, 'clasico', { semilla, operaciones: 60, parametros, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'insertar') { referencia.insertar(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(k => referencia.insertar(k)); }
				if (nombre === 'eliminar') { referencia.eliminar(args.clave); }
				if (nombre === 'vaciar') { referencia.cubetas = Array.from({ length: parametros.cubetas }, () => []); }
				if (nombre === 'buscar') {
					const esta = referencia.cubetas.flat().includes(args.clave);
					assert.equal(sesion.traza.at(-1).clave, esta ? 'buscar.si' : 'buscar.no', contexto);
				}
				assert.deepEqual(contenido(sesion.modelo), referencia.cubetas.map(ordenar), contexto);
				// Todas las páginas llenas menos la última, y ninguna colgada vacía.
				for (const cadena of paginas(sesion.modelo)) {
					cadena.slice(0, -1).forEach(p => assert.equal(p.length, parametros.capacidad, contexto));
					assert.ok(cadena.length === 1 || cadena.at(-1).length > 0, contexto);
				}
			} });
		}
	}
});

const acciones = (nombre, ...claves) => claves.map(clave => [nombre, { clave }]);
const CLASICO = [['cargar', { claves: [32, 44, 36, 9, 25, 5, 14, 18, 10, 30, 31, 35, 7, 11] }]];

function hacer(lista, parametros = {}) {
	const sesion = new Sesion(lineal, { parametros });
	const pasos = [];
	for (const [nombre, args] of lista) {
		sesion.ejecutar(nombre, args);
		pasos.push(...sesion.traza.map(c => c.clave));
	}
	return { sesion, modelo: sesion.modelo, pasos };
}

test('el ejemplo de los libros: con 43 se desborda la 3 y se divide la 0', () => {
	const { modelo, pasos } = hacer([...CLASICO, ...acciones('insertar', 43)]);
	assert.deepEqual(paginas(modelo), [[[32]], [[9, 25, 5]], [[14, 18, 10, 30]], [[31, 35, 7, 11], [43]], [[44, 36]]]);
	assert.equal(modelo.turno, 1);
	assert.ok(pasos.includes('turno.desborda') && !pasos.includes('turno.desborda.misma'));
});

test('el ejemplo de los libros hasta el final de la ronda', () => {
	const { modelo } = hacer([...CLASICO, ...acciones('insertar', 43, 37, 29, 22, 66, 34, 50)]);
	assert.deepEqual(contenido(modelo), [[32], [9, 25], [10, 18, 34, 50, 66], [11, 35, 43], [36, 44], [5, 29, 37], [14, 22, 30], [7, 31]]);
	assert.deepEqual([modelo.ronda, modelo.turno, modelo.inicio, modelo.colgadas()], [2, 0, 8, 1]);
	assert.deepEqual(paginas(modelo)[2][1], [50]);
});

test('buscar: una cuenta si la cubeta espera su turno, dos si ya está dividida', () => {
	const base = [...CLASICO, ...acciones('insertar', 43)];
	const ver = clave => {
		const { sesion } = hacer([...base, ...acciones('buscar', clave)]);
		const { calculos, lecturas } = sesion.traza.at(-1).cuenta;
		return [calculos, lecturas];
	};
	assert.deepEqual(ver(44), [2, 1]);
	assert.deepEqual(ver(32), [2, 1]);
	assert.deepEqual(ver(9), [1, 1]);
	assert.deepEqual(ver(43), [1, 2]);
	assert.deepEqual(ver(47), [1, 2]);
});

test('nunca se divide más de una cubeta por inserción, y siempre la del turno', () => {
	let divisiones = 0;
	for (const parametros of COMBINACIONES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let antes = null;
			alAzar(lineal, 'clasico', { semilla, parametros, revisar({ traza, modelo }, contexto, nombre) {
				const crear = traza.filter(c => c.clave.startsWith('dividir.crear'));
				if (nombre === 'insertar' && antes) {
					assert.ok(crear.length <= 1, contexto);
					if (crear.length === 1) {
						divisiones++;
						assert.equal(Number(crear[0].datos.vieja.texto), antes.turno, contexto);
						assert.equal(Number(crear[0].datos.nueva.texto), antes.cubetas, contexto);
					}
				}
				antes = { turno: modelo.turno, cubetas: modelo.cubetas.length };
			} });
		}
	}
	assert.ok(divisiones > 300);
});

test('si al colgar una página toca crecer, la desbordada solo se divide cuando tiene el turno', () => {
	// Todas acaban en la última cubeta: se dividen antes las demás, aunque estén vacías.
	const { modelo, pasos } = hacer(acciones('insertar', 3, 7, 11, 15, 19), { capacidad: 2 });
	assert.deepEqual(contenido(modelo), [[], [], [], [3, 7, 11, 15, 19], [], []]);
	assert.equal(modelo.turno, 2);
	assert.equal(pasos.filter(p => p === 'turno.desborda').length, 2);
});

test('dividir una cubeta vacía no habla de repartir claves', () => {
	const { modelo, pasos } = hacer(acciones('insertar', 3, 7, 11), { capacidad: 2 });
	assert.deepEqual(pasos.slice(-3), ['turno.desborda', 'dividir.crearVacia', 'turno.avanza']);
	assert.equal(modelo.cubetas.length, 5);
});

test('al eliminar, la última clave de la cubeta tapa el hueco', () => {
	const base = acciones('insertar', 0, 4, 8);
	const quitar = clave => hacer([...base, ...acciones('eliminar', clave)]);
	assert.deepEqual(paginas(quitar(0).modelo)[0], [[8, 4]]);
	assert.ok(quitar(0).pasos.includes('eliminar.tapa'));
	assert.deepEqual(paginas(quitar(8).modelo)[0], [[0, 4]]);
	assert.ok(quitar(8).pasos.includes('eliminar.sale'));
	const { modelo, pasos } = hacer([...CLASICO, ...acciones('insertar', 43), ...acciones('eliminar', 7)]);
	assert.deepEqual(paginas(modelo)[3], [[31, 35, 43, 11]]);
	assert.ok(pasos.includes('eliminar.tapaColgada') && pasos.includes('liberar.una'));
});

test('el estado en palabras no deja listas a medias', () => {
	for (const parametros of COMBINACIONES) {
		alAzar(lineal, 'clasico', { semilla: 3, operaciones: 60, parametros, revisar({ traza }, contexto) {
			traza.forEach(c => assert.doesNotMatch(c.descripcion, /, \.|: \.|, ,/, contexto));
		} });
	}
});

test('al vaciar la tabla clave a clave se vuelve al tamaño del principio', () => {
	for (const cubetas of [2, 3, 4]) {
		const claves = Array.from({ length: 24 }, (_, i) => i * 5 + 1);
		const { modelo } = hacer([...acciones('insertar', ...claves), ...acciones('eliminar', ...claves)], { cubetas, capacidad: 2 });
		assert.deepEqual([modelo.cubetas.length, modelo.inicio, modelo.turno, modelo.ronda], [cubetas, cubetas, 0, 1]);
	}
});

test('las preguntas de la cuenta aciertan con la cubeta', () => {
	let preguntas = 0;
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(lineal, 'clasico', { semilla, operaciones: 80, parametros: { cubetas: 4, capacidad: 2, disparo: 'desborda' }, revisar({ traza }, contexto) {
			for (const { clave, datos, respuesta } of traza) {
				if (clave !== 'cuenta.doble') { continue; }
				preguntas++;
				const elegida = [datos.resto.texto, datos.otra.texto][respuesta];
				assert.equal(Number(elegida), Number(datos.clave.texto) % Number(datos.doble.texto), contexto);
			}
		} });
	}
	assert.ok(preguntas > 100);
});
