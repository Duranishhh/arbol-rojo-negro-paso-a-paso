export default {
	idea: 'Un árbol que guarda intervalos, como las citas de una agenda, y encuentra deprisa los que se solapan con uno dado.',
	analogia: 'Como preguntar en un edificio de oficinas si queda alguien a las ocho. En cada planta hay un cartel con la hora a la que se va el último: si se va a las seis, esa planta ni se sube.',
	partes: [
		['Intervalo', 'Un trozo de la recta con un inicio y un final: una cita de 15 a 23, por ejemplo. Los dos extremos cuentan.'],
		['Se solapan', 'Dos intervalos que tienen algo en común, aunque sea un solo punto.'],
		['Orden', 'El árbol se ordena por el inicio. Si dos empiezan a la vez, va antes el que antes acaba.'],
		['Máximo', 'El final más tardío de toda la rama de un nodo, contándolo a él. Es el número pequeño que lleva al lado.'],
		['Recta', 'Los mismos intervalos, uno por renglón y en el orden del árbol. Por eso cada rama ocupa renglones seguidos. La franja vertical es la consulta.'],
		['Árbol de debajo', 'Aquí es un AVL, que gira cuando una rama le saca dos niveles a la otra. Con un rojo-negro funcionaría igual.']
	],
	costes: [
		{ operacion: 'Buscar uno que se solape', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una sola bajada: en cada nodo, el máximo dice por qué lado seguir sin tener que volver.' },
		{ operacion: 'Buscar todos', medio: 'log n + k', peor: 'n', porque: 'Aquí, k es cuántos se solapan. Suelen estar juntos en el árbol; si están repartidos, cada uno puede costar una bajada entera. Y si son casi todos, se visita casi todo el árbol.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar, avisar del nuevo final hacia arriba y, si hace falta, girar.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Los máximos se vuelven a calcular subiendo, con tres números como mucho en cada nodo.' }
	],
	memoria: 'un número más por nodo: el máximo de su rama.',
	usos: [
		'Agendas y reservas: saber si una cita nueva choca con otra, o quién está ocupado a una hora.',
		'Genética: qué genes caen en un trozo de cromosoma.',
		'Sistemas operativos: qué zonas de memoria toca una dirección. El núcleo de Linux usa uno.',
		'Subtítulos y edición de vídeo: qué clips se ven en un instante.'
	],
	evitar: [
		'Si los intervalos no se solapan entre sí: basta un árbol o un arreglo ordenado por el inicio.',
		'Si se pregunta por sumas o mínimos de un tramo de un arreglo: eso es un árbol de segmentos.',
		'Si solo hay una consulta: recorrer la lista entera cuesta menos que construir el árbol.'
	],
	errores: [
		'Usar la búsqueda de uno para encontrarlos todos. Se para en el primero, y además va descartando ramas en las que podría haber más.',
		'Olvidarse del máximo al girar. El árbol sigue bien ordenado, pero empieza a descartar ramas que sí servían.',
		'Al eliminar, avisar solo si el que se va era el máximo de la raíz. Puede haber cambiado el de cualquier nodo del camino.',
		'No decidir si los extremos cuentan. Aquí sí: de 9 a 10 y de 10 a 11 se solapan. En una agenda se suele preferir que no.',
		'Confundir los nombres. El árbol de segmentos y el árbol de rangos son otras estructuras, y hay incluso otro «árbol de intervalos» que se organiza alrededor de puntos centrales.'
	]
};
