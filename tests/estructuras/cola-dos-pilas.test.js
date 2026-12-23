import test from 'node:test';
import assert from 'node:assert/strict';
import estructura from '../../sitio/app/estructuras/colas/cola-dos-pilas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;
const CABEN = 7;

/** Hace una serie de operaciones y devuelve la sesión. Cada una es [nombre, valor]. */
function hacer(variante, acciones) {
	const sesion = new Sesion(estructura, { variante });
	acciones.forEach(([nombre, valor]) => sesion.ejecutar(nombre, valor === undefined ? {} : { valor }));
	return sesion;
}

const repetir = (n, accion) => Array.from({ length: n }, (_, i) => accion(i));
const claves = sesion => sesion.traza.map(c => c.clave);

/** El valor que la operación dice que ha salido o que ha mirado, o undefined. */
const anunciado = sesion => sesion.traza.find(c => /sale|\.mirar(\.unico)?$/.test(c.clave))?.datos.valor.texto;

for (const variante of ['cola', 'vuelta']) {
	test(`${variante}: se comporta como una cola`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const referencia = [];
			alAzar(estructura, variante, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
				let sale;
				if (nombre === 'encolar' && referencia.length < CABEN) { referencia.push(args.valor); }
				if (nombre === 'desencolar') { sale = referencia.shift(); }
				if (nombre === 'mirar') { [sale] = referencia; }
				if (nombre === 'vaciar') { referencia.length = 0; }
				assert.equal(anunciado(sesion), sale === undefined ? undefined : String(sale), contexto);
				assert.deepEqual(sesion.modelo.valores, referencia, contexto);
			} });
		}
	});
}

test('pila: se comporta como una pila', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const referencia = [];
		alAzar(estructura, 'pila', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			let sale;
			if (nombre === 'apilar' && referencia.length < CABEN) { referencia.push(args.valor); }
			if (nombre === 'desapilar') { sale = referencia.pop(); }
			if (nombre === 'mirar') { sale = referencia.at(-1); }
			if (nombre === 'vaciar') { referencia.length = 0; }
			assert.equal(anunciado(sesion), sale === undefined ? undefined : String(sale), contexto);
			assert.deepEqual(sesion.modelo.valores, referencia, contexto);
		} });
	}
});

test('cola: solo hay trasvase con la salida vacía, y se pasan todos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let antes = { entrada: 0, salida: 0 };
		alAzar(estructura, 'cola', { semilla, operaciones: 80, revisar(sesion, contexto, nombre) {
			const pasados = claves(sesion).filter(c => /^trasvase\.(?!inicio)/.test(c)).length;
			const toca = (nombre === 'desencolar' || nombre === 'mirar') && antes.salida === 0;
			assert.equal(pasados, toca ? antes.entrada : 0, contexto);
			antes = { entrada: sesion.modelo.entrada.length, salida: sesion.modelo.salida.length };
		} });
	}
});

test('cola: cada dato sale con cuatro movimientos justos y la media no pasa de tres', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(estructura, 'cola', { semilla, operaciones: 80, revisar(s, contexto) {
			const sale = s.traza.find(c => c.clave.startsWith('cola.sale'));
			if (sale) {
				const dato = [...sale.figura.piezas.values()].find(p => p.tipo === 'valor' && p.estado === 'borrar');
				assert.equal(dato.insignia, '4', contexto);
			}
			assert.ok(s.modelo.total <= 3 * s.modelo.hechas, contexto);
		} });
	}
});

test('ida y vuelta: al terminar no queda nada en la salida', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(estructura, 'vuelta', { semilla, operaciones: 80, revisar({ modelo: m }, contexto) {
			assert.equal(m.salida.length, 0, contexto);
		} });
	}
});

test('la descripción dice dónde está cada dato, también a mitad de una operación', () => {
	const cola = hacer('cola', [['encolar', 1], ['encolar', 2], ['desencolar']]);
	assert.match(cola.traza[1].descripcion, /en la entrada: 1; en la salida: 2\.$/);
	const pila = hacer('pila', [['apilar', 1], ['apilar', 2], ['apilar', 3], ['desapilar']]);
	assert.match(pila.traza[1].descripcion, /en la cola A: 2, 3; en la B: 1\.$/);
	assert.match(pila.traza[3].descripcion, /en la cola A: nadie; en la B: 1, 2\.$/);
});

