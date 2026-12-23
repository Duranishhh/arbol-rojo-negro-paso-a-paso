import { EJEMPLOS } from '../../_comun/grafo.js';

export const GRAFOS = {
	cuatro: {
		titulo: 'Cuatro grupos',
		vertices: { A: [-198, -62], B: [-66, -62], C: [66, -62], D: [198, -62], E: [-198, 62], F: [-66, 62], G: [66, 62], H: [198, 62] },
		aristas: [['A', 'B'], ['B', 'C'], ['B', 'E'], ['B', 'F'], ['C', 'D'], ['C', 'G'], ['D', 'C'], ['D', 'H'], ['E', 'A'], ['E', 'F'], ['F', 'G'], ['G', 'F'], ['G', 'H']]
	},
	trio: {
		titulo: 'Un grupo de tres y uno suelto',
		vertices: { A: [-160, 0], B: [0, -80], C: [0, 80], D: [160, 0] },
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'A'], ['B', 'D'], ['C', 'B'], ['C', 'D']]
	},
	circulo: {
		titulo: 'En círculo',
		vertices: { A: [-130, -70], B: [0, -70], C: [130, -70], D: [130, 70], E: [0, 70], F: [-130, 70] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'A']]
	},
	tareas: { ...EJEMPLOS.tareas, titulo: 'Tareas, sin ningún ciclo' }
};
