import test from 'node:test';
import assert from 'node:assert/strict';
import trie from '../../sitio/app/estructuras/textos/trie/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: un conjunto de palabras y todos sus principios ------------------

const SEMILLAS = 20;
// Letra a letra, con cada vocal con tilde justo detrás de la suya: «masa» va antes que «más».
const LETRAS = 'aábcdeéfghiíjklmnñoópqrstuúüvwxyz';
const paraOrdenar = palabra => [...palabra].map(l => String.fromCharCode(65 + LETRAS.indexOf(l))).join('');
const enOrden = palabras => [...palabras].sort((a, b) => (paraOrdenar(a) < paraOrdenar(b) ? -1 : 1));
const principios = palabras => new Set([...palabras].flatMap(p => [...p].map((_, i) => p.slice(0, i + 1))));

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const hacer = (sesion, nombre, ...palabras) => palabras.forEach(palabra => sesion.ejecutar(nombre, { palabra }));

function sesionCon(...palabras) {
	const sesion = new Sesion(trie, { variante: 'clasico' });
	hacer(sesion, 'insertar', ...palabras);
	return sesion;
}

/** Todos los nodos por lo que se lee hasta ellos: { texto: ¿tiene marca de fin? }. */
function nodosDe(nodo, texto = '') {
	return Object.assign({ [texto]: nodo.fin }, ...nodo.hijos.map(h => nodosDe(h, texto + h.letras.map(l => l.v).join(''))));
}

/** Lo mismo, pero leyendo solo el dibujo: enlaces, letras y contornos dobles. */
function nodosDibujados({ piezas }) {
	const lista = [...piezas.values()];
	const letras = lista.filter(p => p.tipo === 'valor' && !/^(cinta|salida)/.test(p.clave));
	const leidos = {};
	(function leer(nodo, texto) {
		leidos[texto] = Boolean(nodo.doble);
		for (const sale of lista.filter(p => p.tipo === 'arista' && p.de === nodo.clave)) {
			const tira = piezas.get(sale.a);
			const dentro = letras.filter(l => Math.abs(l.x - tira.x) < tira.w / 2 && Math.abs(l.y - tira.y) < 2).sort((a, b) => a.x - b.x);
			const llega = lista.find(p => p.tipo === 'arista' && p.de === tira.clave);
			leer(piezas.get(llega.a), texto + dentro.map(l => l.texto).join(''));
		}
	})(piezas.get(piezas.get('puntero:raíz').a), '');
	return leidos;
}

// ---- Pruebas ----------------------------------------------------------------------

test('guarda, encuentra y olvida lo mismo que un conjunto', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const guardadas = new Set();
		alAzar(trie, 'clasico', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { palabra }) {
			const claves = clavesDe(sesion);
			const estaba = guardadas.has(palabra);
			if (nombre === 'insertar' && !claves.includes('lleno')) {
				assert.equal(claves.includes('insertar.repetida'), estaba, contexto);
				guardadas.add(palabra);
			}
			if (nombre === 'buscar') {
				assert.equal(claves.includes('buscar.si'), estaba, contexto);
				assert.equal(claves.includes('buscar.prefijo'), !estaba && principios(guardadas).has(palabra), contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(claves.includes('eliminar.marca'), estaba, contexto);
				guardadas.delete(palabra);
			}
			if (nombre === 'vaciar') {
				guardadas.clear();
			}
			assert.deepEqual(sesion.modelo.palabras(), enOrden(guardadas), contexto);
			// Hay un nodo por cada principio distinto, y ninguno más.
			const nodos = nodosDe(sesion.modelo.raiz);
			assert.deepEqual(Object.keys(nodos).sort(), ['', ...principios(guardadas)].sort(), contexto);
			Object.entries(nodos).forEach(([texto, fin]) => assert.equal(fin, guardadas.has(texto), `${contexto}: la marca de «${texto}»`));
		} });
	}
});

test('autocompletar y leer todas sacan justo las que tocan, por orden alfabético', () => {
	let hechas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(trie, 'clasico', { semilla: semilla + 100, revisar(sesion, contexto, nombre, { palabra = '' }) {
			if (!['autocompletar', 'listar'].includes(nombre)) {
				return;
			}
			const esperadas = enOrden(sesion.modelo.palabras().filter(p => p.startsWith(palabra)));
			const salida = [...ultima(sesion).figura.piezas.values()].filter(p => p.clave.startsWith('salida/s')).map(p => p.texto);
			assert.deepEqual(salida.filter(Boolean), esperadas, contexto);
			hechas += esperadas.length > 0 ? 1 : 0;
		} });
	}
	assert.ok(hechas > SEMILLAS);
});

