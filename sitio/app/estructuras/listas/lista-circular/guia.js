export default {
	idea: 'El último nodo señala al primero. Siguiendo los enlaces se da vueltas sin fin, y se puede entrar por cualquiera.',
	analogia: 'Como unos amigos sentados en corro jugando a las cartas: no hay primero ni último, solo a quién le toca ahora.',
	partes: [
		['Nodo', 'Guarda un valor y el enlace al que tiene después. En las variantes dobles, también al que tiene antes.'],
		['Un solo puntero', 'Basta uno para llegar a los dos extremos. En la simple conviene que señale al último, porque su siguiente es el primero. En la doble, al primero, porque su anterior es el último.'],
		['Volver al punto de partida', 'Es la señal de que la vuelta ha terminado. Aquí ningún enlace es nulo.'],
		['Centinela', 'Un nodo de más, sin dato, que nunca se quita. Hace de principio y de final, y evita tratar aparte la lista vacía.'],
		['El juego de Josefo', 'Se cuenta en corro y va saliendo quien cierra la cuenta. En la historia original eran 41 y se contaba de tres en tres: el último en quedar fue el 31.']
	],
	memoria: 'un enlace por dato en la simple y dos en las dobles, más un puntero o un centinela para toda la lista.',
	usos: [
		'Repartir turnos: los programas de un ordenador, los jugadores de una partida o un semáforo.',
		'Listas de reproducción que vuelven a empezar.',
		'El núcleo de Linux guarda casi todas sus listas así: dobles, circulares y con centinela.'
	],
	evitar: [
		'Si hay un principio y un final de verdad: una lista normal avisa sola de que se ha terminado.',
		'Si hace falta saltar a una posición cualquiera: un arreglo lo hace al instante.'
	],
	errores: [
		'Recorrerla esperando un nulo: no aparece nunca y el programa no termina.',
		'Comprobar si hemos vuelto antes de visitar al primero: la vuelta acaba sin haber mirado a nadie.',
		'En la simple, guardar el puntero al primero: para insertar en cualquiera de los extremos habría que recorrerla entera.',
		'Olvidar mover el puntero al quitar el nodo que señalaba.',
		'En el juego de Josefo, volver a contar desde el que acaba de salir y no desde el siguiente.'
	]
};
