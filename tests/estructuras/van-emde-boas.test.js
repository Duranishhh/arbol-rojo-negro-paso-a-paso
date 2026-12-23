import test from 'node:test';
import assert from 'node:assert/strict';
import vanEmdeBoas from '../../sitio/app/estructuras/rangos/van-emde-boas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const TODOS = Array.from({ length: 16 }, (_, n) => n);
const enOrden = conjunto => [...conjunto].sort((a, b) => a - b);

function hacer(...acciones) {
	const sesion = new Sesion(vanEmdeBoas, { variante: 'dieciseis' });
	const pasos = [];
	for (const [nombre, valor] of acciones) {
		sesion.ejecutar(nombre, valor === undefined ? {} : { valor });
		pasos.push(...sesion.traza);
	}
	return { sesion, pasos, claves: pasos.map(p => p.clave), ultimas: sesion.traza.map(p => p.clave) };
}
const insertar = (...valores) => valores.map(v => ['insertar', v]);

/** Los números encendidos en la fila de abajo del dibujo. */
const dibujados = ({ piezas }) => TODOS.filter(n => piezas.get(`n${n}`).tono === 'c');

/**
 * Cómo tiene que quedar un bloque de cuatro que guarda esas posiciones, escrito
 * a mano: el mínimo aparte y los demás en sus casillas.
 */
function bloqueEsperado(posiciones) {
	const [minimo = null, ...abajo] = enOrden(posiciones);
	const casillas = [0, 1, 2, 3].map(p => (abajo.includes(p) ? p : null));
	return { minimo, maximo: abajo.at(-1) ?? minimo, casillas, avisos: [abajo.some(p => p < 2), abajo.some(p => p > 1)] };
}
const bloqueLeido = ({ minimo, maximo, parejas, avisos }) => ({ minimo: minimo?.v ?? null, maximo, casillas: parejas.flat().map(d => d?.v ?? null), avisos: [...avisos] });

/** Compara toda la estructura con la que se construiría de cero con esos números. */
function comprobarBloques({ modelo }, conjunto, contexto) {
	const [minimo = null, ...abajo] = enOrden(conjunto);
	assert.equal(modelo.minimo?.v ?? null, minimo, `${contexto}: mínimo`);
	assert.equal(modelo.maximo, abajo.at(-1) ?? minimo, `${contexto}: máximo`);
	modelo.grupos.forEach((grupo, g) => {
		const suyos = abajo.filter(n => n >= 4 * g && n < 4 * g + 4).map(n => n - 4 * g);
		assert.deepEqual(bloqueLeido(grupo), bloqueEsperado(suyos), `${contexto}: grupo ${g}`);
	});
	const conAlguien = new Set(abajo.map(n => Math.floor(n / 4)));
	assert.deepEqual(bloqueLeido(modelo.resumen), bloqueEsperado(conAlguien), `${contexto}: resumen`);
}

const NADIE = new Set(['vacio', 'sig.ninguno', 'ant.ninguno']);

/** La respuesta a siguiente o anterior según el último paso, o null si dice que no hay. */
function respuesta({ clave, datos }) {
	if (NADIE.has(clave)) {
		return null;
	}
	return Number((datos.r ?? (clave === 'ant.despues' ? datos.max : datos.min)).texto);
}

test('se comporta como un conjunto ordenado y queda como si se construyera de cero', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		const esperado = new Set();
		alAzar(vanEmdeBoas, 'dieciseis', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, { valor }) {
			const ultimo = sesion.traza.at(-1);
			switch (nombre) {
				case 'insertar':
					assert.equal(ultimo.clave === 'insertar.repetido', esperado.has(valor), contexto);
					esperado.add(valor);
					break;
				case 'eliminar':
					assert.equal(['vacio', 'eliminar.noEsta'].includes(ultimo.clave), !esperado.has(valor), contexto);
					esperado.delete(valor);
					break;
				case 'vaciar': esperado.clear(); break;
				case 'consultar':
					assert.equal(['esta.extremo', 'esta.dentroExtremo', 'esta.casilla'].includes(ultimo.clave), esperado.has(valor), contexto);
					break;
				case 'siguiente': assert.equal(respuesta(ultimo), enOrden(esperado).find(n => n > valor) ?? null, contexto); break;
				case 'anterior': assert.equal(respuesta(ultimo), enOrden(esperado).findLast(n => n < valor) ?? null, contexto); break;
			}
			comprobarBloques(sesion, esperado, contexto);
			assert.deepEqual(dibujados(ultimo.figura), enOrden(esperado), contexto);
		} });
	}
});

test('siguiente, anterior y consultar aciertan con cualquier conjunto y cualquier número', () => {
	for (let caso = 1; caso <= 60; caso++) {
		// Conjuntos repartidos por todos los posibles, con pocos y con muchos números.
		const dentro = TODOS.filter(n => (caso * 1093) & (1 << n));
		const { sesion } = hacer(...insertar(...dentro));
		for (const n of TODOS) {
			sesion.ejecutar('siguiente', { valor: n });
			assert.equal(respuesta(sesion.traza.at(-1)), dentro.find(d => d > n) ?? null, `siguiente de ${n} en ${dentro}`);
			sesion.ejecutar('anterior', { valor: n });
			assert.equal(respuesta(sesion.traza.at(-1)), dentro.findLast(d => d < n) ?? null, `anterior de ${n} en ${dentro}`);
		}
	}
});

