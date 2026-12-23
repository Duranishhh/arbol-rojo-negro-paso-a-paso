export default {
	idea: 'Para unirlo todo gastando lo mínimo, se empieza en un punto y se añade siempre la arista más barata que llegue a alguien nuevo.',
	analogia: 'Como llevar el agua a un pueblo desde una sola fuente: cada tubería nueva sale de una casa que ya tiene agua y va a la que menos cueste conectar.',
	partes: [
		['Árbol', 'Lo que ya está unido: unos vértices y las aristas que los conectan, sin ningún ciclo. Siempre es un solo trozo.'],
		['Frontera', 'Las aristas que salen del árbol, con un extremo dentro y otro fuera. Las demás no sirven todavía, o ya no sirven.'],
		['Peso', 'Lo que cuesta cada arista: metros, dinero, tiempo.'],
		['Árbol de expansión mínima', 'El resultado: llega a todos los vértices y ningún otro árbol pesa menos. Si hay pesos repetidos puede haber varios empatados.']
	],
	costes: [
		{ operacion: 'El árbol, con la frontera en un montículo', medio: 'A log A', peor: 'A log A', porque: 'El montículo da la más barata sin repasarlas todas. Cada arista entra una vez y sale una vez. Aquí quitamos las que sobran en cuanto dejan de servir; lo habitual es dejarlas y tirarlas cuando salen.' },
		{ operacion: 'El árbol, con una arista por vértice', medio: 'V²', peor: 'V²', porque: 'Se apunta solo la arista más barata que llega a cada vértice de fuera y se repasan todos en cada vuelta. Compensa cuando casi todos están unidos con todos.' },
		{ operacion: 'Buscar la siguiente arista', medio: 'log n', peor: 'log n', porque: 'Es lo que tarda un montículo en dar la más barata.' }
	],
	memoria: 'una marca por vértice y las aristas que haya en la frontera.',
	usos: [
		'Diseñar redes de cable, agua o carreteras que crecen desde un punto que ya existe.',
		'Grafos con muchísimas aristas, donde ordenarlas todas como hace Kruskal sale caro.',
		'Crear laberintos: con pesos al azar, el pasillo va creciendo desde la entrada sin dar vueltas en círculo.'
	],
	evitar: [
		'Si se busca el camino más corto entre dos vértices. El árbol es barato en total, pero puede obligar a dar un rodeo: para eso está Dijkstra.',
		'Si hay pocas aristas y ya vienen ordenadas por peso: Kruskal es más sencillo.',
		'Si las aristas tienen sentido único. Ahí el problema es otro y Prim puede equivocarse.'
	],
	errores: [
		'Sumar lo que ya se lleva recorrido, como en Dijkstra. Aquí solo se compara el peso de cada arista.',
		'Elegir la arista más barata de todo el grafo aunque no toque el árbol. Eso lo hace Kruskal, que puede tener varios trozos a la vez.',
		'No quitar las aristas que se han quedado con los dos extremos dentro: al elegir una se cerraría un ciclo.',
		'Creer que el árbol es único. Con pesos repetidos puede haber varios, todos con el mismo peso total.',
		'Suponer que siempre llega a todos: si el grafo tiene partes separadas, solo une la parte en la que empieza.'
	]
};
