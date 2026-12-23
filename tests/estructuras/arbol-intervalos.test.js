import test from 'node:test';
import assert from 'node:assert/strict';
import intervalos from '../../sitio/app/estructuras/equilibrados/arbol-intervalos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

// ---- Referencia: una lista de pares y un AVL recursivo sin nada anotado ------------

const leer = escrito => {
	const [a, b = a] = String(escrito).split(/\D+/).map(Number);
	return [a, b];
};
const escribir = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`);
const antes = ([a, b], [c, d]) => a - c || b - d;
const mismo = p => q => antes(p, q) === 0;

/** Fuerza bruta: ¿hay algún medio punto que esté en los dos? */
function comparten([a, b], [c, d]) {
	for (let t = a; t <= b; t += 0.5) {
		if (t >= c && t <= d) {
			return true;
		}
	}
	return false;
}

const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const crear = (p, izq = null, der = null) => ({ p, izq, der });
const forma = n => (n ? [escribir(n.p), forma(n.izq), forma(n.der)] : null);
const girarDerecha = n => crear(n.izq.p, n.izq.izq, crear(n.p, n.izq.der, n.der));
const girarIzquierda = n => crear(n.der.p, crear(n.p, n.izq, n.der.izq), n.der.der);

function equilibrar(n) {
	const diferencia = altura(n.der) - altura(n.izq);
	if (diferencia < -1) {
		return girarDerecha(altura(n.izq.der) > altura(n.izq.izq) ? crear(n.p, girarIzquierda(n.izq), n.der) : n);
	}
	if (diferencia > 1) {
		return girarIzquierda(altura(n.der.izq) > altura(n.der.der) ? crear(n.p, n.izq, girarDerecha(n.der)) : n);
	}
	return n;
}

function meter(n, p) {
	if (!n) {
		return crear(p);
	}
	return equilibrar(antes(p, n.p) < 0 ? crear(n.p, meter(n.izq, p), n.der) : crear(n.p, n.izq, meter(n.der, p)));
}

const ultimoDe = n => (n.der ? ultimoDe(n.der) : n.p);

function sacar(n, p) {
	if (antes(p, n.p) !== 0) {
		return equilibrar(antes(p, n.p) < 0 ? crear(n.p, sacar(n.izq, p), n.der) : crear(n.p, n.izq, sacar(n.der, p)));
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	const relevo = ultimoDe(n.izq);
	return equilibrar(crear(relevo, sacar(n.izq, relevo), n.der));
}

// ---- Ayudas ----------------------------------------------------------------------

const CLASICO = ['16–21', '8–9', '25–30', '5–8', '15–23', '17–19', '26', '0–3', '6–10', '19–20'];

function sesionCon(...valores) {
	const sesion = new Sesion(intervalos);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultimo = sesion => sesion.traza.at(-1);
const formaDe = n => (n ? [n.v, formaDe(n.izq), formaDe(n.der)] : null);
const buscado = n => modelo => modelo.nodos().find(x => x.v === n);

/** Los nodos del árbol (no las barras) que llevan una marca en ese cuadro. */
const marcados = (cuadro, ...estados) => [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'nodo' && p.texto && estados.includes(p.estado)).map(p => leer(p.texto)).sort(antes);

function revisarNodos(n, padre, contexto) {
	if (!n) {
		return [];
	}
	const suyos = [...revisarNodos(n.izq, n, contexto), leer(n.v), ...revisarNodos(n.der, n, contexto)];
	assert.equal(n.nota, Math.max(...suyos.map(p => p[1])), `${contexto}: máximo de ${n.v}`);
	assert.equal(n.alto, altura(n), `${contexto}: alto de ${n.v}`);
	assert.deepEqual([n.intervalo.inicio, n.intervalo.fin], leer(n.v), contexto);
	assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
	return suyos;
}

/** Repite operaciones al azar llevando al lado la lista y el árbol de referencia. */
function comparar(semilla, operaciones, revisar) {
	let lista = [];
	let arbol = null;
	alAzar(intervalos, 'maximos', { semilla, operaciones, revisar(sesion, contexto, nombre, { valor } = {}) {
		const p = valor && leer(valor);
		if (nombre === 'insertar' && !lista.some(mismo(p)) && lista.length < 15) {
			lista.push(p);
			arbol = meter(arbol, p);
		}
		if (nombre === 'eliminar' && lista.some(mismo(p))) {
			lista = lista.filter(q => !mismo(p)(q));
			arbol = sacar(arbol, p);
		}
		if (nombre === 'vaciar') {
			lista = [];
			arbol = null;
		}
		lista.sort(antes);
		revisar({ sesion, contexto, nombre, p, lista, arbol });
	} });
}

// ---- Pruebas ---------------------------------------------------------------------

test('insertar y eliminar dejan el árbol de los libros, con todos los máximos al día', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		comparar(semilla, 90, ({ sesion, contexto, lista, arbol }) => {
			const { modelo } = sesion;
			assert.deepEqual(modelo.valores().map(leer), lista, contexto);
			assert.deepEqual(formaDe(modelo.raiz), forma(arbol), contexto);
			assert.equal(modelo.tamano, lista.length, contexto);
			assert.equal(modelo.consulta, null, contexto);
			revisarNodos(modelo.raiz, null, contexto);
		});
	}
});

test('buscar uno lo encuentra siempre que lo haya, en una sola bajada', () => {
	const veces = { si: 0, no: 0 };
	for (let semilla = 1; semilla <= 60; semilla++) {
		comparar(semilla + 100, 80, ({ sesion, contexto, nombre, p, lista }) => {
			if (nombre !== 'buscarUno' || lista.length === 0) {
				return;
			}
			const hay = lista.some(q => comparten(p, q));
			const cuadro = ultimo(sesion);
			assert.equal(cuadro.clave !== 'uno.nadie', hay, contexto);
			if (hay) {
				assert.ok(comparten(p, leer(cuadro.datos.nodo.texto)), contexto);
			}
			assert.ok(cuadro.cuenta.visitas <= altura(sesion.modelo.raiz), `${contexto}: mira más nodos que niveles`);
			veces[hay ? 'si' : 'no']++;
		});
	}
	assert.ok(veces.si > 100 && veces.no > 30, JSON.stringify(veces));
});

test('buscar todos da la misma lista que mirarlos uno a uno, y nunca descarta a quien se solapa', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		comparar(semilla + 200, 80, ({ sesion, contexto, nombre, p, lista }) => {
			if (nombre !== 'buscarTodos' || lista.length === 0) {
				return;
			}
			const esperados = lista.filter(q => comparten(p, q));
			const cuadro = ultimo(sesion);
			assert.equal(cuadro.clave, esperados.length ? 'todos.fin' : 'todos.nadie', contexto);
			assert.deepEqual(marcados(cuadro, 'solucion', 'encontrado'), esperados, contexto);
			assert.equal(cuadro.datos.hallados.texto, enumerar(esperados.map(escribir)), contexto);
			sesion.traza.forEach(c => assert.ok(marcados(c, 'descartado').every(q => !comparten(p, q)), `${contexto}, ${c.clave}`));
		});
	}
});

test('el ejemplo de los libros: el mismo árbol, los mismos máximos y las mismas dos búsquedas', () => {
	const sesion = sesionCon(...CLASICO);
	const { modelo } = sesion;
	assert.deepEqual(formaDe(modelo.raiz), ['16–21', ['8–9', ['5–8', ['0–3', null, null], ['6–10', null, null]], ['15–23', null, null]], ['25–30', ['17–19', null, ['19–20', null, null]], ['26', null, null]]]);
	assert.deepEqual(modelo.nodos().map(n => n.nota), [3, 10, 10, 23, 23, 30, 20, 20, 30, 26]);
	assert.ok(!clavesDe(sesion).some(c => c.startsWith('giro')));

	sesion.ejecutar('buscarUno', { valor: '22–25' });
	assert.deepEqual(clavesDe(sesion), ['uno.inicio', 'uno.antes', 'uno.izq', 'uno.antes', 'uno.der', 'uno.solapa']);
	assert.equal(ultimo(sesion).datos.nodo.texto, '15–23');

	sesion.ejecutar('buscarUno', { valor: '11–14' });
	assert.equal(ultimo(sesion).clave, 'uno.nadie');
	assert.equal(ultimo(sesion).cuenta.visitas, 3);
});

test('los extremos cuentan, y un instante se busca como un intervalo', () => {
	const sesion = sesionCon('10–20', '4–6', '25');
	for (const [consulta, clave] of [['20–22', 'uno.toca'], ['8–10', 'uno.toca'], ['12', 'uno.contiene'], ['20', 'uno.contiene'], ['24–26', 'uno.dentro'], ['12–14', 'uno.solapa'], ['21–24', 'uno.nadie'], ['7–9', 'uno.nadie']]) {
		sesion.ejecutar('buscarUno', { valor: consulta });
		assert.equal(ultimo(sesion).clave, clave, consulta);
	}
});

test('un giro rehace el máximo del que baja y el que sube hereda el de la rama', () => {
	const sesion = sesionCon('20–22', '12–25', '26–27', '6–9', '15–17', '3–29');
	const { modelo } = sesion;
	assert.equal(modelo.raiz.v, '12–25');
	assert.equal(buscado('12–25')(modelo).nota, 29);
	assert.equal(buscado('20–22')(modelo).nota, 27);
	assert.deepEqual(clavesDe(sesion).filter(c => /^(maximo|giro)/.test(c)), ['maximo.sube', 'maximo.sube', 'maximo.sube', 'giro.medio', 'giro.sube', 'giro.baja']);
});

test('al eliminar el que llegaba más lejos, el máximo baja hasta en la raíz', () => {
	const sesion = sesionCon(...CLASICO);
	sesion.ejecutar('eliminar', { valor: '25–30' });
	assert.equal(sesion.modelo.raiz.nota, 26);
	assert.deepEqual(clavesDe(sesion).filter(c => c.startsWith('maximo')), ['maximo.baja.hoja', 'maximo.baja', 'maximo.baja']);
});

test('lo que no se puede hacer se dice y no cambia nada', () => {
	const sesion = sesionCon('5–9', '5–9');
	assert.deepEqual(clavesDe(sesion), ['insertar.repetido']);
	for (const nombre of ['insertar', 'eliminar', 'buscarUno', 'buscarTodos']) {
		sesion.ejecutar(nombre, { valor: '9–5' });
		assert.deepEqual(clavesDe(sesion), ['alReves'], nombre);
	}
	sesion.ejecutar('eliminar', { valor: '5–8' });
	assert.equal(ultimo(sesion).clave, 'eliminar.no');
	assert.deepEqual(sesion.modelo.valores(), ['5–9']);
	sesion.ejecutar('eliminar', { valor: '5-9' });
	assert.equal(ultimo(sesion).clave, 'eliminar.vacio');
	for (const nombre of ['eliminar', 'buscarUno', 'buscarTodos']) {
		sesion.ejecutar(nombre, { valor: '1–2' });
		assert.deepEqual(clavesDe(sesion), ['vacio'], nombre);
	}
});

test('con una sola rama, buscar uno no manda por donde no hay nadie', () => {
	const sesion = sesionCon('10–12', '4–6');
	sesion.ejecutar('buscarUno', { valor: '15–16' });
	assert.deepEqual(clavesDe(sesion), ['uno.inicio', 'uno.antes', 'uno.sinDer', 'uno.nadie']);
	sesion.ejecutar('buscarUno', { valor: '6–7' });
	assert.deepEqual(clavesDe(sesion), ['uno.inicio', 'uno.despues', 'uno.izq', 'uno.toca']);
});
