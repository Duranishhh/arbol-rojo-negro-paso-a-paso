export default {
	idea: 'Se puede andar en los dos sentidos guardando un solo número por nodo: la mezcla de las direcciones de sus dos vecinos.',
	analogia: 'Como una nota que solo dice cuánto suman dos números. Por sí sola no revela ninguno, pero si ya conoces uno, el otro sale al momento.',
	partes: [
		['Dirección', 'El número del lugar de la memoria donde está el nodo. Se ve encima de cada uno, en decimal y en binario. Aquí va del 1 al 15; el 0 significa que no hay nadie.'],
		['Dato', 'El valor que guarda el nodo, a la izquierda.'],
		['Campo de vecinos', 'A la derecha, en binario: el O exclusivo de la dirección del nodo anterior y la del siguiente.'],
		['O exclusivo (XOR)', 'Compara dos números bit a bit: pone 1 donde son distintos y 0 donde son iguales. Si se combina dos veces con el mismo número, se vuelve al principio.'],
		['Cabeza y cola', 'Las direcciones del primer nodo y del último. Son las dos únicas entradas.'],
		['Flecha discontinua', 'No está guardada en ningún sitio: aparece cuando la cuenta acaba de revelar la dirección.']
	],
	costes: [
		{ operacion: 'Insertar en un extremo', medio: '1', peor: '1' },
		{ operacion: 'Eliminar en un extremo', medio: '1', peor: '1' },
		{ operacion: 'Recorrer', medio: 'n', peor: 'n', porque: 'Una cuenta por nodo, en cualquiera de los dos sentidos.' },
		{ operacion: 'Eliminar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que llegar recorriendo, aunque ya se conozca la dirección del nodo.' },
		{ operacion: 'Invertir', medio: '1', peor: '1', porque: 'Basta con intercambiar la cabeza y la cola.' }
	],
	memoria: 'un campo por cada dato, frente a los dos enlaces de una lista doble.',
	usos: ['Aparatos con muy poca memoria, donde ahorrar un enlace por nodo se nota.', 'Ejercicio clásico para entender qué es una dirección y cómo funciona el O exclusivo.'],
	evitar: [
		'En casi cualquier programa actual: el ahorro rara vez compensa la dificultad de escribirla y de buscar sus fallos.',
		'Si hay que quitar nodos a partir de su dirección, sin recorrer: la lista doble lo hace al instante.',
		'En lenguajes con recolector de basura: busca direcciones enteras, no las reconoce mezcladas y podría liberar nodos en uso.'
	],
	errores: [
		'Creer que basta con la dirección de un nodo para seguir: hacen falta dos seguidas, la suya y la del anterior.',
		'Olvidar que en los extremos el vecino que falta cuenta como 0.',
		'Avanzar sin recordar de dónde se viene: sin la dirección anterior, el campo no sirve de nada.',
		'Cambiar un nodo de lugar en la memoria sin rehacer los campos de sus vecinos.'
	]
};
