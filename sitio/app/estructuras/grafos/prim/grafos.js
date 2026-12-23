import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los grafos comunes que vienen bien aquí y tres pensados para este algoritmo. */
export const GRAFOS = {
	barrio: EJEMPLOS.barrio,
	circulo: {
		titulo: 'En círculo',
		vertices: { A: [-125, 85], B: [-185, -25], C: [0, -105], D: [185, -25], E: [125, 85] },
		aristas: [['A', 'B', 2], ['B', 'C', 2], ['C', 'D', 2], ['D', 'E', 2], ['A', 'E', 3]]
	},
	iguales: {
		titulo: 'Todas pesan lo mismo',
		vertices: { A: [-160, -70], B: [0, -70], C: [160, -70], D: [-160, 70], E: [0, 70], F: [160, 70] },
		aristas: [['A', 'B', 1], ['B', 'C', 1], ['D', 'E', 1], ['A', 'D', 1], ['B', 'E', 1], ['C', 'F', 1], ['E', 'F', 1]]
	},
	completo: EJEMPLOS.completo,
	dosPartes: EJEMPLOS.dosPartes
};
