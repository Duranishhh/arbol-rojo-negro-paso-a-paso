import { dibujarGrafo } from '../../_comun/grafo.js';
import { colocarArbol } from '../../../vista/disposicion.js';
import { pieza } from './modelo.js';

/** Bastan seis: con doce vértices no salen más grupos de dos o más. */
const TONOS = ['a', 'd', 'b', 'c', 'rojo', 'negro'];
/** El de quien está solo. No es «normal» para que ningún estado cambie su relleno. */
const SIN_COMPANIA = 'vacio';

const tonoDe = (m, id) => {
	const grupo = m.grupoDe(id);
	return grupo && (grupo.solo ? SIN_COMPANIA : TONOS[grupo.color - 1]);
};

/** Los dos extremos de la misma componente: la arista toma su color. */
const tonoArista = m => e => {
	const [p, q] = [tonoDe(m, e.de), tonoDe(m, e.a)];
	return p === q && p !== 'negro' ? p : undefined;
};

function zonaDe(m, ajustes) {
	if (m.vertices.length === 0) {
		return { x1: -100, x2: 100, y1: -20, y2: 20 };
	}
	const sitios = m.vertices.map(v => ajustes.posiciones?.[v.id] || [v.x, v.y]);
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y1: Math.min(...ys) - 24, y2: Math.max(...ys) + 24 };
}

// ---- Con un recorrido: el grafo y la tabla de números -----------------------------

export function dibujarNumeros(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { tono: v => tonoDe(m, v.id), insignia: v => m.numero[v.id], tonoArista: tonoArista(m) });
	if (m.contado && m.vertices.length > 0) {
		const { x1, x2, y2 } = zonaDe(m, ajustes);
		dibujarTabla(l, m, (x1 + x2) / 2, y2 + 78);
	}
}

/** Una columna por vértice: la letra arriba y su número debajo. */
function dibujarTabla(l, m, centro, y) {
	const ANCHO = 36;
	const n = m.vertices.length;
	const x = i => centro + 30 + (i - (n - 1) / 2) * ANCHO;
	const izquierda = x(0) - ANCHO / 2 - 12;
	l.rotulo('tabla.titulo', izquierda, y - 46, `Componentes: ${m.cuantas()}`, { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('tabla.vertices', izquierda, y - ANCHO / 2 - 11, 'vértice', { ancla: 'fin' });
	l.rotulo('tabla.numeros', izquierda, y, 'número', { ancla: 'fin' });
	m.vertices.forEach((v, i) => {
		const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		l.casilla(`tabla.${v.id}`, x(i), y, { w: ANCHO, h: ANCHO, indice: v.v, ladoIndice: 'arriba', lados, tono: tonoDe(m, v.id) ?? 'vacio' });
		if (v.id in m.numero) {
			l.valor({ id: pieza(v), v: m.numero[v.id], desde: v.id }, x(i), y, { w: ANCHO - 10, h: ANCHO - 10 });
		}
	});
	l.puntero('repaso', m.repaso && `tabla.${m.repaso}`, { lado: 'abajo' });
}

// ---- Con uniones: el grafo y los árboles ------------------------------------------

export function dibujarUniones(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { tono: v => tonoDe(m, v.id) });
	if (m.cuantas() === 0) {
		return;
	}
	const { x1, x2, y1, y2 } = zonaDe(m, ajustes);
	if (l.estrecho || esAncho(m)) {
		dibujarArboles(l, m, x1, y2 + 44, Math.max(x2 - x1, ANCHO_ARBOLES));
	}
	else {
		dibujarArboles(l, m, x2 + 60, y1 + 6, ANCHO_ARBOLES);
	}
}

/** Un grafo ancho deja más sitio debajo que al lado. No depende de lo que se arrastre, para que los árboles no salten. */
function esAncho(m) {
	const { x1, x2 } = zonaDe(m, {});
	return x2 - x1 > 400;
}

const NODO = 36;
const NIVEL = 56;
const ANCHO_ARBOLES = 360;

/** Los árboles, uno tras otro. Cuando no caben en el ancho, se pasa al renglón siguiente. */
function dibujarArboles(l, m, x, y, ancho) {
	l.rotulo('arboles.titulo', x, y, `Componentes: ${m.cuantas()}`, { clase: 'titulo', ancla: 'inicio' });
	let [cursor, arriba, hondo] = [0, y + 36, 0];
	for (const arbol of m.raices().map(raiz => medirArbol(m, raiz))) {
		if (cursor > 0 && cursor + arbol.ancho > ancho) {
			arriba += hondo * NIVEL + 10;
			[cursor, hondo] = [0, 0];
		}
		for (const { nodo, x: dx, nivel, padre } of arbol.puestos) {
			l.nodo(pieza(nodo), x + cursor - arbol.izquierda + dx, arriba + nivel * NIVEL, { texto: nodo, w: NODO, h: NODO, tono: tonoDe(m, nodo) });
			if (padre) {
				l.arista(`${pieza(nodo)}.padre`, pieza(nodo), pieza(padre));
			}
		}
		cursor += arbol.ancho + 20;
		hondo = Math.max(hondo, arbol.niveles);
	}
}

function medirArbol(m, raiz) {
	const hijos = id => Object.keys(m.padre).filter(h => h !== id && m.padre[h] === id).sort();
	const puestos = colocarArbol(raiz, hijos, () => NODO, 16);
	const xs = puestos.map(p => p.x);
	const izquierda = Math.min(...xs) - NODO / 2;
	return { puestos, izquierda, ancho: Math.max(...xs) + NODO / 2 - izquierda, niveles: Math.max(...puestos.map(p => p.nivel)) + 1 };
}
