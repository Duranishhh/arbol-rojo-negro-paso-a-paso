export default {
	idea: 'La lista de todos los finales de un texto en orden alfabético. Sirve para encontrar cualquier trozo sin recorrer el texto.',
	analogia: 'Es como el índice de un libro que tuviera una entrada por cada letra. Cada entrada dice en qué posición hay que empezar a leer, y están puestas en el orden de lo que se lee desde allí.',
	partes: [
		['Final o sufijo', 'Lo que queda del texto desde una posición hasta que se acaba. Hay tantos como letras.'],
		['Arreglo de sufijos', 'La columna «Empieza en»: la posición de cada final, en orden alfabético. Es lo único que se guarda, además del texto.'],
		['Letras comunes', 'Cuántas letras del principio tiene iguales cada final y el de la fila de encima. En la tabla se ven sombreadas. Se conoce como LCP.'],
		['Grupo', 'Las filas que empiezan por un mismo trozo. Siempre van seguidas.'],
		['Filas en duda', 'Las que la búsqueda todavía no ha descartado ni aceptado.']
	],
	costes: [
		{ operacion: 'Ordenar los finales de un texto de n letras', medio: 'n log n', peor: 'n²', porque: 'Ordenando letra a letra, como aquí. Si el texto repite mucho hay que mirar muchas letras para deshacer los empates. Hay métodos más difíciles, como SA-IS, que tardan siempre n.' },
		{ operacion: 'Comparar cada fila con su vecina', medio: 'n', peor: 'n', porque: 'Al pasar de un final al siguiente se pierde como mucho una letra común, así que casi nada se mira dos veces.' },
		{ operacion: 'Filas que se miran al buscar', medio: 'log n', peor: 'log n', porque: 'Se busca la primera fila del grupo y luego la última, descartando la mitad cada vez. En cada fila se miran, como mucho, tantas letras como tenga lo buscado.' },
		{ operacion: 'Trozo repetido más largo', medio: 'n', peor: 'n', porque: 'Es el número más alto de la columna de letras comunes: basta recorrerla una vez.' }
	],
	memoria: 'el texto y un número por letra; otro más si se guardan las letras comunes. Bastante menos que un árbol de sufijos.',
	usos: [
		'Buscar trozos en textos muy largos que no cambian, como un genoma.',
		'Encontrar frases copiadas o repetidas dentro de un documento.',
		'Calcular la transformada de Burrows-Wheeler, que se usa para comprimir archivos.'
	],
	evitar: [
		'Si el texto cambia a menudo: una letra nueva puede mover muchas filas.',
		'Para buscar una sola vez. Ordenar los finales cuesta más que recorrer el texto.'
	],
	errores: [
		'Guardar los finales escritos. Ocuparían muchísimo; basta con la posición donde empieza cada uno.',
		'Olvidar que un final que se acaba va antes que otro que empieza igual y sigue.',
		'Parar en la primera fila que empieza por lo buscado. Puede haber más por encima y por debajo.',
		'Mezclar las dos costumbres para las letras comunes: aquí se compara con la fila de encima, pero en otros libros es con la de debajo.'
	]
};
