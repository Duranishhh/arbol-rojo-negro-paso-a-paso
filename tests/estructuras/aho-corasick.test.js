import test from 'node:test';
import assert from 'node:assert/strict';
import aho from '../../sitio/app/estructuras/textos/aho-corasick/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { dibujar } from '../../sitio/app/estructuras/textos/aho-corasick/dibujo.js';
import { Lapiz } from '../../sitio/app/vista/figura.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

// ---- Referencia: comparar cada palabra en cada sitio del texto -------------------

const principios = palabras => new Set(['', ...[...palabras].flatMap(p => [...p].map((_, i) => p.slice(0, i + 1)))]);
const finales = texto => [...texto].map((_, i) => texto.slice(i + 1));

function aparicionesDe(palabras, texto) {
	const vistas = [];
	for (let fin = 1; fin <= texto.length; fin++) {
		for (let inicio = 0; inicio < fin; inicio++) {
			if (palabras.has(texto.slice(inicio, fin))) {
				vistas.push(`${texto.slice(inicio, fin)}@${inicio}`);
			}
		}
	}
	return vistas;
}

// ---- Leer el dibujo ----------------------------------------------------------------

const ultima = sesion => sesion.traza.at(-1);
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const piezasDe = cuadro => [...cuadro.figura.piezas.values()];

/** Cada aparición apuntada, por la letra bajo la que empieza. */
function apuntadas(cuadro) {
	const piezas = piezasDe(cuadro);
	const letras = piezas.filter(p => /^texto\/letra\[/.test(p.clave));
	return piezas.filter(p => /^texto\/v\d/.test(p.clave)).map(p => {
		const inicio = letras.findIndex(c => Math.abs(c.x - c.w / 2 - (p.x - p.w / 2)) < 5);
		return `${p.texto}@${inicio}`;
	});
}

/** Los enlaces dibujados de una clase: { origen: destino }, por el texto de los nodos. */
function enlacesDibujados(cuadro, clase) {
	const nombre = clave => cuadro.figura.piezas.get(clave).texto;
	const flechas = piezasDe(cuadro).filter(p => p.tipo === 'arista' && p.clave.endsWith(`.${clase}`)).map(p => [nombre(p.de), nombre(p.a)]);
	const escritos = clase === 'fallo' ? piezasDe(cuadro).filter(p => p.clave.endsWith('.aRaiz')).map(p => [nombre(p.clave.split('.')[0]), 'raíz']) : [];
	return Object.fromEntries([...flechas, ...escritos]);
}

function sesionCon(...palabras) {
	const sesion = new Sesion(aho, { variante: 'clasico' });
	palabras.forEach(palabra => sesion.ejecutar('agregar', { palabra }));
	sesion.ejecutar('enlazar', {});
	return sesion;
}

function leer(sesion, texto) {
	sesion.ejecutar('buscar', { texto });
	return apuntadas(ultima(sesion));
}

/** Puntos de la curva que une dos nodos. */
function puntosDelEnlace(o, d, curva) {
	const medio = [(o.x + d.x) / 2 - (d.y - o.y) * curva * 2, (o.y + d.y) / 2 + (d.x - o.x) * curva * 2];
	const en = (t, a, b, c) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c;
	return Array.from({ length: 49 }, (_, i) => (i + 1) / 50).map(t => [en(t, o.x, medio[0], d.x), en(t, o.y, medio[1], d.y)]);
}

// ---- Pruebas -------------------------------------------------------------------------

/** Operaciones al azar, llevando aparte las palabras guardadas. */
function conReferencia(semilla, operaciones, revisar) {
	const palabras = new Set();
	alAzar(aho, 'clasico', { semilla, operaciones, revisar(sesion, contexto, nombre, args) {
		if (nombre === 'agregar' && !clavesDe(sesion).includes('agregar.lleno')) {
			palabras.add(args.palabra);
		}
		if (nombre === 'vaciar') {
			palabras.clear();
		}
		revisar({ sesion, contexto, nombre, args, palabras, claves: clavesDe(sesion) });
	} });
}

test('encuentra exactamente las mismas apariciones que mirando sitio por sitio', () => {
	let encontradas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		conReferencia(semilla, 70, ({ sesion, contexto, nombre, args, palabras, claves }) => {
			assert.deepEqual(sesion.modelo.palabras().sort(), [...palabras].sort(), contexto);
			if (nombre === 'buscar' && claves.includes('buscar.inicio')) {
				const esperadas = aparicionesDe(palabras, args.texto);
				assert.deepEqual(apuntadas(ultima(sesion)), esperadas, contexto);
				encontradas += esperadas.length;
			}
		});
	}
	assert.ok(encontradas > 100);
});

