export default {
	idea: 'Cada valor se coloca al llegar en el sitio que le toca, así que la lista está siempre en orden.',
	analogia: 'Como las cartas que se van cogiendo en la mano: cada una se mete entre la que es menor y la que es mayor.',
	partes: [
		['Nodo', 'Guarda un valor y el enlace al siguiente. En un polinomio guarda dos números: el coeficiente y el exponente.'],
		['Cabeza', 'Señala al primero, que es siempre el menor. En un polinomio, el de mayor exponente.'],
		['Anterior y actual', 'Los dos punteros con los que se busca sitio. Cuando se para, el hueco está justo entre ellos.'],
		['Mezcla', 'Juntar dos listas ordenadas en una sola comparando siempre los primeros que quedan de cada una.']
	],
	memoria: 'un enlace por cada dato. Mezclar dos listas no gasta nada más: se aprovechan los mismos nodos.',
	usos: [
		'Sumar polinomios y otras cuentas en las que casi todos los términos faltan.',
		'La agenda de un simulador pequeño: lo próximo que va a pasar está siempre en la cabeza.',
		'La mezcla es la pieza con la que se ordenan listas y ficheros muy grandes.'
	],
	evitar: [
		'Si se busca mucho entre muchos datos: hay que ir nodo a nodo. Un árbol de búsqueda o una lista por saltos llegan antes.',
		'Si el orden solo hace falta al final: sale mejor guardarlo todo y ordenar una vez.'
	],
	errores: [
		'Olvidar el caso en que el nuevo es el menor de todos: hay que cambiar la cabeza, no un nodo.',
		'Pasarse del sitio y no poder volver: por eso se lleva también el puntero al anterior.',
		'Creer que por estar ordenada se puede buscar por mitades: a un nodo del medio no se llega de un salto.',
		'No decidir qué se hace con los repetidos: delante, detrás o fuera, pero siempre lo mismo.',
		'En un polinomio, dejar en la lista términos con coeficiente 0.'
	]
};
