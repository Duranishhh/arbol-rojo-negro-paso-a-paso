import { dibujarArbol } from '../../_comun/arbol.js';
import { dibujarEnNiveles } from './niveles.js';
import { esRojo } from './modelo.js';

/** Solo el árbol. */
export function dibujar(l, m, ajustes) {
	ponerArbol(l, m, ajustes);
	ponerSalida(l, m);
}

/** El árbol y, a su derecha, el árbol 2-3 que representa. */
export function dibujarDoble(l, m, ajustes) {
	ponerArbol(l, m, ajustes);
	l.grupo('dos-tres', 'El mismo árbol, como árbol 2-3', g => {
		if (m.raiz) {
			g.arbolMulti(agrupar(m.raiz), { nivel: 84, separacion: 20 });
		}
		else {
			g.rotulo('vacio', 0, 0, 'vacío', { ancla: 'inicio' });
		}
	}, { donde: 'derecha', separacion: 56, alinear: 'inicio' });
	ponerSalida(l, m);
}

/** Cada enlace rojo se pinta como el nodo al que llega. */
function ponerArbol(l, m, { horizontales }) {
	if (!m.raiz) {
		dibujarArbol(l, m);
	}
	else if (horizontales) {
		dibujarEnNiveles(l, m);
	}
	else {
		l.arbol(m.raiz, {
			tono: n => (n.rojo ? 'rojo' : 'negro'),
			tonoArista: (padre, hijo) => (hijo.rojo ? 'rojo' : 'normal')
		});
	}
}

/** Lo que va saliendo al recorrer el árbol. */
function ponerSalida(l, m) {
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}

/** Junta un nodo con los que cuelgan de él por enlaces rojos: es un nodo del 2-3. */
function agrupar(raiz) {
	const claves = [];
	const hijos = [];
	(function recorrer(n) {
		for (const lado of ['izq', 'der']) {
			if (esRojo(n[lado])) {
				recorrer(n[lado]);
			}
			else if (n[lado]) {
				hijos.push(agrupar(n[lado]));
			}
			if (lado === 'izq') {
				claves.push({ id: n.id, v: n.v });
			}
		}
	})(raiz);
	// El nombre sale del nodo más antiguo: así el grupo es el mismo tras un giro.
	const masAntiguo = Math.min(...claves.map(c => Number(c.id.slice(1))));
	return { id: `grupo${masAntiguo}`, claves, hijos };
}
