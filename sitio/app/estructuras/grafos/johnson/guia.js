export default {
	idea: 'Se cambian los pesos por otros que no son negativos, sin que cambien los mejores caminos. Así basta con un Dijkstra desde cada vértice.',
	analogia: 'Como los envases que se devuelven: en cada parada se paga una fianza al llegar y se recupera al salir. En un viaje largo, las de en medio se anulan, así que no influyen en qué ruta conviene.',
	partes: [
		['Vértice auxiliar', 'Uno que se añade solo para empezar, con una flecha de peso 0 hacia cada vértice. Desde él se llega a todos.'],
		['Potencial', 'Un número por vértice: lo más barato que cuesta llegar a él desde el auxiliar. Es 0 o negativo.'],
		['Peso nuevo', 'El de siempre, más el potencial del vértice del que sale la flecha y menos el del vértice al que llega. Nunca es negativo.'],
		['Tabla de distancias', 'Una fila por origen. Primero sale en los pesos nuevos y después se deshace el cambio.']
	],
	costes: [
		{ operacion: 'Los potenciales, con Bellman-Ford', mejor: 'V + A', medio: 'V·A', peor: 'V·A', porque: 'V es el número de vértices y A, el de flechas. Hasta una vuelta a todas las flechas por cada vértice; se para antes si una vuelta no cambia nada.' },
		{ operacion: 'Cambiar los pesos', medio: 'V + A', peor: 'V + A', porque: 'Una cuenta por flecha.' },
		{ operacion: 'Cada Dijkstra, y hay uno por vértice', medio: '(V + A) log V', peor: '(V + A) log V', porque: 'Con un montículo. Es la parte más cara: hay que multiplicarla por el número de vértices.' },
		{ operacion: 'Floyd-Warshall, para comparar', medio: 'V³', peor: 'V³', porque: 'No mira cuántas flechas hay. Con pocas gana Johnson; si casi todos están unidos con todos, gana Floyd-Warshall, que además es mucho más corto de escribir.' }
	],
	memoria: 'la tabla de distancias, con una casilla por cada pareja de vértices, y un potencial por vértice.',
	usos: [
		'Todas las distancias de una red grande con pocas conexiones por vértice y algún peso negativo: descuentos, energía que se recupera al bajar una cuesta.',
		'Repartir mercancía al menor coste: los algoritmos de flujo de coste mínimo usan los mismos potenciales para poder aplicar Dijkstra una y otra vez.'
	],
	evitar: [
		'Si no hay pesos negativos: basta con un Dijkstra desde cada vértice.',
		'Si solo interesa un origen: Bellman-Ford da la respuesta directamente.',
		'Si casi todos los vértices están unidos con todos: Floyd-Warshall cuesta lo mismo o menos, y es más sencillo.'
	],
	errores: [
		'Sumar lo mismo a todas las flechas para quitar los negativos: castiga a los caminos con más flechas y puede cambiar cuál es el mejor.',
		'Olvidar deshacer el cambio al final: los caminos son los buenos, pero los números no.',
		'Equivocarse de signo: al cambiar un peso se suma el potencial de donde sale la flecha y se resta el de donde llega. Al deshacerlo, al revés.',
		'Empezar Bellman-Ford en un vértice del grafo en vez de en uno auxiliar: aquellos a los que no llegue se quedarían sin potencial.',
		'Seguir adelante cuando hay un ciclo que resta: los potenciales no dejarían nunca de bajar.'
	]
};
