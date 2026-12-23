// Cada nodo tiene dos pisos: arriba, el mapa de cuatro bits; abajo, las casillas
// que de verdad existen. El color del mapa es el del trozo que se lee en ese nivel.

import { colocarArbol } from '../../../vista/disposicion.js';
import { NIVELES, clavesEn, enBits, esCubeta, esNodo, trozosDe } from './modelo.js';

const BIT = 32;
const CASILLA = 46;
const ALTO = 116;
const NIVEL = ALTO + 32;
const ALTO_CUBETA = 66;
const TONOS = ['a', 'b', 'c'];

const anchoDe = x => (esCubeta(x) ? x.claves.length * CASILLA : Math.max(4 * BIT, x.casillas.length * CASILLA)) + 20;
const hijosDe = x => (esNodo(x) ? x.casillas.filter(h => esNodo(h) || esCubeta(h)) : []);

export function dibujar(l, m, ajustes = {}) {
	for (const { nodo, x, nivel } of colocarArbol(m.raiz, hijosDe, anchoDe, 22)) {
		if (esCubeta(nodo)) {
			dibujarCubeta(l, nodo, x, nivel * NIVEL);
		}
		else {
			dibujarNodo(l, m, nodo, x, nivel, ajustes.uniones);
		}
	}
	dibujarHash(l, m);
}

// ---- Nodos ------------------------------------------------------------------------

/** y es siempre el borde de arriba. */
function dibujarNodo(l, m, nodo, x, nivel, uniones) {
	const y = nivel * NIVEL;
	const centroBit = t => x + (t - 1.5) * BIT;
	const centroCasilla = i => x + (i - (nodo.casillas.length - 1) / 2) * CASILLA;
	l.region(nodo.id, x, y + ALTO / 2, anchoDe(nodo), ALTO);
	l.rotulo(`${nodo.id}.nombre`, x, y + 12, nivel === 0 ? 'raíz' : nodo.camino.map(enBits).join(' '), { clase: 'fuerte' });
	nodo.mapa.forEach((bit, t) => {
		l.casilla(`${nodo.id}.bit[${t}]`, centroBit(t), y + 49, { w: BIT, h: 26, texto: bit, tono: bit ? TONOS[nivel] : 'vacio', indice: enBits(t), ladoIndice: 'arriba' });
	});
	nodo.casillas.forEach((hay, i) => {
		dibujarOcupante(l, `${nodo.id}.c[${i}]`, hay, centroCasilla(i), y + 93);
	});
	if (nodo.casillas.length === 0) {
		l.rotulo(`${nodo.id}.vacio`, x, y + 93, 'sin casillas');
	}
	// La unión entre un bit y su casilla no se guarda en ningún sitio: se deduce contando.
	let i = 0;
	nodo.mapa.forEach((bit, t) => {
		const mirando = nodo === m.actual && m.unida === t;
		if (bit && (uniones || mirando)) {
			l.linea(`${nodo.id}.union[${t}]`, centroBit(t), y + 63, centroCasilla(i), y + 75, { estado: mirando ? 'activo' : undefined, tono: 'tenue' });
		}
		i += bit;
	});
}

function dibujarOcupante(l, id, hay, x, y) {
	const enlaza = esNodo(hay) || esCubeta(hay);
	l.casilla(id, x, y, { w: CASILLA, h: 34, tono: enlaza ? 'vacio' : 'normal' });
	if (enlaza) {
		l.arista(`${hay.id}.llega`, id, hay.id, { puerto: 'centro', puertoFin: 'arriba' });
	}
	else {
		l.valor(hay, x, y, { w: CASILLA - 8, h: 26 });
	}
}

function dibujarCubeta(l, cubeta, x, y) {
	l.region(cubeta.id, x, y + ALTO_CUBETA / 2, anchoDe(cubeta), ALTO_CUBETA, { trazo: 'discontinuo' });
	l.rotulo(`${cubeta.id}.nombre`, x, y + 13, 'cubeta', { clase: 'fuerte' });
	cubeta.claves.forEach((clave, i) => {
		const cx = x + (i - (cubeta.claves.length - 1) / 2) * CASILLA;
		l.casilla(`${cubeta.id}.c[${i}]`, cx, y + 42, { w: CASILLA, h: 34 });
		l.valor(clave, cx, y + 42, { w: CASILLA - 8, h: 26 });
	});
}

// ---- El hash de la clave, partido en trozos -------------------------------------------

const X_HASH = -304;

/** Va a la izquierda de la raíz, donde el árbol nunca llega. */
function dibujarHash(l, m) {
	l.reserva('hash.sitio', X_HASH + 87, 50, 176, 100);
	if (!m.clave) {
		return;
	}
	l.rotulo('hash.clave', X_HASH + 24, 12, 'Clave', { clase: 'titulo' });
	l.rotulo('hash.titulo', X_HASH + 118, 12, 'Hash', { clase: 'titulo' });
	const colocada = m.guardadas().some(d => d.id === m.clave.id);
	dibujarFila(l, 'trozo', 42, trozosDe(m.clave.v), colocada ? m.clave.v : null);
	if (!colocada) {
		l.valor(m.clave, X_HASH + 24, 42, { w: 40, h: 26 });
	}
	if (m.otra) {
		const [primera] = clavesEn(m.otra);
		dibujarFila(l, 'otro', 82, trozosDe(primera.v), primera.v);
	}
}

function dibujarFila(l, nombre, y, trozos, texto) {
	l.casilla(`${nombre}.clave`, X_HASH + 24, y, { w: 48, h: 34, lados: 'ninguno', tono: texto === null ? 'normal' : 'tenue', texto: texto ?? undefined });
	for (let i = 0; i < NIVELES; i++) {
		l.casilla(`${nombre}[${i}]`, X_HASH + 80 + i * 38, y, { w: 38, h: 34, tono: TONOS[i], texto: enBits(trozos[i]) });
	}
}
