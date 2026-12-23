export default {
	idea: 'Más de la mitad de los enlaces de un árbol están vacíos. Aquí los de la derecha se aprovechan para señalar al siguiente en orden.',
	analogia: 'Como un libro que, al final de cada capítulo, dice en qué página sigue la historia. No hace falta volver al índice ni llevar un papel con lo pendiente.',
	partes: [
		['Hijo', 'Un enlace normal: lleva a un nodo de más abajo. Se dibuja con una línea continua.'],
		['Hilo', 'Un enlace derecho que no tenía hijo y se usa para llevar al siguiente en orden, que siempre está más arriba. Se dibuja a trazos.'],
		['Marca', 'Cada enlace derecho guarda si es hijo o hilo. Los dos son enlaces: sin la marca no se distinguirían.'],
		['Siguiente', 'Si hay hilo, basta con seguirlo. Si hay hijo, se baja a él y después todo a la izquierda.'],
		['Último', 'Nadie va detrás de él, así que su hilo es nulo. Es lo que dice que el recorrido ha terminado.']
	],
	usos: [
		'Recorrer árboles muy grandes o en aparatos con poca memoria, donde una pila puede no caber.',
		'Avanzar de uno en uno desde cualquier nodo, sin empezar por la raíz.',
		'Algunas bibliotecas ofrecen árboles equilibrados enhebrados, para que recorrerlos sea más rápido.'
	],
	evitar: [
		'Si el árbol cambia mucho y se recorre poco: cada inserción y cada borrado tienen que cuidar también los hilos.',
		'El método de Morris, si otros leen el árbol a la vez: mientras dura, algunos enlaces no son hijos.'
	],
	errores: [
		'Tratar un hilo como si fuera un hijo: se vuelve hacia arriba y se dan vueltas sin fin.',
		'Al insertar a la derecha, cambiar primero el enlace del padre: se pierde a quién llevaba su hilo.',
		'Al eliminar, olvidar el hilo que llegaba al nodo que se va.',
		'En el recorrido de Morris, parar a mitad: el árbol se queda con hilos que nadie va a quitar.',
		'Esperar lo mismo del postorden. Estos hilos siguen el inorden, y para el postorden no bastan.'
	]
};
