export default {
	idea: 'Para unirlo todo gastando lo mínimo, se eligen las aristas de la más barata a la más cara y se saltan las que no unen nada nuevo.',
	analogia: 'Como llevar la luz a varios pueblos: se construye primero la línea más corta, luego la siguiente, y no se gasta cable entre dos pueblos que ya están conectados por otro lado.',
	partes: [
		['Peso', 'Lo que cuesta cada arista: metros, dinero, tiempo.'],
		['Árbol de expansión', 'Las aristas justas para unir todos los vértices sin formar ningún ciclo. Siempre hay una menos que vértices.'],
		['Mínimo', 'De todos los árboles de expansión, el que menos pesa. Si hay pesos repetidos puede haber varios empatados.'],
		['Grupos', 'Vértices que ya están unidos entre sí. Se guardan como conjuntos disjuntos: preguntar si dos están juntos no cuesta casi nada. En el dibujo, un color por grupo.'],
		['Ciclo', 'Un camino que vuelve al punto de partida. Aparece justo cuando una arista une dos vértices del mismo grupo.']
	],
	costes: [
		{ operacion: 'Ordenar las aristas', medio: 'A log A', peor: 'A log A', porque: 'A es el número de aristas. Es lo que más cuesta de todo el algoritmo.' },
		{ operacion: 'Decidir sobre una arista', medio: 'α(n)', peor: 'log n', porque: 'Dos preguntas a los conjuntos disjuntos y, como mucho, una unión.' },
		{ operacion: 'El árbol completo', medio: 'A log A', peor: 'A log A', porque: 'Si las aristas ya llegan ordenadas, solo queda recorrerlas y es casi lineal.' }
	],
	memoria: 'la lista de aristas y una casilla por vértice para los grupos.',
	usos: [
		'Diseñar redes de cable, agua o carreteras que lleguen a todas partes con el menor gasto.',
		'Agrupar cosas parecidas: se para antes de tiempo, cuando quedan tantos grupos como se quieran.',
		'Crear laberintos: con pesos al azar, el árbol une todos los cuartos sin dar vueltas en círculo.'
	],
	evitar: [
		'Si casi todos los vértices están unidos con todos: hay muchísimas aristas que ordenar y suele salir mejor Prim, que crece desde un solo punto.',
		'Si se busca el camino más corto entre dos vértices. El árbol es barato en total, pero puede obligar a dar un rodeo: para eso está Dijkstra.',
		'Si las aristas tienen sentido único. Ahí el problema es otro y Kruskal puede equivocarse.'
	],
	errores: [
		'Descartar una arista porque sus dos vértices ya tienen alguna elegida. Pueden estar en grupos distintos, y entonces hace falta para unirlos.',
		'Pensar que en todo momento hay un solo árbol. Hasta el final suele haber varios trozos sueltos: es Prim el que crece desde un único punto.',
		'Seguir mirando aristas cuando ya hay una menos que vértices: todas se descartarían.',
		'Recorrer el grafo entero para saber si cada arista cierra un ciclo. Funciona, pero es mucho más lento que preguntar por los grupos.'
	]
};
