export default {
	idea: 'Encontrar dónde aparece una palabra dentro de un texto. La palabra se desliza por debajo, y cada fallo enseña cuánto se puede avanzar sin saltarse ninguna aparición.',
	analogia: 'Como buscar un sello repetido en una tira de papel con una plantilla transparente: se puede mover milímetro a milímetro, o fijarse en qué no encaja y dar un salto más largo.',
	partes: [
		['Texto', 'Las letras donde se busca. No cambia durante la búsqueda.'],
		['Palabra', 'Lo que se busca. También se llama patrón. Se coloca bajo el texto y solo avanza hacia la derecha.'],
		['Avance', 'Cuántas posiciones se mueve la palabra tras un fallo. Es en lo que se diferencian los métodos.'],
		['Tabla de bordes', 'En Knuth-Morris-Pratt, cuántas letras que ya coincidían se conservan. Se prepara mirando solo la palabra. También se llama tabla de fallos.'],
		['Tabla de últimas posiciones', 'En Boyer-Moore, dónde está por última vez cada letra de la palabra. Es la regla del mal carácter.'],
		['Tabla de avances', 'En Boyer-Moore con dos ayudas, cuánto avanzar según el final que ya había coincidido. Es la regla del buen sufijo.'],
		['Huella', 'En Rabin-Karp, un número que resume un trozo. Trozos iguales tienen la misma huella; al revés, no siempre.']
	],
	memoria: 'el texto y la palabra. Lo que se añade a eso depende del método.',
	usos: [
		'El «buscar en la página» de un navegador o de un editor de textos.',
		'Localizar una secuencia dentro de una cadena de ADN.',
		'Detectar copias entre documentos: las huellas permiten comparar muchos trozos a la vez.',
		'Buscar una firma conocida dentro de un fichero, como hacen los antivirus.'
	],
	evitar: [
		'Si se van a buscar muchas palabras en el mismo texto: compensa preparar el texto una vez, con un trie o un arreglo de sufijos.',
		'Si se admiten erratas: estos métodos solo encuentran coincidencias exactas.'
	],
	errores: [
		'Avanzar todas las letras que ya coincidían: la palabra podía empezar dentro de ellas y se pierde una aparición.',
		'Parar al encontrar la primera, u olvidar las que se pisan entre sí: «ana» está tres veces en «banananas».',
		'Dar por buena una huella igual sin comparar las letras.',
		'Creer que el borde de un trozo puede ser el trozo entero: entonces la palabra no avanzaría nunca.',
		'En Boyer-Moore, mover la palabra hacia atrás cuando la letra que falla está más a la derecha en la palabra.'
	]
};