test('el gasto de cada operación es el que dice la teoría', () => {
	const gasto = (variante, acciones) => hacer(variante, acciones).modelo.gasto;
	for (let n = 1; n <= CABEN; n++) {
		const encolados = repetir(n, i => ['encolar', i]);
		const apilados = repetir(n, i => ['apilar', i]);
		assert.equal(gasto('cola', encolados), 1);
		assert.equal(gasto('cola', [...encolados, ['desencolar']]), 2 * n + 1, `cola con ${n}`);
		assert.equal(gasto('vuelta', [...encolados, ['desencolar']]), 4 * n - 1, `ida y vuelta con ${n}`);
		assert.equal(gasto('vuelta', [...encolados, ['mirar']]), 4 * n, `mirar en ida y vuelta con ${n}`);
		assert.equal(gasto('pila', apilados), 1);
		assert.equal(gasto('pila', [...apilados, ['desapilar']]), 2 * (n - 1) + 1, `pila con ${n}`);
		assert.equal(gasto('pila', [...apilados, ['mirar']]), n === 1 ? 0 : 2 * n, `mirar en la pila con ${n}`);
	}
});

test('meter y sacar siete datos: cuatro movimientos por dato, o muchos más', () => {
	const total = (variante, meter, sacar) => hacer(variante, [...repetir(CABEN, i => [meter, i]), ...repetir(CABEN, () => [sacar])]).modelo.total;
	assert.equal(total('cola', 'encolar', 'desencolar'), 4 * CABEN);
	// 7 + suma de 4k − 1, y 7 + suma de 2(k − 1) + 1, con k de 1 a 7.
	assert.equal(total('vuelta', 'encolar', 'desencolar'), 112);
	assert.equal(total('pila', 'apilar', 'desapilar'), 56);
});

test('los movimientos de los datos suman el total', () => {
	for (const variante of Object.keys(estructura.variantes)) {
		const meter = variante === 'pila' ? 'apilar' : 'encolar';
		const { modelo } = hacer(variante, [...repetir(5, i => [meter, i]), ['mirar'], ['mirar']]);
		assert.equal(modelo.enOrden.reduce((s, d) => s + d.movimientos, 0), modelo.total, variante);
	}
});

test('pila: entre dos operaciones una de las colas está vacía, y es la que no está en uso', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(estructura, 'pila', { semilla, operaciones: 80, revisar({ modelo: m }, contexto) {
			assert.equal(m.colas[m.auxiliar].length, 0, contexto);
			assert.equal(m.salidos, 0, contexto);
		} });
	}
});

test('la cola no está vacía mientras quede alguien en cualquiera de las dos pilas', () => {
	const soloEnSalida = hacer('cola', [['encolar', 1], ['encolar', 2], ['desencolar'], ['desencolar']]);
	assert.deepEqual(claves(soloEnSalida), ['cola.sale.directa']);
	soloEnSalida.ejecutar('desencolar');
	assert.deepEqual(claves(soloEnSalida), ['cola.vacia']);
	assert.deepEqual(claves(hacer('cola', [['encolar', 1], ['desencolar']])), ['trasvase.inicio.unico', 'trasvase.unico', 'cola.sale']);
});

test('los retos se pueden comprobar también con todo recién vaciado', () => {
	for (const [variante, { retos }] of Object.entries(estructura.variantes)) {
		const sacar = variante === 'pila' ? 'desapilar' : 'desencolar';
		const { modelo } = hacer(variante, [['vaciar'], [sacar]]);
		assert.equal(modelo.gasto, 0, variante);
		for (const reto of retos) {
			assert.ok(!reto.logrado({ modelo, operaciones: ['vaciar', sacar], claves: [], pasos: [] }), reto.titulo);
		}
	}
});

test('pila: mirar al único dato no lo cambia de cola', () => {
	const sesion = hacer('pila', [['apilar', 4], ['mirar']]);
	assert.deepEqual(claves(sesion), ['pila.mirar.unico']);
	assert.equal(sesion.modelo.enUso, 'A');
});
