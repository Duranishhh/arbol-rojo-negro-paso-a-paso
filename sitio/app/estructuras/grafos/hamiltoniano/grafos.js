import { EJEMPLOS } from '../../_comun/grafo.js';

/** Cinco vértices en óvalo. giro: grados desde arriba. */
function corona(nombres, radio, giro = 0, ancho = 1.25) {
	return Object.fromEntries([...nombres].map((v, i) => {
		const angulo = (giro + i * 72 - 90) * Math.PI / 180;
		return [v, [Math.round(ancho * radio * Math.cos(angulo)), Math.round(radio * Math.sin(angulo))]];
	}));
}

/** Une cada letra de una lista con la que ocupa su mismo puesto en la otra. */
const emparejar = (unos, otros) => [...unos].map((v, i) => [v, otros[i]]);

/** Casillas de un tablero de 4 × 3 unidas por el salto del caballo. */
function tableroDeCaballo() {
	const vertices = Object.fromEntries([...'ABCDEFGHIJKL'].map((v, i) => [v, [(i % 4) * 115 - 172, Math.floor(i / 4) * 110 - 110]]));
	const aristas = [];
	[...'ABCDEFGHIJKL'].forEach((v, i) => [...'ABCDEFGHIJKL'].forEach((w, j) => {
		const [columnas, filas] = [Math.abs(i % 4 - j % 4), Math.abs(Math.floor(i / 4) - Math.floor(j / 4))];
		if (i < j && columnas * filas === 2) {
			aristas.push([v, w]);
		}
	}));
	return { titulo: 'Saltos de caballo', vertices, aristas };
}

export const GRAFOS = {
	siete: {
		titulo: 'Siete vértices',
		vertices: { A: [-210, 0], B: [-105, -95], C: [0, 0], D: [-105, 95], E: [105, 95], F: [105, -95], G: [210, 0] },
		aristas: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'F'], ['C', 'D'], ['C', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'G'], ['F', 'G']]
	},
	completo: EJEMPLOS.completo,
	barrio: { ...EJEMPLOS.barrio, titulo: 'Con un vértice en una punta' },
	bandos: {
		titulo: 'Tres contra cuatro',
		vertices: { A: [-140, -90], B: [0, -90], C: [140, -90], D: [-210, 90], E: [-70, 90], F: [70, 90], G: [210, 90] },
		aristas: [...'ABC'].flatMap(v => [...'DEFG'].map(w => [v, w]))
	},
	petersen: {
		titulo: 'Grafo de Petersen',
		vertices: { ...corona('ABCDE', 165), ...corona('FGHIJ', 82) },
		aristas: [...emparejar('ABCDE', 'BCDEA'), ...emparejar('ABCDE', 'FGHIJ'), ...emparejar('FGHIJ', 'HIJFG')]
	},
	caballo: tableroDeCaballo(),
	dodecaedro: {
		titulo: 'Dodecaedro',
		vertices: { ...corona('ABCDE', 220), ...corona('FGHIJ', 150), ...corona('KLMNO', 112, 36), ...corona('PQRST', 50, 36) },
		aristas: [
			...emparejar('ABCDE', 'BCDEA'), ...emparejar('ABCDE', 'FGHIJ'), ...emparejar('FGHIJ', 'KLMNO'),
			...emparejar('FGHIJ', 'OKLMN'), ...emparejar('KLMNO', 'PQRST'), ...emparejar('PQRST', 'QRSTP')
		]
	}
};

/** Para el viajante: cada peso es lo que cuesta ir de una ciudad a otra. */
export const CIUDADES = {
	cinco: {
		titulo: 'Cinco ciudades',
		vertices: corona('ABCDE', 150),
		aristas: [['A', 'B', 7], ['A', 'C', 2], ['A', 'D', 12], ['A', 'E', 1], ['B', 'C', 2], ['B', 'D', 3], ['B', 'E', 8], ['C', 'D', 2], ['C', 'E', 11], ['D', 'E', 1]]
	},
	cuatro: {
		titulo: 'Cuatro ciudades',
		vertices: { A: [-210, 110], B: [0, -130], C: [210, 110], D: [0, 25] },
		aristas: [['A', 'B', 1], ['A', 'C', 4], ['A', 'D', 9], ['B', 'C', 2], ['B', 'D', 5], ['C', 'D', 3]]
	},
	carreteras: {
		titulo: 'Faltan carreteras',
		vertices: { A: [-210, 0], B: [-80, -100], C: [-80, 100], D: [80, -100], E: [80, 100], F: [210, 0] },
		aristas: [['A', 'B', 5], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 2], ['C', 'E', 6], ['D', 'E', 3], ['D', 'F', 1], ['E', 'F', 4]]
	}
};
