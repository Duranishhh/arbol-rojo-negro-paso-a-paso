import { EJEMPLOS } from '../../_comun/grafo.js';

/** Para la variante no dirigida. Dos vértices pueden tener dos aristas: A–B y B–A. */
export const SIN_FLECHAS = {
	lazo: {
		titulo: 'Un camino que acaba en ciclo',
		vertices: { A: [-220, 40], B: [-110, 40], C: [-110, -70], D: [10, 40], E: [120, -40], F: [120, 115], G: [230, -40] },
		aristas: [['A', 'B'], ['B', 'C'], ['B', 'D'], ['D', 'E'], ['E', 'F'], ['D', 'F'], ['E', 'G']]
	},
	arbol: EJEMPLOS.arbol,
	dosPartes: {
		titulo: 'Dos partes separadas',
		vertices: EJEMPLOS.dosPartes.vertices,
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['E', 'F'], ['F', 'G'], ['E', 'G']]
	},
	pareja: {
		titulo: 'Dos aristas entre dos vértices',
		vertices: { A: [-180, 0], B: [-60, 0], C: [70, 0], D: [190, 0] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'B'], ['C', 'D']]
	},
	barrio: { ...EJEMPLOS.barrio, titulo: 'Con varios ciclos' }
};

/** Para la variante dirigida. */
export const CON_FLECHAS = {
	cruce: {
		titulo: 'Un cruce y un ciclo',
		vertices: { A: [-210, -25], B: [-90, -95], C: [60, -95], D: [-70, 45], E: [190, 20], F: [70, 115] },
		aristas: [['A', 'B'], ['B', 'C'], ['A', 'D'], ['D', 'C'], ['D', 'E'], ['E', 'F'], ['F', 'D']]
	},
	rombo: {
		titulo: 'Varios caminos, ningún ciclo',
		vertices: { A: [-190, 0], B: [-40, -90], C: [-40, 90], D: [110, 0], E: [225, 0] },
		aristas: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'D'], ['C', 'D'], ['D', 'E']]
	},
	tareas: EJEMPLOS.tareas,
	pareja: {
		titulo: 'Dos que se esperan',
		vertices: { A: [-180, 0], B: [-60, 0], C: [70, 0], D: [190, 0] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'B'], ['C', 'D']]
	},
	compartida: {
		titulo: 'Dos ciclos con una flecha en común',
		vertices: { A: [-220, 0], B: [-105, 0], C: [85, 0], D: [-10, -100], E: [-10, 100], F: [120, -100] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['C', 'E'], ['D', 'B'], ['D', 'F'], ['E', 'B']]
	}
};
