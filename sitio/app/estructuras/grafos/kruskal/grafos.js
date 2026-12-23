import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los grafos comunes que vienen bien aquí y tres pensados para este algoritmo. */
export const GRAFOS = {
	barrio: EJEMPLOS.barrio,
	alejado: {
		titulo: 'Un vértice alejado',
		vertices: { A: [-215, 90], B: [-110, -100], C: [-5, 90], D: [-110, 20], E: [170, -40] },
		aristas: [['A', 'B', 4], ['A', 'C', 6], ['A', 'D', 1], ['B', 'C', 5], ['B', 'D', 3], ['B', 'E', 9], ['C', 'D', 2], ['C', 'E', 8]]
	},
	racimos: {
		titulo: 'Tres racimos',
		vertices: { A: [-245, -70], B: [-150, -110], C: [-140, -10], D: [60, -110], E: [160, -65], F: [60, -10], G: [-90, 110], H: [20, 110] },
		aristas: [['A', 'B', 2], ['A', 'C', 3], ['B', 'C', 1], ['C', 'F', 8], ['C', 'G', 6], ['D', 'E', 2], ['D', 'F', 1], ['E', 'F', 3], ['F', 'H', 7], ['G', 'H', 2]]
	},
	iguales: {
		titulo: 'Todas pesan lo mismo',
		vertices: { A: [-160, -70], B: [0, -70], C: [160, -70], D: [-160, 70], E: [0, 70], F: [160, 70] },
		aristas: [['A', 'B', 1], ['B', 'C', 1], ['D', 'E', 1], ['A', 'D', 1], ['B', 'E', 1], ['C', 'F', 1], ['E', 'F', 1]]
	},
	completo: EJEMPLOS.completo,
	arbol: EJEMPLOS.arbol,
	dosPartes: EJEMPLOS.dosPartes
};