test('el orden en que se insertan los números no cambia los bloques', () => {
	const numeros = [2, 3, 4, 5, 7, 14, 15];
	for (const orden of [numeros, numeros.toReversed(), [7, 2, 15, 4, 3, 14, 5]]) {
		comprobarBloques(hacer(...insertar(...orden)).sesion, new Set(numeros), orden.join());
	}
});

test('nunca hay trabajo de verdad en el grupo y en el resumen a la vez', () => {
	const conTrabajo = claves => ({ grupo: claves.includes('insertar.grupoOcupado'), resumen: claves.includes('insertar.apuntar') });
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(vanEmdeBoas, 'dieciseis', { semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
			const claves = sesion.traza.map(p => p.clave);
			if (nombre === 'insertar') {
				const { grupo, resumen } = conTrabajo(claves);
				assert.ok(!(grupo && resumen), contexto);
			}
			if (nombre === 'eliminar' && claves.includes('eliminar.grupoVacio')) {
				// Si se toca el resumen es que del grupo se quitó el único que tenía.
				assert.equal(claves[claves.indexOf('eliminar.grupoVacio') - 1], 'fuera.unico', contexto);
			}
			if (nombre === 'siguiente' || nombre === 'anterior') {
				const entradas = sesion.traza.filter(p => /^(sig|ant)\.(quedan|noQuedan|grupoVacio)$/.test(p.clave));
				assert.ok(entradas.length <= 1, contexto);
				assert.ok(sesion.traza.at(-1).cuenta.bloques <= 3, `${contexto}: un bloque por nivel`);
			}
		} });
	}
});

test('el mínimo no baja a ningún grupo: con un solo número todos están vacíos', () => {
	const { sesion } = hacer(...insertar(9));
	assert.ok(sesion.modelo.grupos.every(g => g.minimo === null));
	assert.equal(sesion.modelo.resumen.minimo, null);
	assert.equal(sesion.modelo.maximo, 9);
});

test('el anterior puede ser el mínimo, que el resumen no conoce', () => {
	const { ultimas, sesion } = hacer(...insertar(2, 9, 14), ['anterior', 9]);
	assert.equal(ultimas.at(-1), 'ant.soloMinimo');
	assert.equal(respuesta(sesion.traza.at(-1)), 2);
});

test('eliminar el mínimo sube al siguiente y vacía su grupo', () => {
	const { ultimas, sesion } = hacer(...insertar(2, 5, 9, 11, 14), ['eliminar', 2]);
	assert.equal(sesion.modelo.minimo.v, 5);
	assert.equal(sesion.modelo.grupos[1].minimo, null);
	for (const clave of ['eliminar.minimo', 'fuera.unico', 'eliminar.grupoVacio']) {
		assert.ok(ultimas.includes(clave), clave);
	}
	comprobarBloques(sesion, new Set([5, 9, 11, 14]), 'sin el 2');
});

test('eliminar el máximo cuando solo queda el mínimo', () => {
	const { ultimas, sesion } = hacer(...insertar(3, 12), ['eliminar', 12]);
	assert.ok(ultimas.includes('eliminar.maximoMinimo'));
	comprobarBloques(sesion, new Set([3]), 'solo el 3');
});

test('se llena y se vacía entero en cualquier orden', () => {
	for (const orden of [TODOS, TODOS.toReversed(), TODOS.map(n => (n * 7) % 16)]) {
		const { sesion } = hacer(...insertar(...TODOS));
		const quedan = new Set(TODOS);
		for (const valor of orden) {
			sesion.ejecutar('eliminar', { valor });
			quedan.delete(valor);
			comprobarBloques(sesion, quedan, `sin ${valor}`);
		}
	}
});

test('solo se dice que se va el máximo cuando se elimina el máximo', () => {
	// El 7 sube a mínimo y sigue siendo el máximo de todos.
	const dos = hacer(...insertar(2, 7), ['eliminar', 2]);
	assert.ok(!dos.ultimas.some(clave => /maximo/i.test(clave)));
	comprobarBloques(dos.sesion, new Set([7]), 'solo el 7');
	// Dentro del grupo 1, el 7 sube a mínimo y sigue siendo su máximo.
	const grupo = hacer(...insertar(2, 5, 7, 12), ['eliminar', 5]);
	assert.ok(grupo.ultimas.includes('fuera.minimo'));
	assert.ok(!grupo.ultimas.some(clave => /maximo/i.test(clave)));
	comprobarBloques(grupo.sesion, new Set([2, 7, 12]), 'sin el 5');
});

test('un número repetido no cambia nada, esté donde esté', () => {
	const numeros = [2, 4, 5, 7, 8, 11, 14];
	for (const n of numeros) {
		const { sesion, ultimas } = hacer(...insertar(...numeros, n));
		assert.equal(ultimas.at(-1), 'insertar.repetido');
		comprobarBloques(sesion, new Set(numeros), `otra vez ${n}`);
	}
	assert.deepEqual(hacer(...insertar(...numeros, 14)).ultimas, ['insertar.repetido'], 'el máximo se reconoce arriba');
});

test('con un solo número, consultar otro no habla de un intervalo', () => {
	for (const n of [0, 5, 7, 15]) {
		assert.deepEqual(hacer(...insertar(6), ['consultar', n]).ultimas, ['esta.unico']);
	}
});
