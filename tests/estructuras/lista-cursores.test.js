import test from 'node:test';
import assert from 'node:assert/strict';
import cursores from '../../sitio/app/estructuras/listas/lista-cursores/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(cursores, { variante: 'libres', parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave) };
}

/** Lee una cadena sin usar nada del modelo: solo los números escritos en las casillas. */
function leer({ casillas }, desde) {
	const camino = [];
	for (let k = desde; k !== -1; k = casillas[k].sig) {
		assert.ok(Number.isInteger(k) && k >= 0 && k < casillas.length, `${k} no es una casilla`);
		assert.ok(!camino.includes(k), `la cadena da vueltas por la casilla ${k}`);
		camino.push(k);
	}
	return camino;
}

/**
 * Referencia independiente: la lista es un arreglo de parejas [valor, casilla] y
 * las casillas libres son una pila cuya cima es el primer elemento.
 */
function aplicar(lista, pila, nombre, { valor, de }) {
	const meter = donde => {
		if (pila.length > 0) {
			lista.splice(donde, 0, [valor, pila.shift()]);
		}
	};
	const puesto = v => lista.findIndex(([x]) => x === v);
	switch (nombre) {
		case 'insertarInicio': return meter(0);
		case 'insertarFinal': return meter(lista.length);
		case 'insertarDetras': return puesto(de) >= 0 && meter(puesto(de) + 1);
		case 'eliminar':
		case 'eliminarSinDevolver': return puesto(valor) >= 0 && pila.unshift(lista.splice(puesto(valor), 1)[0][1]);
		case 'vaciar': return pila.unshift(...lista.splice(0).map(([, casilla]) => casilla));
	}
}

test('la lista y las libres hacen lo mismo que un arreglo y una pila', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let lista = null;
		let pila = null;
		alAzar(cursores, 'libres', { semilla, operaciones: 60, revisar({ modelo: m }, contexto, nombre, args) {
			lista ??= [];
			pila ??= m.casillas.map((_, i) => i);
			aplicar(lista, pila, nombre, args);
			assert.deepEqual(leer(m, m.cabeza).map(k => [m.casillas[k].v, k]), lista, contexto);
			assert.deepEqual(leer(m, m.libre), pila, contexto);
			assert.equal(lista.length + pila.length, m.casillas.length, contexto);
			assert.ok(pila.every(k => m.casillas[k].v === null), `${contexto}: una casilla libre guarda un dato`);
			assert.deepEqual([m.actual, m.anterior, m.enMano], [null, null, null], contexto);
		} });
	}
});

test('al empezar, todas las casillas están encadenadas entre las libres', () => {
	for (const capacidad of [4, 6, 8]) {
		const { m } = hacer([], { capacidad });
		assert.deepEqual(leer(m, m.libre), Array.from({ length: capacidad }, (_, i) => i));
		assert.equal(m.cabeza, -1);
	}
});

test('la última casilla devuelta es la primera que se vuelve a usar', () => {
	const { m } = hacer([...alFinal(1, 2, 3, 4), ['eliminar', { valor: 2 }], ['eliminar', { valor: 4 }], ...alFinal(5, 6, 7)]);
	const casillaDe = v => m.casillas.findIndex(c => c.v === v);
	assert.deepEqual([5, 6, 7].map(casillaDe), [3, 1, 4]);
});

test('caben tantos datos como casillas, y ni uno más', () => {
	const { sesion, m, claves } = hacer(alFinal(1, 2, 3, 4, 5), { capacidad: 4 });
	assert.deepEqual(claves, ['lleno']);
	assert.deepEqual(leer(m, m.cabeza).map(k => m.casillas[k].v), [1, 2, 3, 4]);
	assert.equal(m.libre, -1);
	sesion.ejecutar('insertarDetras', { valor: 9, de: 2 });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['lleno'], 'ni siquiera se molesta en buscar');
	sesion.ejecutar('eliminar', { valor: 2 });
	sesion.ejecutar('insertarInicio', { valor: 9 });
	assert.equal(m.casillas[1].v, 9, 'la única libre era la que se acaba de devolver');
});

