export default {
	idea: 'Un plano de cuadros es un grafo que no hace falta dibujar: cada casilla libre es un vértice y está unida a las que tiene al lado.',
	analogia: 'Como inundar un sótano. El agua entra por un cuarto y va pasando a los de al lado hasta que solo encuentra paredes.',
	partes: [
		['Casilla libre', 'Un vértice. Se nombra con la letra de su columna y el número de su fila, como en el juego de los barcos: C4.'],
		['Muro', 'Una casilla negra. No es vértice de nada: no se entra, no se cruza.'],
		['Vecinas', 'Las casillas libres que comparten un lado, cuatro como mucho. En el relleno se puede elegir que cuenten también las cuatro esquinas.'],
		['Número', 'En la anchura, la distancia más corta a la salida. En la profundidad, los pasos dados por el pasillo. Al contar zonas, a cuál pertenece.'],
		['Flecha', 'Lleva a la casilla desde la que se llegó. Siguiéndolas se vuelve a la salida.']
	],
	costes: [
		{ operacion: 'Buscar un camino', mejor: '1', medio: 'n', peor: 'n', porque: 'Con n casillas. Cada una se visita una vez como mucho y solo mira a sus cuatro lados.' },
		{ operacion: 'Rellenar una zona', mejor: '1', medio: 'n', peor: 'n', porque: 'Solo se tocan las casillas de la zona y las que la rodean.' },
		{ operacion: 'Contar las zonas', medio: 'n', peor: 'n', porque: 'Aunque se rellene muchas veces, entre todas suman una pasada por el plano.' }
	],
	memoria: 'una marca por casilla y la cola o la pila. Las aristas no se guardan.',
	usos: [
		'El bote de pintura de los programas de dibujo.',
		'Personajes de videojuegos y robots que buscan una salida.',
		'Contar manchas en una imagen: células en un microscopio, islas en un mapa.',
		'Puzles y juegos: cada posición es un vértice y cada jugada, una arista.'
	],
	evitar: [
		'Si pisar unas casillas cuesta más que otras, la anchura deja de dar el camino más barato: hace falta Dijkstra.',
		'En planos muy grandes con una sola meta, A* suele encontrar el mismo camino mirando muchas menos casillas.'
	],
	errores: [
		'Marcar la casilla al sacarla de la cola en vez de al meterla: entra varias veces.',
		'No comprobar los bordes del plano antes de mirar al lado.',
		'Creer que la profundidad da el camino más corto. Da el primero que encuentra.',
		'Escribir la profundidad con llamadas a sí misma en un plano enorme: un pasillo de un millón de casillas agota la memoria reservada para las llamadas.',
		'Rellenar con el mismo color que ya había sin comprobarlo antes: no se acaba nunca.',
		'Mezclar las dos reglas de vecindad. Si las esquinas unen, una línea en diagonal ya no corta el paso.'
	]
};
