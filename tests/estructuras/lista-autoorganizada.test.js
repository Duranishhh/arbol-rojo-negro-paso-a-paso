import test from 'node:test';
import assert from 'node:assert/strict';
import organizada from '../../sitio/app/estructuras/listas/lista-autoorganizada/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const MAXIMO = 7;
const VARIANTES = ['frente', 'trasponer', 'frecuencia'];

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const buscar = (...valores) => valores.map(valor => ['buscar', { valor }]);
const valores = m => m.nodos.map(n => n.v);

function hacer(variante, acciones) {
	const sesion = new Sesion(organizada, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave) };
}

// ---- Referencia: arreglos en vez de enlaces -------------------------------------------

/** Qué hace cada regla con un arreglo de { v, veces } al encontrar el de la posición i. */
const REGLAS = {
	frente(a, i) {
		a.unshift(...a.splice(i, 1));
	},
	trasponer(a, i) {
		if (i > 0) {
			[a[i - 1], a[i]] = [a[i], a[i - 1]];
		}
	},
	frecuencia(a, i) {
		a[i].veces++;
		for (; i > 0 && a[i - 1].veces < a[i].veces; i--) {
			[a[i - 1], a[i]] = [a[i], a[i - 1]];
		}
	}
};

class Referencia {
	constructor(variante) {
		this.regla = REGLAS[variante];
		this.vaciar();
	}

	vaciar() {
		Object.assign(this, { orden: [], llegada: [], total: 0, quieta: 0 });
	}

	insertar({ valor }) {
		if (this.orden.length < MAXIMO && !this.llegada.includes(valor)) {
			this.orden.push({ v: valor, veces: 0 });
			this.llegada.push(valor);
		}
	}

	buscar({ valor }) {
		const i = this.orden.findIndex(x => x.v === valor);
		this.total += i < 0 ? this.orden.length : i + 1;
		this.quieta += i < 0 ? this.orden.length : this.llegada.indexOf(valor) + 1;
		if (i >= 0) {
			this.regla(this.orden, i);
		}
	}

	buscarVarios({ valores: serie }) {
		serie.forEach(valor => this.buscar({ valor }));
	}

	eliminar({ valor }) {
		this.orden = this.orden.filter(x => x.v !== valor);
		this.llegada = this.llegada.filter(v => v !== valor);
	}
}

for (const variante of VARIANTES) {
	test(`${variante}: mismo orden y mismos costes que con un arreglo`, () => {
		for (let semilla = 1; semilla <= 25; semilla++) {
			const esperado = new Referencia(variante);
			alAzar(organizada, variante, { semilla, operaciones: 60, revisar({ modelo: m }, contexto, nombre, args) {
				esperado[nombre](args);
				assert.deepEqual(valores(m), esperado.orden.map(x => x.v), contexto);
				assert.equal(m.tamano, esperado.orden.length, contexto);
				assert.deepEqual([m.total, m.totalQuieta], [esperado.total, esperado.quieta], contexto);
				if (variante === 'frecuencia') {
					assert.deepEqual(m.nodos.map(n => n.veces), esperado.orden.map(x => x.veces), contexto);
				}
				assert.deepEqual([m.actual, m.anterior, m.previo, m.suelto], [null, null, null, null], contexto);
			} });
		}
	});

	test(`${variante}: ningún nodo se pierde ni a mitad de camino`, () => {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(organizada, variante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
				if (!nombre.startsWith('buscar')) {
					return;
				}
				sesion.traza.forEach(({ figura, clave }) => {
					const fichas = [...figura.piezas.values()].filter(p => p.tipo === 'ficha');
					assert.equal(fichas.length, sesion.modelo.tamano, `${contexto}, ${clave}`);
				});
			} });
		}
	});

	test(`${variante}: buscar varios es lo mismo que buscarlos uno a uno`, () => {
		const azar = crearAzar(11);
		for (let vez = 0; vez < 20; vez++) {
			const serie = Array.from({ length: 10 }, () => azar.entre(1, 6));
			const junto = hacer(variante, [...insertar(1, 2, 3, 4, 5), ['buscarVarios', { valores: serie }]]).m;
			const suelto = hacer(variante, [...insertar(1, 2, 3, 4, 5), ...buscar(...serie)]).m;
			assert.deepEqual(valores(junto), valores(suelto));
			assert.deepEqual([junto.total, junto.totalQuieta], [suelto.total, suelto.totalQuieta]);
		}
	});

	test(`${variante}: el coste es la posición, contando desde 1`, () => {
		for (const [i, valor] of [10, 20, 30, 40].entries()) {
			const { sesion, m } = hacer(variante, [...insertar(10, 20, 30, 40), ...buscar(valor)]);
			assert.equal(sesion.traza.at(-1).cuenta.comparaciones, i + 1);
			assert.equal(m.busquedas.at(-1).coste, i + 1);
		}
		assert.equal(hacer(variante, [...insertar(10, 20, 30, 40), ...buscar(99)]).m.total, 4, 'si no está, se miran todos');
	});
}

