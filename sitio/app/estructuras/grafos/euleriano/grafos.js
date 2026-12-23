import { EJEMPLOS } from '../../_comun/grafo.js';

/**
 * Las flechas de los ejemplos están orientadas para que también haya recorrido
 * cuando el grafo se mira como dirigido. Dos aristas entre los mismos vértices
 * se escriben una en cada sentido: así se dibujan separadas.
 */
export const GRAFOS = {
	lazo: {
		titulo: 'Dos triángulos con un vértice común',
		vertices: { A: [-160, -80], B: [0, 0], C: [-160, 80], D: [160, -80], E: [160, 80] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['B', 'D'], ['D', 'E'], ['E', 'B']]
	},
	casa: {
		titulo: 'La casa de un solo trazo',
		vertices: { A: [0, -130], B: [-85, -50], C: [85, -50], D: [-150, 100], E: [150, 100] },
		aristas: [['A', 'B'], ['C', 'A'], ['B', 'C'], ['D', 'B'], ['B', 'E'], ['C', 'D'], ['E', 'C'], ['D', 'E']]
	},
	puentes: {
		titulo: 'Los siete puentes de Königsberg',
		vertices: { A: [-150, 0], B: [-40, -145], C: [-60, 110], D: [170, 0] },
		aristas: [['A', 'B'], ['B', 'A'], ['A', 'C'], ['C', 'A'], ['A', 'D'], ['B', 'D'], ['D', 'C']]
	},
	pesa: {
		titulo: 'Dos triángulos unidos por una arista',
		vertices: { A: [-200, -80], B: [-200, 80], C: [-70, 0], D: [70, 0], E: [200, -80], F: [200, 80] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'D']]
	},
	completo: {
		titulo: 'Todos con todos',
		vertices: EJEMPLOS.completo.vertices,
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'A'], ['A', 'C'], ['C', 'E'], ['E', 'B'], ['B', 'D'], ['D', 'A']]
	},
	aparte: {
		titulo: 'Dos triángulos separados',
		vertices: { A: [-190, -70], B: [-70, -70], C: [-130, 70], D: [70, -70], E: [190, -70], F: [130, 70] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['D', 'E'], ['E', 'F'], ['F', 'D']]
	},
	adn: {
		titulo: 'Trozos de ADN',
		vertices: { AT: [-250, 0], TG: [-120, 0], GG: [0, -120], GC: [120, 0], CG: [70, 120], GT: [-70, 120], CA: [250, 0] },
		aristas: [['AT', 'TG'], ['TG', 'GG'], ['GG', 'GC'], ['GC', 'CG'], ['CG', 'GT'], ['GT', 'TG'], ['TG', 'GC'], ['GC', 'CA']]
	}
};
