export default {
	idea: 'Una tabla con la distancia más corta entre todas las parejas de vértices, mejorada probando una escala cada vez.',
	analogia: 'Como una tabla de precios de vuelos: al abrir un aeropuerto nuevo para hacer escala, se repasa cada viaje por si pasando por ahí sale más barato.',
	partes: [
		['Fila y columna', 'La fila es de dónde se sale y la columna, adónde se llega.'],
		['Número', 'Lo que mide el mejor camino encontrado hasta ahora. Solo puede bajar.'],
		['∞', 'Todavía no se conoce ningún camino. Si sigue ahí al final, es que no lo hay.'],
		['Escala', 'El vértice que se prueba como parada intermedia. Cada uno se prueba una sola vez.'],
		['Diagonal', 'Las casillas de cada vértice consigo mismo. Valen 0, porque quedarse donde uno está no cuesta nada.'],
		['Letra pequeña', 'La parada anterior a la llegada. Con ella se recupera el camino, de atrás adelante. En los libros se llama predecesor.']
	],
	costes: [
		{ operacion: 'Calcular la tabla', medio: 'V³', peor: 'V³', porque: 'V es el número de vértices. Por cada escala se repasan todas las parejas.' },
		{ operacion: 'Preguntar una distancia', medio: '1', peor: '1', porque: 'Con la tabla hecha, es mirar una casilla.' },
		{ operacion: 'Recuperar un camino', mejor: '1', medio: 'V', peor: 'V', porque: 'Se mira una casilla por cada flecha del camino, y un camino sin rodeos no repite vértices.' }
	],
	memoria: 'dos datos por cada pareja de vértices: la distancia y la parada anterior.',
	usos: [
		'Tablas de distancias entre ciudades, almacenes o salas, cuando son pocas y se consultan mucho.',
		'Juegos con un mapa pequeño: se calcula una vez y cada personaje sabe siempre por dónde ir.',
		'Encontrar el sitio mejor situado: aquel cuyo viaje más largo es el más corto de todos.'
	],
	evitar: [
		'Si solo interesa salir de un vértice: Dijkstra lo resuelve con mucho menos trabajo, si no hay pesos negativos.',
		'Con muchos vértices y pocas flechas: sale mejor repetir Dijkstra desde cada uno, o Johnson si hay pesos negativos.'
	],
	errores: [
		'Elegir la pareja y probar para ella todas las escalas seguidas. Se pierden caminos: primero se elige la escala y con ella se repasan todas las parejas.',
		'Creer que con la tercera escala salen los caminos de tres flechas. Lo que cambia es qué vértices pueden ser escala, no cuántas flechas hay.',
		'Empezar la diagonal en ∞ en vez de en 0.',
		'Guardar el infinito como un número muy grande y sumarle otro: puede pasarse del máximo o parecer una distancia de verdad.',
		'Fiarse de los números cuando hay un ciclo negativo, una vuelta cuyos pesos suman menos de 0. Hay que mirar si la diagonal ha bajado de 0.'
	]
};
