export default {
	idea: 'Si todas las claves se conocen antes, se pueden buscar funciones a medida con las que ninguna choca.',
	analogia: 'Como el guardarropa de un grupo que nunca cambia: una tarde se dedica a dar a cada persona su percha, y después nadie tiene que buscar.',
	partes: [
		['Función de reparto', 'La cuenta que dice a qué cubeta va una clave: multiplicar, sumar, resto entre 101 y resto entre el número de cubetas.'],
		['Cubeta', 'Cada casilla de la tabla principal. Hay tantas como claves. Guarda el camino a su tabla secundaria y la función que se usa en ella.'],
		['Tabla secundaria', 'La de cada cubeta que tiene claves. Con 3 claves son 9 casillas; con 4, 16. Ese sitio de sobra hace fácil que no choquen.'],
		['Función de la cubeta', 'La misma clase de cuenta, con otros dos números. En el dibujo, «×10 +18» es multiplicar por 10 y sumar 18. Una cubeta con una sola clave no la necesita.'],
		['Colisión', 'Dos claves distintas que van al mismo sitio. Se admite en el primer nivel; en el segundo, obliga a probar otra función.']
	],
	costes: [
		{ operacion: 'Construir (de media)', medio: 'n', peor: 'n', porque: 'Con cualquier conjunto de claves, incluso el peor, sirven al menos la mitad de las funciones: de media bastan un par de intentos cada vez. Es una media: con muy mala suerte harían falta muchos más.' },
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: '1', porque: 'Una cubeta, una casilla y una comparación. No depende de la suerte ni de cuántas claves haya.' }
	],
	memoria: 'una cubeta por clave y, en las tablas secundarias, menos de cuatro casillas por clave.',
	usos: [
		'Las palabras reservadas de un lenguaje de programación: son siempre las mismas y se consultan sin parar. La herramienta gperf genera funciones perfectas para ellas.',
		'Diccionarios e índices que se preparan una vez y después solo se leen.',
		'Programas que no se pueden permitir ni una búsqueda lenta, con un conjunto de claves fijo.'
	],
	evitar: [
		'Si van a llegar claves nuevas: una sola puede romper el reparto, y habría que construir otra vez. Mejor una tabla hash corriente.',
		'Si se busca pocas veces: preparar las funciones cuesta más de lo que se gana.'
	],
	errores: [
		'Olvidar la comparación final. Una clave que no está también puede ir a parar a una casilla ocupada.',
		'Creer que «perfecta» es lo mismo que «buena». Una función buena reparte bien claves cualesquiera; una perfecta no tiene ni una colisión, pero solo con sus claves.',
		'Pensar que el espacio se dispara. Es grande para una cubeta con muchas claves, pero el total crece al mismo ritmo que las claves, porque los repartos malos se rechazan.',
		'Repartir de nuevo todas las claves por un choque en el segundo nivel. Basta con cambiar la función de esa cubeta.',
		'Confundirla con la «perfecta mínima», otra versión que además no deja ni una casilla libre: tantas casillas como claves.'
	]
};
