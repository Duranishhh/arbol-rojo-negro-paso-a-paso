/** Redes de ejemplo. En todas se entra por F, la fuente, y se sale por S, el sumidero. */
export const REDES = {
	completa: {
		titulo: 'Seis vértices',
		vertices: { F: [-235, 0], A: [-90, -90], B: [-90, 90], C: [90, -90], D: [90, 90], S: [235, 0] },
		aristas: [['F', 'A', 8], ['F', 'B', 6], ['A', 'B', 7], ['A', 'C', 5], ['C', 'B', 3], ['B', 'D', 9], ['D', 'C', 4], ['C', 'S', 10], ['D', 'S', 2]]
	},
	rombo: {
		titulo: 'Un rombo con atajo',
		vertices: { F: [-190, 0], A: [0, -95], B: [0, 95], S: [190, 0] },
		aristas: [['F', 'A', 3], ['F', 'B', 4], ['A', 'B', 5], ['A', 'S', 4], ['B', 'S', 3]]
	},
	estrecha: {
		titulo: 'Cuatro aristas enormes y una muy estrecha',
		vertices: { F: [-190, 0], A: [0, -95], B: [0, 95], S: [190, 0] },
		aristas: [['F', 'A', 1000], ['F', 'B', 1000], ['A', 'B', 1], ['A', 'S', 1000], ['B', 'S', 1000]]
	},
	cruzada: {
		titulo: 'Con marcha atrás',
		vertices: { F: [-235, 0], A: [-90, -90], B: [-90, 90], C: [90, 90], D: [90, -90], S: [235, 0] },
		aristas: [['F', 'A', 6], ['F', 'B', 5], ['A', 'C', 6], ['A', 'D', 4], ['B', 'C', 5], ['C', 'S', 6], ['D', 'S', 8]]
	},
	parejas: {
		titulo: 'Todas las capacidades son 1',
		vertices: { F: [-250, 0], A: [-95, -115], B: [-95, 0], C: [-95, 115], G: [95, -115], E: [95, 0], D: [95, 115], S: [250, 0] },
		aristas: [['F', 'A', 1], ['F', 'B', 1], ['F', 'C', 1], ['A', 'E', 1], ['A', 'G', 1], ['B', 'D', 1], ['B', 'E', 1], ['C', 'D', 1], ['D', 'S', 1], ['E', 'S', 1], ['G', 'S', 1]]
	}
};
