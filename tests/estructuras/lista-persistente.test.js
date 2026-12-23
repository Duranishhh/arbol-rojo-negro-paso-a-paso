import test from 'node:test';
import assert from 'node:assert/strict';
import lista from '../../sitio/app/estructuras/sistemas/lista-persistente/index.js';
import { MAXIMO_LARGO, MAXIMO_VERSIONES } from '../../sitio/app/estructuras/sistemas/lista-persistente/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

/** La misma idea sin compartir nada: cada versión, su arreglo completo. */
class Referencia {
	constructor() {
		this.empezar([]);
	}

	empezar(valores) {
		this.versiones = new Map([['v0', valores]]);
		this.elegida = 'v0';
		this.siguiente = 1;
	}

	get actual() {
		return this.versiones.get(this.elegida);
	}

	/** Devuelve si se ha podido crear. */
	crear(valores) {
		if (this.versiones.size >= MAXIMO_VERSIONES || valores.length > MAXIMO_LARGO) {
			return false;
		}
		this.elegida = `v${this.siguiente++}`;
		this.versiones.set(this.elegida, valores);
		return true;
	}

	/** Hace la operación y devuelve cuántos nodos tendría que crear (0 si no crea versión). */
	hacer(nombre, { valor, posicion, version, valores }) {
		const antes = this.actual;
		const costes = {
			anadir: () => this.crear([valor, ...antes]) && 1,
			anadirFinal: () => this.crear([...antes, valor]) && antes.length + 1,
			quitar: () => { antes.length && this.crear(antes.slice(1)); },
			cambiar: () => antes.length && this.crear(antes.with(posicion, valor)) && posicion + 1,
			unir: () => {
				const otra = this.versiones.get(version);
				return this.crear([...antes, ...otra]) && otra.length && antes.length;
			},
			elegir: () => { this.elegida = version; },
			olvidar: () => {
				if (this.versiones.size > 1) {
					this.versiones.delete(version);
					this.elegida = this.versiones.has(this.elegida) ? this.elegida : [...this.versiones.keys()].at(-1);
				}
			},
			empezar: () => {
				this.empezar(valores);
				return valores.length;
			}
		};
		return costes[nombre]() || 0;
	}
}

function leer(version) {
	const valores = [];
	for (let n = version.primero; n; n = n.sig) {
		valores.push(n.v);
	}
	return valores;
}

test('cada versión se lee como si tuviera su propia copia', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		const esperado = new Referencia();
		alAzar(lista, 'clasica', {
			semilla, operaciones: 60, revisar({ modelo }, contexto, nombre, args) {
				esperado.hacer(nombre, args);
				assert.deepEqual(modelo.versiones.map(v => [v.id, leer(v)]), [...esperado.versiones], contexto);
				assert.equal(modelo.elegida, esperado.elegida, contexto);
			}
		});
	}
});

test('solo se crean los nodos imprescindibles', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const esperado = new Referencia();
		alAzar(lista, 'clasica', {
			semilla, revisar(sesion, contexto, nombre, args) {
				const nuevos = esperado.hacer(nombre, args);
				const { cuenta } = sesion.traza.at(-1);
				assert.equal(cuenta.nuevos || 0, nuevos, contexto);
				if (nuevos > 0 && nombre !== 'empezar') {
					assert.equal(cuenta.compartidos, esperado.actual.length - nuevos, contexto);
				}
			}
		});
	}
});

test('un nodo no cambia nunca, y en memoria solo quedan los que usa alguien', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const comoNacio = new Map();
		alAzar(lista, 'clasica', {
			semilla, operaciones: 60, revisar({ modelo }, contexto) {
				for (const n of modelo.memoria) {
					const ahora = `${n.v} → ${n.sig?.id}`;
					assert.equal(comoNacio.get(n.id) ?? ahora, ahora, `${contexto}: ha cambiado ${n.id}`);
					comoNacio.set(n.id, ahora);
				}
				const usados = new Set();
				modelo.versiones.forEach(({ primero }) => {
					for (let n = primero; n; n = n.sig) { usados.add(n.id); }
				});
				assert.deepEqual(modelo.memoria.map(n => n.id).sort(), [...usados].sort(), contexto);
			}
		});
	}
});

test('dos versiones que salen de la misma comparten sus nodos, no unos iguales', () => {
	const sesion = new Sesion(lista);
	sesion.ejecutarVarias([['empezar', { valores: [3, 2, 1] }], ['anadir', { valor: 4 }], ['elegir', { version: 'v0' }], ['anadir', { valor: 9 }]]);
	const [v0, v1, v2] = sesion.modelo.versiones;
	assert.equal(v1.primero.sig, v0.primero);
	assert.equal(v2.primero.sig, v0.primero);
	assert.equal(sesion.modelo.memoria.length, 5);
});

test('al unir, la lista de detrás es exactamente la misma', () => {
	const sesion = new Sesion(lista);
	sesion.ejecutarVarias([['empezar', { valores: [5, 3] }], ['anadir', { valor: 8 }], ['unir', { version: 'v0' }]]);
	const [v0, v1, v2] = sesion.modelo.versiones;
	assert.deepEqual(leer(v2), [8, 5, 3, 5, 3]);
	assert.deepEqual(leer(v1), [8, 5, 3]);
	assert.equal(v2.primero.sig.sig.sig, v0.primero);
});

test('al olvidar la versión de la que se partía, el cambio se ve cuando se cuenta', () => {
	const sesion = new Sesion(lista);
	sesion.ejecutarVarias([['empezar', { valores: [3, 2] }], ['anadir', { valor: 8 }], ['olvidar', { version: 'v1' }]]);
	const { modelo } = sesion;
	assert.equal(modelo.elegida, 'v0');
	assert.deepEqual(modelo.versiones.map(leer), [[3, 2]]);
	assert.equal(modelo.memoria.length, 2);
	assert.deepEqual(sesion.trazaDe(2).map(paso => paso.clave), ['olvidar.suelta', 'olvidar.libera', 'olvidar.elige']);
});

test('unir una lista consigo misma la repite sin formar un círculo', () => {
	const sesion = new Sesion(lista);
	sesion.ejecutarVarias([['empezar', { valores: [5, 3] }], ['unir', { version: 'v0' }]]);
	const [v0, v1] = sesion.modelo.versiones;
	assert.deepEqual(leer(v1), [5, 3, 5, 3]);
	assert.deepEqual(leer(v0), [5, 3]);
	assert.equal(v1.primero.sig.sig, v0.primero);
});
