// Cada valor tiene su columna, según su puesto en el orden. Un giro cambia filas y
// enlaces, pero nadie se mueve hacia los lados: así se ve que el orden no cambia.

import { dibujarArbol } from '../../_comun/arbol.js';
import { NODO } from '../../../vista/medidas.js';
import { nivelesJustos } from './modelo.js';

const COLUMNA = 56;
const COLUMNA_ESTRECHA = 48;
const FILA = { min: 26, max: 72 };
/** Alto del árbol por cada unidad de ancho. En el móvil el lienzo es casi cuadrado. */
const PROPORCION = 0.45;
const PROPORCION_ESTRECHA = 0.55;

export function dibujar(l, m) {
	if (!m.raiz) {
		dibujarArbol(l, m);
		return;
	}
	const columna = l.estrecho ? COLUMNA_ESTRECHA : COLUMNA;
	const proporcion = l.estrecho ? PROPORCION_ESTRECHA : PROPORCION;
	const nodos = m.nodos();
	const filas = m.filas ?? m.altura();
	const ancho = nodos.length * columna;
	const fila = Math.min(FILA.max, Math.max(FILA.min, ancho * proporcion / Math.max(1, filas - 1)));

	const x = new Map(nodos.map((n, i) => [n.id, i * columna]));
	ponerRama(l, m.raiz, 0, { x, fila });
	const centro = (nodos.length - 1) * columna / 2;
	if (m.filas) {
		// El encuadre no salta mientras el árbol crece o se encoge.
		l.reserva('sitio', centro, (filas - 1) * fila / 2, ancho, (filas - 1) * fila + NODO);
	}
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'arriba' });
	l.puntero('actual', m.actual && m.actual.id, { lado: 'abajo' });
	ponerCuentas(l, m, centro);
}

function ponerRama(l, n, nivel, medidas) {
	l.nodo(n.id, medidas.x.get(n.id), nivel * medidas.fila, { texto: n.v });
	for (const lado of ['izq', 'der'].filter(campo => n[campo])) {
		ponerRama(l, n[lado], nivel + 1, medidas);
		l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: true });
	}
}

function ponerCuentas(l, m, centro) {
	l.rotulo('niveles', centro, -96, `Niveles: ${m.altura()} (mínimo posible: ${nivelesJustos(m.tamano)})`, { clase: 'titulo' });
	if (m.pasada) {
		l.rotulo('pasada', centro, -118, `Giros de esta pasada: ${m.pasada.hechos} de ${m.pasada.giros}`, { clase: 'titulo' });
	}
	else if (m.filas) {
		l.reserva('pasada.sitio', centro, -118, 10, 20);
	}
}
