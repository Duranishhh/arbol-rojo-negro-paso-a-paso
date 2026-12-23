// Grafos dirigidos con pesos, pequeños para que la tabla se siga de un vistazo.

export const GRAFOS = {
	cuatro: {
		titulo: 'Cuatro vértices',
		vertices: { A: [-110, -85], B: [110, -85], C: [110, 85], D: [-110, 85] },
		aristas: [['A', 'B', 3], ['A', 'C', 8], ['A', 'D', 10], ['B', 'C', 2], ['C', 'D', 1], ['D', 'A', 4]]
	},
	negativo: {
		titulo: 'Con un peso negativo',
		vertices: { A: [-140, 0], B: [-20, -95], C: [-20, 95], D: [120, 0] },
		aristas: [['A', 'B', 4], ['A', 'C', 3], ['B', 'C', -2], ['C', 'D', 2], ['D', 'B', 1]]
	},
	resta: {
		titulo: 'Con una vuelta que resta',
		vertices: { A: [-160, 0], B: [-40, -85], C: [120, -85], D: [40, 85] },
		aristas: [['A', 'B', 2], ['B', 'C', 3], ['C', 'D', -6], ['D', 'B', 1]]
	},
	sentido: {
		titulo: 'Sin camino de vuelta',
		vertices: { A: [-140, 0], B: [0, -90], C: [0, 90], D: [140, 0] },
		aristas: [['A', 'B', 5], ['A', 'C', 2], ['B', 'D', 3], ['C', 'B', 1], ['C', 'D', 7]]
	},
	escalas: {
		titulo: 'Un camino con tres escalas',
		vertices: { A: [-150, -70], B: [0, 85], C: [110, 85], D: [-110, 85], E: [150, -70] },
		aristas: [['A', 'D', 1], ['A', 'E', 9], ['B', 'C', 1], ['C', 'E', 2], ['D', 'B', 2]]
	}
};
