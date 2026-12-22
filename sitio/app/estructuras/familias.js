// Las familias y sus estructuras, en orden de estudio.

export const FAMILIAS = [
	{
		id: 'listas',
		titulo: 'Listas enlazadas',
		resumen: 'Nodos sueltos que se señalan unos a otros.',
		estructuras: [
			{ id: 'lista-doble', titulo: 'Lista doblemente enlazada', alias: ['doubly linked list', 'lista doble'], nivel: 1, antes: [], resumen: 'Se puede andar en los dos sentidos.' }
		]
	},
	{
		id: 'equilibrados',
		titulo: 'Árboles equilibrados',
		resumen: 'Árboles de búsqueda que se arreglan solos.',
		estructuras: [
			{ id: 'rojo-negro', titulo: 'Árbol rojo-negro', alias: ['red-black tree', 'rojinegro'], nivel: 3, antes: [], resumen: 'Dos colores bastan para que ningún camino se alargue.' }
		]
	},
	{
		id: 'monticulos',
		titulo: 'Montículos',
		resumen: 'Cuando solo importa quién va primero.',
		estructuras: [
			{ id: 'monticulo', titulo: 'Montículo binario', alias: ['heap', 'cola de prioridad', 'priority queue', 'heapsort', 'montón'], nivel: 2, antes: [], resumen: 'El más importante, siempre arriba.' }
		]
	},
	{
		id: 'grafos',
		titulo: 'Grafos',
		resumen: 'Cosas y relaciones entre ellas.',
		estructuras: [
			{ id: 'anchura', titulo: 'Recorrido en anchura', alias: ['BFS', 'breadth-first search', 'amplitud'], nivel: 2, antes: [], resumen: 'Por capas: primero los más cercanos.' }
		]
	}
];
