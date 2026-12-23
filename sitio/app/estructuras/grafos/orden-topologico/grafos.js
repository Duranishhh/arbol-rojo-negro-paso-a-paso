// En todos, cada vértice es una tarea y cada flecha va de la que se hace antes a la
// que se hace después. Las letras no siguen el orden a propósito: hay que sacarlo.

export const GRAFOS = {
	pasta: {
		titulo: 'Un plato de pasta',
		vertices: { Cocer: [-65, 55], Colar: [65, 55], Comprar: [-200, -65], Freír: [65, -65], Hervir: [-200, 55], Juntar: [195, -65], Picar: [-65, -65], Servir: [195, 55] },
		aristas: [['Comprar', 'Picar'], ['Comprar', 'Cocer'], ['Hervir', 'Cocer'], ['Picar', 'Freír'], ['Cocer', 'Colar'], ['Freír', 'Juntar'], ['Colar', 'Juntar'], ['Juntar', 'Servir']]
	},
	seis: {
		titulo: 'Seis tareas',
		vertices: { A: [105, 0], B: [-105, -75], C: [0, 0], D: [-105, 75], E: [-210, 0], F: [210, 0] },
		aristas: [['E', 'B'], ['E', 'D'], ['B', 'C'], ['D', 'C'], ['C', 'A'], ['A', 'F']]
	},
	cinco: {
		titulo: 'Cinco tareas enredadas',
		vertices: { A: [0, -105], B: [185, -25], C: [125, 85], D: [-125, 85], E: [-185, -25] },
		aristas: [['D', 'A'], ['A', 'E'], ['E', 'B'], ['B', 'C'], ['D', 'E'], ['E', 'C']]
	},
	circulo: {
		titulo: 'Con un ciclo',
		vertices: { A: [-180, 0], B: [-70, 0], C: [30, -85], D: [30, 85], E: [160, 85] },
		aristas: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'B'], ['D', 'E']]
	}
};
