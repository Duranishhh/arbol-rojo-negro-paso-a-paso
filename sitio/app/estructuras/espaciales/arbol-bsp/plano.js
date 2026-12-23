// Geometría del plano. Un tramo va de p a q y guarda en «recta» los extremos de la
// pared de la que salió: así todos sus trozos usan exactamente la misma recta.

export const LADO = 100;
export const CUADRO = [{ x: 0, y: 0 }, { x: LADO, y: 0 }, { x: LADO, y: LADO }, { x: 0, y: LADO }];

// Menor que cualquier distancia posible entre un cruce y una recta de coordenadas enteras.
const CASI_CERO = 1e-8;
const VUELTA = 2 * Math.PI;
const parteDecimal = x => x - Math.floor(x);

export const leerNumeros = texto => String(texto).match(/\d+/g).map(Number);
export const escribirPunto = ({ x, y }) => `${x}, ${y}`;
export const largo = ({ p, q }) => Math.hypot(q.x - p.x, q.y - p.y);

/** Distancia de un punto a la recta: positiva por delante, negativa por detrás y cero encima. */
export function altura({ p, q }, punto) {
	const d = ((q.x - p.x) * (punto.y - p.y) - (q.y - p.y) * (punto.x - p.x)) / largo({ p, q });
	return Math.abs(d) < CASI_CERO ? 0 : d;
}

/** Dónde queda un tramo respecto a una recta: delante, detras, recta o cruza. */
export function clasificar(recta, tramo) {
	const [a, b] = [altura(recta, tramo.p), altura(recta, tramo.q)];
	if (a === 0 && b === 0) {
		return 'recta';
	}
	if (a >= 0 && b >= 0) {
		return 'delante';
	}
	return a <= 0 && b <= 0 ? 'detras' : 'cruza';
}

/** El punto en el que el tramo que va de p a q cruza la recta. */
export function cruce(recta, { p, q }) {
	const [a, b] = [altura(recta, p), altura(recta, q)];
	const t = a / (a - b);
	return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
}

/** Las dos mitades de una región convexa, dada por sus esquinas. */
export function partirRegion(region, recta) {
	const mitades = { delante: [], detras: [] };
	region.forEach((p, i) => {
		const q = region[(i + 1) % region.length];
		const [a, b] = [altura(recta, p), altura(recta, q)];
		if (a >= 0) {
			mitades.delante.push(p);
		}
		if (a <= 0) {
			mitades.detras.push(p);
		}
		if (a * b < 0) {
			const c = cruce(recta, { p, q });
			mitades.delante.push(c);
			mitades.detras.push(c);
		}
	});
	return mitades;
}

/** La recta alargada hasta los bordes de la región. */
export function alargar(recta, region) {
	const enLaRecta = partirRegion(region, recta).delante.filter(c => Math.abs(altura(recta, c)) < 1e-6);
	const avance = c => (c.x - recta.p.x) * (recta.q.x - recta.p.x) + (c.y - recta.p.y) * (recta.q.y - recta.p.y);
	enLaRecta.sort((a, b) => avance(a) - avance(b));
	return { p: enLaRecta[0] || recta.p, q: enLaRecta.at(-1) || recta.q };
}

/** Distancia entre dos segmentos: cero si se cruzan. */
export function separacion(a, b) {
	if (clasificar(a, b) === 'cruza' && clasificar(b, a) === 'cruza') {
		return 0;
	}
	return Math.min(alSegmento(a, b.p), alSegmento(a, b.q), alSegmento(b, a.p), alSegmento(b, a.q));
}

/** Si dos segmentos de la misma recta comparten algo más que un extremo. */
export function montadas(a, b) {
	if (clasificar(a, b) !== 'recta') {
		return false;
	}
	const avance = c => ((c.x - a.p.x) * (a.q.x - a.p.x) + (c.y - a.p.y) * (a.q.y - a.p.y)) / largo(a);
	const [de, hasta] = [avance(b.p), avance(b.q)].sort((x, y) => x - y);
	return Math.min(hasta, largo(a)) - Math.max(de, 0) > CASI_CERO;
}

function alSegmento({ p, q }, punto) {
	const t = ((punto.x - p.x) * (q.x - p.x) + (punto.y - p.y) * (q.y - p.y)) / largo({ p, q }) ** 2;
	const s = Math.max(0, Math.min(1, t));
	return Math.hypot(p.x + s * (q.x - p.x) - punto.x, p.y + s * (q.y - p.y) - punto.y);
}

// ---- Lo que ve el observador ------------------------------------------------------
// La vuelta completa se estira en una franja de 0 a 1: en 0,5 queda lo que tiene de
// frente, a la izquierda lo de su izquierda y en las dos puntas, lo de su espalda.

/** El observador mira siempre hacia el centro del plano; desde el centro, hacia arriba. */
export function frente(ojo) {
	const [dx, dy] = [LADO / 2 - ojo.x, LADO / 2 - ojo.y];
	return dx === 0 && dy === 0 ? Math.PI / 2 : Math.atan2(dy, dx);
}

/** Los huecos [de, a] que ocupa un tramo en la franja: dos si pasa por la espalda. */
export function huecos(ojo, { p, q }) {
	const en = c => parteDecimal(0.5 + (frente(ojo) - Math.atan2(c.y - ojo.y, c.x - ojo.x)) / VUELTA);
	const [a, b] = [en(p), en(q)];
	const ancho = parteDecimal(b - a);
	const [de, w] = ancho <= 0.5 ? [a, ancho] : [b, 1 - ancho];
	return de + w <= 1 ? [[de, de + w]] : [[de, 1], [0, de + w - 1]];
}

/** Lo que queda de un hueco al taparle otro. */
export function recortar([de, a], [x, y]) {
	return [[de, Math.min(a, x)], [Math.max(de, y), a]].filter(([i, f]) => f - i > 1e-9);
}
