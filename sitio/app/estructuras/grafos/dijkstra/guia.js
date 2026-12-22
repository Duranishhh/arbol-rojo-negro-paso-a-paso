export default {
	idea: 'Se elige una y otra vez el vértice pendiente más cercano al origen: su distancia ya no puede mejorar.',
	analogia: 'Como el agua que se derrama desde un punto y corre por tubos de distinta longitud: moja cada sitio justo cuando termina el camino más corto hasta él.',
	partes: [
		['Peso', 'Lo que cuesta recorrer una arista: metros, minutos, dinero. Dijkstra necesita que ninguno sea negativo.'],
		['Distancia', 'Lo que suma el mejor camino encontrado desde el origen. Empieza en infinito y solo puede bajar.'],
		['Viene de', 'El vértice anterior en ese camino. Con eso basta para reconstruirlo entero.'],
		['Cola de prioridad', 'Los vértices a los que ya se sabe llegar y que aún esperan. No sale el que entró antes, sino el que está más cerca.'],
		['Ficha', 'Lo que se guarda en la cola: un vértice y la distancia con la que espera.'],
		['Definitivo', 'Ya salió de la cola: su distancia es la buena y no se vuelve a tocar.'],
		['Arista gruesa', 'Por donde se llega ahora a ese vértice. Se pone verde cuando es definitiva.']
	],
	costes: [
		{ operacion: 'Distancias a todos', medio: 'n log n', peor: 'n log n', porque: 'Contando vértices y aristas juntos: cada uno mueve como mucho una ficha en la cola, y con un montículo cada movimiento es logarítmico.' },
		{ operacion: 'Distancias a todos, sin cola', medio: 'n²', peor: 'n²', porque: 'Para elegir al más cercano se repasa la tabla entera, una vez por vértice. Si casi todos están unidos con todos, sale más a cuenta que la cola.' },
		{ operacion: 'Leer un camino en la tabla', mejor: '1', medio: 'n', peor: 'n', porque: 'Un paso atrás por cada arista del camino.' }
	],
	memoria: 'una fila de la tabla por vértice y las fichas de la cola.',
	usos: ['La ruta más rápida en un navegador o en un plano de metro.', 'Decidir por dónde viajan los datos en una red: es la base del protocolo OSPF.', 'Personajes de videojuegos que rodean un terreno difícil. Su versión con orientación se llama A*.'],
	evitar: [
		'Si hay pesos negativos: puede dar distancias falsas sin avisar. Para eso está Bellman-Ford.',
		'Si todas las aristas pesan lo mismo: un recorrido en anchura da lo mismo y es más sencillo.'
	],
	errores: [
		'Parar al descubrir el destino, en vez de cuando sale de la cola.',
		'Elegir al vecino con la arista más corta. Lo que cuenta es la distancia total desde el origen; con la arista sola, el algoritmo es el de Prim.',
		'Sumar lo mismo a todas las aristas para quitar los pesos negativos: perjudica más a los caminos con más aristas y cambia cuál es el mejor.',
		'Con fichas repetidas, no tirar las viejas al salir.',
		'Guardar el infinito como un número enorme y sumarle un peso: puede pasarse de lo que cabe, volverse negativo y parecer el mejor camino.'
	]
};