test('los enlaces dibujados son los que dice la definición', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		conReferencia(semilla + 100, 50, ({ sesion, contexto, nombre, palabras }) => {
			if (nombre !== 'enlazar' || palabras.size === 0) {
				return;
			}
			const nodos = principios(palabras);
			const fallos = {};
			const salidas = {};
			for (const texto of nodos) {
				if (texto) {
					fallos[texto] = finales(texto).find(f => nodos.has(f)) || 'raíz';
					const palabra = finales(texto).find(f => palabras.has(f));
					if (palabra) { salidas[texto] = palabra; }
				}
			}
			assert.deepEqual(enlacesDibujados(ultima(sesion), 'fallo'), fallos, contexto);
			assert.deepEqual(enlacesDibujados(ultima(sesion), 'salida'), salidas, contexto);
		});
	}
});

test('una palabra nueva quita los enlaces, y sin ellos no se lee', () => {
	const sesion = sesionCon('colas', 'las');
	sesion.ejecutar('agregar', { palabra: 'ola' });
	assert.deepEqual(enlacesDibujados(ultima(sesion), 'fallo'), {});
	sesion.ejecutar('buscar', { texto: 'colas' });
	assert.deepEqual(clavesDe(sesion), ['buscar.sinEnlaces']);
	sesion.ejecutar('enlazar', {});
	assert.deepEqual(leer(sesion, 'colas'), ['ola@1', 'colas@0', 'las@2']);
});

test('al leer no se retrocede: cada letra una vez y nunca más saltos que letras', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		conReferencia(semilla + 200, 60, ({ sesion, contexto, nombre, args, claves }) => {
			if (nombre !== 'buscar' || !claves.includes('buscar.inicio')) {
				return;
			}
			const { letras, saltos = 0 } = ultima(sesion).cuenta;
			assert.equal(letras, args.texto.length, contexto);
			assert.ok(saltos <= letras, contexto);
		});
	}
});

test('las letras en color son el final más largo de lo leído que está en el trie', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		conReferencia(semilla + 300, 50, ({ sesion, contexto, nombre, args, palabras, claves }) => {
			if (nombre !== 'buscar' || !claves.includes('buscar.inicio')) {
				return;
			}
			const nodos = principios(palabras);
			let leidas = 0;
			for (const cuadro of sesion.traza) {
				if (!['buscar.avanza', 'buscar.nada'].includes(cuadro.clave)) {
					continue;
				}
				leidas++;
				const enColor = piezasDe(cuadro).filter(p => /^texto\/letra/.test(p.clave) && p.tono === 'a').map(p => p.texto).join('');
				const leido = args.texto.slice(0, leidas);
				assert.equal(enColor, [leido, ...finales(leido)].find(f => nodos.has(f)), `${contexto}, letra ${leidas}`);
			}
		});
	}
});

test('los casos de los libros', () => {
	assert.deepEqual(leer(sesionCon('he', 'she', 'his', 'hers'), 'ushers'), ['she@1', 'he@2', 'hers@2']);
	assert.deepEqual(leer(sesionCon('abcd', 'bc'), 'abcd'), ['bc@1', 'abcd@0']);
	assert.equal(leer(sesionCon('a', 'aa', 'aaa'), 'aaaa').length, 4 + 3 + 2);
	assert.deepEqual(leer(sesionCon('ababac'), 'abababac'), ['ababac@2']);
});

test('en «ushers», ningún rótulo tapa la punta de un enlace', () => {
	for (const estrecho of [false, true]) {
		const { modelo } = sesionCon('he', 'she', 'his', 'hers');
		const lapiz = new Lapiz(new Map(), '', estrecho);
		dibujar(lapiz, modelo);
		const piezas = [...lapiz.piezas.values()];
		const rotulos = piezas.filter(p => p.clave.endsWith('.aRaiz'));
		assert.equal(rotulos.length, 5);
		for (const enlace of piezas.filter(p => /\.(fallo|salida)$/.test(p.clave))) {
			const [o, d] = [lapiz.piezas.get(enlace.de), lapiz.piezas.get(enlace.a)];
			for (const [x, y] of puntosDelEnlace(o, d, enlace.curva)) {
				const tapado = rotulos.find(r => Math.abs(x - r.x) < r.w / 2 && Math.abs(y - r.y) < r.h / 2);
				assert.equal(tapado, undefined, `${o.texto} → ${d.texto}`);
			}
		}
	}
});

test('si el enlace de fallo y el de salida unen los mismos nodos, se dibujan separados', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		conReferencia(semilla + 400, 40, ({ sesion, contexto }) => {
			const piezas = ultima(sesion).figura.piezas;
			for (const salida of [...piezas.values()].filter(p => p.clave.endsWith('.salida'))) {
				const fallo = piezas.get(salida.clave.replace('.salida', '.fallo'));
				assert.ok(fallo.a !== salida.a || Math.abs(fallo.curva - salida.curva) > 0.1, contexto);
			}
		});
	}
});
