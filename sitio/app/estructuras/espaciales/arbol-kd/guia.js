export default {
	idea: 'Un árbol de búsqueda para puntos del plano. Cada punto corta en dos el trozo donde cae, una vez por x y la siguiente por y.',
	analogia: 'Como doblar un mapa por la mitad, primero a lo ancho y luego a lo alto. A cada doblez queda menos mapa a la vista, y para encontrar una calle basta con mirar un trocito.',
	partes: [
		['Corte', 'La raya que pasa por cada punto. Las azules van de arriba abajo y separan por x; las amarillas van de lado a lado y separan por y.'],
		['Trozo', 'La parte del plano que le toca a un punto. Todo lo que cuelga de él en el árbol está ahí dentro.'],
		['Izquierda y derecha', 'A la izquierda van los menores y a la derecha, los demás. Si el corte es por y, la izquierda del árbol es la parte de abajo del plano.'],
		['Nivel', 'Decide el sentido del corte: el primero por x, el segundo por y, el tercero por x otra vez.']
	],
	costes: [
		{ operacion: 'Insertar', medio: 'log n', peor: 'n', porque: 'Con puntos sin ningún orden, cada comparación descarta cerca de la mitad. Si llegan ordenados, el árbol se vuelve una lista.' },
		{ operacion: 'El más cercano', medio: 'log n', peor: 'n', porque: 'Casi siempre se descartan los trozos lejanos. Si todos los puntos están igual de lejos, no se puede descartar ninguno.' },
		{ operacion: 'Puntos de un rectángulo', medio: '√n', peor: 'n', porque: 'Con el árbol equilibrado, lo caro son los trozos que cruza el borde del rectángulo. A eso se suma listar los puntos que haya dentro.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n', porque: 'Casi todos los puntos están abajo y se quitan enseguida. Quitar uno de arriba cuesta más: para encontrarle sustituto hay que mirar muchas veces por los dos lados.' },
		{ operacion: 'Equilibrar', medio: 'n log n', peor: 'n log n', porque: 'En cada nivel hay que encontrar el punto del medio de cada trozo.' }
	],
	memoria: 'un nodo por punto, con dos enlaces.',
	usos: [
		'Encontrar lo más cercano: la farmacia de guardia, el conductor que está al lado, el color de una paleta que más se parece a otro.',
		'Recomendar por parecido: cada cosa es un punto y se buscan sus vecinos. Lo hacen bibliotecas de aprendizaje automático como scikit-learn.',
		'Gráficos en 3D: saber con qué choca un rayo de luz. Funciona igual con tres coordenadas, cortando por x, por y y por z.'
	],
	evitar: [
		'Si los puntos entran y salen todo el rato: el árbol se desequilibra y hay que rehacerlo cada cierto tiempo.',
		'Si cada punto tiene muchas coordenadas. A partir de unas veinte se acaban mirando casi todos.',
		'Si son pocos puntos: medirlos todos es más rápido y más corto de escribir.'
	],
	errores: [
		'Quedarse con el punto del trozo donde cae la marca. El más cercano puede estar justo al otro lado de un corte.',
		'Comparar siempre la misma coordenada, o las dos a la vez. En cada nivel se mira una sola.',
		'Al eliminar, buscar el de x menor bajando solo por la izquierda. En los niveles que cortan por y puede estar en cualquiera de los dos lados.',
		'Al eliminar, subir un hijo al hueco. Cambiaría de nivel y su corte iría en el otro sentido.',
		'Intentar equilibrarlo con giros. No valen: hay que volver a repartir los puntos.'
	]
};
