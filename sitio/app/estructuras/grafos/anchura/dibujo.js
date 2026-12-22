import { dibujarGrafo } from '../../_comun/grafo.js';

export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { pie: v => (v.id in m.distancia ? `a ${m.distancia[v.id]}` : undefined) });
	if (m.orden.length + m.cola.length > 0) {
		l.grupo('lado', null, lado => {
			lado.grupo('cola', 'En espera: la cola', g => {
				g.fila('q', m.cola.length ? m.cola : [null], { indices: false, w: 42, h: 40 });
				if (m.cola.length) {
					g.puntero('frente', 'q[0]', { fijo: true });
				}
			});
			lado.grupo('orden', 'Orden de visita', g => g.fila('o', m.orden.length ? m.orden : [null], { indices: false, w: 42, h: 40 }), { separacion: 34, alinear: 'inicio' });
		}, { donde: 'derecha', separacion: 60 });
	}
}
