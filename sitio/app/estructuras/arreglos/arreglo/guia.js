export default {
	idea: 'Una fila de casillas iguales, seguidas y numeradas desde 0. Como todas miden lo mismo, se llega a cualquiera sin pasar por las demás.',
	analogia: 'Como las butacas de una fila de cine: ir a la 7 es inmediato, pero para meter a alguien en medio todos los de su derecha tienen que cambiarse una butaca más allá.',
	partes: [
		['Posición', 'El número de cada casilla. Dice cuántas hay delante, y por eso la primera es la 0.'],
		['Capacidad', 'Cuántas casillas hay. Se decide al crear el arreglo y ya no cambia.'],
		['Tamaño', 'Cuántas están en uso. Son siempre las primeras, sin huecos.'],
		['Base', 'La dirección de memoria donde empieza la posición 0. Con ella se calcula dónde está cualquier otra.'],
		['Copias viejas', 'Lo que queda en una casilla cuando su valor se ha ido. Aquí salen atenuadas; no cuentan y se pueden pisar.']
	],
	costes: [
		{ operacion: 'Leer o escribir una posición', mejor: '1', medio: '1', peor: '1', porque: 'La dirección se calcula: da igual que sea la primera o la última.' },
		{ operacion: 'Insertar al final', mejor: '1', medio: '1', peor: '1', porque: 'Siempre que quede una casilla libre.' },
		{ operacion: 'Insertar en una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Todos los que van detrás se mueven un sitio. Si se inserta al principio, son todos.' },
		{ operacion: 'Eliminar conservando el orden', mejor: '1', medio: 'n', peor: 'n', porque: 'Todos los que van detrás se mueven un sitio para tapar el hueco.' },
		{ operacion: 'Eliminar tapando con el último', mejor: '1', medio: '1', peor: '1', porque: 'Es «Eliminar rápido»: como mucho un movimiento, a cambio de perder el orden.' },
		{ operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Sin orden no se puede descartar ninguna casilla sin mirarla.' }
	],
	memoria: 'toda la capacidad desde el principio, aunque sobren casillas. A cambio, no gasta nada en enlazar unos valores con otros, como sí hace una lista.',
	usos: [
		'Por dentro de pilas, colas, montículos y tablas hash: casi todos se guardan en un arreglo.',
		'Los puntos de una imagen o las muestras de un sonido, donde se sabe cuántos hay y se va directo a cada uno.',
		'Tablas fijas, como los días que tiene cada mes.'
	],
	evitar: [
		'Si se inserta y se elimina mucho al principio o en medio: casi todo el trabajo sería mover valores.',
		'Si no se sabe cuántos valores habrá: o falta sitio o sobra. Para eso está el arreglo dinámico.'
	],
	errores: [
		'Pedir la posición 8 en un arreglo de 8 casillas: contando desde 0, la última es la 7.',
		'Confundir la capacidad con el tamaño y leer casillas libres, donde solo hay restos.',
		'Hacer sitio empezando por la izquierda: el primero pisa a su vecino, esa copia pisa al siguiente, y todos acaban con el mismo valor.',
		'Creer que al eliminar queda un hueco en medio. O lo tapan los demás moviéndose un sitio, o lo tapa el último.'
	]
};
