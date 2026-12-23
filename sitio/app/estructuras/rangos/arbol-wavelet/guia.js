export default {
	idea: 'Un árbol que separa los valores en pequeños y grandes, una y otra vez, y recuerda con ceros y unos por qué lado fue cada uno. Contando ceros se sabe qué valor quedaría en cualquier lugar de un tramo ordenado.',
	analogia: 'Como una fila de gente que se reparte entre dos puertas, la de los bajos y la de los altos, sin que nadie se cuele. Si un portero apunta por qué puerta pasa cada uno, basta su lista para saber en qué puesto de la fila nueva está cualquiera.',
	partes: [
		['Corte', 'El mayor valor de la mitad pequeña. Cada nodo parte en dos sus valores distintos, y el corte marca dónde.'],
		['Bits', 'Un 0 o un 1 por cada valor del nodo: 0 si no pasa del corte y va a la izquierda, 1 si pasa y va a la derecha.'],
		['Hoja', 'Un nodo sin hijos. Todo lo que llega a ella vale lo mismo.'],
		['Cuenta de ceros', 'Cuántos ceros hay antes de cada posición. Se calcula al construir y ahorra recorrer los bits.'],
		['Tramo', 'Las posiciones por las que se pregunta. En cada nodo son otras, siempre seguidas.']
	],
	costes: [
		{ operacion: 'El que ocupa un lugar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Se baja un nivel cada vez, y hay tantos niveles como veces se pueden partir en dos los valores distintos. No depende de lo largo que sea el tramo.' },
		{ operacion: 'Contar los menores', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una sola bajada. En cada nodo, un lado se decide entero.' },
		{ operacion: 'Leer una posición', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Hay que bajar hasta la hoja de ese valor.' },
		{ operacion: 'Construir', mejor: 'n', medio: 'n log n', peor: 'n log n', porque: 'En cada nivel se reparte cada valor una vez. Aparte, hay que ordenar los valores distintos.' }
	],
	memoria: 'un bit por valor en cada nivel, más las cuentas de ceros. Guardando la cuenta solo cada cierto número de posiciones, ocupa poco más que los propios valores, y los sustituye.',
	usos: [
		'Medianas de un periodo cualquiera: el tiempo de respuesta central entre dos horas, sin ordenar nada.',
		'Buscar palabras en textos comprimidos, como los de genética, sin descomprimirlos. Ahí cada letra hace de valor.',
		'Contar puntos dentro de un rectángulo: la posición es una coordenada y el valor, la otra.'
	],
	evitar: [
		'Si los valores cambian a menudo: cambiar uno puede mover posiciones en todos los niveles.',
		'Si solo hace falta la suma o el mínimo de un tramo: el árbol de segmentos es más sencillo y admite cambios.',
		'Si es una sola pregunta: sale antes recorrer el tramo.'
	],
	errores: [
		'Usar en un hijo la posición que tenía en el padre. Hay que traducirla en cada nivel.',
		'Al bajar a la derecha buscando un lugar, olvidar descontar los ceros que se dejan atrás.',
		'Contar mal los bordes: los ceros de antes del tramo no incluyen el de su primera posición.',
		'Ordenar los valores al repartirlos. Si pierden su orden, los bits dejan de decir dónde está cada uno.',
		'Recorrer los bits para contarlos en cada pregunta, en vez de guardar las cuentas hechas.'
	]
};
