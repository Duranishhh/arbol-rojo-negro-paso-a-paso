export default {
	idea: 'Un grafo es bipartito si sus vértices se pueden pintar con dos colores sin que ninguna arista una dos iguales.',
	analogia: 'Como repartir en dos mesas a invitados que no se llevan bien: si Ana va a la primera, todos sus enemigos van a la segunda, y los enemigos de estos, otra vez a la primera.',
	partes: [
		['Color', 'El grupo de cada vértice. El primero se elige; los demás de su parte vienen obligados.'],
		['Cola', 'Los vértices ya pintados cuyos vecinos aún no se han mirado.'],
		['Ciclo impar', 'Un camino que vuelve a su inicio pasando por un número impar de vértices. Es lo único que impide usar dos colores.'],
		['Las dos columnas', 'El mismo grafo con cada color a un lado. Todas las aristas cruzan.']
	],
	costes: [
		{ operacion: 'Comprobar el grafo', mejor: 'V', medio: 'V + A', peor: 'V + A', porque: 'Al empezar se marcan todos los vértices como sin pintar. Después, cada vértice pasa una vez por la cola y cada arista se comprueba una vez. Si aparece pronto un conflicto, se para ahí.' },
		{ operacion: 'Enseñar el ciclo impar', medio: 'V', peor: 'V', porque: 'Solo hay que volver atrás por los vértices que pasaron su color.' }
	],
	memoria: 'un color por vértice, de quién lo recibió y la cola.',
	usos: [
		'Repartir en dos turnos tareas que no pueden coincidir.',
		'Saber si un problema de parejas, como personas y puestos, tiene de verdad dos bandos.',
		'Pintar un tablero: cada casilla solo toca casillas del otro color.'
	],
	evitar: ['Si hacen falta tres colores o más: ya no hay color obligado, y saber si bastan tres es un problema mucho más difícil.'],
	errores: [
		'Comprobar solo la parte del primer vértice: el fallo puede estar en otra parte separada.',
		'Creer que sin triángulos siempre es bipartito: un ciclo de cinco vértices tampoco lo es.',
		'Pensar que cualquier ciclo estropea el reparto: los de longitud par no molestan.',
		'Olvidar los bucles: un vértice unido consigo mismo ya lo impide.'
	]
};
