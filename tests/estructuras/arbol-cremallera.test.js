import test from 'node:test';
import assert from 'node:assert/strict';
import cremallera from '../../sitio/app/estructuras/equilibrados/arbol-cremallera/index.js';
import { MAXIMO, RANGO_MAXIMO } from '../../sitio/app/estructuras/equilibrados/arbol-cremallera/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// Referencia: la forma es única. Arriba va el mayor rango (de los empatados, el
// primero) y a cada lado se repite lo mismo con los que quedan.
function construir(ordenados) {
	if (ordenados.length === 0) {
		return null;
	}
	const i = ordenados.findIndex(n => n.rango === Math.max(...ordenados.map(o => o.rango)));
	return [ordenados[i].v, ordenados[i].rango, construir(ordenados.slice(0, i)), construir(ordenados.slice(i + 1))];
}

const forma = n => (n ? [n.v, n.rango, forma(n.izq), forma(n.der)] : null);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

function sesionCon(pares) {
	const sesion = new Sesion(cremallera);
	pares.forEach(([valor, rango]) => sesion.ejecutar('insertarCon', { valor, rango: String(rango) }));
	return sesion;
}

test('tras cada operación queda el único árbol posible para esos valores y rangos', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = [];
		alAzar(cremallera, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args = {}) {
			const { modelo } = sesion;
			const claves = clavesDe(sesion);
			if (nombre.startsWith('insertar')) {
				assert.equal(claves[0] === 'lleno', esperado.length === MAXIMO, contexto);
				if (claves[0] !== 'lleno') {
					const caras = claves.filter(c => c === 'rango.cara').length;
					const rango = nombre === 'insertar' ? caras : Number(args.rango);
					assert.ok(rango <= RANGO_MAXIMO, contexto);
					// Detrás de sus iguales: el que llega después cuenta como mayor.
					const i = esperado.findIndex(n => n.v > args.valor);
					esperado.splice(i < 0 ? esperado.length : i, 0, { v: args.valor, rango });
				}
			}
			if (nombre === 'eliminar') {
				// De varios iguales se quita el primero que se encuentra bajando: el de más arriba.
				const iguales = esperado.filter(n => n.v === args.valor);
				const quitado = iguales.find(n => n.rango === Math.max(...iguales.map(o => o.rango)));
				esperado = esperado.filter(n => n !== quitado);
			}
			if (nombre === 'vaciar') {
				esperado = [];
			}
			if (nombre === 'buscar' && esperado.length > 0) {
				assert.equal(claves.at(-1), esperado.some(n => n.v === args.valor) ? 'buscar.si' : 'buscar.no', contexto);
			}
			assert.deepEqual(forma(modelo.raiz), construir(esperado), contexto);
			assert.equal(modelo.tamano, esperado.length, contexto);
			revisarPadres(modelo.raiz, null, contexto);
		} });
	}
});

test('en ningún paso se pierde un nodo ni se rompe la regla de los rangos', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		const sesion = new Sesion(cremallera);
		const { fotograma } = sesion;
		sesion.fotograma = (clave, ...resto) => {
			const m = sesion.modelo;
			const vistos = [m.raiz, ...m.sueltas].flatMap(n => m.nodos(n));
			assert.equal(new Set(vistos.map(n => n.id)).size, vistos.length, clave);
			assert.equal(vistos.length, m.tamano, `${clave}: ${m.describir()}`);
			vistos.forEach(n => {
				assert.ok(!n.izq || n.izq.rango < n.rango, clave);
				assert.ok(!n.der || n.der.rango <= n.rango, clave);
				[n.izq, n.der].filter(Boolean).forEach(h => assert.equal(h.padre, n, clave));
			});
			return fotograma.call(sesion, clave, ...resto);
		};
		for (let i = 0; i < 40; i++) {
			const valor = (i * 37 + semilla * 13) % 23;
			sesion.ejecutar(i % 3 === 2 ? 'eliminar' : 'insertar', { valor });
		}
	}
});

test('eliminar deshace exactamente lo que hizo insertar', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const sesion = sesionCon(Array.from({ length: 12 }, (_, i) => [(i * 7 + semilla) % 12 * 2, (i * semilla + (i >> 1)) % 4]));
		const antes = forma(sesion.modelo.raiz);
		sesion.ejecutar('insertarCon', { valor: semilla % 23 | 1, rango: String(semilla % 5) });
		sesion.ejecutar('eliminar', { valor: semilla % 23 | 1 });
		assert.deepEqual(forma(sesion.modelo.raiz), antes, `semilla ${semilla}`);
	}
});

test('el camino se reparte como en el artículo: solo cambian de padre los que están en el lado equivocado', () => {
	const sesion = sesionCon([[60, 3], [20, 1], [50, 1], [30, 0], [40, 0]]);
	sesion.ejecutar('insertarCon', { valor: 35, rango: '2' });
	assert.deepEqual(clavesDe(sesion), ['rango.elegido', 'baja.izq', 'para.rango', 'abre.menores', 'abre.cruza.mayores', 'abre.cruza.menores', 'abre.cruza.mayores', 'abre.fin']);
	assert.equal(sesion.traza.at(-1).cuenta.enlaces, 5);
	assert.deepEqual(forma(sesion.modelo.raiz), [60, 3, [35, 2, [20, 1, null, [30, 0, null, null]], [50, 1, [40, 0, null, null], null]], null]);
});

test('un repetido que llegó antes queda a la izquierda, y no se dice que sea menor', () => {
	const sesion = sesionCon([[9, 1], [5, 0], [5, 2]]);
	assert.deepEqual(clavesDe(sesion), ['rango.elegido', 'para.rango', 'abre.mayores', 'abre.cruza.igual', 'abre.fin']);
	assert.deepEqual(forma(sesion.modelo.raiz), [5, 2, [5, 0, null, null], [9, 1, null, null]]);
	sesion.ejecutar('insertarCon', { valor: 5, rango: '3' });
	assert.deepEqual(clavesDe(sesion), ['rango.elegido', 'para.rango', 'abre.igual', 'abre.cruza.mayores', 'abre.fin']);
});

test('el rango sale de la moneda: cada uno es la mitad de frecuente que el anterior', () => {
	const sesion = new Sesion(cremallera);
	const veces = Array(RANGO_MAXIMO + 1).fill(0);
	for (let i = 0; i < 2000; i++) {
		sesion.ejecutar('insertar', { valor: 1 });
		veces[sesion.modelo.raiz.rango]++;
		sesion.ejecutar('vaciar');
	}
	for (let k = 0; k < 3; k++) {
		assert.ok(Math.abs(veces[k] / 2000 - 0.5 ** (k + 1)) < 0.04, `rango ${k}: ${veces[k]}`);
	}
});
