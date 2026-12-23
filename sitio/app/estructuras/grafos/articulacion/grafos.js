import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los grafos comunes y unos pequeños en los que se sabe de antemano qué es débil. */
export const GRAFOS = {
	triangulos: {
		titulo: 'Dos triángulos y una arista',
		vertices: { A: [-190, -80], B: [-190, 80], C: [-70, 0], D: [70, 0], E: [190, -80], F: [190, 80] },
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['D', 'F'], ['E', 'F']]
	},
	pajarita: {
		titulo: 'Dos triángulos y un vértice común',
		vertices: { A: [-140, -80], B: [-140, 80], C: [0, 0], D: [140, -80], E: [140, 80] },
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['C', 'D'], ['C', 'E'], ['D', 'E']]
	},
	circulo: {
		titulo: 'Un círculo',
		vertices: { A: [-60, -95], B: [60, -95], C: [125, 0], D: [60, 95], E: [-60, 95], F: [-125, 0] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['A', 'F']]
	},
	arbol: EJEMPLOS.arbol,
	// Dos aristas entre los mismos vértices: una en cada sentido, para que tengan nombres distintos.
	dobles: {
		titulo: 'Aristas dobles',
		vertices: { A: [-195, -45], B: [-65, 45], C: [65, -45], D: [195, 45] },
		aristas: [['A', 'B'], ['B', 'A'], ['B', 'C'], ['C', 'D'], ['D', 'C']]
	},
	barrio: EJEMPLOS.barrio,
	dosPartes: EJEMPLOS.dosPartes
};
