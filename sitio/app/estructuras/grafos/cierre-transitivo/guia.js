export default {
	idea: 'Una tabla que contesta al momento si se puede ir de un sitio a otro, con las escalas que hagan falta.',
	analogia: 'Como los vuelos: si hay vuelo de Lima a Madrid y de Madrid a Roma, se puede ir de Lima a Roma aunque no haya vuelo directo.',
	partes: [
		['Fila y columna', 'La fila es de dónde se sale y la columna, adónde se llega.'],
		['Sí', 'Hay al menos un camino de flechas. No dice cuántos hay ni lo que miden.'],
		['Escala', 'El vértice que se prueba como parada intermedia. Cada uno se prueba una vez.'],
		['Flecha deducida', 'Un atajo de trazo discontinuo: no está en el grafo, pero se puede llegar dando un rodeo.'],
		['Diagonal', 'Las casillas de un vértice consigo mismo. Un sí deducido ahí quiere decir que está en un ciclo.']
	],
	memoria: 'una casilla por cada pareja de vértices.',
	usos: [
		'Saber qué se ve afectado, directa o indirectamente, si cambia una pieza de un programa.',
		'Consultas con cadena en una base de datos: todos los jefes de alguien, o todas las piezas que lleva dentro un motor.',
		'Permisos heredados: quién puede entrar en un sitio porque pertenece a un grupo que está dentro de otro.'
	],
	evitar: [
		'Si solo interesa un origen: un recorrido en anchura contesta sin llenar toda la tabla.',
		'Si hace falta saber cuánto mide el camino: Floyd-Warshall hace el mismo trabajo guardando distancias en vez de sí y no.'
	],
	errores: [
		'Fijar la pareja y probar para ella todas las escalas de una vez. Se pierden caminos: primero se elige la escala, y con ella se repasan todas las parejas.',
		'Dar por hecho que la diagonal lleva sí. Depende de si se cuenta el viaje de no moverse, y hay que decidirlo antes.',
		'Creer que multiplicar la tabla por sí misma con números da lo mismo: así se cuentan recorridos, no se dice si existen.',
		'Añadir una flecha al grafo y seguir usando la tabla vieja.'
	]
};
