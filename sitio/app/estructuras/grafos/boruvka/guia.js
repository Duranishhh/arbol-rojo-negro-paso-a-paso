export default {
	idea: 'Para unirlo todo gastando lo mínimo, cada grupo elige a la vez su salida más barata. Se añaden todas, los grupos se juntan y se repite.',
	analogia: 'Como varios pueblos que quieren compartir la luz: cada uno pide la línea más corta hacia un vecino. Los que quedan conectados forman una comarca, y cada comarca vuelve a pedir la suya.',
	partes: [
		['Peso', 'Lo que cuesta cada arista: metros, dinero, tiempo.'],
		['Grupo', 'Vértices que ya están unidos entre sí por aristas del árbol. En el dibujo, un color por grupo.'],
		['Salida', 'Una arista con un extremo dentro del grupo y el otro fuera.'],
		['Ronda', 'Todos los grupos eligen, se añaden las elegidas y los grupos se juntan. De los que eligen queda como mucho la mitad.'],
		['Árbol de expansión mínima', 'Las aristas justas para unir todos los vértices sin formar ningún ciclo, con el menor peso total posible.'],
		['Regla de desempate', 'Un orden fijo para las aristas del mismo peso. Aquí, el alfabético. Tiene que ser el mismo para todos los grupos.']
	],
	costes: [
		{ operacion: 'Una ronda', medio: 'V + A', peor: 'V + A', porque: 'V son los vértices y A las aristas. Basta con repasar cada arista una vez y apuntarla en el grupo de cada extremo si mejora lo que tenía.' },
		{ operacion: 'Número de rondas', medio: 'log n', peor: 'log n', porque: 'Con n vértices. Los grupos se reducen al menos a la mitad cada vez: con mil vértices bastan nueve rondas.' },
		{ operacion: 'El árbol completo', medio: '(V + A) log V', peor: '(V + A) log V', porque: 'Una pasada por el grafo en cada ronda. A menudo acaba en menos rondas de las que podría necesitar.' }
	],
	memoria: 'el grupo de cada vértice y la mejor salida de cada grupo.',
	usos: [
		'Calcular el árbol repartiendo el trabajo entre varios procesadores: cada grupo elige sin esperar a los demás.',
		'Redes en las que cada aparato solo conoce a sus vecinos y tienen que ponerse de acuerdo.',
		'Reducir un grafo enorme con un par de rondas y terminarlo con otro algoritmo, como Prim.',
		'Nació en 1926, antes que Prim y Kruskal, para diseñar una red eléctrica en Moravia.'
	],
	evitar: [
		'Si el grafo es pequeño y todo se hace en un solo procesador: Kruskal es más sencillo y no hay que cuidar los empates.',
		'Si se busca el camino más corto entre dos vértices. El árbol es barato en total, pero puede obligar a dar un rodeo: para eso está Dijkstra.',
		'Si las aristas tienen sentido único. Ahí el problema es otro y este método puede equivocarse.'
	],
	errores: [
		'Desempatar de cualquier manera. En un triángulo de pesos iguales, tres grupos podrían elegir tres aristas distintas y cerrar un ciclo.',
		'Añadir dos veces la arista que han elegido los dos grupos que une, y contar su peso doble.',
		'Elegir la más barata que toca al grupo sin comprobar que salga de él. Si tiene los dos extremos dentro, no une nada.',
		'Creer que siempre se gastan todas las rondas posibles. A veces una sola basta para unirlo todo.',
		'Repetir rondas hasta que quede un solo grupo. Si el grafo tiene partes separadas, eso no llega nunca: se para cuando nadie tiene salidas.'
	]
};
