export default {
	idea: 'Se recorre el grafo recordando el camino que se lleva. Si una arista vuelve a un punto de ese camino, hay un ciclo.',
	analogia: 'Como pasear por un pueblo desconocido desenrollando un hilo: si se llega a una esquina por la que ya pasa el hilo, y no es por haber dado media vuelta, se ha dado una vuelta completa.',
	partes: [
		['Ciclo', 'Un camino que vuelve a su punto de partida sin repetir aristas ni pasar dos veces por ningún otro vértice. Si el grafo tiene flechas, hay que seguirlas.'],
		['Sin ver', 'Todavía no se ha entrado en ese vértice.'],
		['En curso', 'Se ha entrado y le quedan aristas por mirar. Todos los que están en curso forman un camino: el que lleva hasta donde estamos.'],
		['Terminado', 'Ya se han mirado todas sus aristas y no han llevado a ningún ciclo.'],
		['Arista de llegada', 'Por la que se entró en un vértice. En un grafo sin flechas no cuenta como vuelta.'],
		['Bucle', 'Una arista que sale de un vértice y vuelve al mismo. Es un ciclo de una sola arista.']
	],
	costes: [{
		operacion: 'Buscar un ciclo', mejor: '1', medio: 'V + A', peor: 'V + A',
		porque: 'V es el número de vértices y A, el de aristas. Se entra una vez en cada vértice y cada arista se mira como mucho una vez desde cada extremo. Con suerte, el ciclo aparece enseguida. Sin flechas se acaba antes: con tantas aristas como vértices ya hay un ciclo seguro, así que nunca hace falta mirar más de V aristas distintas.'
	}],
	memoria: 'el estado de cada vértice y el camino en curso, que puede llegar a tenerlos a todos.',
	usos: [
		'Descubrir bloqueos: un programa espera a otro que, a su vez, lo está esperando a él.',
		'Avisar en una hoja de cálculo de que una fórmula depende de su propio resultado.',
		'Rechazar dependencias imposibles, como dos paquetes que se necesitan el uno al otro para instalarse.',
		'Comprobar que una red tiene forma de árbol, sin conexiones de más.'
	],
	evitar: [
		'Si las aristas de un grafo sin flechas llegan de una en una y hay que responder con cada una: ahí van mejor los conjuntos disjuntos.',
		'Si además hace falta el orden de las tareas: el orden topológico lo da y, de paso, descubre si hay un ciclo.'
	],
	errores: [
		'En un grafo con flechas, dar por ciclo cualquier llegada a un vértice ya visto. Si está terminado, solo hay dos caminos que llevan al mismo sitio.',
		'En un grafo sin flechas, tomar por ciclo la arista por la que se acaba de llegar.',
		'Recordar el vértice del que se viene en lugar de la arista: si entre los dos hay dos aristas, ese ciclo no se ve.',
		'Buscar solo desde el primer vértice. El ciclo puede estar en una parte a la que no se llega desde él.',
		'Creer que un ciclo del dibujo lo es también con flechas: si una de ellas va al revés, no se puede dar la vuelta.'
	]
};
