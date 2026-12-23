export default {
	idea: 'Una lista enlazada en la que cada nodo guarda varios valores seguidos, en vez de uno solo. Hay menos enlaces que seguir y se avanza a zancadas.',
	analogia: 'Como un tren: cada vagón lleva varios asientos y un enganche al siguiente. Para llegar al asiento 50 no se cuentan asientos: se pasan vagones enteros.',
	partes: [
		['Nodo', 'Un arreglo pequeño, con un número fijo de casillas, y un enlace al nodo siguiente.'],
		['Capacidad', 'Cuántos valores caben en un nodo. Aquí, de 3 a 5; en un programa real, decenas o cientos.'],
		['Cuenta', 'Cuántas casillas del nodo están ocupadas. En el dibujo se lee encima: «3 de 4».'],
		['Posición', 'El número bajo cada valor, contando desde 0 en toda la lista. No se guarda: se calcula sumando las cuentas de los nodos.'],
		['Mínimo', 'La mitad de la capacidad, redondeada hacia arriba. Todos los nodos tienen al menos esos valores, salvo el último.'],
		['Cabeza', 'El puntero al primer nodo.']
	],
	costes: [
		{ operacion: 'Ir a una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Crece igual que en una lista simple, pero se siguen muchos menos enlaces: uno por nodo y no uno por valor.' },
		{ operacion: 'Insertar en una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Lo caro es llegar. Después se tocan, como mucho, dos nodos.' },
		{ operacion: 'Insertar al final', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que pasar por todos los nodos. Con un puntero al último sería inmediato.' },
		{ operacion: 'Eliminar de una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Otra vez, lo caro es llegar. Prestar o unir solo afecta a dos nodos.' }
	],
	memoria: 'un enlace y una cuenta por nodo, y como mucho la mitad de las casillas vacías, sin contar las del último nodo.',
	usos: [
		'Listas largas de datos pequeños, donde un enlace por dato ocuparía más que el propio dato.',
		'Las listas de Redis, una base de datos muy usada, son nodos enlazados con muchos elementos cada uno.',
		'La cola de dos extremos de Python enlaza bloques de tamaño fijo.',
		'Es la misma idea que las hojas enlazadas de un árbol B+.'
	],
	evitar: [
		'Si sobre todo se va a posiciones sueltas: un arreglo lo hace al instante.',
		'Si otras partes del programa guardan punteros a un valor: aquí los valores cambian de casilla y de nodo.',
		'Si la lista va a ser corta: partir y unir complican el programa y no se nota la ganancia.'
	],
	errores: [
		'Olvidar poner al día la cuenta del nodo: a partir de ahí, todas las posiciones salen mal.',
		'Crear un nodo nuevo con un solo valor en vez de repartir: la lista se llena de nodos casi vacíos.',
		'No unir ni prestar al eliminar: con el tiempo queda una lista simple que además desperdicia casillas.',
		'Confundir la posición en la lista con la casilla dentro del nodo. Hay que restar los valores de los nodos ya saltados.',
		'Creer que partir siempre deja los nodos bien aprovechados. Añadiendo solo al final, cada nodo partido se queda a la mitad; por eso muchos programas, al final, abren un nodo nuevo sin partir.'
	]
};
