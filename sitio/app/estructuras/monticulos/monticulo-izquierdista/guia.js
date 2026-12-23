export default {
	idea: 'Un montículo torcido a propósito: deja corto el lado derecho para poder unirse a otro muy deprisa.',
	analogia: 'Como dos filas ya ordenadas que se juntan en una: solo se compara a los dos primeros. Aquí las filas son los caminos de la derecha, y todo lo demás viaja colgado sin que nadie lo mire.',
	partes: [
		['Raíz', 'El nodo de arriba. Como ningún padre es mayor que sus hijos, ahí está el mínimo.'],
		['Distancia', 'El número pequeño de cada nodo: cuántos nodos hay desde él, contándolo, hasta el hueco más cercano por debajo. Sin hijos, 1; un hueco cuenta 0. En algunos libros se cuenta uno menos.'],
		['Lado corto', 'En cada nodo, la distancia de la izquierda es mayor o igual que la de la derecha. Si no, se cambian los dos lados.'],
		['Camino derecho', 'El que sale de bajar siempre por la derecha, con los enlaces de otro color. Con 15 nodos tiene 4 como mucho.'],
		['Fusión', 'La única operación de verdad. Se baja por los dos caminos derechos colgando siempre la raíz menor y se vuelve subiendo, revisando cada nodo.']
	],
	costes: [
		{ operacion: 'Consultar el mínimo', medio: '1', peor: '1' },
		{ operacion: 'Fusionar con otro', medio: 'log n', peor: 'log n', porque: 'Solo se recorren los dos caminos derechos, y los dos son cortos.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Es fusionar con un montículo de un nodo. Si el nuevo es el menor, basta una comparación.' },
		{ operacion: 'Sacar el mínimo', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Es fusionar los dos lados que deja la raíz.' }
	],
	memoria: 'dos enlaces y una distancia en cada nodo.',
	usos: [
		'Colas de prioridad que hay que juntar: el trabajo pendiente de dos máquinas que pasa a una sola.',
		'Lenguajes funcionales, donde los datos no se modifican: cada fusión solo rehace unos pocos nodos.'
	],
	evitar: [
		'Si nunca se unen dos montículos: el montículo normal, en un arreglo, ocupa menos y es más rápido.',
		'Buscar un valor cualquiera: hay que mirarlos todos.'
	],
	errores: [
		'Creer que está equilibrado. Por la izquierda puede ser una cadena larguísima; lo corto es solo el camino derecho.',
		'Cambiar los lados al bajar. Hay que hacerlo al volver, cuando ya se sabe la distancia de lo que se ha colgado.',
		'Olvidar anotar la nueva distancia al volver: la siguiente fusión decidiría con números falsos.',
		'Confundir distancia con altura. La distancia va al hueco más cercano; la altura, al más lejano.'
	]
};
