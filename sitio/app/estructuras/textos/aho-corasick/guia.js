export default {
	idea: 'Un trie con atajos que encuentra muchas palabras a la vez leyendo el texto una sola vez, sin volver nunca atrás.',
	analogia: 'Es como escuchar la radio esperando varias frases a la vez. Si lo que ibas siguiendo se tuerce, no pides que lo repitan: las últimas palabras que has oído quizá ya sean el principio de otra frase.',
	partes: [
		['Trie', 'Un árbol de palabras: cada rama es una letra, y las palabras que empiezan igual comparten camino.'],
		['Nodo', 'El texto que se lee desde la raíz hasta él. Es el principio de alguna palabra guardada.'],
		['Contorno doble', 'Ese texto es una palabra guardada, entera.'],
		['Enlace de fallo', 'La flecha discontinua. Va al final más largo del texto del nodo que también está en el trie. Se sigue cuando la letra no encaja. Si va a la raíz, se escribe junto al nodo en vez de dibujarlo.'],
		['Enlace de salida', 'La flecha continua. Va a la palabra guardada más larga en la que termina el nodo, sin contar la suya. Si no hay ninguna, no existe.'],
		['Cola', 'Pone orden al calcular los enlaces: primero los nodos cortos y después los largos.']
	],
	costes: [
		{ operacion: 'Añadir una palabra', medio: 'largo', peor: 'largo', porque: 'Un paso por letra, como en cualquier trie. Pero después hay que rehacer los enlaces.' },
		{ operacion: 'Poner los enlaces, con n letras entre todas las palabras', medio: 'n', peor: 'n', porque: 'Algún nodo puede necesitar varios saltos, pero en cada palabra los saltos nunca superan sus letras.' },
		{ operacion: 'Leer un texto de n letras', medio: 'n', peor: 'n', porque: 'Cada letra leída alarga el nodo en una letra, como mucho, y cada salto lo acorta. No puede haber más saltos que letras.' },
		{ operacion: 'Apuntar k apariciones', medio: 'k', peor: 'k', porque: 'Los enlaces de salida van de palabra en palabra, sin paradas inútiles.' }
	],
	memoria: 'un nodo por cada principio distinto, con sus ramas y dos enlaces más.',
	usos: [
		'Buscar una lista de palabras en un archivo de una sola pasada, como hacen algunas herramientas de búsqueda.',
		'Antivirus y detectores de intrusos: comparar lo que llega con miles de señales conocidas.',
		'Filtrar palabras prohibidas en mensajes o localizar nombres en documentos largos.'
	],
	evitar: [
		'Si se busca una sola palabra: hay métodos con la misma idea que no necesitan un árbol.',
		'Si la lista de palabras cambia a cada momento: hay que rehacer los enlaces cada vez.',
		'Si el texto es siempre el mismo y cambian las palabras: conviene preparar el texto, por ejemplo con un autómata de sufijos.'
	],
	errores: [
		'Mirar solo si el nodo actual es una palabra: se pierden las que están dentro de otra más larga.',
		'Pasar a la letra siguiente al seguir un enlace de fallo. Hay que volver a probar la misma.',
		'Poner los enlaces rama a rama hasta el fondo. El enlace de un nodo necesita los de los nodos más cortos, que pueden estar en otra rama.',
		'Enlazar los nodos de una letra consigo mismos. Su enlace va siempre a la raíz.',
		'Añadir una palabra y seguir usando los enlaces antiguos.'
	]
};
