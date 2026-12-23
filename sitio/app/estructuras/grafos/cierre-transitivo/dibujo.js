import { dibujarGrafo } from '../../_comun/grafo.js';
import { casilla } from './modelo.js';
import { curvaDe } from './curvas.js';

// De dónde sale cada sí: su color y cómo se explica debajo de la tabla.
const ORIGENES = { flecha: ['a', 'flecha del grafo'], deducido: ['d', 'deducido'], propio: ['b', 'él mismo'] };

export function dibujar(l, m, ajustes) {
	dibujarFlechas(l, m, ajustes);
	// La tabla se coloca respecto a los vértices: si contase los arcos, se movería con cada uno.
	const sitios = Object.values(sitiosDe(m, ajustes));
	const borde = Math.max(120, ...sitios.map(([x]) => x + 24)) + 70;
	const centro = sitios.length > 0 ? (Math.min(...sitios.map(([, y]) => y)) + Math.max(...sitios.map(([, y]) => y))) / 2 : 0;
	const { h } = medidas(m.vertices.length);
	l.grupo('tabla', '¿Quién llega a quién?', g => dibujarTabla(g, m, { x0: borde, y0: centro - m.vertices.length * h / 2 }), { donde: 'aqui' });
}

const sitiosDe = (m, ajustes) => Object.fromEntries(m.vertices.map(v => [v.id, ajustes.posiciones?.[v.id] || [v.x, v.y]]));

/** Las casillas menguan cuando hay muchos vértices. */
function medidas(n) {
	const [w, h] = n > 9 ? [29, 24] : n > 6 ? [34, 28] : [40, 32];
	return { w, h };
}

export function dibujarSoloTabla(l, m) {
	l.grupo('tabla', '¿Quién llega a quién?', g => dibujarTabla(g, m));
}

export function dibujarSoloGrafo(l, m, ajustes) {
	dibujarFlechas(l, m, ajustes);
}

/** El grafo de siempre y, con trazo discontinuo, los atajos que se han deducido. */
function dibujarFlechas(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	if (ajustes.deducidas === false) {
		return;
	}
	// Mientras se rellena una fila, las flechas de las demás solo estorban.
	const visibles = m.deducidas.filter(d => (m.origen ? d.de === m.origen : true));
	const sitios = sitiosDe(m, ajustes);
	for (const { id, de, a } of visibles) {
		const aSiMismo = de === a;
		if (!aSiMismo || !m.reflexivo) {
			// Una marca manda sobre el color de deducida, que si no la taparía.
			const tono = l.estados.has(id) ? 'normal' : ORIGENES.deducido[0];
			l.arista(id, de, a, { tono, trazo: 'discontinuo', ...(aSiMismo ? { ruta: 'lazo' } : { ruta: 'arco', curva: curvaDe(sitios, m.aristas, de, a) }) });
		}
	}
}

function dibujarTabla(l, m, { x0 = 0, y0 = 0 } = {}) {
	const n = m.vertices.length;
	if (n === 0) {
		l.rotulo('vacia', x0, y0, 'Sin vértices no hay parejas.', { ancla: 'inicio' });
		return;
	}
	const { w, h } = medidas(n);
	const x = i => x0 + (i + 0.5) * w;
	const y = i => y0 + (i + 0.5) * h;
	m.vertices.forEach((v, i) => {
		l.rotulo(`fila:${v.id}`, x0 - 15, y(i), v.v, { clase: 'fuerte' });
		l.rotulo(`columna:${v.id}`, x(i), y0 - 15, v.v, { clase: 'fuerte' });
	});
	m.vertices.forEach((v, f) => m.vertices.forEach((u, c) => {
		l.casilla(casilla(v.id, u.id), x(c), y(f), { w, h, lados: 'ninguno', ...queDice(m, v.id, u.id) });
	}));
	enmarcar(l, m, { x0, y0, w, h, n });
	dibujarClave(l, m, x0, y0 + n * h + 18);
}

/** Lo que pone en una casilla y su color: de dónde sale ese sí. */
function queDice(m, de, a) {
	if (!m.filas) {
		return { ...escrito(m.hayFlecha(de, a), 'a') };
	}
	if (m.llega(de, a)) {
		return escrito(true, m.hayFlecha(de, a) ? 'a' : m.reflexivo && de === a ? 'b' : 'd');
	}
	// Una fila sin terminar todavía no puede decir que no.
	const pendiente = m.hechas && !m.hechas.includes(de);
	return pendiente ? { tono: 'vacio' } : escrito(false);
}

const escrito = (si, tono) => (si ? { texto: 'sí', tono } : { texto: 'no', tono: 'vacio', mono: true });

/** La fila y la columna que se están leyendo. */
function enmarcar(l, m, { x0, y0, w, h, n }) {
	const marco = (id, x, y, ancho, alto) => l.valor({ id, v: '' }, x + ancho / 2, y + alto / 2, { w: ancho, h: alto, tono: 'marco', estado: 'activo' });
	const [f, c] = [m.mira.fila, m.mira.columna].map(id => m.vertices.findIndex(v => v.id === id));
	if (f >= 0) {
		marco('marco:fila', x0, y0 + f * h, n * w, h);
	}
	if (c >= 0) {
		marco('marco:columna', x0 + c * w, y0, w, n * h);
	}
}

/** Qué significa cada color y, en Warshall, qué escalas se han probado ya. */
function dibujarClave(l, m, x0, y) {
	const muestra = (que, x, fila) => {
		const [tono, nombre] = ORIGENES[que];
		l.casilla(`clave:${que}`, x0 + x + 8, y + fila * 24, { w: 16, h: 16, tono });
		l.rotulo(`clave:${que}:nombre`, x0 + x + 22, y + fila * 24, nombre, { ancla: 'inicio' });
	};
	muestra('flecha', 0, 0);
	muestra('deducido', 132, 0);
	if (m.reflexivo) {
		muestra('propio', 0, 1);
	}
	if (m.probadas) {
		l.rotulo('probadas', x0, y + (m.reflexivo ? 48 : 24), `Escalas probadas: ${m.probadas.join(', ') || 'ninguna'}`, { ancla: 'inicio' });
	}
}
