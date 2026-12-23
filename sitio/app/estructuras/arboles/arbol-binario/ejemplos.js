// Los árboles de ejemplo. Cada nodo es [valor, izquierda, derecha]; lo que falta es
// un hueco. Son letras para que nadie busque un orden: aquí no lo hay.

export const EJEMPLOS = {
	completo: { titulo: 'Completo', arbol: ['A', ['B', ['D'], ['E']], ['C', ['F']]] },
	lleno: { titulo: 'Lleno', arbol: ['A', ['B'], ['C', ['D'], ['E']]] },
	perfecto: { titulo: 'Perfecto', arbol: ['A', ['B', ['D'], ['E']], ['C', ['F'], ['G']]] },
	zigzag: { titulo: 'Degenerado, en zigzag', arbol: ['A', ['B', null, ['C', ['D']]]] },
	cadena: { titulo: 'Degenerado, todo a la derecha', arbol: ['A', null, ['B', null, ['C']]] },
	cualquiera: { titulo: 'Uno cualquiera', arbol: ['A', ['B', ['D'], ['E', ['G']]], ['C', null, ['F']]] },
	vacio: { titulo: 'Vacío', arbol: null }
};
