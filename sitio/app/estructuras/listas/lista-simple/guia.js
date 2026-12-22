export default {
	idea: 'Los datos van en nodos sueltos, y cada nodo dice dónde está el siguiente. Se entra por el primero y se va de uno en uno.',
	analogia: 'Como la búsqueda del tesoro: cada pista dice dónde está la siguiente. Si se pierde una, se pierden todas las que venían detrás.',
	partes: [
		['Nodo', 'Guarda un dato y un enlace.'],
		['Enlace', 'Dice dónde está el siguiente nodo. En el último es nulo, y se dibuja como una raya inclinada en su casilla.'],
		['Cabeza', 'El puntero por el que se entra a la lista. Si se pierde, se pierde todo.'],
		['Cola', 'Un puntero más, al último nodo. Solo la tiene la variante «Con cabeza y cola».'],
		['Centinela', 'Un nodo sin dato que va siempre delante del primero. Sirve para que todos tengan a alguien antes, y no cuenta como parte de la lista. Solo lo tiene la variante «Con centinela».']
	],
	usos: [
		'Las tablas hash: cada cubeta suele ser una lista pequeña.',
		'Los grafos: cada vértice guarda una lista con sus vecinos.',
		'Pilas y colas que crecen sin límite fijo.',
		'Los trozos de memoria libre de un programa: cada uno dice dónde está el siguiente.'
	],
	evitar: [
		'Si hace falta ir a una posición cualquiera: un arreglo lo hace al instante y aquí hay que recorrer.',
		'Si se quita a menudo el último o se anda hacia atrás: para eso está la lista doblemente enlazada.',
		'Si los datos son muy pequeños y muchos: cada uno arrastra un enlace que puede ocupar más que él.'
	],
	errores: [
		'Cambiar antes el enlace del que ya estaba en la lista que el del nodo nuevo: se pierde todo lo que iba detrás.',
		'Recorrer la lista moviendo la propia cabeza en vez de otro puntero: al terminar ya no se sabe dónde empezaba.',
		'Olvidar los casos especiales: lista vacía, primer nodo y nodo único.',
		'Olvidar mover la cola al añadir o quitar el último nodo.',
		'Decir que insertar y quitar es barato sin más. Lo barato es cambiar los enlaces, si ya se tiene el nodo de antes; llegar hasta él puede costar toda la lista.',
		'Tratar al centinela como un dato: ni se cuenta, ni se muestra, ni se compara.'
	]
};
