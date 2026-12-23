import test from 'node:test';
import assert from 'node:assert/strict';
import trieRapido from '../../sitio/app/estructuras/rangos/trie-rapido/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: un conjunto de números y sus cifras, calculadas sin el modelo ------

const TODOS = Array.from({ length: 16 }, (_, n) => n);
const enOrden = conjunto => [...conjunto].sort((a, b) => a - b);
const cifras = n => [8, 4, 2, 1].map(peso => Math.floor(n / peso) % 2).join('');
const principios = n => [0, 1, 2, 3, 4].map(largo => cifras(n).slice(0, largo));

function hacer(...acciones) {
	const sesion = new Sesion(trieRapido, { variante: 'xfast' });
	for (const [nombre, valor] of acciones) {
		sesion.ejecutar(nombre, valor === undefined ? {} : { valor });
	}
	return { sesion, claves: sesion.traza.map(p => p.clave), ultimo: sesion.traza.at(-1) };
}
const insertar = (...valores) => valores.map(v => ['insertar', v]);

/** Compara tablas, lista, hijos y atajos con lo que sale de mirar todos los números. */
function comprobarTodo({ modelo }, conjunto, contexto) {
	const numeros = enOrden(conjunto);
	modelo.tablas.forEach((tabla, nivel) => {
		const esperados = nivel === 0 ? [''] : [...new Set(numeros.map(n => cifras(n).slice(0, nivel)))];
		assert.deepEqual(Object.keys(tabla).sort(), esperados.sort(), `${contexto}: tabla del nivel ${nivel}`);
	});
	const hojas = modelo.tablas[4];
	numeros.forEach((n, i) => {
		const hoja = hojas[cifras(n)];
		assert.equal(hoja.v, n, contexto);
		assert.equal(hoja.ant?.v ?? null, numeros[i - 1] ?? null, `${contexto}: el de delante de ${n}`);
		assert.equal(hoja.sig?.v ?? null, numeros[i + 1] ?? null, `${contexto}: el de detrás de ${n}`);
	});
	for (const nodo of modelo.tablas.slice(0, 4).flatMap(Object.values)) {
		const debajo = numeros.filter(n => cifras(n).startsWith(nodo.prefijo));
		const [cero, uno] = ['0', '1'].map(c => debajo.filter(n => cifras(n).startsWith(nodo.prefijo + c)));
		assert.deepEqual(nodo.hijos.map(h => h?.prefijo ?? null), [cero, uno].map((lado, c) => (lado.length ? nodo.prefijo + c : null)), `${contexto}: hijos de «${nodo.prefijo}»`);
		const vecino = cero.length && uno.length ? null : cero.length ? Math.max(...cero) : uno.length ? Math.min(...uno) : null;
		assert.equal(nodo.atajo?.v ?? null, vecino, `${contexto}: atajo de «${nodo.prefijo}»`);
	}
}

/** Los números y el orden de la lista, leídos solo del dibujo. */
function listaDibujada({ piezas }) {
	const hojas = [...piezas.values()].filter(p => p.tipo === 'nodo' && p.pie !== undefined);
	let hoja = hojas.find(h => !piezas.has(`${h.clave}.ant`));
	const orden = [];
	while (hoja) {
		assert.equal(hoja.pie, cifras(Number(hoja.texto)));
		orden.push(Number(hoja.texto));
		hoja = piezas.get(piezas.get(`${hoja.clave}.sig`)?.a);
	}
	assert.equal(orden.length, hojas.length, 'la lista dibujada no pasa por todos');
	return orden;
}

/** La respuesta a siguiente o anterior según el último paso, o null si dice que no hay. */
function respuesta({ clave, datos }) {
	return clave === 'vacio' || clave.endsWith('Nadie') ? null : Number((datos.r ?? datos.hoja).texto);
}

test('se comporta como un conjunto ordenado y queda como si se construyera de cero', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		const esperado = new Set();
		alAzar(trieRapido, 'xfast', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, { valor }) {
			const ultimo = sesion.traza.at(-1);
			switch (nombre) {
				case 'insertar':
					assert.equal(ultimo.clave === 'insertar.repetido', esperado.has(valor), contexto);
					assert.equal(ultimo.clave === 'lleno', !esperado.has(valor) && esperado.size === 8, contexto);
					if (esperado.size < 8) { esperado.add(valor); }
					break;
				case 'eliminar':
					assert.equal(ultimo.clave === 'eliminar.noEsta', !esperado.has(valor), contexto);
					esperado.delete(valor);
					break;
				case 'vaciar': esperado.clear(); break;
				case 'consultar': assert.equal(ultimo.clave, esperado.has(valor) ? 'consultar.si' : 'consultar.no', contexto); break;
				case 'siguiente': assert.equal(respuesta(ultimo), enOrden(esperado).find(n => n > valor) ?? null, contexto); break;
				case 'anterior': assert.equal(respuesta(ultimo), enOrden(esperado).findLast(n => n < valor) ?? null, contexto); break;
			}
			comprobarTodo(sesion, esperado, contexto);
			assert.deepEqual(listaDibujada(ultimo.figura), enOrden(esperado), contexto);
		} });
	}
});

