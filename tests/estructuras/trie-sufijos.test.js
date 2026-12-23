import test from 'node:test';
import assert from 'node:assert/strict';
import sufijos from '../../sitio/app/estructuras/textos/trie-sufijos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el propio texto, mirado letra a letra ------------------------------

const SEMILLAS = 20;
const CON = { marca: 'si' };
const SIN = { marca: 'no' };

const posicionesDe = (trozo, texto) => [...texto].map((_, i) => i).filter(i => texto.startsWith(trozo, i));
const trozosDe = texto => new Set([...texto].flatMap((_, i) => [...texto].slice(i).map((_, k) => texto.slice(i, i + k + 1))));
const repetidosDe = texto => [...trozosDe(texto)].filter(t => posicionesDe(t, texto).length > 1);

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const numeros = dato => dato.texto.split(/, | [ye] /).map(Number);

function sesionCon(texto, parametros = CON) {
	const sesion = new Sesion(sufijos, { parametros });
	sesion.ejecutar('construir', { texto });
	return sesion;
}

/** Lo que se lee al llegar a cada nodo mirando solo el dibujo: { texto: número o '' }. */
function nodosDibujados({ piezas }) {
	const lista = [...piezas.values()];
	const leidos = {};
	(function leer(nodo, texto) {
		leidos[texto] = nodo.texto;
		for (const sale of lista.filter(p => p.tipo === 'arista' && p.de === nodo.clave)) {
			const tira = piezas.get(sale.a);
			const letra = lista.find(p => p.tipo === 'valor' && p.x === tira.x && p.y === tira.y);
			const llega = lista.find(p => p.tipo === 'arista' && p.de === tira.clave);
			leer(piezas.get(llega.a), texto + letra.texto);
		}
	})(piezas.get(piezas.get('puntero:raíz').a), '');
	return leidos;
}

/** Textos con pocas letras distintas, que son los que se repiten. */
function textoAlAzar(semilla) {
	let n = semilla * 7919;
	const siguiente = tope => {
		n = (n * 48271) % 2147483647;
		return n % tope;
	};
	const [largo, alfabeto] = [1 + siguiente(8), 1 + siguiente(4)];
	return Array.from({ length: largo }, () => 'abcñ'[siguiente(alfabeto)]).join('');
}

// ---- Pruebas ------------------------------------------------------------------------

test('hay un nodo por cada trozo distinto, y cada sufijo lleva su número', () => {
	for (const parametros of [CON, SIN]) {
		for (let semilla = 1; semilla <= 60; semilla++) {
			const texto = textoAlAzar(semilla) + (parametros === CON ? '$' : '');
			const sesion = sesionCon(texto.replace('$', ''), parametros);
			const esperado = Object.fromEntries([['', ''], ...[...trozosDe(texto)].map(t => [t, texto.endsWith(t) ? String(texto.length - t.length) : ''])]);
			assert.deepEqual(nodosDibujados(ultima(sesion).figura), esperado, texto);
			assert.equal(ultima(sesion).datos.nodos.texto, String(trozosDe(texto).size + 1), texto);
		}
	}
});

test('buscar, contar y comprobar el final dicen lo mismo que leer el texto', () => {
	for (const parametros of [CON, SIN]) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let texto = '';
			alAzar(sufijos, 'clasico', { semilla, operaciones: 60, parametros, revisar(sesion, contexto, nombre, args) {
				const claves = clavesDe(sesion);
				if (nombre === 'construir') {
					texto = args.texto;
				}
				if (!args.trozo || texto === '') {
					assert.ok(nombre === 'construir' || texto !== '' || claves.at(-1) === 'vacio', contexto);
					return;
				}
				const posiciones = posicionesDe(args.trozo, texto);
				const { datos, cuenta, clave } = ultima(sesion);
				assert.equal(claves.includes('seguir.falta'), posiciones.length === 0, contexto);
				assert.ok(cuenta.letras <= args.trozo.length, contexto);
				if (nombre === 'buscar') {
					assert.equal(clave === 'buscar.si', posiciones.length > 0, contexto);
				}
				if (nombre === 'contarApariciones' && posiciones.length > 0) {
					assert.deepEqual(numeros(datos.posiciones), posiciones, contexto);
					assert.equal(datos.veces.texto, String(posiciones.length), contexto);
				}
				if (nombre === 'comprobarFinal' && posiciones.length > 0) {
					assert.equal(clave.startsWith('final.si'), texto.endsWith(args.trozo), contexto);
				}
			} });
		}
	}
});

