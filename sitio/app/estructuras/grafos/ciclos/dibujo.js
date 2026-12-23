import { dibujarGrafo } from '../../_comun/grafo.js';

const VERTICE = 34;
/** Con muchos vértices el camino puede ser largo: se aprieta para que no ensanche el dibujo. */
const pasoDe = m => (m.vertices.length > 8 ? 54 : 74);

export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	if (m.vertices.length > 0 && m.salidas > 0) {
		dibujarCamino(l, m, ajustes);
	}
}

/** Los vértices en curso, puestos en fila. Si se cierra el ciclo, la fila se muerde la cola. */
function dibujarCamino(l, m, ajustes) {
	const { x1, y2 } = zonaDe(m, ajustes);
	const [x, y] = [x1 + VERTICE / 2, y2 + 90];
	const paso = pasoDe(m);
	l.rotulo('camino.titulo', x1, y2 + 34, 'Camino en curso', { clase: 'titulo', ancla: 'inicio' });
	l.reserva('camino.sitio', x1 + 140, y2 + 84, 280, 116);
	if (m.camino.length === 0) {
		l.rotulo('camino.vacio', x1, y, 'No queda ningún vértice en curso.', { ancla: 'inicio' });
		return;
	}
	m.camino.forEach(({ v, por }, i) => {
		l.nodo(enCamino(v), x + i * paso, y, { texto: v, w: VERTICE, h: VERTICE, estado: l.estados.get(v), desde: v });
		if (i > 0) {
			l.arista(`camino.${por}`, enCamino(m.camino[i - 1].v), enCamino(v), { flecha: m.dirigido, estado: l.estados.get(por) });
		}
	});
	if (m.cierre) {
		dibujarCierre(l, m);
	}
}

function dibujarCierre(l, m) {
	const { de, a } = m.aristas.find(e => e.id === m.cierre);
	const ultimo = m.camino.at(-1).v;
	const vuelveA = de === ultimo ? a : de;
	l.arista('camino.cierre', enCamino(ultimo), enCamino(vuelveA), {
		flecha: m.dirigido, ruta: ultimo === vuelveA ? 'lazo' : 'bajo', estado: l.estados.get(m.cierre)
	});
}

const enCamino = v => `camino.${v}`;

/** Lo que ocupan los vértices. Los arcos no cuentan: el camino se movería con ellos. */
function zonaDe(m, ajustes) {
	const sitios = m.vertices.map(v => ajustes.posiciones?.[v.id] || [v.x, v.y]);
	return { x1: Math.min(...sitios.map(s => s[0])) - 24, y2: Math.max(...sitios.map(s => s[1])) + 24 };
}
