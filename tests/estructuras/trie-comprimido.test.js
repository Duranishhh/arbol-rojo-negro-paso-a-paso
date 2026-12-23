import test from 'node:test';
import assert from 'node:assert/strict';
import comprimido from '../../sitio/app/estructuras/textos/trie-comprimido/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: qué nodos hacen falta, según la definición -----------------------

const SEMILLAS = 20;
const enOrden = palabras => [...palabras].sort(new Intl.Collator('es').compare);

/** Un principio merece nodo si es una palabra guardada o si detrás de él pueden venir letras distintas. */
function nodosNecesarios(guardadas) {
	const necesarios = { '': false };
	for (const palabra of guardadas) {
		for (let n = 1; n <= palabra.length; n++) {
			const principio = palabra.slice(0, n);
			const siguientes = new Set([...guardadas].filter(p => p.startsWith(principio) && p.length > n).map(p => p[n]));
			if (guardadas.has(principio) || siguientes.size > 1) {
				necesarios[principio] = guardadas.has(principio);
			}
		}
	}
	return necesarios;
}

const nodosDeUnTrieNormal = guardadas => 1 + new Set([...guardadas].flatMap(p => [...p].map((_, i) => p.slice(0, i + 1)))).size;

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const hacer = (sesion, nombre, ...palabras) => palabras.forEach(palabra => sesion.ejecutar(nombre, { palabra }));

function sesionCon(...palabras) {
	const sesion = new Sesion(comprimido, { variante: 'radix' });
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
	const letras = lista.filter(p => p.tipo === 'valor' && !p.clave.startsWith('salida'));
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

test('guarda, encuentra y olvida lo mismo que un conjunto, con los nodos justos', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const guardadas = new Set();
		alAzar(comprimido, 'radix', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, { palabra }) {
			const claves = clavesDe(sesion);
			claves.forEach(c => vistas.add(c));
			const estaba = guardadas.has(palabra);
			if (nombre === 'insertar' && !claves.includes('lleno')) {
				assert.equal(claves.includes('insertar.repetida'), estaba, contexto);
				assert.equal(ultima(sesion).cuenta.letras, palabra.length, `${contexto}: cada letra se lee una vez`);
				guardadas.add(palabra);
			}
			if (nombre === 'buscar') {
				assert.equal(claves.includes('buscar.si'), estaba, contexto);
				assert.ok(ultima(sesion).cuenta.letras <= palabra.length, contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(claves.includes('eliminar.marca'), estaba, contexto);
				guardadas.delete(palabra);
			}
			if (nombre === 'vaciar') {
				guardadas.clear();
			}
			assert.deepEqual(sesion.modelo.palabras(), enOrden(guardadas), contexto);
			assert.deepEqual(nodosDe(sesion.modelo.raiz), nodosNecesarios(guardadas), contexto);
			assert.ok(guardadas.size === 0 || sesion.modelo.nodos().length <= 2 * guardadas.size, `${contexto}: menos del doble de nodos que de palabras, sin la raíz`);
		} });
	}
	['insertar.cuelga', 'insertar.separa', 'insertar.corta', 'eliminar.une', 'eliminar.otroFin'].forEach(clave => assert.ok(vistas.has(clave), `el azar no ha llegado a ${clave}`));
});

test('autocompletar saca las que tocan aunque el prefijo se acabe a mitad de una rama', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(comprimido, 'radix', { semilla: semilla + 100, revisar(sesion, contexto, nombre, { palabra = '' }) {
			if (!['autocompletar', 'listar'].includes(nombre)) {
				return;
			}
			clavesDe(sesion).forEach(c => vistas.add(c));
			const esperadas = enOrden(sesion.modelo.palabras().filter(p => p.startsWith(palabra)));
			const salida = [...ultima(sesion).figura.piezas.values()].filter(p => p.clave.startsWith('salida/s')).map(p => p.texto);
			assert.deepEqual(salida.filter(Boolean), esperadas, contexto);
		} });
	}
	assert.ok(vistas.has('completar.corta') && vistas.has('completar.zona') && vistas.has('completar.falta'));
});

