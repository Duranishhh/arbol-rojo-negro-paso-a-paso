// Grafos dirigidos pensados para el cierre transitivo. Son pequeños porque el
// resultado puede llegar a tener una flecha por cada pareja de vértices. Los de un
// ciclo se colocan, si se puede, sin vecinos arriba a la izquierda: ahí va su lazo.

export const GRAFOS = {
	mixto: {
		titulo: 'Un ciclo en medio',
		vertices: { A: [-190, 80], B: [-70, 80], C: [-70, -80], D: [60, -80], E: [180, 80] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'B'], ['D', 'E']]
	},
	cadena: {
		titulo: 'En cadena',
		vertices: { A: [-180, 0], B: [-60, 0], C: [60, 0], D: [180, 0] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D']]
	},
	circulo: {
		titulo: 'En círculo',
		vertices: { A: [-95, -85], B: [95, -85], C: [95, 85], D: [-95, 85] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']]
	},
	rombo: {
		titulo: 'Dos caminos, sin ciclos',
		vertices: { A: [-165, 0], B: [-50, -85], C: [-50, 85], D: [65, 0], E: [175, 0] },
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E']]
	},
	dosPartes: {
		titulo: 'Dos partes separadas',
		vertices: { A: [-165, -75], B: [-45, -75], C: [-165, 75], D: [65, -75], E: [165, 0], F: [65, 75] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['D', 'E'], ['E', 'F']]
	},
	cerrado: {
		titulo: 'Con todos los atajos puestos',
		vertices: { A: [-150, 0], B: [0, -85], C: [0, 85], D: [150, 0] },
		aristas: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'D']]
	}
};
