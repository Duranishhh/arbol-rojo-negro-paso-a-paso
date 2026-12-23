export default {
	idea: 'Juntar dos filas que ya están en orden es fácil. Así que se parte hasta que todo son filas de uno y se van juntando.',
	analogia: 'Como juntar dos montones de exámenes que ya están por orden alfabético: solo hay que mirar el de arriba de cada montón y quedarse con el que va antes, una y otra vez.',
	partes: [
		['Tramo', 'Un trozo seguido del arreglo. En azul, los que ya están en orden por dentro.'],
		['Punteros «izq» y «der»', 'Señalan al primero que queda en cada uno de los dos tramos que se mezclan.'],
		['Auxiliar', 'Un segundo arreglo, igual de largo. Ahí se va escribiendo la mezcla para no tapar valores que aún hacen falta.'],
		['Casillas vacías', 'Su valor está ahora en otra parte: más abajo, en un trozo a medio ordenar, o en el auxiliar.'],
		['Letras', 'Distinguen a los repetidos por orden de llegada: 5a llegó antes que 5b.']
	],
	memoria: 'un segundo arreglo tan largo como el primero.',
	usos: [
		'Cuando hay que respetar el orden de llegada de los iguales, por ejemplo al ordenar una tabla por una columna y luego por otra.',
		'Cuando no puede haber sorpresas: tarda casi lo mismo venga como venga el arreglo.',
		'Para listas enlazadas: se mezclan cambiando enlaces, sin arreglo auxiliar.',
		'Para archivos que no caben en memoria: es la base de la ordenación externa.'
	],
	evitar: [
		'Cuando no sobra memoria para un segundo arreglo.',
		'Con muy pocos valores: la inserción es más sencilla y termina antes.'
	],
	errores: [
		'Mezclar dos tramos que todavía no están en orden. Mirar solo a los primeros deja de servir.',
		'Olvidar lo que queda cuando uno de los tramos se acaba.',
		'En un empate, pasar primero el de la derecha: el resultado está ordenado, pero los iguales cambian de orden.',
		'Creer que partir ya ordena algo. Todo el trabajo se hace al juntar.'
	]
};
