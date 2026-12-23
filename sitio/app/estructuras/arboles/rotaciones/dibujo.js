// Cada valor tiene su columna: arriba, en la tira que los enseña en orden, y
// debajo, en el árbol. Un giro cambia los enlaces y las filas, pero nadie se mueve
// de su columna, y por eso el orden no puede cambiar.

import { dibujarArbol } from '../../_comun/arbol.js';
import { NODO } from '../../../vista/medidas.js';

const COLUMNA = 56;
const FILA = 68;
/** Entre la tira y el nivel 1 tiene que caber el puntero de la raíz. */
const TIRA = -92;
const TONOS = { A: 'a', B: 'b', C: 'c', D: 'd' };
/** A qué distancia del centro de un nodo pasa un enlace que lo rodea. */
const RODEO = 34;

export function dibujar(l, m) {
	if (!m.raiz) {
		dibujarArbol(l, m);
		return;
	}
	const { pos, x1, x2 } = l.fila('orden', m.orden.map(n => ({ id: `v${n.id}`, v: n.v, desde: `/${n.id}` })), { y: TIRA, w: COLUMNA, h: 36, indices: false });
	l.rotulo('titulo', x1 - 14, TIRA, 'En orden', { clase: 'titulo', ancla: 'fin' });

	const sitio = new Map(m.orden.map((n, i) => [n, { x: pos(i)[0], y: n.nivel * FILA }]));
	m.ramas.forEach(rama => dibujarRama(l, rama.letra, m.nodos(rama.raiz).map(n => sitio.get(n))));
	for (const [n, { x, y }] of sitio) {
		l.linea(`${n.id}.columna`, x, TIRA + 18, x, y - NODO / 2, { tono: 'tenue' });
		l.nodo(n.id, x, y, { texto: n.v });
	}
	for (const n of m.orden) {
		for (const lado of ['izq', 'der'].filter(campo => n[campo])) {
			l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: true, ...rodear(sitio, n, n[lado]) });
		}
	}
	for (let k = 0; k <= Math.max(...m.orden.map(n => n.nivel)); k++) {
		l.rotulo(`nivel${k}`, x2 + 24, k * FILA, `nivel ${k + 1}`, { ancla: 'inicio' });
	}
	l.puntero('raíz', m.raiz.id, { fijo: true });
}

/** Un fondo con su letra para cada rama que se mueve entera. */
function dibujarRama(l, letra, sitios) {
	const [xs, ys] = [sitios.map(s => s.x), sitios.map(s => s.y)];
	const [x1, x2] = [Math.min(...xs) - COLUMNA / 2 + 2, Math.max(...xs) + COLUMNA / 2 - 2];
	const [y1, y2] = [Math.min(...ys) - NODO / 2 - 7, Math.max(...ys) + NODO / 2 + 7];
	l.region(`rama.${letra}`, (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, { tono: TONOS[letra] });
	l.rotulo(`rama.${letra}.letra`, (x1 + x2) / 2, y2 + 12, letra, { clase: 'titulo' });
}

/** A mitad de un giro, un enlace puede tener otro nodo en medio: entonces se curva. */
function rodear(sitio, n, hijo) {
	const [p, h] = [sitio.get(n), sitio.get(hijo)];
	const [dx, dy] = [h.x - p.x, h.y - p.y];
	const largo = Math.hypot(dx, dy);
	for (const [otro, q] of sitio) {
		const avance = ((q.x - p.x) * dx + (q.y - p.y) * dy) / largo;
		// Distancia del otro nodo a la recta. El signo dice de qué lado queda.
		const aparte = ((q.x - p.x) * dy - (q.y - p.y) * dx) / largo;
		if (otro !== n && otro !== hijo && avance > 0 && avance < largo && Math.abs(aparte) < RODEO) {
			return { ruta: 'arco', curva: (aparte > 0 ? 1 : -1) * (RODEO - Math.abs(aparte)) / largo };
		}
	}
	return {};
}
