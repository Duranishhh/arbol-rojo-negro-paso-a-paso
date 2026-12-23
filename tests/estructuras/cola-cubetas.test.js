// Las dos versiones se comparan con una lista normal, de la que sale siempre la de
// menor número. Además se comprueba dónde queda guardada cada tarea, cuánto trabajo
// cuesta y que las preguntas den por buena la respuesta cierta.

import test from 'node:test';
import assert from 'node:assert/strict';
import cola from '../../sitio/app/estructuras/monticulos/cola-cubetas/index.js';
import { MAXIMO, repartirTramo } from '../../sitio/app/estructuras/monticulos/cola-cubetas/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const VARIANTES = Object.keys(cola.variantes);
const enOrden = numeros => [...numeros].sort((a, b) => a - b);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Repite en una lista normal lo que se le pide a la cola. Devuelve la tarea que debe salir. */
function imitar(lista, nombre, args, { suelo, tope, orden, id }) {
	if (nombre === 'insertar' && lista.length < MAXIMO && args.valor <= tope && args.valor >= suelo) {
		lista.push({ id, numero: args.valor, orden });
	}
	if (nombre === 'adelantar') {
		const tarea = lista.find(t => t.id === args.tarea);
		if (tarea && args.valor < tarea.numero && args.valor >= suelo) {
			Object.assign(tarea, { numero: args.valor, orden });
		}
	}
	if (nombre === 'vaciar') {
		lista.length = 0;
	}
	if (nombre === 'extraer' && lista.length > 0) {
		const menor = lista.reduce((a, b) => (b.numero < a.numero || (b.numero === a.numero && b.orden < a.orden) ? b : a));
		lista.splice(lista.indexOf(menor), 1);
		return menor;
	}
	return null;
}

for (const variante of VARIANTES) {
	test(`${variante}: sale siempre una de las de menor número y no se pierde ninguna`, () => {
		let salidas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const lista = [];
			let suelo = 0;
			let orden = 0;
			alAzar(cola, variante, { semilla, operaciones: 90, revisar(sesion, contexto, nombre, args) {
				const { modelo, traza } = sesion;
				orden++;
				// La última tarea creada lleva el identificador anterior al siguiente.
				const id = `t${modelo.siguienteId - 1}`;
				const sale = imitar(lista, nombre, args, { suelo, tope: modelo.mayor ?? modelo.cubetas.length - 1, orden, id });
				if (sale) {
					salidas++;
					const { valor, suya } = traza.at(-1).datos;
					assert.equal(Number(suya.texto), sale.numero, `${contexto}: tenía que salir un ${sale.numero}`);
					if (variante === 'cubetas') {
						assert.equal(valor.id, sale.id, `${contexto}: entre iguales, sale la que entró antes`);
					}
					else {
						// Entre iguales vale cualquiera: se quita de la lista la que de verdad ha salido.
						const real = lista.find(t => t.id === valor.id);
						if (real) {
							assert.equal(real.numero, sale.numero, contexto);
							Object.assign(real, { id: sale.id });
						}
						suelo = sale.numero;
					}
				}
				if (nombre === 'vaciar') {
					suelo = 0;
				}
				const dentro = modelo.enEspera.map(t => `${t.id}:${t.prioridad}`).sort();
				assert.deepEqual(dentro, lista.map(t => `${t.id}:${t.numero}`).sort(), contexto);
				if (variante === 'radix') {
					assert.equal(modelo.suelo, suelo, `${contexto}: suelo`);
				}
			} });
		}
		assert.ok(salidas > 200, `solo han salido ${salidas} tareas`);
	});
}

test('una por número: cada tarea, en su cubeta, y el cursor nunca pasa de la menor', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let antes = { cursor: 0, numeros: [] };
		alAzar(cola, 'cubetas', { semilla, revisar(sesion, contexto, nombre) {
			const { modelo } = sesion;
			modelo.cubetas.forEach((c, i) => c.forEach(t => assert.equal(t.prioridad, i, contexto)));
			assert.ok(modelo.enEspera.every(t => t.prioridad >= modelo.cursor), `${contexto}: hay tareas antes del cursor`);
			if (nombre === 'extraer' && antes.numeros.length > 0) {
				const menor = Math.min(...antes.numeros);
				assert.equal(modelo.cursor, menor, contexto);
				assert.equal(modelo.cuenta.miradas, menor - antes.cursor + 1, `${contexto}: cubetas miradas`);
			}
			antes = { cursor: modelo.cursor, numeros: modelo.enEspera.map(t => t.prioridad) };
		} });
	}
});

