export default {
	idea: 'Se apunta el mínimo de todos los bloques de 1, 2, 4, 8… valores. Después, cualquier tramo se cubre con dos bloques, aunque se pisen.',
	analogia: 'Como tapar un hueco de la pared con dos tablas iguales: no hace falta cortarlas a medida, basta con que lleguen a los dos extremos, aunque en medio una monte sobre la otra.',
	partes: [
		['Bloque', 'Unos cuantos valores seguidos. Aquí siempre son 1, 2, 4, 8…: cada tamaño es el doble del anterior. Esos números son las potencias de dos.'],
		['Fila', 'Todos los bloques de un mismo tamaño. La primera son los propios valores.'],
		['Casilla', 'El mínimo de un bloque. Está en la columna donde el bloque empieza.'],
		['Solape', 'Los valores que están en los dos bloques de una consulta. Con el mínimo no estorban.'],
		['Tabla dispersa', 'Es su otro nombre, en inglés «sparse table». No tiene nada que ver con la tabla hash, que a veces se llama «tabla de dispersión».']
	],
	costes: [
		{ operacion: 'Construir la tabla', medio: 'n log n', peor: 'n log n', porque: 'Una comparación por casilla, menos en la primera fila, que ya viene dada. Y hay pocas filas, porque cada una dobla el tamaño del bloque.' },
		{ operacion: 'Mínimo de un tramo', medio: '1', peor: '1', porque: 'Dos casillas como mucho, mida lo que mida el tramo.' },
		{ operacion: 'Cambiar un valor', medio: 'n', peor: 'n', porque: 'Está dentro de muchos bloques a la vez: en las filas grandes, de casi todos.' }
	],
	memoria: 'una fila por cada tamaño de bloque. Con un millón de valores son 20 filas, unos 20 millones de casillas como mucho.',
	usos: [
		'La temperatura más baja, o el precio más bajo, entre dos fechas cualesquiera de un registro que ya no cambia.',
		'Encontrar el antepasado común de dos nodos de un árbol, que se puede convertir en buscar un mínimo.',
		'Comparar trozos de un texto muy largo, junto con el arreglo de sufijos.'
	],
	evitar: [
		'Si los valores cambian: habría que rehacer buena parte de la tabla. Para eso está el árbol de segmentos.',
		'Para sumar tramos: lo que comparten los dos bloques se contaría dos veces. Para eso están las sumas prefijas.',
		'Si solo se va a preguntar una vez: recorrer el tramo cuesta menos que construir la tabla.'
	],
	errores: [
		'Poner el segundo bloque justo detrás del primero. Se saldría del tramo: tiene que acabar donde acaba el tramo.',
		'Usar el solape con una suma. Solo vale cuando repetir un valor no cambia el resultado.',
		'Equivocarse por uno al contar: de la posición 2 a la 5 hay cuatro valores, no tres.',
		'Al construir, juntar dos bloques vecinos que se pisan en vez de dos seguidos: el bloque nuevo quedaría más corto de lo que dice su fila.'
	]
};
