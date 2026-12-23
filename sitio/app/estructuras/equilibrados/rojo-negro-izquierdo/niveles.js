// Dibuja el árbol con los enlaces rojos en horizontal. Cada nodo se coloca a la
// altura de su nivel negro, y de izquierda a derecha en el orden de los valores.
// Así un negro y su rojo quedan pegados, como un solo nodo de un árbol 2-3, y un
// giro no mueve a nadie de su columna.

import { anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { esRojo } from './modelo.js';

const ALTO = 84;
const COLUMNA = 36;
const ENTRE_VECINOS = 30;

export function dibujarEnNiveles(l, m) {
	const nodos = m.nodos();
	const niveles = new Map(nodos.map(n => [n, m.nivel(n)]));
	const ancho = n => anchoNodo(mostrar(n.v));
	const ultimo = new Map();
	let x = 0;
	for (const n of nodos) {
		const nivel = niveles.get(n);
		const vecino = ultimo.get(nivel);
		x = Math.max(x + COLUMNA, vecino ? vecino.x + (vecino.w + ancho(n)) / 2 + ENTRE_VECINOS : 0);
		ultimo.set(nivel, { x, w: ancho(n) });
		l.nodo(n.id, x, -nivel * ALTO, { texto: n.v, tono: n.rojo ? 'rojo' : 'negro' });
	}
	for (const n of nodos) {
		for (const lado of ['izq', 'der']) {
			if (n[lado]) {
				// Los que bajan entran por arriba: así no rozan a los vecinos de su destino.
				const estilo = esRojo(n[lado]) ? { tono: 'rojo', ...rodeo(l, niveles, n, n[lado]) } : { puertoFin: 'arriba' };
				l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: false, ...estilo });
			}
		}
	}
}

/**
 * Un enlace rojo con otros nodos de su fila en medio los rodea en arco: por debajo
 * en la fila de abajo, donde no estorba a nadie, y por encima en las demás. Solo
 * ocurre a mitad de una operación, cuando hay más de dos en fila.
 */
function rodeo(l, niveles, n, hijo) {
	const nodos = [...niveles.keys()];
	const [desde, hasta] = [nodos.indexOf(n), nodos.indexOf(hijo)].sort((a, b) => a - b);
	const enMedio = nodos.slice(desde + 1, hasta).filter(x => niveles.get(x) === niveles.get(n)).length;
	if (enMedio === 0) {
		return {};
	}
	const ancho = l.piezas.get(hijo.id).x - l.piezas.get(n.id).x;
	const alto = Math.min(0.3 * Math.abs(ancho), 26 * (enMedio + 1));
	return { ruta: 'arco', curva: (niveles.get(n) === 1 ? alto : -alto) / ancho };
}
