// Grafos dirigidos para los caminos (con pesos en las flechas) y proyectos para la
// ruta crítica (con días en las tareas). En el primero, las letras no siguen el
// orden de la fila a propósito: hay que descubrirlo.

export const GRAFOS = {
	ruta: {
		titulo: 'Seis vértices',
		vertices: { A: [-95, -90], B: [105, 90], C: [-60, 80], D: [-195, 15], E: [45, -85], F: [195, -5] },
		aristas: [['D', 'A', 5], ['D', 'C', 3], ['A', 'C', 2], ['A', 'E', 6], ['C', 'E', 7], ['C', 'B', 4], ['C', 'F', 2], ['E', 'B', -1], ['E', 'F', 1], ['B', 'F', -3]]
	},
	engano: {
		titulo: 'El que engaña a Dijkstra',
		vertices: { A: [-160, 0], B: [10, -85], C: [-70, 85], D: [160, 0] },
		aristas: [['A', 'B', 2], ['A', 'C', 5], ['C', 'B', -4], ['B', 'D', 3]]
	},
	dosSalidas: {
		titulo: 'Dos puntos de partida',
		vertices: { A: [-170, -75], B: [-170, 75], C: [-40, -75], D: [-40, 75], E: [90, -75], F: [90, 75] },
		aristas: [['A', 'C', 2], ['B', 'C', 4], ['B', 'D', 1], ['C', 'E', 3], ['D', 'E', 5], ['D', 'F', 2]]
	},
	circulo: {
		titulo: 'Con un ciclo',
		vertices: { A: [-180, 0], B: [-70, 0], C: [30, -85], D: [30, 85], E: [160, 85] },
		aristas: [['A', 'B', 2], ['B', 'C', 3], ['C', 'D', 1], ['D', 'B', 4], ['D', 'E', 2]]
	}
};

export const PROYECTOS = {
	obra: {
		titulo: 'Ocho tareas',
		vertices: { A: [-150, -70], B: [-150, 60], C: [-50, -90], D: [-50, 30], E: [50, -90], F: [50, 0], G: [150, -50], H: [50, 90] },
		aristas: [['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'E'], ['D', 'F'], ['D', 'H'], ['E', 'G'], ['F', 'G']],
		dias: { A: 3, B: 2, C: 4, D: 2, E: 5, F: 6, G: 3, H: 4 }
	},
	empate: {
		titulo: 'Dos rutas igual de largas',
		vertices: { A: [-150, 0], B: [-50, -85], C: [-50, 0], D: [-50, 85], E: [50, -42], F: [150, 0] },
		aristas: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'E'], ['C', 'E'], ['D', 'F'], ['E', 'F']],
		dias: { A: 2, B: 3, C: 3, D: 4, E: 4, F: 2 }
	},
	circulo: {
		titulo: 'Tareas que se esperan',
		vertices: { A: [-150, 0], B: [-50, 0], C: [45, -80], D: [45, 80], E: [150, 80] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'B'], ['D', 'E']],
		dias: { A: 2, B: 3, C: 1, D: 4, E: 2 }
	}
};
