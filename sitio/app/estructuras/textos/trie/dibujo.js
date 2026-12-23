// El trie crece de izquierda a derecha, en el mismo sentido en que se lee. Así
// cada letra de la palabra queda justo encima de la rama que le toca.

import { medir } from '../../../vista/medidas.js';

const NODO = 26;
const FILA = 38;
/** Del centro de un nodo a sus letras, lo que ocupa cada letra y de ahí al nodo siguiente. */
const SALIDA = 28;
const LETRA = 26;
const LLEGADA = 20;

export function dibujar(l, m) {
	dibujarPalabras(l, m);
}

/**
 * @param {object} [opciones]
 * raiz: otra versión del mismo árbol, para dibujarla en su lugar.
 * juntas: las letras que aún no tienen rama van seguidas en la cinta.
 */
export function dibujarPalabras(l, m, { raiz = m.raiz, juntas = false } = {}) {
	const sitios = colocar(raiz);
	if (m.zona) {
		enmarcar(l, sitios, m.zona);
	}
	dibujarNodo(l, sitios, raiz, new Set(m.camino));
	l.puntero('raíz', raiz.id, { fijo: true, lado: 'izq' });
	if (m.palabra) {
		dibujarCinta(l, m, sitios, juntas);
	}
	if (m.salida) {
		// En el móvil van debajo, en renglones: al lado encogerían el árbol.
		l.grupo('salida', 'Palabras', g => dibujarSalida(g, m.salida, l.estrecho ? 4 : 1), { donde: l.estrecho ? 'abajo' : 'derecha', alinear: 'inicio', separacion: l.estrecho ? 30 : 44 });
	}
}

// ---- Dónde va cada cosa ---------------------------------------------------------

/** Cada palabra que acaba en una hoja ocupa una fila; los demás nodos, el centro de sus ramas. */
function colocar(raiz) {
	const sitios = new Map();
	let filas = 0;
	const poner = (nodo, x) => {
		sitios.set(nodo, { x, y: 0 });
		const alturas = nodo.hijos.map(h => poner(h, x + SALIDA + h.letras.length * LETRA + LLEGADA));
		const y = alturas.length > 0 ? (alturas[0] + alturas.at(-1)) / 2 : FILA * filas++;
		sitios.get(nodo).y = y;
		return y;
	};
	poner(raiz, 0);
	return sitios;
}

/** Centro de la letra número i de las que salen de un nodo. */
const centroLetra = (x, i) => x + SALIDA + (i + 0.5) * LETRA;

// ---- Piezas -----------------------------------------------------------------------

/** La tira lleva el nombre de su primera letra: si la rama se parte, esa mitad sigue siendo ella. */
const idTira = nodo => `${nodo.letras[0].id}.tira`;

function dibujarNodo(l, sitios, nodo, camino) {
	const { x, y } = sitios.get(nodo);
	l.nodo(nodo.id, x, y, { w: NODO, h: NODO, doble: nodo.fin, tono: nodo.tono });
	for (const hijo of nodo.hijos) {
		dibujarRama(l, nodo, hijo, x, sitios.get(hijo).y, camino.has(hijo) ? 'fuerte' : 'normal');
		dibujarNodo(l, sitios, hijo, camino);
	}
}

/** Las letras van en una tira a mitad de la rama: el enlace llega a ella y sigue. */
function dibujarRama(l, padre, hijo, x, y, tono) {
	const ancho = hijo.letras.length * LETRA;
	const tira = idTira(hijo);
	l.region(tira, x + SALIDA + ancho / 2, y, ancho, 28, { tono: 'vacio' });
	hijo.letras.forEach((letra, i) => l.valor(letra, centroLetra(x, i), y, { w: LETRA - 4, h: 22 }));
	l.arista(`${hijo.id}.sale`, padre.id, tira, { puertoFin: 'izq', flecha: false, tono });
	l.arista(`${hijo.id}.llega`, tira, hijo.id, { puerto: 'der', puertoFin: 'izq', flecha: false, tono });
}

/** La palabra, con cada letra encima de la rama por la que se ha pasado al leerla. */
function dibujarCinta(l, m, sitios, juntas) {
	const y = -70;
	const w = juntas ? LETRA : SALIDA + LETRA + LLEGADA;
	const centros = juntas ? centrosJuntos(m, sitios) : m.palabra.map((_, i) => centroLetra(i * w, 0));
	l.rotulo('cinta.titulo', centros[0] - w / 2, y - 30, m.titulo, { clase: 'titulo', ancla: 'inicio' });
	m.palabra.forEach((letra, i) => {
		const leida = i < m.leidas;
		l.casilla(`cinta[${i}]`, centros[i], y, { w, h: 34, lados: 'ninguno', tono: leida ? 'tenue' : 'normal', texto: leida ? letra.v : undefined });
		if (!leida) {
			l.valor(letra, centros[i], y, { w: LETRA - 4, h: 26 });
		}
	});
}

/** Cada trozo ya recorrido va sobre su rama; lo que falta, a continuación del último nodo. */
function centrosJuntos(m, sitios) {
	const centros = m.camino.slice(1).flatMap((nodo, k) => nodo.letras.map((_, i) => centroLetra(sitios.get(m.camino[k]).x, i)));
	const { x } = sitios.get(m.camino.at(-1));
	const recorridas = centros.length;
	return m.palabra.map((_, i) => centros[i] ?? centroLetra(x, i - recorridas));
}

/** Rodea todo lo que hay a partir de un nodo. */
function enmarcar(l, sitios, nodo) {
	const dentro = [];
	const reunir = n => {
		dentro.push(sitios.get(n));
		n.hijos.forEach(reunir);
	};
	reunir(nodo);
	const x1 = sitios.get(nodo).x - LLEGADA;
	const x2 = Math.max(...dentro.map(s => s.x)) + 22;
	const y1 = Math.min(...dentro.map(s => s.y)) - 19;
	const y2 = Math.max(...dentro.map(s => s.y)) + 19;
	l.region('zona', (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, { trazo: 'discontinuo' });
}

function dibujarSalida(l, salida, columnas) {
	const w = Math.max(76, ...salida.map(p => medir(p.v) + 24));
	salida.forEach((palabra, i) => {
		const x = (i % columnas) * w;
		const y = Math.floor(i / columnas) * 30;
		l.casilla(`salida[${i}]`, x, y, { w, h: 30, lados: 'ninguno' });
		l.valor(palabra, x, y, { w: w - 8, h: 22 });
	});
}
