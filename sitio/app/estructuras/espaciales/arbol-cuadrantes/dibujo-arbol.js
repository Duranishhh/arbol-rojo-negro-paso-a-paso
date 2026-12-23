// El árbol de cuadros, igual para las dos variantes. Todo son cuadros, como en el
// plano: uno partido en cuatro lleva una cruz y del resto se encarga ponerHoja().

import { colocarArbol } from '../../../vista/disposicion.js';
import { SIGLAS } from './plano.js';

const PARTIDO = 26;
/** Los cuatro primeros van algo separados, para que quepa su nombre encima. */
const ANCHO_PRIMEROS = 30;

/**
 * anchoHoja(n): lo que ocupa a lo ancho un cuadro sin partir.
 * ponerHoja(n, x, y): lo dibuja y devuelve su pieza.
 */
export function dibujarCuadros(l, raiz, { anchoHoja, ponerHoja, nivel = 70, separacion = 8 }) {
	const ancho = n => (n.hijos ? PARTIDO : anchoHoja(n));
	const primeros = raiz.hijos || [];
	const puestos = colocarArbol(raiz, n => n.hijos || [], n => (primeros.includes(n) ? Math.max(ANCHO_PRIMEROS, ancho(n)) : ancho(n)), separacion);
	const piezas = new Map();
	for (const { nodo, x, nivel: k } of puestos) {
		piezas.set(nodo, nodo.hijos ? l.nodo(nodo.id, x, k * nivel, { forma: 'caja', w: PARTIDO, h: PARTIDO, texto: '+' }) : ponerHoja(nodo, x, k * nivel));
	}
	for (const { nodo, x, padre, indice, nivel: k } of puestos.filter(p => p.padre)) {
		const pieza = piezas.get(nodo);
		l.arista(`${padre.id}.h${indice}`, padre.id, pieza.id, { flecha: false, puerto: 'abajo', puertoFin: 'arriba' });
		if (k === 1) {
			l.rotulo(`siglas${indice}`, x, nivel - pieza.h / 2 - 13, SIGLAS[indice], { clase: 'mono' });
		}
	}
	const izquierda = Math.min(...puestos.map(({ nodo, x }) => x - piezas.get(nodo).w / 2)) - 18;
	const niveles = Math.max(...puestos.map(p => p.nivel));
	for (let k = 0; k <= niveles; k++) {
		const { lado } = puestos.find(p => p.nivel === k).nodo;
		l.rotulo(`lado${k}`, izquierda, k * nivel, `${lado} × ${lado}`, { ancla: 'fin' });
	}
}

/**
 * Un cuadro pequeño, sin nada escrito. Su estado se ve en un marco que lo rodea,
 * porque dentro, sobre el color oscuro, no se distinguiría.
 */
export function cuadrito(l, n, x, y, medida, tono) {
	enmarcar(l, n.id, x, y, medida);
	return l.region(`hoja.${n.id}`, x, y, medida, medida, { tono });
}

/** El marco de una pieza que está señalada en este paso. */
export function enmarcar(l, id, x, y, medida) {
	if (l.estados.has(id)) {
		l.region(id, x, y, medida + 9, medida + 9);
	}
}
