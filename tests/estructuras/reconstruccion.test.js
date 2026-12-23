import test from 'node:test';
import assert from 'node:assert/strict';
import reconstruccion from '../../sitio/app/estructuras/arboles/reconstruccion/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: árboles como [letra, izquierda, derecha] y sus recorridos --------

const inorden = a => (a ? inorden(a[1]) + a[0] + inorden(a[2]) : '');
const RECORRER = {
	preIn: a => (a ? a[0] + RECORRER.preIn(a[1]) + RECORRER.preIn(a[2]) : ''),
	postIn: a => (a ? RECORRER.postIn(a[1]) + RECORRER.postIn(a[2]) + a[0] : '')
};
const NOMBRE = { preIn: 'preorden', postIn: 'postorden' };
const SEMILLAS = 40;

const enArreglos = n => (n ? [n.v, enArreglos(n.izq), enArreglos(n.der)] : null);
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const pedir = (sesion, variante, otro, ino) => {
	sesion.ejecutar('reconstruir', { [NOMBRE[variante]]: otro, inorden: ino });
	return clavesDe(sesion);
};

function arbolAlAzar(letras, azar) {
	if (letras.length === 0) {
		return null;
	}
	const [raiz, ...resto] = letras;
	const corte = azar.entero(resto.length + 1);
	return [raiz, arbolAlAzar(resto.slice(0, corte), azar), arbolAlAzar(resto.slice(corte), azar)];
}

function barajar(letras, azar) {
	const lista = [...letras];
	for (let i = lista.length - 1; i > 0; i--) {
		const j = azar.entero(i + 1);
		[lista[i], lista[j]] = [lista[j], lista[i]];
	}
	return lista;
}

const permutaciones = letras => (letras.length === 0 ? [''] : letras.flatMap((l, i) => permutaciones(letras.toSpliced(i, 1)).map(p => l + p)));

/** Todos los árboles con n huecos sin nombre. */
const formas = n => (n === 0 ? [null] : Array.from({ length: n }, (_, k) => formas(k).flatMap(izq => formas(n - 1 - k).map(der => ['', izq, der]))).flat());

/** Pone nombre a los nodos en el orden de un recorrido. */
function nombrar(forma, letras, enPostorden) {
	const cola = [...letras];
	const poner = a => {
		if (!a) {
			return null;
		}
		const antes = enPostorden ? null : cola.shift();
		const [izq, der] = [poner(a[1]), poner(a[2])];
		return [antes ?? cola.shift(), izq, der];
	};
	return poner(forma);
}

// ---- Pruebas ----------------------------------------------------------------------