test('radix: los tramos van seguidos del suelo al número mayor y no pasan de su anchura', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(cola, 'radix', { semilla, revisar({ modelo }, contexto) {
			let siguiente = modelo.suelo;
			modelo.tramos.forEach((t, i) => {
				if (t) {
					assert.equal(t.de, siguiente, `${contexto}: tramo ${i}`);
					assert.ok(t.a >= t.de && t.a - t.de + 1 <= 2 ** Math.max(0, i - 1), `${contexto}: anchura del tramo ${i}`);
					siguiente = t.a + 1;
				}
				modelo.cubetas[i].forEach(tarea => assert.ok(t && tarea.prioridad >= t.de && tarea.prioridad <= t.a, `${contexto}: ${tarea.v} no está en su tramo`));
			});
			assert.equal(siguiente, modelo.mayor + 1, contexto);
		} });
	}
});

test('radix: los tramos de siempre, y recortados cuando no hay tantos números', () => {
	assert.deepEqual(repartirTramo(6, 0, 31).map(t => [t.de, t.a]), [[0, 0], [1, 1], [2, 3], [4, 7], [8, 15], [16, 31]]);
	assert.deepEqual(repartirTramo(4, 13, 15), [{ de: 13, a: 13 }, { de: 14, a: 14 }, { de: 15, a: 15 }, null]);
});

test('radix: un reparto usa solo las cubetas anteriores y deja las siguientes como estaban', () => {
	const sesion = new Sesion(cola, { variante: 'radix' });
	const tramos = () => sesion.modelo.tramos.map(t => (t ? [t.de, t.a] : null));
	const dentro = () => sesion.modelo.cubetas.map(c => c.map(t => t.prioridad));
	[14, 9, 20, 11, 12].forEach(valor => sesion.ejecutar('insertar', { valor }));
	sesion.ejecutar('extraer');
	assert.deepEqual(tramos(), [[9, 9], [10, 10], [11, 12], [13, 15], null, [16, 31]]);
	assert.deepEqual(dentro(), [[], [], [11, 12], [14], [], [20]]);
	sesion.ejecutar('extraer');
	assert.deepEqual(tramos(), [[11, 11], [12, 12], null, [13, 15], null, [16, 31]]);
	assert.deepEqual(dentro(), [[], [12], [], [14], [], [20]]);
});

test('radix: cada tarea se mueve como mucho una vez por cubeta, contando su entrada', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const sesion = new Sesion(cola, { variante: 'radix', parametros: { mayor: 63 } });
		const numeros = Array.from({ length: MAXIMO }, (_, i) => (semilla * 37 + i * i * 13 + i * 5) % 64);
		let movimientos = 0;
		const salen = [];
		for (const valor of numeros) {
			sesion.ejecutar('insertar', { valor });
			movimientos += sesion.modelo.cuenta.movimientos;
		}
		for (let i = 0; i < MAXIMO; i++) {
			sesion.ejecutar('extraer');
			movimientos += sesion.modelo.cuenta.movimientos || 0;
			salen.push(Number(sesion.traza.at(-1).datos.suya.texto));
		}
		assert.deepEqual(salen, enOrden(numeros));
		assert.ok(movimientos <= MAXIMO * sesion.modelo.cubetas.length, `semilla ${semilla}: ${movimientos} movimientos`);
	}
});

test('lo que no se puede meter no cambia nada', () => {
	const casos = [['cubetas', [3, 5], 8, 'cubetas.sinCubeta'], ['radix', [3, 5], 2, 'radix.baja'], ['radix', [3, 5], 32, 'radix.grande']];
	for (const [variante, numeros, malo, clave] of casos) {
		const sesion = new Sesion(cola, { variante });
		numeros.forEach(valor => sesion.ejecutar('insertar', { valor }));
		sesion.ejecutar('extraer');
		const antes = sesion.modelo.describir();
		sesion.ejecutar('insertar', { valor: malo });
		assert.deepEqual(clavesDe(sesion), [clave]);
		assert.equal(sesion.modelo.describir(), antes);
	}
});

test('cada pregunta da por buena la respuesta cierta', () => {
	const n = dato => Number(dato.texto);
	const ciertas = {
		'cubetas.cursor.retrocede': d => (n(d.suya) < n(d.antes) ? `Retrocede hasta la cubeta de ${d.valor.texto}` : 'mal'),
		'cubetas.cursor.quieto': d => (n(d.suya) >= n(d.antes) ? 'Se queda donde está' : 'mal'),
		'cubetas.sale': d => d.valor.texto,
		'radix.entra': d => `En la ${d.cubeta.texto}`,
		'radix.reparte': d => `En la ${d.cubeta.texto}`,
		'radix.menor': d => `Solo en la ${d.cubeta.texto}`
	};
	const hechas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const variante of VARIANTES) {
			alAzar(cola, variante, { semilla, revisar(sesion, contexto) {
				for (const { clave, datos, respuesta: r } of sesion.traza.filter(c => c.respuesta !== undefined)) {
					const [opciones, correcta] = typeof r === 'object' ? [r.opciones, r.correcta] : [cola.textos[clave].pregunta.opciones, r];
					assert.equal(rellenar(opciones[correcta], datos), ciertas[clave](datos), `${contexto}, ${clave}`);
					hechas.add(clave);
				}
			} });
		}
	}
	assert.deepEqual([...hechas].sort(), Object.keys(ciertas).sort());
});