// ---- Lo que promete cada regla ----------------------------------------------------------

test('mover al frente cambia tres enlaces, esté donde esté el encontrado', () => {
	for (const valor of [20, 30, 40, 50]) {
		const { sesion } = hacer('frente', [...insertar(10, 20, 30, 40, 50), ...buscar(valor)]);
		assert.equal(sesion.traza.at(-1).cuenta.enlaces, 3);
	}
	assert.equal(hacer('frente', [...insertar(10, 20), ...buscar(10)]).sesion.traza.at(-1).cuenta.enlaces, undefined);
});

test('mover al frente nunca cuesta más del doble que el mejor orden fijo', () => {
	const permutar = a => (a.length < 2 ? [a] : a.flatMap((x, i) => permutar(a.toSpliced(i, 1)).map(resto => [x, ...resto])));
	const ordenes = permutar([1, 2, 3, 4, 5]);
	const azar = crearAzar(3);
	for (let vez = 0; vez < 25; vez++) {
		const favoritos = [azar.entre(1, 5), azar.entre(1, 5)];
		const serie = Array.from({ length: 12 }, () => (azar.real() < 0.6 ? azar.elegir(favoritos) : azar.entre(1, 5)));
		const { m } = hacer('frente', [...insertar(1, 2, 3, 4, 5), ['buscarVarios', { valores: serie }]]);
		const mejor = Math.min(...ordenes.map(o => serie.reduce((suma, v) => suma + o.indexOf(v) + 1, 0)));
		// El sumando final es lo desordenada que podía estar la lista al empezar.
		assert.ok(m.total <= 2 * mejor + 10, `${serie}: ${m.total} frente a ${mejor}`);
	}
});

test('trasponer mueve un solo puesto y, alternando los dos últimos, no mejora nunca', () => {
	const { m } = hacer('trasponer', [...insertar(10, 20, 30, 40, 50), ['buscarVarios', { valores: [50, 40, 50, 40, 50, 40] }]]);
	assert.deepEqual(m.busquedas.map(b => b.coste), [5, 5, 5, 5, 5, 5]);
	assert.deepEqual(valores(m), [10, 20, 30, 40, 50]);
	const subida = hacer('trasponer', [...insertar(10, 20, 30, 40), ['buscarVarios', { valores: [40, 40, 40, 40] }]]).m;
	assert.deepEqual(subida.busquedas.map(b => b.coste), [4, 3, 2, 1]);
});

test('por frecuencia, igualar no adelanta y los contadores nunca crecen hacia atrás', () => {
	assert.deepEqual(valores(hacer('frecuencia', [...insertar(1, 2), ...buscar(1, 2)]).m), [1, 2]);
	assert.deepEqual(valores(hacer('frecuencia', [...insertar(1, 2), ...buscar(1, 2, 2)]).m), [2, 1]);
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(organizada, 'frecuencia', { semilla, operaciones: 50, revisar({ modelo: m }, contexto) {
			const veces = m.nodos.map(n => n.veces);
			assert.deepEqual(veces, veces.toSorted((x, y) => y - x), contexto);
		} });
	}
});

test('la misma serie de los ejemplos cuesta 20, 34 y 19 comparaciones', () => {
	const serie = [50, 40, 50, 50, 40, 50, 40, 40];
	const totales = VARIANTES.map(v => hacer(v, [...insertar(10, 20, 30, 40, 50), ['buscarVarios', { valores: serie }]]).m);
	assert.deepEqual(totales.map(m => m.total), [20, 34, 19]);
	assert.deepEqual(totales.map(m => m.totalQuieta), [36, 36, 36]);
});