for (const variante of Object.keys(RECORRER)) {
	test(`${NOMBRE[variante]} e inorden: se recupera justo el árbol del que salieron`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const azar = crearAzar(semilla);
			const arbol = arbolAlAzar(barajar('ABCDEFGHI', azar).slice(0, azar.entre(1, 9)), azar);
			const [otro, ino] = [RECORRER[variante](arbol), inorden(arbol)];
			const sesion = new Sesion(reconstruccion, { variante });
			assert.equal(pedir(sesion, variante, otro, ino).at(-1), 'fin', `${otro} ${ino}`);
			assert.deepEqual(enArreglos(sesion.modelo.raiz), arbol, `${otro} ${ino}`);
			assert.ok(sesion.traza.every(c => c.reglas.every(r => r.cumple)), `${otro} ${ino}: las reglas se cumplen también a medio hacer`);
		}
	});

	test(`${NOMBRE[variante]} e inorden: acepta los pares posibles y rechaza los demás (por fuerza bruta)`, () => {
		const letras = 'ABCDE';
		// Cada forma con sus nodos nombrados en ese orden da un inorden distinto.
		const posibles = new Map(formas(5).map(f => nombrar(f, letras, variante === 'postIn')).map(a => [inorden(a), a]));
		assert.equal(posibles.size, 42, 'hay 42 árboles de cinco nodos');
		const sesion = new Sesion(reconstruccion, { variante });
		for (const ino of permutaciones([...letras])) {
			const claves = pedir(sesion, variante, letras, ino);
			if (posibles.has(ino)) {
				assert.equal(claves.at(-1), 'fin', ino);
				assert.deepEqual(enArreglos(sesion.modelo.raiz), posibles.get(ino), ino);
			}
			else {
				assert.match(claves.at(-1), /noEncaja$/, ino);
				const { raiz, intrusa, debidas } = sesion.traza.at(-1).datos;
				assert.ok(!debidas.texto.includes(intrusa.texto), ino);
				assert.ok(ino.indexOf(intrusa.texto) > ino.indexOf(raiz.texto), `${ino}: la letra señalada está de verdad a la derecha`);
			}
		}
	});

	test(`${NOMBRE[variante]} e inorden: las entradas que no sirven se explican`, () => {
		const sesion = new Sesion(reconstruccion, { variante });
		assert.deepEqual(pedir(sesion, variante, ' , ', ''), ['sinLetras']);
		assert.deepEqual(pedir(sesion, variante, 'ABC', 'AB'), ['mal.cuantas']);
		assert.deepEqual(pedir(sesion, variante, 'ABA', 'ABC'), ['mal.repetida']);
		assert.deepEqual(pedir(sesion, variante, 'ABC', 'ACC'), ['mal.repetida']);
		assert.deepEqual(pedir(sesion, variante, 'ABC', 'ABD'), ['mal.falta']);
		assert.deepEqual(pedir(sesion, variante, 'ABCDEFGHIJ', 'ABCDEFGHIJ'), ['mal.muchas']);
		assert.equal(sesion.modelo.raiz, null);
		assert.deepEqual(pedir(sesion, variante, 'a', 'A'), ['inicio', 'unica', 'fin']);
	});

	test(`${NOMBRE[variante]} e inorden: las preguntas tienen la respuesta que después se ve`, () => {
		let preguntas = 0;
		for (let semilla = 1; semilla <= 16; semilla++) {
			alAzar(reconstruccion, variante, { semilla, operaciones: 12, revisar(sesion, contexto) {
				sesion.traza.filter(c => c.respuesta).forEach(({ clave, datos, respuesta }) => {
					preguntas++;
					const elegida = respuesta.opciones[respuesta.correcta];
					const esperada = clave.startsWith('partir') ? datos.izq.texto || 'Ninguna' : datos.raiz.texto;
					assert.equal(elegida, esperada, `${contexto}, ${clave}`);
					assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, `${contexto}, ${clave}: opciones repetidas`);
				});
			} });
		}
		assert.ok(preguntas > 100);
	});

	test(`${NOMBRE[variante]} e inorden: los tramos señalados tienen siempre el mismo tamaño`, () => {
		for (let semilla = 1; semilla <= 16; semilla++) {
			alAzar(reconstruccion, variante, { semilla: semilla + 30, operaciones: 12, revisar({ traza, modelo }, contexto, nombre) {
				if (nombre === 'dudar') {
					return;
				}
				assert.equal(clavesDe({ traza }).at(-1), 'fin', contexto);
				// Un paso por hoja; dos o tres por cada nodo con hijos.
				const nodos = modelo.nodos();
				const pasos = nodos.reduce((s, n) => s + (n.izq && n.der ? 3 : n.izq || n.der ? 2 : 1), 2);
				assert.equal(traza.length, pasos, contexto);
				nodos.forEach(n => assert.equal(n.trozo.ino[1] - n.trozo.ino[0], n.trozo.otro[1] - n.trozo.otro[0], `${contexto}: ${n.v}`));
			} });
		}
	});
}

test('los dos recorridos que se proponen salen del mismo árbol', () => {
	for (const variante of Object.keys(RECORRER)) {
		const { proponer } = reconstruccion.variantes[variante].operaciones.reconstruir;
		const sesion = new Sesion(reconstruccion, { variante });
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const propuesta = proponer(sesion.modelo, crearAzar(semilla));
			const claves = pedir(sesion, variante, propuesta[NOMBRE[variante]], propuesta.inorden);
			assert.equal(claves.at(-1), 'fin', JSON.stringify(propuesta));
		}
	}
});

test('sin el inorden, dos árboles distintos dan el mismo recorrido', () => {
	for (const variante of Object.keys(RECORRER)) {
		const sesion = new Sesion(reconstruccion, { variante });
		sesion.ejecutar('dudar');
		const [una, otra] = sesion.modelo.dudas.map(enArreglos);
		assert.notDeepEqual(una, otra);
		assert.equal(RECORRER.preIn(una), RECORRER.preIn(otra));
		assert.equal(RECORRER.postIn(una), RECORRER.postIn(otra));
		assert.notEqual(inorden(una), inorden(otra));
	}
});