test('insertar no mueve ningún dato de su casilla', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		let antes = [];
		alAzar(cursores, 'libres', { semilla, operaciones: 40, revisar({ modelo: m }, contexto, nombre) {
			const ahora = m.casillas.map(c => c.v);
			if (nombre.startsWith('insertar')) {
				const cambios = ahora.filter((v, i) => v !== (antes[i] ?? null)).length;
				assert.ok(cambios <= 1, `${contexto}: han cambiado ${cambios} casillas`);
			}
			antes = ahora;
		} });
	}
});

test('la casilla perdida se ve fuera de las dos listas, y luego vuelve', () => {
	const { sesion, m } = hacer([...alFinal(6, 14, 22), ['eliminarSinDevolver', { valor: 14 }]]);
	const perdida = sesion.traza.find(c => c.clave === 'mal.perdida');
	assert.deepEqual(perdida.reglas[0], { cumple: false, culpables: ['c1'] });
	assert.equal(m.libre, 1);
	assert.ok(sesion.traza.at(-1).reglas.every(r => r.cumple));
});

test('vaciar une las dos cadenas sin tocar las casillas una a una', () => {
	const { sesion, m } = hacer([['insertarInicio', { valor: 3 }], ['insertarInicio', { valor: 2 }], ['insertarInicio', { valor: 1 }], ['vaciar']]);
	assert.deepEqual(leer(m, m.libre), [2, 1, 0, 3, 4, 5]);
	assert.equal(m.cabeza, -1);
	assert.equal(sesion.traza.at(-1).cuenta.enlaces, 3);
	assert.equal(sesion.traza.at(-1).cuenta.saltos, 2, 'hay que llegar al último');
});

test('vaciar una lista llena no obliga a buscar el último', () => {
	const { m, claves } = hacer([...alFinal(1, 2, 3, 4), ['vaciar']], { capacidad: 4 });
	assert.deepEqual(claves, ['vaciar.libre', 'vaciar.fin']);
	assert.deepEqual(leer(m, m.libre), [0, 1, 2, 3]);
});

test('no se pregunta cuando dos respuestas se leerían igual', () => {
	const pregunta = (acciones, clave) => {
		const paso = hacer(acciones).sesion.traza.find(c => c.clave === clave);
		assert.ok(paso, `falta el paso ${clave}`);
		return paso.respuesta !== undefined;
	};
	const quitar = valor => ['eliminar', { valor }];
	const detras = (de, valor) => ['insertarDetras', { valor, de }];
	assert.equal(pregunta([...alFinal(5, 7, 9), quitar(7)], 'eliminar.enMedio'), true);
	assert.equal(pregunta([...alFinal(5, 7, 5), quitar(7)], 'eliminar.enMedio'), false, 'los dos vecinos son iguales');
	assert.equal(pregunta([...alFinal(5, 7, 7), quitar(7)], 'eliminar.enMedio'), false, 'el de detrás es igual');
	assert.equal(pregunta([...alFinal(5, 7), detras(5, 9)], 'insertar.enMedio'), true);
	assert.equal(pregunta([...alFinal(5, 7), detras(5, 2)], 'insertar.enMedio'), false, 'el dato es el número de su casilla');
	assert.equal(pregunta([...alFinal(5, 7), detras(5, 1)], 'insertar.enMedio'), false, 'el dato es el número de la siguiente');
	assert.equal(pregunta([...alFinal(5, 7), detras(5, 5)], 'insertar.enMedio'), false, 'el dato repite al de delante');
});

test('las flechas dibujadas son los números que hay escritos', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(cursores, 'libres', { semilla, operaciones: 30, revisar(sesion, contexto) {
			for (const { figura, clave } of sesion.traza) {
				const piezas = [...figura.piezas.values()];
				const escrito = new Map(piezas.filter(p => p.tipo === 'casilla' && p.id.endsWith('.sig')).map(p => [p.id, p.texto]));
				for (const vista of ['tabla/salto:', 'listas/']) {
					const flechas = piezas.filter(p => p.tipo === 'arista' && p.clave.startsWith(vista) && p.id.endsWith('.sig'));
					const dibujado = new Map(flechas.map(p => [p.id.replace('salto:', ''), p.a.match(/c(\d+)/)[1]]));
					const esperado = new Map([...escrito].filter(([, n]) => n !== '−1'));
					assert.deepEqual([...dibujado].sort(), [...esperado].sort(), `${contexto}, ${clave}, ${vista}`);
				}
			}
		} });
	}
});
