// La pila de llamadas, igual en las tres variantes: un marco por llamada, la
// primera abajo. Todo va en un mismo lienzo, sin grupos, para que los resultados
// se vean viajar de un marco a otro.

import { medir } from '../../../vista/medidas.js';

const SEPARACION = 4;
/** Sitio para el rótulo «en marcha», a la izquierda. */
export const MARGEN = 104;
/** Del techo de la pila a su título. */
export const TITULO = 18;

export const altoPila = (marcos, h) => marcos * (h + SEPARACION);

/**
 * x: centro. suelo: altura de la base. alto: marcos para los que se deja sitio.
 * tope: marcos que caben; los libres se dibujan vacíos.
 * contenido(marco, x, y): lo que hay dentro de cada marco.
 */
export function dibujarPila(l, marcos, { x = 0, suelo = 0, w, h, alto, tope = 0, contenido }) {
	const izquierda = x - w / 2;
	const altura = i => suelo - altoPila(i + 0.5, h);
	const techo = suelo - altoPila(alto, h);
	const desborda = tope > 0 && marcos.length > tope;
	l.reserva('pila.sitio', x - MARGEN / 2, (techo + suelo) / 2, w + MARGEN, suelo - techo);
	l.rotulo('pila.titulo', izquierda, techo - TITULO - (desborda ? h + 14 : 0), 'Pila de llamadas', { clase: 'titulo', ancla: 'inicio' });
	l.linea('pila.suelo', izquierda - 8, suelo + 2, izquierda + w + 8, suelo + 2);
	for (let i = marcos.length; i < tope; i++) {
		l.casilla(`hueco${i}`, x, altura(i), { w, h, tono: 'vacio' });
	}
	if (marcos.length === 0 && !tope) {
		l.rotulo('pila.vacia', x, suelo - 16, 'vacía');
	}
	marcos.forEach((marco, i) => {
		// El que no cabe se queda flotando por encima de los demás.
		const y = altura(i) - (desborda && i === tope ? 12 : 0);
		l.casilla(marco.id, x, y, { w, h });
		contenido(marco, x, y);
	});
	const cima = marcos.at(-1);
	if (cima) {
		l.puntero('cima', cima.id, { fijo: true, lado: 'izq', texto: desborda ? 'no cabe' : 'en marcha' });
	}
}

/**
 * Un texto dentro de un marco. Es un valor suelto, que se lee bien sobre cualquier
 * fondo. x es su centro; con ancla «inicio», su borde izquierdo.
 */
export function escribir(l, id, x, y, texto, ancla = 'medio') {
	l.valor({ id, v: texto }, ancla === 'inicio' ? x + medir(texto) / 2 : x, y, { w: 10, h: 22 });
}

/** Un hueco dentro de un marco: vacío, con lo que se espera, o con un dato. */
export function dibujarHueco(l, id, x, y, dato, { w, h = 28, espera } = {}) {
	l.nodo(id, x, y, { forma: 'caja', w, h, tono: dato ? 'normal' : 'tenue', texto: dato || !espera ? null : espera });
	if (dato) {
		l.valor(dato, x, y, { w: w - 6, h: h - 6 });
	}
}
