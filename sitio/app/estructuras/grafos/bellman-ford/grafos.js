/** Grafos dirigidos para este algoritmo. El orden de las aristas es el de la lista. */
export const GRAFOS = {
	rebajas: {
		titulo: 'Un peso negativo',
		vertices: { A: [-210, 0], B: [-50, 0], C: [-50, 105], D: [70, -100], E: [200, 10] },
		aristas: [['B', 'D', 3], ['A', 'B', 4], ['A', 'C', 5], ['A', 'D', 9], ['D', 'E', 2], ['C', 'E', 8], ['C', 'B', -3]]
	},
	cadena: {
		titulo: 'Una cadena',
		vertices: { A: [-220, 40], B: [-110, -40], C: [0, 40], D: [110, -40], E: [220, 40] },
		aristas: [['A', 'B', 2], ['B', 'C', 3], ['C', 'D', -1], ['D', 'E', 4]]
	},
	ciclo: {
		titulo: 'Un ciclo que resta',
		vertices: { A: [-210, -60], B: [-70, -60], C: [70, -60], D: [0, 80], E: [210, -60], F: [-210, 80] },
		aristas: [['C', 'E', 4], ['A', 'B', 3], ['B', 'C', 2], ['C', 'D', -6], ['D', 'B', 1], ['A', 'F', 2]]
	},
	aparte: {
		titulo: 'Un ciclo al que no se llega',
		vertices: { A: [-210, -70], B: [-70, -70], C: [-140, 70], D: [40, 70], E: [120, -70], F: [200, 70] },
		aristas: [['A', 'B', 4], ['A', 'C', 6], ['B', 'C', -1], ['D', 'C', 2], ['D', 'E', -5], ['E', 'F', 1], ['F', 'D', 2]]
	}
};
