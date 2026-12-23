export default {
	idea: 'Recuerda qué palabras has añadido sin guardarlas. A cambio, a veces se confunde: sus «no» son seguros, pero sus «sí» son solo un «puede».',
	analogia: 'Como un portero que no apunta nombres, solo los rasgos de los invitados que han entrado: alguien con gafas, alguien pelirrojo, alguien con bastón. Si llega uno con un rasgo que no ha visto nunca, seguro que no había entrado. Si los tiene todos vistos, puede que sí.',
	partes: [
		['Fila de bits', 'Un bit es una casilla que solo guarda un 0 o un 1. Todas empiezan a 0, y la fila nunca crece, se añada lo que se añada.'],
		['Funciones hash', 'Cada una convierte la palabra en una posición, siempre la misma.'],
		['Añadir', 'Poner un 1 en todas las posiciones de la palabra.'],
		['Consultar', 'Mirar esas mismas posiciones. Si alguna está a 0, la palabra no se añadió.'],
		['Falso positivo', 'Una palabra que nunca se añadió, pero cuyas posiciones ya habían ocupado otras.'],
		['Contador', 'Lo que hay en lugar de cada bit en la otra variante. Cuenta cuántas palabras pasan por ahí, y por eso deja quitar.']
	],
	usos: [
		'Las bases de datos, antes de buscar en el disco: si el filtro dice que no, se ahorran la lectura.',
		'Los servidores que guardan copias de páginas: solo guardan lo que se pide por segunda vez, y así no llenan el disco con cosas que nadie repite.',
		'Los navegadores, para descartar al momento que una dirección esté en una lista de sitios peligrosos.'
	],
	evitar: [
		'Si un «sí» equivocado hace daño y no hay forma de comprobarlo después.',
		'Si hace falta sacar la lista de lo que hay dentro: el filtro no la tiene.',
		'Si no se sabe cuántas cosas se van a añadir: el tamaño se elige al principio.'
	],
	errores: [
		'Leer «puede que sí» como «está». Solo el «no» es seguro.',
		'Quitar una palabra poniendo sus bits a 0: se borran también los de otras.',
		'En el de contadores, quitar algo sin saber si se añadió. El filtro empieza a negar palabras que sí están.',
		'Creer que cuantas más funciones, mejor. Cada una pone más unos, y a partir de cierto punto el filtro se llena y se confunde más.'
	]
};
