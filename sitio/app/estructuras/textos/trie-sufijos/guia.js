export default {
	idea: 'Un trie donde se guardan todos los finales de un mismo texto. Con él se sabe enseguida si un trozo está en el texto, cuántas veces y dónde.',
	analogia: 'Es como abrir un libro por todas sus letras y apuntar lo que se lee desde cada una hasta el final. Para saber si sale una frase, basta con mirar si algún apunte empieza por ella.',
	partes: [
		['Sufijo', 'Un final del texto: lo que queda al quitarle letras por delante. Se nombra por la posición donde empieza.'],
		['Rama', 'Lleva una letra. Los sufijos que empiezan igual comparten ramas.'],
		['Nodo', 'Un trozo del texto: el que se lee desde la raíz hasta él. No falta ninguno ni sobra ninguno.'],
		['Número', 'Está donde termina un sufijo y dice en qué posición del texto empieza.'],
		['Marca «$»', 'Un signo que no sale en el texto y se añade al final. Gracias a ella, cada sufijo acaba en su propia hoja.']
	],
	costes: [
		{ operacion: 'Construirlo con un texto de n letras', medio: 'n²', peor: 'n²', porque: 'Los sufijos miden n, n − 1, n − 2… y hay que recorrerlos todos letra a letra.' },
		{ operacion: 'Buscar un trozo', mejor: '1', medio: 'largo', peor: 'largo', porque: 'Un paso por cada letra del trozo, por largo que sea el texto.' },
		{ operacion: 'Contar apariciones, con n nodos tras el trozo', medio: 'n', peor: 'n', porque: 'Hay que recorrer todo lo que sale del nodo. Si cada nodo lleva anotado cuántos sufijos pasan por él, se lee al momento.' },
		{ operacion: 'Encontrar el repetido más largo, con n nodos', medio: 'n', peor: 'n', porque: 'Se recorre el trie entero una vez.' }
	],
	memoria: 'hasta un nodo por cada trozo distinto del texto, y pueden ser muchísimos: con mil letras, medio millón. Por eso se usa para aprender, y en la práctica se prefiere el árbol de sufijos, que es este mismo trie plegado.',
	usos: [
		'Entender de dónde salen el árbol de sufijos y el arreglo de sufijos, que hacen lo mismo con mucha menos memoria.',
		'Buscar muchos trozos distintos en un mismo texto que no cambia, como una secuencia de ADN.',
		'Encontrar repeticiones, para comprimir un texto o descubrir copias.'
	],
	evitar: [
		'Si el texto es largo: el número de nodos crece demasiado deprisa.',
		'Si solo se va a buscar una vez: es más rápido recorrer el texto que construir el trie.',
		'Si el texto cambia: hay que volver a construirlo.'
	],
	errores: [
		'Confundir sufijo con trozo. Un sufijo llega hasta el final del texto; un trozo puede acabar en cualquier sitio.',
		'Olvidar la marca del final. Entonces un sufijo puede quedarse a mitad del camino de otro, sin hoja propia.',
		'Contar las apariciones por las ramas que salen del nodo. Lo que se cuenta son los sufijos que hay más adelante.',
		'Creer que dos apariciones no pueden pisarse: en «banana», «ana» está dos veces y comparten una letra.'
	]
};
