export default {
	idea: 'Cuenta cuántas veces ha pasado cada cosa con unos pocos contadores compartidos. Nunca responde de menos, pero a veces responde de más.',
	analogia: 'Como tres porteros que cuentan visitas a su manera. Uno agrupa por la inicial, otro por el color del abrigo y otro por la altura. Si preguntas por Marta, cada uno te da la cuenta de su grupo entero. Como en los tres grupos está Marta, la cifra más baja es la que más se acerca.',
	partes: [
		['Tabla de contadores', 'Unas pocas filas de números que empiezan a 0. Su tamaño no cambia nunca.'],
		['Función hash de cada fila', 'Convierte la palabra en una casilla de esa fila, siempre la misma.'],
		['Contar', 'Sumar una llegada en la casilla que le toca de cada fila.'],
		['Preguntar', 'Mirar esas mismas casillas y quedarse con el número más pequeño.'],
		['Exceso', 'Lo que la respuesta se pasa de la verdad, por las palabras que comparten casilla.']
	],
	usos: [
		'Las memorias que guardan lo más pedido: antes de echar algo, miran si lo nuevo se pide de verdad más a menudo.',
		'Los aparatos de red, para saber qué direcciones envían demasiado sin apuntarlas todas.',
		'Encontrar las búsquedas o las canciones de moda entre millones, casi sin memoria.'
	],
	evitar: [
		'Si hace falta la cuenta exacta: facturas, votos o inventarios.',
		'Si interesan las cosas que pasan una o dos veces: se confunden con el ruido.',
		'Si hay pocas cosas distintas: una tabla hash con su contador cabe igual y no se equivoca.'
	],
	errores: [
		'Hacer la media de las filas o quedarse con la mayor. Todos los errores son por arriba, así que la buena es la menor.',
		'Creer que se puede sacar la lista de palabras: la tabla solo tiene números.',
		'Restar cuando no se sabe si algo pasó. Los contadores bajan de más y la promesa de no quedarse corto se pierde.',
		'Usar la misma función hash en todas las filas: dos palabras que chocan en una chocarían en todas.',
		'Confundirlo con el filtro de Bloom con contadores. Se parecen, pero aquel pregunta «¿está?» y este pregunta «¿cuántas veces?».'
	]
};
