import { EJEMPLOS } from '../../_comun/grafo.js';

/** Los grafos comunes que vienen bien aquí y tres propios. */
export const GRAFOS = {
	grupos: {
		titulo: 'Tres grupos y un vértice suelto',
		// Las letras van mezcladas a propósito: el repaso tiene que saltarse a los ya contados.
		vertices: { A: [-240, -70], B: [-130, -70], C: [-25, -70], D: [-240, 55], E: [80, -70], F: [-25, 55], G: [-130, 55], H: [80, 55], I: [180, -8], J: [255, 55] },
		aristas: [['A', 'B'], ['A', 'D'], ['B', 'G'], ['D', 'G'], ['C', 'F'], ['E', 'H'], ['E', 'I'], ['H', 'I']]
	},
	puente: {
		titulo: 'Dos grupos y un puente',
		vertices: { A: [-215, -65], B: [-215, 65], C: [-95, 0], D: [45, 0], E: [165, -65], F: [165, 65] },
		aristas: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['D', 'F'], ['E', 'F']]
	},
	sueltos: {
		titulo: 'Seis vértices sin aristas',
		vertices: { A: [-150, -60], B: [0, -60], C: [150, -60], D: [-150, 60], E: [0, 60], F: [150, 60] },
		aristas: []
	},
	barrio: EJEMPLOS.barrio,
	dosPartes: EJEMPLOS.dosPartes,
	arbol: EJEMPLOS.arbol
};