test('el dibujo de cada paso enseña los nodos, las letras y las marcas que hay', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(trie, 'clasico', { semilla: semilla + 200, operaciones: 25, revisar(sesion, contexto) {
			assert.deepEqual(nodosDibujados(ultima(sesion).figura), nodosDe(sesion.modelo.raiz), contexto);
			// En los pasos intermedios, las palabras del dibujo son las que dice la descripción.
			sesion.traza.forEach((cuadro, i) => {
				const dibujadas = Object.entries(nodosDibujados(cuadro.figura)).filter(([, fin]) => fin).map(([texto]) => texto);
				const descritas = cuadro.descripcion.match(/guardadas: ([^.]*)\./)?.[1].split(', ') || [];
				assert.deepEqual(dibujadas.sort(), descritas.sort(), `${contexto}, paso ${i + 1}`);
			});
		} });
	}
});

test('la forma no depende del orden en que entran las palabras', () => {
	const palabras = ['casa', 'casas', 'caso', 'cosa', 'sol', 'solar', 'árbol', 'niño'];
	const forma = nodosDe(sesionCon(...palabras).modelo.raiz);
	assert.deepEqual(nodosDe(sesionCon(...palabras.toReversed()).modelo.raiz), forma);
	const conDeMas = sesionCon('cas', ...palabras, 'casero', 'nido');
	hacer(conDeMas, 'eliminar', 'casero', 'cas', 'nido');
	assert.deepEqual(nodosDe(conDeMas.modelo.raiz), forma, 'eliminar no deja rastro');
});

test('buscar lee como mucho las letras de la palabra, haya las que haya guardadas', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(trie, 'clasico', { semilla: semilla + 300, revisar(sesion, contexto, nombre, { palabra }) {
			if (nombre === 'buscar') {
				const { letras } = ultima(sesion).cuenta;
				assert.ok(letras <= palabra.length, contexto);
				assert.ok(letras === palabra.length || clavesDe(sesion).includes('buscar.falta'), contexto);
			}
		} });
	}
});

test('se crean y se borran solo los nodos que no comparte nadie', () => {
	const sesion = sesionCon('casa', 'casas', 'cosa');
	hacer(sesion, 'insertar', 'casero');
	assert.equal(ultima(sesion).cuenta.creados, 3);
	hacer(sesion, 'eliminar', 'casa');
	assert.equal(ultima(sesion).cuenta.borrados, undefined, '«casas» sigue pasando por ahí');
	hacer(sesion, 'eliminar', 'casero');
	assert.equal(ultima(sesion).cuenta.borrados, 3);
	assert.ok(clavesDe(sesion).includes('eliminar.masRamas'));
	hacer(sesion, 'insertar', 'casa');
	assert.ok(clavesDe(sesion).includes('insertar.soloMarca'));
	hacer(sesion, 'eliminar', 'casas');
	assert.ok(clavesDe(sesion).includes('eliminar.otroFin'), 'se para en «casa», que es una palabra');
});

test('las tildes y la eñe son letras distintas y van en su sitio', () => {
	const sesion = sesionCon('nube', 'ñu', 'oca', 'papa', 'papá', 'pi', 'pie', 'más', 'masa');
	assert.deepEqual(sesion.modelo.palabras(), ['masa', 'más', 'nube', 'ñu', 'oca', 'papa', 'papá', 'pi', 'pie']);
	hacer(sesion, 'buscar', 'ná');
	assert.ok(clavesDe(sesion).includes('buscar.falta'));
});

test('al eliminar, no se pregunta por qué se queda un nodo si hay dos motivos', () => {
	const alQuitar = (quitada, ...palabras) => {
		const sesion = sesionCon(...palabras);
		hacer(sesion, 'eliminar', quitada);
		return sesion.traza.find(c => c.clave === 'eliminar.otroFin');
	};
	assert.equal(alQuitar('casas', 'casa', 'casas').respuesta, 2, 'solo tiene la marca');
	assert.equal(alQuitar('casas', 'casa', 'casas', 'casal').respuesta, undefined, 'tiene la marca y otra rama');
});
