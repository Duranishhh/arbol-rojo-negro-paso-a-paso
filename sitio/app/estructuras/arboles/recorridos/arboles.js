// Los árboles de ejemplo. Cada nodo es [nombre, izquierda, derecha]; lo que falta
// es un hueco.

export const EJEMPLOS = {
	letras: { titulo: 'Siete letras', arbol: ['A', ['B', ['D'], ['E', ['G']]], ['C', null, ['F']]] },
	busqueda: { titulo: 'De búsqueda', arbol: ['40', ['20', ['10'], ['30']], ['60', ['50'], ['70']]] },
	expresion: { titulo: 'Una cuenta', arbol: ['×', ['+', ['3'], ['4']], ['−', ['9'], ['5']]] },
	cadena: { titulo: 'Todo a la izquierda', arbol: ['A', ['B', ['C', ['D', ['E']]]]] },
	perfecto: {
		titulo: 'Quince letras',
		arbol: ['A', ['B', ['D', ['H'], ['I']], ['E', ['J'], ['K']]], ['C', ['F', ['L'], ['M']], ['G', ['N'], ['O']]]]
	}
};

/** El nombre de cada nodo sirve también de identidad: no puede haber dos iguales. */
export const nodo = (nombre, izq = null, der = null) => ({ id: nombre, v: nombre, izq, der });

export function plantar(rama) {
	return rama ? nodo(rama[0], plantar(rama[1]), plantar(rama[2])) : null;
}
