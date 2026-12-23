// Los planos: # es un muro, ~ arena, S la salida y M la meta. Todos miden lo
// mismo para que la lista de casillas de los formularios sirva para cualquiera.

export const FILAS = 7;
export const COLUMNAS = 9;

export const MAPAS = {
	muro: {
		titulo: 'Un muro en medio',
		plano: [
			'.........',
			'.....#...',
			'.....#...',
			'.S...#.M.',
			'.....#...',
			'.....#...',
			'.........'
		]
	},
	vacio: {
		titulo: 'Sin muros',
		plano: [
			'.........',
			'.........',
			'.........',
			'.S.....M.',
			'.........',
			'.........',
			'.........'
		]
	},
	arena: {
		titulo: 'Una franja de arena',
		plano: [
			'.........',
			'.........',
			'.........',
			'.S~~~~~..',
			'..~~~~~.M',
			'.........',
			'.........'
		]
	},
	rincon: {
		titulo: 'Un rincón sin salida',
		plano: [
			'.........',
			'.........',
			'.S....##.',
			'..####...',
			'.........',
			'.........',
			'.......M.'
		]
	},
	esquina: {
		titulo: 'Una meta detrás de la esquina',
		plano: [
			'...#...M.',
			'...#.....',
			'.........',
			'S........',
			'.........',
			'.........',
			'.........'
		]
	},
	caracol: {
		titulo: 'Un caracol',
		plano: [
			'.........',
			'.#######.',
			'.#.....#.',
			'.#.###.#.',
			'.#..M#.#.',
			'.#####.#.',
			'S......#.'
		]
	},
	cerrada: {
		titulo: 'Una meta encerrada',
		plano: [
			'.........',
			'.....###.',
			'.....#.#.',
			'.S...#M#.',
			'.....###.',
			'.........',
			'.........'
		]
	}
};
