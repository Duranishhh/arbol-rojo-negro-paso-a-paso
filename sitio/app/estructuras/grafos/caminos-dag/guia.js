export default {
	idea: 'Si un grafo no tiene ciclos, se puede poner en fila con todas las flechas hacia la derecha, y una sola pasada da los mejores caminos.',
	analogia: 'Como bajar un río con afluentes: cuando llegas a un punto, toda el agua que podía entrar por arriba ya ha entrado.',
	partes: [
		['Fila', 'Los vértices en un orden en el que nadie va antes que quien tiene una flecha hacia él. Se llama orden topológico.'],
		['Distancia', 'Lo que suma el mejor camino encontrado desde el origen. Cuando a un vértice le llega el turno, ya es definitiva.'],
		['Viene de', 'El vértice anterior en ese camino. Con eso se reconstruye entero.'],
		['Tarea y flecha', 'En la ruta crítica, cada vértice es una tarea con sus días. La flecha dice que una tarea tiene que esperar a que acabe la otra.'],
		['Empieza pronto y empieza tarde', 'El primer día en que una tarea puede empezar, y el último en que puede hacerlo sin retrasar el proyecto.'],
		['Holgura', 'Los días que hay entre esos dos comienzos. Una tarea sin holgura es crítica.']
	],
	usos: [
		'Planificar una obra, un viaje o un programa: qué tareas marcan la fecha final y cuáles pueden esperar.',
		'Saber cuánto tarda, como poco, un trabajo hecho de piezas que dependen unas de otras, aunque se hagan varias a la vez.',
		'Resolver problemas por partes, cuando cada resultado depende de otros más pequeños. Es la idea de la programación dinámica.'
	],
	evitar: [
		'Si el grafo tiene ciclos: no hay orden posible. Para el camino más corto quedan Dijkstra y Bellman-Ford.',
		'Si lo que falta es gente o máquinas: la ruta crítica supone que todo lo que puede hacerse a la vez se hace a la vez.'
	],
	errores: [
		'Recorrer los vértices por orden alfabético, o por distancia, en vez de seguir la fila.',
		'Olvidar que los que van antes que el origen no se alcanzan, y sumar a partir de un infinito.',
		'Creer que el camino más largo se calcula así en cualquier grafo. Con ciclos, no se conoce ningún método rápido.',
		'En la ruta crítica, empezar una tarea cuando acaba la primera de las que espera, en vez de la última.',
		'Gastar la misma holgura dos veces: cuando una tarea la usa, las que vienen detrás se quedan con menos.'
	]
};
