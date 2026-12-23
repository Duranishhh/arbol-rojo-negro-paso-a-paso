export default {
	idea: 'Las claves que chocan forman una cadena, pero sin salir de la tabla: cada casilla guarda una clave y el número de la casilla donde sigue la cadena.',
	analogia: 'Como una nota en la puerta de un hotel completo: «ya no quedan habitaciones, pregunta en la 9». En la 9 puede haber otra nota, y así hasta dar con quien buscas.',
	partes: [
		['Casilla natural', 'La que da la primera cuenta: el resto de dividir la clave entre el número de casillas. Ahí se empieza siempre a buscar.'],
		['Siguiente', 'El número de la casilla en la que continúa la cadena. Es nulo si ya no hay nadie más.'],
		['Puntero libre', 'Dice desde dónde hay que buscar sitio para una clave que ha chocado. Empieza en la última casilla y va hacia la primera.'],
		['Fusión', 'Lo que ocurre cuando una clave encuentra su casilla natural ocupada por una que vino de otra: las dos cadenas pasan a ser una.'],
		['Sótano', 'Unas casillas del final que no entran en la cuenta. Solo reciben claves que han chocado, y así retrasan las fusiones.']
	],
	memoria: 'el arreglo, con un número más en cada casilla. No hace falta pedir memoria para cada clave.',
	usos: [
		'Programas con la memoria contada, en los que no se puede ir pidiendo un nodo nuevo por cada clave.',
		'Tablas que se llenan casi del todo: aguantan mejor que el sondeo lineal.',
		'Entender qué hay entre las dos técnicas de siempre. Es de 1959, y hoy se usa poco.'
	],
	evitar: [
		'Si se borra a menudo: cada borrado puede obligar a rehacer media cadena.',
		'Si no se sabe cuántas claves habrá: cuando la tabla se llena no cabe ninguna más.'
	],
	errores: [
		'Confundirlo con el encadenamiento de toda la vida. Allí los nodos están fuera de la tabla y las cadenas nunca se mezclan.',
		'Vaciar una casilla al borrar, sin más: se pierden todas las claves que iban detrás.',
		'Olvidar que el puntero libre tiene que volver cuando se vacía una casilla que ya había dejado atrás.',
		'Hacer un sótano demasiado grande: esas casillas se le quitan a la cuenta, y habrá más colisiones. Suele recomendarse dejar para el sótano una de cada siete.',
		'Buscar mirando la casilla de al lado, como en el sondeo. Aquí manda el enlace, aunque lleve a la otra punta.'
	]
};
