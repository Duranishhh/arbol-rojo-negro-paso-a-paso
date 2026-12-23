import test from 'node:test';
import assert from 'node:assert/strict';
import equilibrarTodo from '../../sitio/app/estructuras/arboles/equilibrar-todo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const MAXIMO = 15;

// ---- Referencia ---------------------------------------------------------------

/** El único árbol con todos los niveles llenos y el último ocupado desde la izquierda. */
function completo(valores, puesto = 1, cola = [...valores]) {
	if (puesto > valores.length) {
		return null;
	}
	const izq = completo(valores, 2 * puesto, cola);
	const v = cola.shift();
	return [v, izq, completo(valores, 2 * puesto + 1, cola)];
}

/** El árbol de búsqueda corriente, sin equilibrar. */
function meter(n, v) {
	if (!n) {
		return [v, null, null];
	}
	return v < n[0] ? [n[0], meter(n[1], v), n[2]] : [n[0], n[1], meter(n[2], v)];
}

const enColumna = valores => valores.reduceRight((resto, v) => [v, null, resto], null);
const largoColumna = n => (n ? 1 + largoColumna(n[2]) : 0);
const alturaDe = n => (n ? 1 + Math.max(alturaDe(n[1]), alturaDe(n[2])) : 0);
const contiene = (n, v) => Boolean(n) && (n[0] === v || contiene(n[1], v) || contiene(n[2], v));
const enOrden = n => (n ? [...enOrden(n[1]), n[0], ...enOrden(n[2])] : []);

// ---- Ayudas -------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function revisarPadres(n, padre, contexto) {
	if (n) {
		assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
		revisarPadres(n.izq, n, contexto);
		revisarPadres(n.der, n, contexto);
	}
}

function sesionCon(valores) {
	const sesion = new Sesion(equilibrarTodo, { variante: 'dsw' });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

function valoresAlAzar(semilla) {
	const azar = crearAzar(semilla * 31);
	const valores = new Set();
	const cuantos = azar.entre(2, MAXIMO);
	while (valores.size < cuantos) {
		valores.add(azar.entre(1, 99));
	}
	return [...valores];
}

/** Llama a mirar(clave, datos, marcas, cuadro) en cada paso, con el modelo tal como está en ese momento. */
function espiar(sesion, mirar) {
	const { fotograma } = sesion;
	sesion.fotograma = (clave, datos, marcas, extra) => {
		const cuadro = fotograma.call(sesion, clave, datos, marcas, extra);
		mirar(clave, datos, marcas, cuadro);
		return cuadro;
	};
}

// ---- Pruebas ------------------------------------------------------------------

test('cada operación deja el árbol que tiene que dejar', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		let esperado = null;
		alAzar(equilibrarTodo, 'dsw', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { valor } = {}) {
			const valores = enOrden(esperado);
			const esColumna = largoColumna(esperado) === valores.length;
			if (nombre === 'insertar' && !valores.includes(valor) && valores.length < MAXIMO) {
				esperado = meter(esperado, valor);
			}
			if (nombre === 'equilibrar' || (nombre === 'comprimir' && esColumna)) {
				esperado = completo(valores);
			}
			if (nombre === 'hacerColumna') {
				esperado = enColumna(valores);
			}
			if (nombre === 'comprimir' && !esColumna) {
				assert.deepEqual(clavesDe(sesion), ['comprimir.no'], contexto);
			}
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(clavesDe(sesion).at(-1), contiene(esperado, valor) ? 'buscar.si' : 'buscar.no', contexto);
			}
			if (nombre === 'vaciar') {
				esperado = null;
			}
			const { modelo } = sesion;
			assert.deepEqual(forma(modelo.raiz), esperado, contexto);
			assert.equal(modelo.tamano, enOrden(esperado).length, contexto);
			revisarPadres(modelo.raiz, null, contexto);
			for (const campo of ['actual', 'filas', 'pasada']) {
				assert.equal(modelo[campo], null, `${contexto}: ${campo} se queda puesto`);
			}
		} });
	}
});