test('el repetido más largo es el más largo de verdad', () => {
	for (const parametros of [CON, SIN]) {
		for (let semilla = 1; semilla <= 80; semilla++) {
			const texto = textoAlAzar(semilla);
			const sesion = sesionCon(texto, parametros);
			sesion.ejecutar('masRepetido');
			const largo = Math.max(0, ...repetidosDe(texto).map(t => t.length));
			const ganadores = repetidosDe(texto).filter(t => t.length === largo).sort();
			const { clave, datos } = ultima(sesion);
			assert.equal(clave, ['repetido.ninguno', 'repetido.fin'][ganadores.length] ?? 'repetido.empate', texto);
			if (largo > 0) {
				const trozo = datos.trozo.texto.slice(1, -1);
				assert.equal(trozo.length, largo, texto);
				assert.deepEqual(numeros(datos.posiciones), posicionesDe(trozo, texto), texto);
				if (ganadores.length > 1) {
					const otros = datos.otros.texto.match(/[^«»]+(?=»)/g);
					assert.deepEqual([trozo, ...otros].sort(), ganadores, texto);
				}
			}
		}
	}
});

test('las preguntas al construir tienen una sola respuesta buena', () => {
	for (let semilla = 1; semilla <= 60; semilla++) {
		const texto = textoAlAzar(semilla) + '$';
		const preguntas = sesionCon(texto.slice(0, -1)).traza.filter(c => c.respuesta);
		assert.equal(preguntas.length, texto.length - 1, texto);
		preguntas.forEach(({ datos, respuesta }, i) => {
			const sufijo = texto.slice(i + 1);
			const comun = [...sufijo].findIndex((_, k) => posicionesDe(sufijo.slice(0, k + 1), texto)[0] > i);
			const opciones = respuesta.opciones.map(o => datos[o.slice(1, -1)].texto);
			assert.equal(new Set(opciones).size, opciones.length, texto);
			assert.equal(opciones[respuesta.correcta], comun === 0 ? 'Ninguna' : `«${sufijo.slice(0, comun)}»`, `${texto}, sufijo ${sufijo}`);
		});
	}
});

test('que se pregunte si hay rama no delata la respuesta', () => {
	const preguntas = (texto, trozo) => {
		const sesion = sesionCon(texto);
		sesion.ejecutar('buscar', { trozo });
		return sesion.traza.filter(c => c.clave.startsWith('seguir.')).map(c => Number.isInteger(c.respuesta?.correcta ?? c.respuesta));
	};
	// De «b» sale una sola rama, y no se pregunta ni si se puede seguir ni si no.
	assert.deepEqual(preguntas('banana', 'ba'), [true, false]);
	assert.deepEqual(preguntas('banana', 'bb'), [true, false]);
	assert.deepEqual(preguntas('banana', 'nab'), [true, false, true]);
});

test('sin la marca, los sufijos que son principio de otro se quedan sin hoja', () => {
	const sesion = sesionCon('banana', SIN);
	assert.equal(clavesDe(sesion).filter(c => c === 'construir.dentro').length, 3);
	const hojas = sesion.modelo.caminos().filter(c => c.at(-1).hijos.length === 0).length;
	assert.equal(hojas, 3);
	assert.equal(sesionCon('banana').modelo.caminos().filter(c => c.at(-1).hijos.length === 0).length, 7);
});

test('el tamaño crece con el cuadrado si no se repite nada, y poco si se repite todo', () => {
	for (let n = 1; n <= 8; n++) {
		const nodos = texto => sesionCon(texto).modelo.caminos().length;
		assert.equal(nodos('abcdefgh'.slice(0, n)), 1 + (n + 1) * (n + 2) / 2);
		assert.equal(nodos('a'.repeat(n)), 2 * n + 2);
	}
});
