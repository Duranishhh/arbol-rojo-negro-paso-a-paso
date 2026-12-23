export default {
	idea: 'Mientras quede un camino de la fuente al sumidero por el que quepa algo, se empuja por él todo lo que cabe. Cuando no queda ninguno, ese es el máximo.',
	analogia: 'Una red de tuberías de distinto grosor. No basta con mirar la más ancha ni la más estrecha: lo que llega al final depende de cómo se reparta el agua en cada cruce.',
	partes: [
		['Fuente y sumidero', 'Por donde entra el agua y a donde tiene que llegar.'],
		['Capacidad', 'Lo máximo que puede pasar por una arista. En el dibujo, 3/7 quiere decir que lleva 3 y caben 7.'],
		['Trazo de una arista', 'Fina si no lleva nada, gruesa si lleva algo y roja si está llena. Gris y a rayas, si en esta fase no se usa.'],
		['Cuello de botella', 'El tramo del camino por el que menos cabe. Decide cuánto se empuja.'],
		['Marcha atrás', 'Recorrer una arista al revés es devolver parte de lo que llevaba, para mandarlo por otro lado.'],
		['Grafo residual', 'Lo que aún se puede mover: hacia delante, el sitio que queda; hacia atrás, lo que se puede devolver. Los caminos se buscan siempre aquí.'],
		['Número junto a un vértice', 'En anchura y por niveles, a cuántas aristas está de la fuente pasando solo por donde quepa algo.'],
		['Corte', 'Un grupo de aristas que separa la fuente del sumidero. El que menos capacidad suma marca el máximo.']
	],
	memoria: 'un número por arista, el flujo que lleva, y lo que necesite la búsqueda.',
	usos: [
		'Cuántos coches, trenes o datos admite una red, y qué tramo conviene ampliar.',
		'Repartir tareas entre personas: es una red en la que todas las capacidades son 1.',
		'Separar una figura del fondo en una foto, buscando el corte más barato entre los dos.'
	],
	evitar: [
		'Si cada arista tiene además un precio y se busca el envío más barato. Es otro problema: flujo de coste mínimo.',
		'Si solo interesa un camino. Para el más corto está Dijkstra.'
	],
	errores: [
		'Olvidar la marcha atrás. Sin ella, una mala elección no se puede corregir y el resultado se queda corto.',
		'Buscar el camino en la red original y no en lo que aún se puede mover.',
		'Pensar que se empuja lo que cabe en la primera arista: manda el tramo más estrecho de todo el camino.',
		'Creer que en anchura «más corto» habla de capacidades. Habla de número de aristas.',
		'En Dinic, volver a medir los niveles después de cada camino: entonces es Edmonds-Karp con más trabajo.'
	]
};
