// El árbol y, si se quiere, también el disco: cada nodo es una página, y las
// páginas están donde cayeron, no en el orden del árbol.

import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

const ANCHO_DISCO = 900;
const ESQUINA = 9;

export function dibujarArbol(l, m, { huecos }, insignia) {
	l.rotulo('orden', 0, -58, `Orden ${m.orden}: hasta ${m.orden} hijos por nodo, de ${m.minimo} a ${m.maximo} claves`);
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	// Con más hijos por nodo el árbol es más ancho: los enlaces necesitan más caída
	// y, con el orden mayor, las casillas se estrechan para que quepa en un móvil.
	l.arbolMulti(m.raiz, { capacidad: huecos ? m.maximo : 0, ranura: m.orden < 6 ? 38 : 34, separacion: 18, nivel: 80 + 7 * m.orden, insignia });
	m.nodos().forEach(n => apartarDeEsquinas(l, n));
	if (m.salida?.length) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }), { alinear: 'inicio' });
	}
}

/** Las esquinas son redondas: un enlace que saliera justo de una no tocaría el nodo. */
function apartarDeEsquinas(l, nodo) {
	const tope = l.piezas.get(nodo.id).w / 2 - ESQUINA;
	nodo.hijos.forEach((_, i) => {
		const enlace = l.piezas.get(`${nodo.id}.h${i}`);
		enlace.puerto.dx = Math.max(-tope, Math.min(tope, enlace.puerto.dx));
	});
}

export function dibujarConDisco(l, m, ajustes) {
	dibujarArbol(l, m, ajustes, n => m.paginas.indexOf(n) + 1);
	l.grupo('disco', 'En el disco, por número de página', g => dibujarDisco(g, m));
}

function dibujarDisco(l, m) {
	const paginas = m.paginas.length ? m.paginas : [null];
	const textos = paginas.map(n => (n ? n.claves.map(c => mostrar(c.v)).join(' ') : ''));
	const w = Math.max(25 * m.maximo + 12, ...textos.map(t => medir(t) + 20));
	const porFila = Math.floor(ANCHO_DISCO / (w + 10));
	paginas.forEach((nodo, i) => {
		// Con el id del nodo, la página se señala a la vez que él.
		l.casilla(nodo ? nodo.id : `libre${i}`, (i % porFila) * (w + 10), Math.floor(i / porFila) * 66, {
			w, h: 36, indice: i + 1, texto: textos[i], tono: nodo ? 'normal' : 'vacio'
		});
	});
}
