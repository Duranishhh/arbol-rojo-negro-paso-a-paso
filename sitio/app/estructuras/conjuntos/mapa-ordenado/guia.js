export default {
	idea: 'Encuentra una clave con una cuenta, como una tabla hash, y además recuerda en qué orden llegaron todas.',
	analogia: 'Como el guardarropa de un teatro: con tu número van directos a tu percha, y aparte llevan una lista de quién fue llegando.',
	partes: [
		['Entrada', 'Una clave con su valor: por ejemplo, un dorsal y el nombre de quien lo lleva.'],
		['Tabla', 'Con la cuenta lleva de una clave a su entrada, sin repasarlas todas. No sabe nada del orden.'],
		['Fila', 'En la variante «Fila enlazada», la lista doble que une todas las entradas por orden de llegada.'],
		['Cadena', 'En la variante «Fila enlazada», las entradas que comparten cubeta. No tiene nada que ver con la fila.'],
		['Índices y entradas', 'En la variante «Entradas seguidas», los dos arreglos. Las entradas se guardan según llegan, y los índices dicen en qué posición está cada una.'],
		['Lápida', 'La marca que queda en los índices al quitar una clave. Significa «sigue buscando», no «está vacía».']
	],
	memoria: 'más que una tabla hash con cadenas corriente: dos enlaces más por cada entrada.',
	usos: [
		'Guardar los ajustes de un programa y mostrarlos en el mismo orden en que se escribieron.',
		'El diccionario de Python, que desde la versión 3.7 promete el orden de llegada. Funciona como la variante «Entradas seguidas», aunque al chocar no prueba con la casilla de al lado: salta a otra.',
		'LinkedHashMap, de Java, que es la variante «Fila enlazada».',
		'Una caché que olvida lo que hace más tiempo que no se usa: la fila enlazada, con orden de uso.'
	],
	evitar: [
		'Si las claves hacen falta de menor a mayor: para eso está un árbol de búsqueda.',
		'Si el orden da igual y la memoria importa: la fila añade dos enlaces por entrada.'
	],
	errores: [
		'Confundir «en orden de llegada» con «ordenado». Aquí 42 puede ir antes que 7.',
		'Pensar que cambiar el valor de una clave la manda al final. Se queda en su sitio; solo se mueve si se quita y se vuelve a poner.',
		'Creer que todos los diccionarios recuerdan el orden. Muchos no lo hacen, y otros lo parecen hasta que crecen.',
		'Quitar una entrada de la cubeta y olvidarla en la fila, o al revés: quedaría viva a medias.',
		'Tapar los huecos de las entradas sin rehacer los índices: apuntarían a la clave equivocada.'
	]
};
