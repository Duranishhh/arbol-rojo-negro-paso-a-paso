export default {
	idea: 'Con el inorden y otro recorrido se puede volver a dibujar el árbol del que salieron, sin equivocarse.',
	analogia: 'Como repartir a una familia en una foto con dos pistas: una dice quién es el mayor de cada grupo; la otra, quién se sienta a cada lado de él.',
	partes: [
		['Preorden o postorden', 'Dicen quién es la raíz: la primera letra en el preorden, la última en el postorden.'],
		['Inorden', 'Dice quién va a cada lado: lo que hay antes de la raíz cuelga a su izquierda y lo de después, a su derecha.'],
		['Trozo', 'Unas letras seguidas del inorden que forman un árbol más pequeño. Se resuelve igual que el grande.']
	],
	costes: [
		{ operacion: 'Buscando cada raíz letra a letra', mejor: 'n', medio: 'n log n', peor: 'n²', porque: 'Encontrar la raíz obliga a mirar parte del trozo. Si cae siempre al final, cada trozo se mira entero.' },
		{ operacion: 'Apuntando antes dónde está cada letra', medio: 'n', peor: 'n', porque: 'Con una tabla de posiciones del inorden, cada raíz se encuentra de una vez y solo queda un corte por nodo.' }
	],
	memoria: 'el árbol nuevo y, mientras se arma, un trozo a medias por cada nivel.',
	usos: [
		'Guardar un árbol en un fichero, o enviarlo, como dos listas de valores.',
		'Comprobar si dos listas pueden ser recorridos del mismo árbol.',
		'Es un ejercicio clásico de examen, porque obliga a entender los recorridos de verdad.'
	],
	evitar: ['Si hay valores repetidos: el inorden ya no dice dónde cortar. Es mejor guardar un solo recorrido anotando también los nulos.', 'Si el árbol es de búsqueda: basta el preorden o el postorden, porque el inorden ya se sabe: son los valores ordenados.'],
	errores: [
		'Creer que el preorden y el postorden juntos bastan. Si un nodo tiene un solo hijo, no se sabe de qué lado está.',
		'Repartir el preorden a ojo. Primero se cuenta en el inorden cuántas letras van a la izquierda.',
		'Con el postorden leído desde el final, construir antes la izquierda. Tras la raíz viene la derecha.',
		'Olvidar que un trozo vacío también es una respuesta: ese hijo es nulo.'
	]
};
