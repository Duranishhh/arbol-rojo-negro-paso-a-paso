import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los comunes que vienen bien aquí y tres pensados para este algoritmo. */
export const GRAFOS = {
	barrio: EJEMPLOS.barrio,
	tresRondas: {
		titulo: 'Siempre de dos en dos',
		vertices: { A: [-225, -70], B: [-75, -70], C: [75, -70], D: [225, -70], E: [-225, 70], F: [-75, 70], G: [75, 70], H: [225, 70] },
		aristas: [['A', 'B', 1], ['C', 'D', 3], ['E', 'F', 2], ['G', 'H', 1], ['A', 'E', 4], ['D', 'H', 5], ['B', 'C', 6], ['B', 'F', 7], ['F', 'G', 8], ['C', 'G', 9]]
	},
	cadena: {
		titulo: 'En cadena',
		vertices: { A: [-225, 65], B: [-135, -65], C: [-45, 65], D: [45, -65], E: [135, 65], F: [225, -65] },
		aristas: [['A', 'B', 1], ['B', 'C', 2], ['C', 'D', 3], ['D', 'E', 4], ['E', 'F', 5], ['C', 'E', 6], ['A', 'C', 7], ['B', 'D', 8], ['D', 'F', 9]]
	},
	triangulo: {
		titulo: 'Triángulo de pesos iguales',
		vertices: { A: [0, -85], B: [-115, 75], C: [115, 75] },
		aristas: [['A', 'B', 5], ['B', 'C', 5], ['A', 'C', 5]]
	},
	completo: EJEMPLOS.completo,
	dosPartes: EJEMPLOS.dosPartes
};
