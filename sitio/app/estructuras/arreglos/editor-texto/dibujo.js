import { ESPACIO } from './escritura.js';

/** Sitio de cada letra en la hoja. */
export const LETRA = 26;
const RENGLON = 50;
const ALTO_LETRA = 30;
const MARGEN = 10;

export const anchoDeHoja = porFila => porFila * LETRA + 2 * MARGEN;

/** Un espacio no se ve; en el dibujo se marca con un punto a media altura. */
export const visible = letra => (letra.v === ' ' ? ESPACIO : letra.v);

/**
 * El texto tal y como se lee, con su cursor y la posición de cada letra debajo.
 * Empieza en x = 0 y su primer renglón, en y. Devuelve dónde acaba la hoja.
 */
export function dibujarHoja(l, letras, cursor, { porFila, y = 0, franjas = [] }) {
	const renglones = Math.max(1, Math.ceil(letras.length / porFila));
	const ancho = anchoDeHoja(porFila);
	const alto = renglones * RENGLON + 2;
	const sitio = i => [MARGEN + ((i % porFila) + 0.5) * LETRA, y + Math.floor(i / porFila) * RENGLON];

	l.rotulo('hoja.titulo', 0, y - ALTO_LETRA / 2 - 20, 'Lo que se lee', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('hoja.nota', 100, y - ALTO_LETRA / 2 - 20, `${ESPACIO} es un espacio. Se escribe con _`, { ancla: 'inicio' });
	l.region('hoja', ancho / 2, y - ALTO_LETRA / 2 - 4 + alto / 2, ancho, alto);
	franjas.forEach(franja => dibujarFranja(l, franja, porFila, sitio));
	letras.forEach((letra, i) => {
		const [cx, cy] = sitio(i);
		l.valor(letra, cx, cy, { clave: `${letra.id}.hoja`, w: LETRA - 2, h: ALTO_LETRA - 2, texto: visible(letra) });
		l.rotulo(`posicion.${i}`, cx, cy + ALTO_LETRA / 2 + 9, i, { clase: 'mono' });
	});
	dibujarCursor(l, cursor, letras.length, porFila, sitio);
	return y - ALTO_LETRA / 2 - 4 + alto;
}

/** El fondo de color de un trozo seguido de texto, que puede ocupar varios renglones. */
function dibujarFranja(l, { id, tono, desde, hasta }, porFila, sitio) {
	for (let i = desde, k = 0; i < hasta; k++) {
		const fin = Math.min(hasta, (Math.floor(i / porFila) + 1) * porFila);
		const [x1, y] = sitio(i);
		const w = (fin - i) * LETRA;
		l.region(`${id}.franja${k}`, x1 - LETRA / 2 + w / 2, y, w - 2, ALTO_LETRA, { tono });
		i = fin;
	}
}

/** Va a la izquierda de la letra que tiene su número; al final del texto, detrás de la última. */
function dibujarCursor(l, cursor, largo, porFila, sitio) {
	const alFinal = cursor === largo && largo > 0;
	const [cx, cy] = sitio(alFinal ? cursor - 1 : cursor);
	const x = cx + (alFinal ? 1 : -1) * LETRA / 2;
	l.linea('cursor', x, cy - ALTO_LETRA / 2 - 1, x, cy + ALTO_LETRA / 2 + 1, { estado: 'activo' });
}