test('el dibujo de cada paso enseña los nodos, las letras y las marcas que hay', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(comprimido, 'radix', { semilla: semilla + 200, operaciones: 25, revisar(sesion, contexto) {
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
	const palabras = ['romano', 'romanos', 'romance', 'rosa', 'rubí', 'roma', 'sol'];
	const forma = nodosDe(sesionCon(...palabras).modelo.raiz);
	assert.deepEqual(nodosDe(sesionCon(...palabras.toReversed()).modelo.raiz), forma);
	const conDeMas = sesionCon('rom', ...palabras, 'romanas', 'solar');
	hacer(conDeMas, 'eliminar', 'romanas', 'solar', 'rom');
	assert.deepEqual(nodosDe(conDeMas.modelo.raiz), forma, 'eliminar deshace justo lo que se hizo al insertar');
});

test('cada caso de insertar crea los nodos que promete', () => {
	const sesion = sesionCon('romano');
	const creados = palabra => {
		hacer(sesion, 'insertar', palabra);
		return ultima(sesion).cuenta.creados || 0;
	};
	assert.equal(creados('romanos'), 1, 'solo una rama nueva');
	assert.equal(creados('romance'), 2, 'un nodo en el corte y otro al final');
	assert.equal(creados('roma'), 1, 'solo el nodo del corte');
	assert.equal(creados('roman'), 0, 'el nodo ya separaba «romano» de «romance»');
	assert.ok(clavesDe(sesion).includes('insertar.soloMarca'));
});

test('al eliminar se une como mucho una vez, y nunca se une un nodo con marca', () => {
	const sesion = sesionCon('casa', 'casas', 'caso');
	hacer(sesion, 'eliminar', 'casa');
	assert.deepEqual(clavesDe(sesion).slice(-1), ['eliminar.une'], '«casa» tenía una sola rama');
	assert.deepEqual(nodosDe(sesion.modelo.raiz), { '': false, cas: false, casas: true, caso: true });
	hacer(sesion, 'insertar', 'cas');
	hacer(sesion, 'eliminar', 'caso');
	assert.ok(clavesDe(sesion).includes('eliminar.otroFin'), '«cas» se queda con una sola rama porque es una palabra');
	assert.deepEqual(nodosDe(sesion.modelo.raiz), { '': false, cas: true, casas: true });
	hacer(sesion, 'insertar', 'caspa');
	hacer(sesion, 'eliminar', 'cas');
	assert.ok(clavesDe(sesion).includes('eliminar.masRamas'), '«cas» deja de ser palabra, pero sigue separando otras dos');
	assert.deepEqual(nodosDe(sesion.modelo.raiz), { '': false, cas: false, casas: true, caspa: true });
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(comprimido, 'radix', { semilla: semilla + 300, revisar(s, contexto, nombre) {
			if (nombre === 'eliminar') {
				assert.ok(clavesDe(s).filter(c => c === 'eliminar.une').length <= 1, contexto);
			}
		} });
	}
});

test('las preguntas no delatan la respuesta: al eliminar no se pregunta por dónde sigue la palabra', () => {
	const sesion = sesionCon('camino', 'camisa', 'cosa', 'mar');
	const seguir = ['seguir', 'buscar.falta', 'buscar.separa', 'buscar.corta', 'buscar.sinMarca'];
	const preguntadas = (operacion, palabra) => {
		hacer(sesion, operacion, palabra);
		return sesion.traza.filter(c => seguir.includes(c.clave) && c.respuesta !== undefined).map(c => c.clave);
	};
	for (const palabra of ['sol', 'casa', 'camis', 'cami']) {
		assert.deepEqual(preguntadas('eliminar', palabra), [], palabra);
		assert.ok(preguntadas('buscar', palabra).length > 0, palabra);
	}
	// Sin ramas entre las que dudar tampoco se pregunta.
	assert.deepEqual(preguntadas('buscar', 'marea'), ['seguir']);
});

test('desplegado tiene los nodos de un trie normal y se leen las mismas palabras', () => {
	let hechas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(comprimido, 'radix', { semilla: semilla + 400, operaciones: 60, revisar(sesion, contexto, nombre) {
			const abierto = nombre === 'desplegar' && sesion.traza.find(c => ['desplegar.abre', 'desplegar.igual'].includes(c.clave));
			if (!abierto) {
				return;
			}
			hechas++;
			const palabras = sesion.modelo.palabras();
			const dibujados = nodosDibujados(abierto.figura);
			assert.equal(Object.keys(dibujados).length, nodosDeUnTrieNormal(palabras), contexto);
			assert.equal(abierto.datos.total.texto, String(nodosDeUnTrieNormal(palabras)), contexto);
			assert.deepEqual(Object.keys(dibujados).filter(t => dibujados[t]).sort(), [...palabras].sort(), contexto);
			// Al plegarlo vuelve a quedar como estaba.
			assert.equal(sesion.modelo.desplegado, false, contexto);
			assert.deepEqual(nodosDe(sesion.modelo.raiz), nodosNecesarios(new Set(palabras)), contexto);
		} });
	}
	assert.ok(hechas > SEMILLAS);
});
