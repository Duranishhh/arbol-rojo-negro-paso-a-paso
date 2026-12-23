export default {
	idea: 'Se avanza por un camino mientras haya vértices nuevos. Cuando no quedan, se vuelve al último que quedó a medias.',
	analogia: 'Como explorar una cueva con un ovillo: se entra por la primera galería sin pisar y se sigue hasta que no hay salida. Entonces se recoge hilo hasta el último cruce donde quede una galería por probar.',
	partes: [
		['Pila', 'En la versión recursiva, los vértices que siguen a medias: el de arriba es donde estamos; el de debajo, a donde se vuelve. Con una pila propia, los que esperan que los visiten.'],
		['Momento de entrada y de salida', 'Un reloj que avanza uno en cada entrada y en cada salida. Si un vértice cuelga de otro, sus dos momentos caen dentro de los del otro.'],
		['Árbol del recorrido', 'Las aristas por las que se entró en cada vértice por primera vez.'],
		['Arista hacia atrás', 'Lleva a un vértice que sigue abierto. Si aparece alguna, hay un ciclo.'],
		['Arista hacia delante', 'Lleva a un vértice ya terminado que cuelga de este: es un atajo.'],
		['Arista cruzada', 'Lleva a un vértice terminado de otra rama o de otro árbol.']
	],
	costes: [{ operacion: 'Recorrer el grafo', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de aristas. En cada vértice se entra una vez, y cada arista se mira una vez desde cada extremo. Si tiene flecha, solo desde el vértice del que sale.' }],
	usos: [
		'Ordenar tareas que dependen unas de otras: basta con leer al revés el orden de salida.',
		'Descubrir ciclos: dos archivos que se necesitan entre sí, una fórmula que se usa a sí misma.',
		'Generar laberintos y resolverlos.',
		'Encontrar los puntos débiles de una red: el cruce o la calle cuya pérdida la parte en dos.'
	],
	evitar: ['Si se busca el camino con menos aristas. El que encuentra este recorrido puede dar un rodeo enorme: para eso está el recorrido en anchura.'],
	errores: [
		'Creer que basta con cambiar la cola del recorrido en anchura por una pila. Hay que marcar el vértice al sacarlo, no al apilarlo: si no, el recorrido ya no va en profundidad.',
		'Esperar que la versión con pila visite en el mismo orden que la recursiva. Para que coincida siempre, los vecinos se tienen que apilar del último al primero.',
		'Confundir «ya se ha entrado» con «sigue abierto». En un grafo dirigido, llegar a un vértice terminado no es un ciclo.',
		'En un grafo no dirigido, tomar por ciclo la arista por la que se acaba de llegar.',
		'Olvidar que desde un vértice puede no llegarse a todos: para recorrer el grafo entero hay que volver a empezar mientras quede alguno.',
		'Usar la versión recursiva con un grafo muy grande: una cadena de cien mil vértices son cien mil llamadas abiertas a la vez, y la pila de llamadas se desborda.'
	]
};
