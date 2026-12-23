export default {
	idea: 'Se trata de pasar por todas las aristas de un grafo, cada una una sola vez. Para saber si se puede, basta con contar las de cada vértice y mirar que ninguna quede aparte.',
	analogia: 'Como dibujar una casa sin levantar el lápiz ni repasar ninguna línea. Da igual pasar varias veces por la misma esquina: lo que no se repite son los trazos.',
	partes: [
		['Grado', 'Cuántas aristas tocan un vértice. Si una arista saliera de un vértice y volviera a él, contaría dos veces.'],
		['Circuito euleriano', 'Pasa por todas las aristas y acaba donde empezó. Existe si todos los grados son pares y las aristas forman una sola pieza.'],
		['Camino euleriano', 'Pasa por todas las aristas, pero acaba en otro sitio. Existe si hay justo dos vértices de grado impar: uno es la salida y el otro, la llegada.'],
		['Con flechas', 'En cada vértice tienen que entrar tantas como salen. En un camino se libran dos: del primero sale una de más y en el último entra una de más.'],
		['Puente', 'Una arista sin la cual el grafo se parte en dos. Es lo que vigila el algoritmo de Fleury.'],
		['Rodeo', 'En el algoritmo de Hierholzer, la vuelta que se da para recoger aristas que habían quedado sin usar. Empieza y acaba en el mismo vértice.']
	],
	usos: [
		'Reconstruir el ADN a partir de trozos cortos: cada trozo es una flecha, y un camino que las usa todas da una cadena posible.',
		'Planear rutas que tienen que pasar por todas las calles, como la limpieza, la recogida de basura o el reparto de cartas.',
		'Dibujar o cortar una figura sin levantar la herramienta.'
	],
	evitar: [
		'Si hay que pasar por todos los vértices y no por todas las aristas: ese es el camino hamiltoniano, muchísimo más difícil.',
		'Si no hay recorrido euleriano y aun así hay que pasar por todo, toca repetir aristas. Elegir cuáles para andar lo menos posible es el problema del cartero chino.'
	],
	errores: [
		'Mirar solo los grados. Dos triángulos separados tienen todos los grados pares y no se pueden recorrer de un trazo.',
		'Exigir que todos los vértices estén unidos. Uno que no tenga aristas no estorba.',
		'Empezar un camino en un vértice de grado par: solo puede empezar en uno de los dos impares.',
		'Avanzar sin más y dar el recorrido por terminado al quedarse sin salida. Pueden faltar aristas en vértices por los que ya se ha pasado.',
		'En el algoritmo de Hierholzer, leer el resultado al revés. Los vértices salen de la pila del último al primero, y con flechas el orden importa.',
		'Contar una sola arista entre dos vértices cuando hay dos: cada una suma en el grado y hay que pasar por ambas.'
	]
};
