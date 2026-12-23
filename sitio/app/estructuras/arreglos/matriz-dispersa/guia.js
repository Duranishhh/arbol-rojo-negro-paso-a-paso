export default {
	idea: 'Si casi todas las casillas de una matriz son cero, basta con guardar las que no lo son y decir dónde va cada una.',
	analogia: 'Como apuntar las faltas de asistencia: nadie escribe «ha venido» veinticinco veces, solo quién ha faltado y qué día.',
	partes: [
		['Matriz completa', 'La tabla con todas sus casillas. Se dibuja siempre para poder comparar, pero no se guarda.'],
		['Tripleta', 'La fila, la columna y el valor de una casilla que no es cero. A la lista de tripletas la verás escrita como COO.'],
		['Inicio de fila', 'La posición en la que empiezan los valores de una fila. Con uno por fila ya no hace falta repetirla en cada valor. En los programas, las filas comprimidas aparecen como CSR.'],
		['Listas cruzadas', 'Un nodo por valor, enlazado con el siguiente de su fila y con el siguiente de su columna. Guarda también su fila y su columna: aquí no se escriben, se ven por el sitio en el que está.']
	],
	usos: [
		'Redes enormes: en una red social, cada persona está conectada con muy pocas de todas las que hay.',
		'Simulaciones de puentes, aviones o el tiempo: cada punto solo depende de sus vecinos.',
		'Recomendaciones de películas: casi nadie ha puntuado casi nada.'
	],
	evitar: [
		'Si hay pocos ceros: guardar además la posición ocupa más que la matriz entera.',
		'Si se leen casillas sueltas sin parar: en una matriz normal se llega de un salto, y aquí hay que buscar.'
	],
	errores: [
		'Dejar guardado un cero después de una operación. Ocupa sitio para nada, y al contar los valores guardados salen de más.',
		'Olvidar el inicio de más que marca el final: sin él no se sabe dónde acaba la última fila.',
		'Meter un valor en las filas comprimidas y no corregir los inicios de las filas de detrás.',
		'Trasponer y no volver a ordenar las tripletas.',
		'Enganchar un nodo en la lista de su fila y olvidarse de la de su columna.'
	]
};
