export default {
	idea: 'Recuerda qué claves has añadido guardando solo un trocito de cada una. Lo que falta lo dice la casilla que le corresponde.',
	analogia: 'Como un ropero con perchas numeradas en el que cada abrigo lleva solo media etiqueta: la otra media es el número de la percha. Si una percha está cogida, el abrigo se cuelga un poco más allá, y unas marcas permiten saber de qué percha era.',
	partes: [
		['Huella', 'Un número corto que se saca de la clave. Dos claves distintas pueden tener la misma.'],
		['Cociente', 'La primera parte de la huella. No se guarda: dice cuál es la casilla natural.'],
		['Resto', 'La segunda parte de la huella. Es lo único de la clave que se escribe en la tabla.'],
		['Tramo', 'Los restos con el mismo cociente. Van siempre seguidos y de menor a mayor.'],
		['Racimo', 'Uno o varios tramos seguidos que se han ido empujando. Empieza en un resto que está en su casilla natural.'],
		['Bit «ocupada»', 'Es de la casilla. Está a 1 si hay algún resto que le corresponde, aunque esté en otra.'],
		['Bit «continúa»', 'Es del resto. Está a 1 si pertenece al mismo tramo que el de su izquierda, y a 0 si abre tramo.'],
		['Bit «desplazada»', 'Es del resto. Está a 1 si no está en su casilla natural.']
	],
	costes: [
		{ operacion: 'Añadir', medio: '1', peor: 'n', porque: 'Los racimos suelen ser cortos si la tabla no pasa de tres cuartos. En el peor caso, un solo racimo tiene todos los restos.' },
		{ operacion: 'Consultar', medio: '1', peor: 'n', porque: 'Solo se mira un racimo. Si «ocupada» está a 0, basta con ver una casilla.' }
	],
	memoria: 'cada casilla ocupa los bits del resto y 3 más. Suele ser algo más que un filtro de Bloom que falle igual de poco.',
	usos: [
		'Los índices en disco: como todo lo de una clave está junto, una consulta suele necesitar una sola lectura. Un filtro de Bloom salta por toda la tabla.',
		'Los programas que estudian el ADN, para saber qué trozos cortos aparecen en una muestra enorme.',
		'Los sistemas que juntan varios filtros en uno: se puede hacer sin tener las claves, y con un filtro de Bloom de tamaños distintos no.'
	],
	evitar: [
		'Si un «sí» equivocado hace daño y no hay forma de comprobarlo después.',
		'Si la tabla va a estar casi llena: los racimos se alargan y todo se vuelve lento.',
		'Si interesa la solución más sencilla: un filtro de Bloom se programa mucho más fácil.'
	],
	errores: [
		'Creer que «ocupada» dice si la casilla tiene algo dentro. Dice si algún resto la tiene como casilla natural.',
		'Confundir tramo con racimo: un tramo es de un solo cociente, y un racimo puede juntar varios.',
		'Mover un resto y olvidarse de poner su «desplazada» a 1. A partir de ahí se cuenta mal dónde empieza el racimo.',
		'Llevarse el bit «ocupada» al mover un resto. Ese bit se queda siempre en su casilla.',
		'Añadir por delante del primero del tramo y no avisar al antiguo primero: parecería que hay un tramo más.'
	]
};
