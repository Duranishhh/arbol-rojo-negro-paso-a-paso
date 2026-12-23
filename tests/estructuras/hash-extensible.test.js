import test from 'node:test';
import assert from 'node:assert/strict';
import extensible from '../../sitio/app/estructuras/hash/hash-extensible/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const TOPE = 4;

// ---- Referencia -------------------------------------------------------------------
//
// Se trabaja con finales escritos ('0', '01', '101'...). Una tabla es un Map de final
// a claves, sin directorio: el final de una clave es el único que casa con ella.

const binario = clave => clave.toString(2).padStart(7, '0');

class Referencia {
	constructor(capacidad) {
		this.capacidad = capacidad;
		this.tabla = new Map([['0', []], ['1', []]]);
	}

	final(clave) {
		return [...this.tabla.keys()].find(f => binario(clave).endsWith(f));
	}

	insertar(clave) {
		const f = this.final(clave);
		const claves = this.tabla.get(f);
		if (claves.includes(clave)) {
			return;
		}
		if (claves.length < this.capacidad) {
			claves.push(clave);
			return;
		}
		// Con el final más largo posible, ¿seguirían todas juntas?
		if (new Set([...claves, clave].map(k => binario(k).slice(-TOPE))).size === 1) {
			return;
		}
		this.tabla.delete(f);
		for (const bit of ['0', '1']) {
			this.tabla.set(bit + f, claves.filter(k => binario(k).endsWith(bit + f)));
		}
		this.insertar(clave);
	}

	eliminar(clave) {
		let f = this.final(clave);
		if (!this.tabla.get(f).includes(clave)) {
			return;
		}
		this.tabla.set(f, this.tabla.get(f).filter(k => k !== clave));
		while (f.length > 1) {
			const pareja = (f[0] === '0' ? '1' : '0') + f.slice(1);
			const [una, otra] = [this.tabla.get(f), this.tabla.get(pareja)];
			if (!otra || (una.length > 0 && otra.length > 0)) {
				return;
			}
			this.tabla.delete(f);
			this.tabla.delete(pareja);
			f = f.slice(1);
			this.tabla.set(f, [...una, ...otra]);
		}
	}

	comoTexto() {
		return [...this.tabla].map(([f, claves]) => `${f}: ${[...claves].sort((a, b) => a - b).join(' ')}`).sort();
	}
}

/** La tabla del modelo, leída desde el directorio, sin fiarse de lo que dice cada cubeta de sí misma. */
function leer(modelo) {
	const { directorio } = modelo;
	const g = Math.log2(directorio.length);
	const porCubeta = new Map();
	directorio.forEach((c, i) => porCubeta.set(c, [...(porCubeta.get(c) || []), i.toString(2).padStart(g, '0')]));
	return [...porCubeta].map(([c, entradas]) => {
		let comun = g;
		while (comun > 0 && !entradas.every(e => e.slice(g - comun) === entradas[0].slice(g - comun))) { comun--; }
		assert.equal(entradas.length, 2 ** (g - comun), 'a la cubeta la señalan todas las entradas con su final');
		assert.equal(c.local, comun, 'la profundidad local es la de su final');
		return `${entradas[0].slice(g - comun)}: ${c.claves.map(d => d.v).sort((a, b) => a - b).join(' ')}`;
	}).sort();
}

const acciones = (nombre, ...claves) => claves.map(clave => [nombre, { clave }]);
const CLASICO = [['cargar', { claves: [4, 12, 32, 16, 1, 5, 21, 13, 10, 15, 7, 19] }]];

function hacer(lista, parametros = {}) {
	const sesion = new Sesion(extensible, { parametros });
	const claves = [];
	for (const [nombre, args] of lista) {
		sesion.ejecutar(nombre, args);
		claves.push(...sesion.traza.map(c => c.clave));
	}
	return { sesion, modelo: sesion.modelo, claves };
}

const quedan = (modelo, esperadas) => assert.deepEqual(leer(modelo), esperadas.sort());

test('las cubetas son las mismas que en la referencia', () => {
	for (const capacidad of [2, 3, 4]) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const referencia = new Referencia(capacidad);
			alAzar(extensible, 'clasico', { semilla, operaciones: 80, parametros: { capacidad }, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'insertar') { referencia.insertar(args.clave); }
				if (nombre === 'cargar') { args.claves.forEach(k => referencia.insertar(k)); }
				if (nombre === 'eliminar') { referencia.eliminar(args.clave); }
				if (nombre === 'vaciar') { referencia.tabla = new Map([['0', []], ['1', []]]); }
				if (nombre === 'buscar') {
					const esta = [...referencia.tabla.values()].flat().includes(args.clave);
					assert.equal(sesion.traza.at(-1).clave, esta ? 'buscar.si' : 'buscar.no', contexto);
				}
				assert.deepEqual(leer(sesion.modelo), referencia.comoTexto(), contexto);
				const masLargo = Math.max(...[...referencia.tabla.keys()].map(f => f.length));
				assert.equal(sesion.modelo.global, masLargo, `${contexto}: el directorio mide lo justo`);
				assert.ok(sesion.modelo.cubetas().every(c => c.claves.length <= capacidad), contexto);
			} });
		}
	}
});

