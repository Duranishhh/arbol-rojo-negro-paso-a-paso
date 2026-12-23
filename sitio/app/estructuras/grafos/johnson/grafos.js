// Grafos dirigidos con pesos. Dejan libre la parte de arriba, donde se pondrá el
// vértice auxiliar, y ninguna de sus flechas tapa el peso de otra.

export const GRAFOS = {
	descuentos: {
		titulo: 'Con dos pesos negativos',
		vertices: { A: [-190, -30], B: [-100, 95], C: [0, -30], D: [100, 95], E: [190, -30] },
		aristas: [['A', 'B', 2], ['A', 'C', 3], ['B', 'D', 3], ['C', 'B', -4], ['D', 'C', 2], ['D', 'E', -2], ['E', 'C', 4]]
	},
	partes: {
		titulo: 'Nadie llega a todos',
		vertices: { A: [-160, -30], B: [-80, 95], C: [0, -30], D: [110, 95] },
		aristas: [['A', 'C', -2], ['B', 'C', 1], ['B', 'D', 4], ['C', 'D', -1]]
	},
	resta: {
		titulo: 'Con un ciclo que resta',
		vertices: { A: [-170, 30], B: [-50, -40], C: [120, -40], D: [40, 95] },
		aristas: [['A', 'B', 2], ['B', 'C', 3], ['C', 'D', -6], ['D', 'B', 1]]
	},
	positivos: {
		titulo: 'Sin pesos negativos',
		vertices: { A: [-160, 25], B: [0, -40], C: [0, 90], D: [160, 25] },
		aristas: [['A', 'B', 4], ['A', 'C', 1], ['B', 'D', 2], ['C', 'B', 2], ['C', 'D', 6]]
	}
};
