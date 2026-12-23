import { alturaDe, corrienteCon } from './corriente.js';
import { esHoja } from '../../_comun/multicamino.js';

const NIVEL = 92;

export function dibujar(l, m) {
	ponerArbol(l, m);
	ponerSalida(l, m);
}

/** Al lado, un árbol de búsqueda corriente con las mismas claves. Los dos cuelgan de la misma altura. */
export function dibujarComparado(l, m) {
	if (m.raiz) {
		l.rotulo('titulo', 0, -40, `Árbol 2-3. Niveles: ${m.altura()}`, { clase: 'titulo' });
	}
	ponerArbol(l, m, { y: 0 });
	const raiz = corrienteCon(m.enOrden());
	if (raiz) {
		l.grupo('corriente', `Árbol corriente. Niveles: ${alturaDe(raiz)}`, g => g.arbol(raiz, { nivel: 50, separacion: 12 }), { donde: 'derecha', separacion: 60, alinear: 'inicio' });
	}
	ponerSalida(l, m);
}

/**
 * Sirve para cualquier árbol con varias claves por nodo. Las hojas no cambian de
 * altura: si aparece una raíz nueva, aparece encima.
 */
export function ponerArbol(l, m, opciones = {}) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const puestos = l.arbolMulti(m.raiz, { nivel: NIVEL, y: -NIVEL * (m.altura() - 1), separacion: 24, ...opciones });
	for (const { nodo } of puestos) {
		if (nodo.claves.length === 0 && !esHoja(nodo)) {
			// Un hueco tiene un solo hijo: el enlace sale de su centro.
			l.piezas.get(`${nodo.id}.h0`).puerto.dx = 0;
		}
	}
}

/** Lo que va saliendo al recorrer el árbol. */
export function ponerSalida(l, m) {
	if (m.salida?.length) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }), { alinear: 'inicio' });
	}
}
