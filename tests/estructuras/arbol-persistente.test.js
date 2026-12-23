import test from 'node:test';
import assert from 'node:assert/strict';
import arbol from '../../sitio/app/estructuras/sistemas/arbol-persistente/index.js';
import { MAXIMO_NIVELES, MAXIMO_VALORES, MAXIMO_VERSIONES } from '../../sitio/app/estructuras/sistemas/arbol-persistente/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- La referencia: un árbol normal, que se modifica, y una copia entera por versión ----

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const niveles = n => (n ? 1 + Math.max(niveles(n.izq), niveles(n.der)) : 0);
const contar = n => (n ? 1 + contar(n.izq) + contar(n.der) : 0);
const contiene = (n, v) => Boolean(n) && (n.v === v || contiene(v < n.v ? n.izq : n.der, v));

/** Cambia el árbol en su sitio y devuelve la raíz. */
function insertar(n, v) {
	if (!n) {
		return { v, izq: null, der: null };
	}
	if (v !== n.v) {
		const lado = v < n.v ? 'izq' : 'der';
		n[lado] = insertar(n[lado], v);
	}
	return n;
}

function eliminar(n, v) {
	if (!n) {
		return null;
	}
	if (v !== n.v) {
		const lado = v < n.v ? 'izq' : 'der';
		n[lado] = eliminar(n[lado], v);
		return n;
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	let mayor = n.izq;
	while (mayor.der) {
		mayor = mayor.der;
	}
	n.v = mayor.v;
	n.izq = eliminar(n.izq, mayor.v);
	return n;
}

class Referencia {
	constructor() {
		this.empezar([]);
	}

	empezar(valores) {
		// Lo que no cabe en el dibujo se queda fuera, valor a valor.
		let raiz = null;
		for (const v of [...new Set(valores)].slice(0, MAXIMO_VALORES)) {
			const con = insertar(structuredClone(raiz), v);
			raiz = niveles(con) <= MAXIMO_NIVELES ? con : raiz;
		}
		this.versiones = new Map([['v0', raiz]]);
		this.elegida = 'v0';
		this.siguiente = 1;
	}

	get actual() {
		return this.versiones.get(this.elegida);
	}

	crear(raiz) {
		this.elegida = `v${this.siguiente++}`;
		this.versiones.set(this.elegida, raiz);
	}

	hacer(nombre, { valor, version, valores }) {
		const cabe = this.versiones.size < MAXIMO_VERSIONES;
		if (nombre === 'insertar' && cabe && !contiene(this.actual, valor)) {
			const nueva = insertar(structuredClone(this.actual), valor);
			if (niveles(nueva) <= MAXIMO_NIVELES && contar(nueva) <= MAXIMO_VALORES) {
				this.crear(nueva);
			}
		}
		else if (nombre === 'eliminar' && cabe && contiene(this.actual, valor)) {
			this.crear(eliminar(structuredClone(this.actual), valor));
		}
		else if (nombre === 'elegir') {
			this.elegida = version;
		}
		else if (nombre === 'olvidar' && this.versiones.size > 1) {
			this.versiones.delete(version);
			this.elegida = this.versiones.has(this.elegida) ? this.elegida : [...this.versiones.keys()].at(-1);
		}
		else if (nombre === 'empezar') {
			this.empezar(valores);
		}
	}
}

/** Todos los nodos a los que se llega desde una raíz. */
function alcanzar(n, vistos = new Set()) {
	if (n) {
		vistos.add(n);
		alcanzar(n.izq, vistos);
		alcanzar(n.der, vistos);
	}
	return vistos;
}

// ---- Las pruebas ---------------------------------------------------------------------------

test('cada versión es el mismo árbol que saldría copiándolo entero', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		const esperado = new Referencia();
		alAzar(arbol, 'camino', {
			semilla, operaciones: 60, revisar({ modelo }, contexto, nombre, args) {
				esperado.hacer(nombre, args);
				assert.deepEqual(modelo.versiones.map(v => [v.id, forma(v.raiz)]), [...esperado.versiones].map(([id, raiz]) => [id, forma(raiz)]), contexto);
				assert.equal(modelo.elegida, esperado.elegida, contexto);
			}
		});
	}
});

