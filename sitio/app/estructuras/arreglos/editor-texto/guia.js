export default {
	idea: 'Dos maneras de guardar un texto que cambia sin parar, para que escribir en medio no obligue a mover todo lo que viene después.',
	analogia: 'El búfer de hueco es una estantería con todo el sitio libre junto, justo donde se están colocando libros. La tabla de piezas es un guion: los papeles no se tocan, solo se apunta qué trozo se lee después de cuál.',
	partes: [
		['Cursor', 'El punto donde se escribe y se borra. Su posición es el número de letras que tiene antes.'],
		['Hueco', 'Las casillas libres del arreglo, todas seguidas y siempre en el cursor.'],
		['Búfer', 'Un sitio donde se dejan letras seguidas. La tabla de piezas usa dos: el original, que nunca cambia, y el de añadidos, que solo crece por el final.'],
		['Pieza', 'Una fila de la tabla. Dice de qué búfer leer, en qué casilla empezar y cuántas letras tomar.'],
		['Tabla de piezas', 'La lista de piezas en orden. Leídas una tras otra, dan el texto.']
	],
	costes: [],
	usos: [
		'Emacs guarda cada texto en un búfer de hueco desde hace décadas.',
		'Visual Studio Code usa una tabla de piezas, con las piezas en un árbol para encontrar cualquier posición deprisa.',
		'Los primeros Word guardaban deprisa escribiendo solo lo añadido y la tabla nueva.'
	],
	evitar: [
		'Búfer de hueco: si se edita a la vez en sitios muy alejados, el hueco se pasa el día yendo y viniendo.',
		'Tabla de piezas: si el texto es corto. Un arreglo normal es más sencillo y mover unas pocas letras no se nota.'
	],
	errores: [
		'Creer que mover el cursor es gratis en un búfer de hueco. Llevar el hueco cuesta tantas copias como letras se saltan.',
		'Confundir la posición en el texto con la casilla del arreglo. Después del hueco no coinciden.',
		'Al agrandar el arreglo, copiarlo todo seguido. Lo de después del cursor tiene que ir al final para que el hueco quede en medio.',
		'Creer que la tabla de piezas mueve o borra texto. Solo cambian los números de la tabla.',
		'Crear una pieza por cada tecla en lugar de alargar la última.'
	]
};
