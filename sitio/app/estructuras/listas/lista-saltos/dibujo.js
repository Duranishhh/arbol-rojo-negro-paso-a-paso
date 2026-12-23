// La misma lista, tumbada o de pie. Cada nodo es una torre: el valor en la base y
// un hueco por nivel, del que sale el enlace al siguiente de ese nivel.

import { anchoNodo } from '../../../vista/medidas.js';

const ANCHO_CABECERA = 86;

// sitio: dónde va el hueco de un nivel en la torre i; el nivel 0 es la base.
const FILA = {
	alto: 36, hueco: { w: 38, h: 26 },
	paso: i => (i === 0 ? 0 : 14 + i * 80),
	sitio: (en, nivel) => [en, nivel === 0 ? 0 : -(2 + nivel * 44)],
	torre: (en, altura, ancho) => [en, -(altura * 44 + 2 + 19 - 24) / 2, ancho + 8, altura * 44 + 2 + 19 + 24],
	llega: 'izq', rodeo: { ruta: 'sobre', desvio: -21 }, actual: 'abajo',
	nivel: nivel => [-ANCHO_CABECERA / 2 - 14, -(2 + nivel * 44), 'fin'], monedas: { donde: 'abajo', separacion: 26 }
};
const COLUMNA = {
	alto: 32, hueco: { w: 36, h: 22 },
	paso: i => i * 44,
	sitio: (en, nivel) => [nivel === 0 ? 0 : 20 + nivel * 62, en],
	torre: (en, altura, ancho) => [(20 + altura * 62 + 25 - ancho / 2 - 4) / 2, en, 20 + altura * 62 + 25 + ancho / 2 + 4, 40],
	llega: 'arriba', rodeo: { ruta: 'der', desvio: -18 }, actual: 'izq',
	nivel: nivel => [20 + nivel * 62, -34, 'medio'], monedas: { donde: 'derecha', separacion: 26 }
};

export const enFila = (l, m) => dibujar(l, m, FILA);
export const enColumna = (l, m) => dibujar(l, m, COLUMNA);

function dibujar(l, m, eje) {
	const torres = [m.cabecera, ...m.visibles];
	const mayor = Math.max(...torres.map(n => n.sig.length));
	for (let nivel = 1; nivel <= mayor; nivel++) {
		const [x, y, ancla] = eje.nivel(nivel);
		l.rotulo(`nivel${nivel}`, x, y, `Nivel ${nivel}`, { ancla });
	}
	torres.forEach((n, i) => dibujarTorre(l, n, eje.paso(i), eje));
	torres.forEach((n, i) => dibujarEnlaces(l, n, torres.slice(i + 1), eje));
	l.puntero('actual', m.actual?.id, { lado: eje.actual });
	if (m.monedas.length) {
		l.grupo('moneda', 'Lanzamientos', g => m.monedas.forEach((c, i) => {
			g.nodo(c.id, ...(eje === FILA ? [i * 72, 0] : [0, i * 48]), { texto: c.cara ? 'cara' : 'cruz', w: 60, h: 34, tono: c.cara ? 'a' : 'normal' });
		}), eje.monedas);
	}
}

function dibujarTorre(l, n, en, eje) {
	const cabecera = n.v === undefined;
	const ancho = cabecera ? ANCHO_CABECERA : Math.max(52, anchoNodo(n.v));
	l.region(`${n.id}.torre`, ...eje.torre(en, n.sig.length, ancho), { tono: 'tenue' });
	l.nodo(n.id, ...eje.sitio(en, 0), { texto: cabecera ? 'cabecera' : n.v, forma: 'caja', w: ancho, h: eje.alto, tono: cabecera ? 'tenue' : 'normal' });
	n.sig.forEach((sig, i) => {
		l.ficha(`${n.id}.${i + 1}`, ...eje.sitio(en, i + 1), { h: eje.hueco.h, campos: [{ nombre: 'sig', enlace: true, nulo: !sig, w: eje.hueco.w }] });
	});
}

/** Un enlace que pasa de largo por una torre sin enganchar la rodea, para que no parezca que la toca. */
function dibujarEnlaces(l, n, detras, eje) {
	n.sig.forEach((sig, i) => {
		if (!sig) {
			return;
		}
		const nivel = i + 1;
		const seSalta = detras.slice(0, detras.indexOf(sig)).some(otro => otro.sig.length >= nivel);
		l.arista(`${n.id}.sig${nivel}`, `${n.id}.${nivel}`, `${sig.id}.${nivel}`, seSalta ? eje.rodeo : { puerto: 'sig', puertoFin: eje.llega });
	});
}
