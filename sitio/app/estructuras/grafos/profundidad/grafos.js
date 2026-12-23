import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los grafos comunes y dos pensados para este recorrido. */
export const GRAFOS = {
	barrio: EJEMPLOS.barrio,
	clases: {
		titulo: 'Con las cuatro clases',
		vertices: { A: [-150, -75], B: [0, -75], C: [150, -75], D: [-150, 75], E: [0, 75], F: [150, 75] },
		aristas: [['A', 'B'], ['A', 'D'], ['B', 'E'], ['D', 'B'], ['E', 'D'], ['C', 'E'], ['C', 'F']]
	},
	cadena: {
		titulo: 'Una cadena',
		vertices: { A: [-225, -45], B: [-150, 45], C: [-75, -45], D: [0, 45], E: [75, -45], F: [150, 45], G: [225, -45] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'G']]
	},
	arbol: EJEMPLOS.arbol,
	completo: EJEMPLOS.completo,
	dosPartes: EJEMPLOS.dosPartes,
	tareas: EJEMPLOS.tareas
};
