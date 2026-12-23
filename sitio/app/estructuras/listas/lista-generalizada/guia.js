export default {
	idea: 'Una lista en la que cada elemento es un dato suelto o es otra lista, que a su vez puede llevar más listas dentro.',
	analogia: 'Como las carpetas de un ordenador: en una carpeta hay documentos y hay otras carpetas, y para ver qué hay en una de ellas hay que abrirla.',
	partes: [
		['Átomo', 'Un dato suelto: una letra, un número. No tiene nada dentro.'],
		['Sublista', 'Un elemento que es otra lista. Puede estar vacía.'],
		['Marca', 'La primera casilla de cada nodo. Dice si guarda un átomo o una lista, y por tanto cómo hay que leer la segunda.'],
		['Contenido', 'La segunda casilla: el dato, si es un átomo, o un enlace hacia abajo al primer elemento, si es una lista.'],
		['Enlace al siguiente', 'La última casilla: lleva al elemento que va detrás, en la misma lista.'],
		['Profundidad', 'Cuántos paréntesis llega a haber uno dentro de otro. Una lista solo con átomos tiene profundidad 1.']
	],
	costes: [
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Cada elemento escrito se lee una vez.' },
		{ operacion: 'Profundidad', medio: 'n', peor: 'n', porque: 'Lo más hondo puede estar en cualquier sitio: hay que pasar por todos los nodos.' },
		{ operacion: 'Contar átomos', medio: 'n', peor: 'n' },
		{ operacion: 'Aplanar', medio: 'n', peor: 'n', porque: 'Un solo recorrido, con una copia por átomo.' }
	],
	memoria: 'un nodo por cada átomo y por cada sublista, con una marca y un enlace al siguiente. Al recorrerla, además, un apunte por cada lista a medias: tantos como la profundidad.',
	usos: [
		'Lisp y los lenguajes de su familia: los datos y los propios programas se escriben como listas dentro de listas.',
		'Los documentos con partes dentro de partes, como los que se envían los programas por internet.',
		'Las fórmulas con paréntesis y los polinomios de varias variables.'
	],
	evitar: [
		'Si todos los elementos son datos sueltos: la lista enlazada normal hace lo mismo sin gastar en marcas.',
		'Si hay que llegar a menudo a un elemento muy hondo: hay que ir abriendo una lista tras otra.'
	],
	errores: [
		'Contar cada sublista como un átomo. Es un elemento de la lista de fuera, pero lo que se cuenta es lo que lleva dentro.',
		'Confundir una sublista vacía con no tener nada: ocupa un nodo, aunque su enlace hacia abajo sea nulo.',
		'Sumar las profundidades de las sublistas. Solo cuenta la mayor, y se le añade 1.',
		'Leer la segunda casilla sin mirar antes la marca: un dato se tomaría por un enlace, o al revés.',
		'Pensar que siempre es un árbol. En otras versiones dos listas pueden compartir la misma sublista, y cambiarla en una la cambia en las dos.',
		'Dejar que una lista se contenga a sí misma y recorrerla como si nada: no se acabaría nunca.',
		'Dar por hecho que la lista vacía tiene profundidad 1. Aquí sí, porque contamos paréntesis, pero algunos libros dicen que es 0.'
	]
};