test('siguiente y anterior aciertan con cualquier conjunto y cualquier número', () => {
	for (let caso = 1; caso <= 60; caso++) {
		const dentro = TODOS.filter(n => (caso * 1093) & (1 << n)).slice(0, 8);
		const { sesion } = hacer(...insertar(...dentro));
		for (const n of TODOS) {
			sesion.ejecutar('siguiente', { valor: n });
			assert.equal(respuesta(sesion.traza.at(-1)), dentro.find(d => d > n) ?? null, `siguiente de ${n} en ${dentro}`);
			sesion.ejecutar('anterior', { valor: n });
			assert.equal(respuesta(sesion.traza.at(-1)), dentro.findLast(d => d < n) ?? null, `anterior de ${n} en ${dentro}`);
		}
	}
});

test('la búsqueda por niveles encuentra el prefijo más largo, con tres preguntas como mucho', () => {
	for (const dentro of [[1, 4, 5, 10, 13], [0], [15], [6, 7, 8, 9], [0, 2, 4, 6, 8, 10, 12, 14]]) {
		const { sesion } = hacer(...insertar(...dentro));
		const guardados = new Set(dentro.flatMap(principios));
		for (const n of TODOS) {
			sesion.ejecutar('siguiente', { valor: n });
			const { traza } = sesion;
			const cierre = traza.filter(p => p.clave.startsWith('buscar.') && p.clave.endsWith('Fin'));
			assert.equal(cierre.length, 1, `${n} en ${dentro}`);
			const mejor = principios(n).filter(p => guardados.has(p)).at(-1);
			assert.equal(cierre[0].datos.mejor?.texto ?? cierre[0].datos.prefijo.texto, mejor ? `«${mejor}»` : 'la raíz', `${n} en ${dentro}`);
			assert.ok(traza.at(-1).cuenta.preguntas <= 3, `${n} en ${dentro}`);
		}
	}
});

test('insertar solo crea los prefijos que faltan', () => {
	const { ultimo, sesion } = hacer(...insertar(1, 9, 12, 13, 2));
	assert.equal(ultimo.cuenta.creados, 1);
	assert.ok(sesion.modelo.tablas[3]['001']);
	assert.ok(!hacer(...insertar(4, 5)).claves.includes('insertar.camino'), 'el 5 comparte con el 4 todo menos la última cifra');
});

test('los atajos de más arriba también se corrigen al insertar y al eliminar', () => {
	const { sesion, claves } = hacer(...insertar(1, 9, 2));
	assert.ok(claves.includes('insertar.atajoMejora'));
	assert.equal(sesion.modelo.tablas[1]['0'].atajo.v, 2);
	sesion.ejecutar('eliminar', { valor: 2 });
	assert.ok(sesion.traza.some(p => p.clave === 'eliminar.atajoCambia'));
	assert.equal(sesion.modelo.tablas[1]['0'].atajo.v, 1);
});

test('eliminar el último deja solo la raíz', () => {
	const { sesion, ultimo } = hacer(...insertar(11), ['eliminar', 11]);
	assert.equal(ultimo.clave, 'eliminar.vacio');
	comprobarTodo(sesion, new Set(), 'vacío');
});

test('el orden de llegada no cambia el resultado', () => {
	const numeros = [0, 3, 5, 6, 9, 10, 12, 15];
	for (const orden of [numeros, numeros.toReversed(), [9, 0, 15, 6, 3, 12, 10, 5]]) {
		const { sesion } = hacer(...insertar(...orden));
		comprobarTodo(sesion, new Set(numeros), orden.join());
		const quedan = new Set(numeros);
		for (const valor of orden) {
			sesion.ejecutar('eliminar', { valor });
			quedan.delete(valor);
			comprobarTodo(sesion, quedan, `sin ${valor}`);
		}
	}
});

test('al acabar la búsqueda, en verde solo están los prefijos que hay en las tablas', () => {
	const { sesion } = hacer(...insertar(1, 9, 12, 13, 2));
	const verdes = sesion.traza
		.filter(p => p.clave.startsWith('insertar.') && p.figura.piezas.has('cifras0'))
		.map(p => [p.clave, [0, 1, 2, 3, 4].filter(n => p.figura.piezas.get(`cifras${n}`).tono === 'c').join('')]);
	assert.deepEqual(verdes[0], ['insertar.entre', '0124'], 'el 2 ya está en la última tabla, pero falta el 001');
	assert.deepEqual(verdes.find(([clave]) => clave === 'insertar.camino'), ['insertar.camino', '01234']);
});
