export default {
	idea: 'Una componente es un grupo de vértices en el que se puede ir de cualquiera a cualquiera, y del que no se puede salir. Buscarlas es contar en cuántas piezas está partido el grafo.',
	analogia: 'Como contar islas: se pisa tierra en un sitio nuevo, se explora la isla entera y se le pone nombre. Cuando no queda tierra sin explorar, se ha terminado.',
	partes: [
		['Componente', 'Un grupo de vértices con camino entre todos ellos y sin ningún camino hacia fuera.'],
		['Número de componente', 'La etiqueta que comparten todos los de un grupo. Mismo número, mismo grupo.'],
		['Repaso', 'La vuelta por todos los vértices, uno tras otro. Es lo que encuentra las componentes a las que no se llega desde la primera.'],
		['Raíz de un grupo', 'En la versión con uniones, cada grupo es un árbol y su raíz lo representa. Dos vértices están juntos si, subiendo por las flechas, llegan a la misma raíz.'],
		['Grafo conexo', 'El que tiene una sola componente: está hecho de una pieza.'],
		['Vértice suelto', 'El que no tiene vecinos. También cuenta: es una componente de uno.']
	],
	usos: [
		'Saber si una red se ha partido y qué equipos han quedado aislados.',
		'Encontrar los objetos de una imagen: cada mancha de puntos parecidos es una componente. En «Rejilla y laberinto» puedes verlo.',
		'Descubrir grupos de personas que no tienen ningún conocido en común.',
		'Comprobar antes de buscar un camino si existe alguno.'
	],
	evitar: ['Si las aristas tienen un solo sentido: poder ir no asegura poder volver, y entonces se buscan las componentes fuertemente conexas. Si las flechas dan igual, se ignoran y se cuenta como aquí: son las componentes débilmente conexas.'],
	errores: [
		'Hacer un solo recorrido y darlo por terminado: solo encuentra la componente del vértice de salida.',
		'No contar los vértices sueltos.',
		'Creer que en una componente todos tienen que ser vecinos de todos. Basta con que haya un camino, aunque sea largo.',
		'Fiarse de los números después de quitar una arista. Puede que la componente se haya partido.',
		'Intentar separar grupos con conjuntos disjuntos: solo saben unir.'
	]
};
