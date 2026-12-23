export default {
	idea: 'Una lista que aprende de lo que le piden: los valores que más se buscan se van acercando al principio.',
	analogia: 'Como la pila de ropa de una silla: lo que te pones a menudo está siempre arriba, sin que nadie se haya parado a ordenarlo.',
	partes: [
		['Lista', 'Una lista enlazada normal. Se busca de uno en uno, empezando por la cabeza.'],
		['Coste de una búsqueda', 'Las comparaciones que hacen falta, que coinciden con la posición del valor contando desde 1.'],
		['Mover al frente', 'El encontrado pasa a ser el primero. Reacciona enseguida, y nunca sale mucho peor que cualquier otra forma de reordenar: a la larga, como mucho el doble (Sleator y Tarjan, 1985).'],
		['Trasponer', 'El encontrado adelanta un solo puesto. Es más prudente y más lenta. Si las búsquedas llegan al azar y cada valor conserva su frecuencia, a la larga cuesta de media lo mismo o menos que mover al frente.'],
		['Por frecuencia', 'Cada nodo cuenta sus búsquedas y la lista va de más a menos buscado. Acierta si las costumbres no cambian; si cambian, le cuesta olvidar.']
	],
	memoria: 'un enlace por dato. La regla por frecuencia necesita además un contador en cada nodo.',
	usos: [
		'Compresión de archivos: bzip2 usa la regla de mover al frente para convertir letras repetidas en números pequeños.',
		'Listas cortas en las que siempre se pregunta por lo mismo, como las cubetas de una tabla hash.',
		'Los archivos o contactos recientes: el último que abres aparece el primero.'
	],
	evitar: [
		'Si todos los valores se buscan por igual: se mueven nodos y no se gana nada.',
		'Si hay muchos valores: en el peor caso hay que mirarlos todos. Mejor una tabla hash o un árbol de búsqueda.',
		'Si varios programas leen la lista a la vez: aquí hasta buscar la modifica.'
	],
	errores: [
		'Contar el coste desde 0: encontrar el primero también cuesta una comparación.',
		'Decir que una regla es la mejor sin más. Depende de cómo sean las búsquedas.',
		'Creer que así se evita el peor caso: buscar el último, o uno que no está, sigue obligando a recorrerla entera.',
		'Al trasponer, llevar señalado solo el nodo anterior. Hace falta también el de antes, porque su enlace cambia.',
		'Al mover al frente, cambiar la cabeza antes que el enlace del encontrado: se pierden los nodos que iban delante.'
	]
};
