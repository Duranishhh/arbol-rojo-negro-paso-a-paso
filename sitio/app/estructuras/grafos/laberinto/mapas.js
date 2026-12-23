// Los planos: # es un muro, S la salida y M la meta. Todos miden lo mismo para
// que la lista de casillas de los formularios sirva para cualquiera.

export const FILAS = 7;
export const COLUMNAS = 11;

/** Para buscar un camino. */
export const MAPAS = {
	laberinto: {
		titulo: 'Un laberinto',
		plano: [
			'.........#.',
			'######.#.#.',
			'S..#...#...',
			'.###.#.#.#.',
			'...#.#.....',
			'.#.#.#####.',
			'.#........M'
		]
	},
	sala: {
		titulo: 'Una sala vacía',
		plano: [
			'...........',
			'...........',
			'...........',
			'...S.....M.',
			'...........',
			'...........',
			'...........'
		]
	},
	huecos: {
		titulo: 'Un muro con dos huecos',
		plano: [
			'.....#.....',
			'.....#.....',
			'...........',
			'.S...#...M.',
			'.....#.....',
			'.....#.....',
			'...........'
		]
	},
	cerrada: {
		titulo: 'Una meta encerrada',
		plano: [
			'...........',
			'....#.####.',
			'....#.#..#.',
			'.S..#.#.M#.',
			'....#.#..#.',
			'....#.####.',
			'...........'
		]
	}
};

/** Para rellenar: los muros son las líneas de un dibujo. */
export const DIBUJOS = {
	casa: {
		titulo: 'Una casa',
		plano: [
			'.....#.....',
			'....#.#....',
			'...#...#...',
			'..#.....#..',
			'..#..#..#..',
			'..#..#..#..',
			'..#######..'
		]
	},
	gotera: {
		titulo: 'Una casa a medio dibujar',
		plano: [
			'.....#.....',
			'....#.#....',
			'...#...#...',
			'..#.....#..',
			'..#..#.....',
			'..#..#..#..',
			'..#######..'
		]
	},
	islas: {
		titulo: 'Unas islas',
		plano: [
			'..####...##',
			'...###.#..#',
			'##.########',
			'###..###..#',
			'#.#..##..##',
			'..##.###.##',
			'.#######...'
		]
	}
};