test('el ejemplo de los libros: 20 duplica el directorio y 9 no', () => {
	const { modelo } = hacer(CLASICO);
	assert.equal(modelo.global, 2);
	quedan(modelo, ['00: 4 12 16 32', '01: 1 5 13 21', '10: 10', '11: 7 15 19']);

	const veinte = hacer([...CLASICO, ...acciones('insertar', 20)]);
	assert.equal(veinte.modelo.global, 3);
	quedan(veinte.modelo, ['000: 16 32', '01: 1 5 13 21', '10: 10', '100: 4 12 20', '11: 7 15 19']);

	const nueve = hacer([...CLASICO, ...acciones('insertar', 20, 9)]);
	assert.equal(nueve.modelo.global, 3);
	assert.ok(!nueve.sesion.traza.some(c => c.clave === 'duplicar'));
	quedan(nueve.modelo, ['000: 16 32', '001: 1 9', '10: 10', '100: 4 12 20', '101: 5 13 21', '11: 7 15 19']);
});

test('duplicar solo copia enlaces: cada entrada nueva señala a lo mismo que su gemela', () => {
	let veces = 0;
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(extensible, 'clasico', { semilla, parametros: { capacidad: 2 }, revisar({ traza }, contexto) {
			traza.forEach((cuadro, i) => {
				if (cuadro.clave !== 'duplicar') { return; }
				veces++;
				const destino = k => cuadro.figura.piezas.get(`dir[${k}].sig`).a;
				const mitad = Number(cuadro.datos.antes.texto);
				for (let k = 0; k < mitad; k++) {
					assert.equal(destino(k), destino(k + mitad), contexto);
					assert.equal(destino(k), traza[i - 1].figura.piezas.get(`dir[${k}].sig`).a, contexto);
				}
				assert.equal(cuadro.cuenta.movimientos || 0, traza[i - 1].cuenta.movimientos || 0, contexto);
			});
		} });
	}
	assert.ok(veces > 20);
});

test('si todas caen en el mismo lado se divide otra vez, y las que acaban igual se quedan fuera sin estropear nada', () => {
	const otra = hacer(acciones('insertar', 4, 8, 5, 16), { capacidad: 2 });
	assert.equal(otra.claves.filter(c => c === 'dividir.crear').length, 2);
	quedan(otra.modelo, ['000: 8 16', '1: 5', '10: ', '100: 4']);

	const tope = hacer(acciones('insertar', 4, 12, 20, 36), { capacidad: 2 });
	assert.equal(tope.claves.at(-1), 'insertar.tope');
	assert.equal(tope.sesion.traza.at(-1).cuenta.lecturas, 1);
	assert.equal(tope.modelo.directorio.length, 16);
	assert.deepEqual(tope.modelo.valores().sort((a, b) => a - b), [4, 12, 20]);
});

test('eliminar deshace las divisiones: al vaciarla vuelve el directorio de dos entradas', () => {
	const claves = [4, 12, 20, 7, 1, 32, 9, 64, 127, 3];
	for (let giro = 0; giro < claves.length; giro++) {
		const orden = [...claves.slice(giro), ...claves.slice(0, giro)];
		const { modelo } = hacer([...acciones('insertar', ...claves), ...acciones('eliminar', ...orden)], { capacidad: 2 });
		assert.equal(modelo.valores().length, 0);
		// Pueden quedar cubetas vacías que nunca tuvieron con quién juntarse, pero el directorio mide lo justo.
		assert.equal(modelo.global, Math.max(...modelo.cubetas().map(c => c.local)));
	}
	const { modelo, claves: pasos } = hacer([...CLASICO, ...acciones('insertar', 20), ...acciones('eliminar', 4, 12, 20)]);
	assert.ok(pasos.includes('reducir'));
	quedan(modelo, ['00: 16 32', '01: 1 5 13 21', '10: 10', '11: 7 15 19']);
});

test('una vacía cuya pareja está dividida se queda como está', () => {
	const { modelo, claves } = hacer([...CLASICO, ...acciones('insertar', 20), ...acciones('eliminar', 10)]);
	assert.equal(claves.at(-1), 'juntar.no');
	assert.ok(leer(modelo).includes('10: '));
});

test('las respuestas de las preguntas son las buenas', () => {
	let preguntas = 0;
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(extensible, 'clasico', { semilla, revisar({ traza }, contexto) {
			traza.forEach(({ clave }, i) => {
				if (clave === 'llena.duplicar') { assert.equal(traza[i + 1].clave, 'duplicar', contexto); }
				if (clave === 'llena.dividir') { assert.equal(traza[i + 1].clave, 'dividir.crear', contexto); }
			});
			for (const { clave, datos, respuesta } of traza) {
				if (!respuesta?.opciones) { continue; }
				preguntas++;
				const buena = respuesta.opciones[respuesta.correcta];
				assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, contexto);
				if (clave === 'mirar') { assert.equal(buena, `A la ${binario(Number(datos.clave.texto)).slice(-Number(datos.bits.texto))}`, contexto); }
				else { assert.equal(buena, datos.entradas.texto, contexto); }
			}
		} });
	}
	assert.ok(preguntas > 300);
});