test('buscar mira solo en la versión elegida', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		alAzar(arbol, 'camino', {
			semilla, operaciones: 60, revisar(sesion, contexto, nombre, { valor }) {
				if (nombre === 'buscar' && sesion.modelo.actual.raiz) {
					const { actual, versiones } = sesion.modelo;
					const enOtra = versiones.some(v => contiene(v.raiz, valor));
					const caso = contiene(actual.raiz, valor) ? 'si' : enOtra ? 'soloEnOtras' : versiones.length > 1 ? 'enNinguna' : 'no';
					assert.equal(sesion.traza.at(-1).clave, `buscar.${caso}`, contexto);
				}
			}
		});
	}
});

test('un nodo no cambia nunca, y en memoria solo quedan los que usa alguien', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const comoNacio = new Map();
		alAzar(arbol, 'camino', {
			semilla, operaciones: 60, revisar({ modelo }, contexto) {
				for (const n of modelo.memoria) {
					const ahora = `${n.izq?.id} ← ${n.v} → ${n.der?.id}`;
					assert.equal(comoNacio.get(n.id) ?? ahora, ahora, `${contexto}: ha cambiado ${n.id}`);
					comoNacio.set(n.id, ahora);
				}
				const usados = new Set(modelo.versiones.flatMap(v => [...alcanzar(v.raiz)]));
				assert.deepEqual(modelo.memoria.map(n => n.id).sort(), [...usados].map(n => n.id).sort(), contexto);
			}
		});
	}
});

test('cada cambio crea, como mucho, un nodo por nivel, y ninguno de sobra', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let antes = { nodos: new Set(), ramas: [], niveles: 0 };
		alAzar(arbol, 'camino', {
			semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
				const { modelo } = sesion;
				const { clave, cuenta } = sesion.traza.at(-1);
				if (clave.startsWith('nace')) {
					const nuevos = [...alcanzar(modelo.actual.raiz)].filter(n => !antes.nodos.has(n.id));
					assert.equal(cuenta.nuevos || 0, nuevos.length, contexto);
					assert.ok(nuevos.length <= antes.niveles + (nombre === 'insertar' ? 1 : -1), `${contexto}: ${nuevos.length} nuevos`);
					// Un nodo nuevo se justifica porque ninguno de los viejos tenía debajo lo mismo.
					const viejas = new Set(antes.ramas);
					nuevos.forEach(n => assert.ok(!viejas.has(JSON.stringify(forma(n))), `${contexto}: la rama de ${n.v} ya existía`));
				}
				const suyos = [...alcanzar(modelo.actual.raiz)];
				antes = { nodos: new Set(modelo.memoria.map(n => n.id)), ramas: suyos.map(n => JSON.stringify(forma(n))), niveles: niveles(modelo.actual.raiz) };
			}
		});
	}
});

test('insertar el 8 en el árbol del 1 al 7 crea cuatro nodos y comparte cuatro', () => {
	const sesion = new Sesion(arbol);
	sesion.ejecutarVarias([['empezar', { valores: [4, 2, 6, 1, 3, 5, 7] }], ['insertar', { valor: 8 }]]);
	const [v0, v1] = sesion.modelo.versiones;
	assert.equal(sesion.modelo.memoria.length, 11);
	assert.equal(v1.raiz.izq, v0.raiz.izq);
	assert.equal(v1.raiz.der.izq, v0.raiz.der.izq);
	assert.notEqual(v1.raiz.der, v0.raiz.der);
	assert.equal(v0.raiz.der.der.der, null);
});

test('aunque se olvide v0, cinco versiones a la vez llevan cinco colores', () => {
	const sesion = new Sesion(arbol);
	sesion.ejecutarVarias([['insertar', { valor: 50 }], ['olvidar', { version: 'v0' }], ...[30, 70, 40, 60].map(valor => ['insertar', { valor }])]);
	assert.equal(new Set(sesion.modelo.versiones.map(v => v.color)).size, 5);
});

test('quitar una raíz con un solo hijo no crea ningún nodo', () => {
	const sesion = new Sesion(arbol);
	sesion.ejecutarVarias([['empezar', { valores: [20, 40, 30, 50] }], ['eliminar', { valor: 20 }]]);
	const [v0, v1] = sesion.modelo.versiones;
	assert.equal(v1.raiz, v0.raiz.der);
	assert.equal(sesion.modelo.memoria.length, 4);
});
