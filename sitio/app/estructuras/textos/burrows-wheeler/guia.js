export default {
	idea: 'Una forma de reordenar las letras de un texto que suele dejar juntas las iguales y que se puede deshacer sin guardar nada más.',
	analogia: 'Es como un índice que, en vez de decir en qué página está cada palabra, apunta qué letra iba justo delante. Parece que se ha perdido el texto, pero tirando de ese hilo sale entero, del final al principio.',
	partes: [
		['Marca', 'El signo «$» que se añade al final del texto. Va antes que cualquier letra.'],
		['Rotación', 'El texto empezado a leer por otra letra. Al llegar al final se sigue por el principio.'],
		['Tabla ordenada', 'Todas las rotaciones en orden alfabético, una por fila.'],
		['Última columna', 'La transformada. Dice qué letra va delante de cada fila.'],
		['Primera columna', 'Las mismas letras, ordenadas. No hace falta guardarla: basta apuntar en qué fila empieza cada letra.'],
		['Salto', 'Ir de una letra de la última columna a esa misma letra en la primera. Sirve para deshacer y para buscar.'],
		['Índice FM', 'Lo que se guarda para buscar: la transformada, la primera fila de cada letra y una tabla con cuántas veces ha salido cada letra hasta cada fila.']
	],
	costes: [
		{ operacion: 'Transformar un texto de n letras', medio: 'n log n', peor: 'n log n', porque: 'Ordenando los finales del texto con un buen método, sin escribir la tabla. Escribirla ya costaría n veces n.' },
		{ operacion: 'Deshacer la transformada', medio: 'n', peor: 'n', porque: 'Un salto por letra. Los números de las letras repetidas se calculan en una sola pasada.' },
		{ operacion: 'Contar las apariciones de un patrón', mejor: '1', medio: 'largo', peor: 'largo', porque: 'Dos consultas como mucho por letra del patrón, sea cual sea el tamaño del texto. Si la última letra no está, se acaba en la primera.' }
	],
	memoria: 'la transformada ocupa lo mismo que el texto, más la marca. Y comprimida, bastante menos.',
	usos: [
		'El compresor bzip2: primero transforma cada bloque del archivo y después comprime los grupos de letras iguales.',
		'Comparar trozos de ADN con un genoma completo. Programas como BWA y Bowtie buscan así en miles de millones de letras.',
		'Buscadores que guardan el texto comprimido y buscan en él sin descomprimirlo.'
	],
	evitar: [
		'Para comprimir textos muy cortos o sin repeticiones: no hay nada que juntar.',
		'Si el texto cambia a menudo. Con una letra distinta hay que volver a ordenar.'
	],
	errores: [
		'Olvidar la marca: hay textos distintos que darían la misma columna y no se podrían distinguir.',
		'Creer que la transformada ya es más corta. Solo reordena; quien comprime viene después.',
		'Leer el patrón de izquierda a derecha. Aquí se empieza por su última letra.',
		'Confundir rotaciones con finales del texto. Se ordenan igual gracias a la marca, pero una rotación tiene siempre todas las letras.'
	]
};