test('el número de giros es el que dice la teoría, y el árbol queda con los niveles justos', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		const valores = valoresAlAzar(semilla);
		const n = valores.length;
		const antes = valores.reduce(meter, null);
		const sesion = sesionCon(valores);
		sesion.ejecutar('equilibrar');
		const { cuenta, clave, datos } = sesion.traza.at(-1);
		// La primera fase mete en la columna a quien no estaba; la segunda saca a todos menos a uno por nivel lleno.
		const primera = n - largoColumna(antes);
		const segunda = n - Math.floor(Math.log2(n + 1));
		const contexto = `con ${valores}`;
		assert.equal(cuenta.rotaciones, primera + segunda, contexto);
		assert.equal(Number(datos.giros.texto), primera + segunda, contexto);
		const ahora = alturaDe(forma(sesion.modelo.raiz));
		assert.equal(ahora, Math.ceil(Math.log2(n + 1)), contexto);
		assert.equal(clave, ahora < alturaDe(antes) ? 'fin.masBajo' : 'fin.igual', contexto);
	}
});

test('en cada paso se conserva el orden, y lo dibujado es lo que hay y lo que se dice', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const valores = valoresAlAzar(semilla + 500);
		const ordenados = [...valores].sort((a, b) => a - b);
		const sesion = sesionCon(valores);
		const { modelo } = sesion;
		espiar(sesion, (clave, datos, marcas, { figura }) => {
			const contexto = `${clave}, con ${valores}`;
			assert.deepEqual(modelo.valores(), ordenados, contexto);
			const piezas = [...figura.piezas.values()];
			const dibujados = piezas.filter(p => p.tipo === 'arista').map(p => `${p.id}>${p.a}`);
			const reales = modelo.nodos().flatMap(n => ['izq', 'der'].filter(lado => n[lado]).map(lado => `${n.id}.${lado}>${n[lado].id}`));
			assert.deepEqual(dibujados.sort(), reales.sort(), contexto);
			assert.equal(figura.piezas.get('puntero:raíz').a, modelo.raiz.id, contexto);

			const { nodo, hijo, medio } = datos;
			if (clave.startsWith('columna.gira')) {
				assert.equal(hijo.der, nodo, contexto);
				assert.equal(nodo.izq, medio, contexto);
			}
			if (/^(hojas|mitad)\.gira/.test(clave)) {
				assert.equal(hijo.izq, nodo, contexto);
				assert.equal(nodo.der, medio, contexto);
				const { hechos, giros } = modelo.pasada;
				assert.equal(marcas.frontera.length > 0, hechos < giros, `${contexto}: solo espera alguien si quedan giros`);
			}
			if (clave === 'hojas.gira') {
				assert.ok(!nodo.izq && !nodo.der, `${contexto}: dice que es una hoja`);
			}
			if (clave === 'columna.fin' || clave === 'columna.yaEs') {
				assert.deepEqual(forma(modelo.raiz), enColumna(ordenados), contexto);
			}
			if (clave === 'columna.baja') {
				assert.ok(datos.listos.every(n => !n.izq) && nodo.izq, contexto);
			}
		});
		sesion.ejecutar('equilibrar');
	}
});

test('las hojas de la pasada previa acaban en el último nivel', () => {
	for (let n = 2; n <= MAXIMO; n++) {
		const sesion = sesionCon(Array.from({ length: n }, (_, i) => i + 1));
		sesion.ejecutar('equilibrar');
		const dichas = sesion.traza.filter(c => c.clave === 'hojas.gira').map(c => Number(c.datos.nodo.texto));
		const nivelDe = (nodo, v, k = 1) => (nodo.v === v ? k : nivelDe(v < nodo.v ? nodo.izq : nodo.der, v, k + 1));
		dichas.forEach(v => assert.equal(nivelDe(sesion.modelo.raiz, v), sesion.modelo.altura(), `${v} de ${n}`));
		assert.equal(dichas.length, n + 1 - 2 ** Math.floor(Math.log2(n + 1)));
	}
});

test('la respuesta de cada pregunta es la que después ocurre', () => {
	let turnos = 0;
	for (let semilla = 1; semilla <= 30; semilla++) {
		const sesion = sesionCon(valoresAlAzar(semilla + 900));
		sesion.ejecutar('equilibrar');
		for (const { clave, respuesta, datos } of sesion.traza) {
			if (clave.startsWith('columna.') && respuesta !== undefined) {
				assert.equal(respuesta, clave === 'columna.baja' ? 1 : 0);
			}
			if (/^(hojas|mitad)\.gira/.test(clave) && respuesta) {
				assert.equal(respuesta.opciones[respuesta.correcta], `El ${datos.nodo.texto}`);
				turnos++;
			}
			if (clave.startsWith('cuenta.') && respuesta) {
				const n = sesion.modelo.tamano;
				assert.equal(Number(respuesta.opciones[respuesta.correcta]), n + 1 - 2 ** Math.floor(Math.log2(n + 1)));
			}
		}
	}
	assert.ok(turnos > 30);
});
