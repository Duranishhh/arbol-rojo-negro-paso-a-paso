import { colocarArbol } from '../../../vista/disposicion.js';
import { NODO } from '../../../vista/medidas.js';
import { altura, caminoDerecho } from './modelo.js';

const HERMANOS = 28;
const ENTRE_ZONAS = 56;
const TITULO = 50;
// El segundo montículo y los enlaces del camino derecho llevan su propio color.
const TONO_OTRO = 'd';
const TONO_CAMINO = 'b';

/** La unión y los dos trozos que faltan, uno al lado del otro. */
export function dibujar(l, m, ajustes = {}) {
	const hijos = ajustes.nulos ? conHuecos : n => [n.izq, n.der];
	const zona = (raiz, nombre, titulo) => (raiz ? medir({ raiz, nombre, titulo }, hijos) : null);
	const unido = zona(m.raiz, 'unido', m.titulos && 'Unido hasta ahora');
	const trozos = m.trozos.map((raiz, i) => zona(raiz, `trozo${i}`, m.titulos?.[i])).filter(Boolean);
	// Un montículo muy hondo se aprieta para que los números no se encojan.
	const nivel = Math.max(0, ...m.raices().map(altura)) > 7 ? 54 : 68;

	if (!unido && trozos.length === 0) {
		l.nulo('vacio', 0, 0, { texto: 'vacío' });
		return;
	}
	if (l.estrecho && unido && trozos.length > 0) {
		dibujarFila(l, [unido], 0, nivel, hijos);
		dibujarFila(l, trozos, altura(m.raiz) * nivel + TITULO + 10, nivel, hijos);
		return;
	}
	dibujarFila(l, [unido, ...trozos].filter(Boolean), 0, nivel, hijos);
}

function conHuecos(n) {
	const hueco = lado => ({ hoja: true, hueco: true, id: `${n.id}.${lado}.nulo` });
	return n.hoja ? [] : [n.izq || hueco('izq'), n.der || hueco('der')];
}

function medir(zona, hijos) {
	const ancho = n => (n.hoja ? 20 : NODO);
	const puestos = colocarArbol(zona.raiz, hijos, ancho, HERMANOS);
	return {
		...zona,
		x1: Math.min(...puestos.map(p => p.x - ancho(p.nodo) / 2)),
		x2: Math.max(...puestos.map(p => p.x + ancho(p.nodo) / 2))
	};
}

function dibujarFila(l, zonas, y, nivel, hijos) {
	// El título también ocupa: un trozo de un solo nodo es más estrecho que su nombre.
	const anchos = zonas.map(z => Math.max(z.x2 - z.x1, z.titulo ? z.titulo.length * 8 : 0));
	let borde = -(anchos.reduce((a, b) => a + b, 0) + ENTRE_ZONAS * (zonas.length - 1)) / 2;
	zonas.forEach((z, i) => {
		const centro = borde + anchos[i] / 2;
		dibujarZona(l, z, centro - (z.x1 + z.x2) / 2, y, nivel, hijos);
		if (z.titulo) {
			l.rotulo(`titulo.${z.nombre}`, centro, y - TITULO, z.titulo, { clase: 'nota' });
		}
		borde += anchos[i] + ENTRE_ZONAS;
	});
}

function dibujarZona(l, { raiz }, x, y, nivel, hijos) {
	const camino = new Set(caminoDerecho(raiz).map(n => n.id));
	l.arbol(raiz, {
		x, y, nivel, hijos, separacion: HERMANOS, w: NODO,
		tono: n => (n.otro ? TONO_OTRO : 'normal'),
		insignia: n => n.d ?? '?',
		insigniaEn: () => 'arriba-der',
		insigniaGrande: true,
		tonoArista: (padre, hijo, lado) => (lado === 1 && camino.has(hijo.id) ? TONO_CAMINO : 'normal')
	});
}
