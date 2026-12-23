const intercambio = {
	t: 'Llega {hijo}, con prioridad {phijo}, y su padre es {padre}, con {ppadre}. ¿Qué toca?',
	opciones: ['Se intercambian', 'Se quedan como están']
};

const conDosHijos = {
	t: '{dato} tiene prioridad {prioridad}. Sus hijos son {izq}, con {pizq}, y {der}, con {pder}. ¿Qué toca?',
	opciones: ['Se cambia con {izq}', 'Se cambia con {der}', 'Se queda donde está']
};

const conUnHijo = {
	t: '{padre} tiene prioridad {ppadre} y su único hijo es {hijo}, con {phijo}. ¿Qué toca?',
	opciones: ['Se intercambian', 'Se quedan como están']
};

const direccion = {
	t: 'La prioridad de {nombre} va a pasar de {antes} a {ahora}. ¿Hacia dónde podría tener que moverse?',
	opciones: ['Hacia la raíz', 'Hacia las hojas']
};

export default {
	'vacio': { t: 'El montículo está vacío: no hay a quién mirar ni a quién sacar.' },
	'vaciar': { t: 'El montículo se vacía y la tabla queda en blanco.' },
	'consultar': {
		t: 'El primero en salir sería {raiz}, con prioridad {prioridad}. Está en la raíz, así que basta con mirarla.',
		porque: 'Aquí un número más bajo significa salir antes. Ningún padre tiene un número mayor que sus hijos, así que nadie puede tener uno menor que la raíz.'
	},

	'localiza': {
		t: 'La tabla dice que {nombre} está en la posición {posicion}. Vamos directos a ella, sin recorrer el montículo.',
		porque: 'Un montículo no está ordenado: sin la tabla habría que mirar uno por uno hasta dar con {nombre}.'
	},
	'falta': { t: 'La casilla de posición de {nombre} está en blanco: no está dentro, así que no hay nada que hacer.' },

	'insertar.repetido': {
		t: '{nombre} ya está dentro, en la posición {posicion}, y no puede entrar dos veces. Para adelantarlo o retrasarlo se cambia su prioridad.',
		porque: 'La tabla guarda una sola posición por nombre. Con dos copias de {nombre}, una de ellas quedaría perdida.'
	},
	'insertar.final': { t: '{nombre} entra con prioridad {prioridad} en la primera posición libre del montículo, la {posicion}.' },
	'insertar.anota': {
		t: 'En la tabla se anota dónde está {nombre}: en la posición {posicion}.',
		porque: 'Es la novedad frente a un montículo corriente. Gracias a esta nota se podrá encontrar a {nombre} sin buscarlo.'
	},
	'insertar.fin': { t: '{nombre} se queda en la posición {posicion}. El primero en salir sería {primero}.' },

	'subir.gana': {
		t: '{hijo} tiene prioridad {phijo} y su padre, {padre}, tiene {ppadre}. El número de {hijo} es menor: tiene que subir.',
		caso: 'Va antes que su padre',
		pregunta: intercambio
	},
	'subir.para': {
		t: '{hijo} tiene prioridad {phijo} y su padre, {padre}, tiene {ppadre}. El número de {hijo} no es menor: se queda debajo.',
		porque: 'Si hay alguien por encima de {padre}, tiene un número igual o menor que {ppadre}, así que {hijo} tampoco iría antes.',
		caso: 'No va antes que su padre',
		pregunta: intercambio
	},
	'subir.raiz': { t: '{nombre} está en la raíz: no tiene padre con quien compararse.' },

	'cambio': {
		t: '{uno} y {otro} cambian de sitio. En la tabla se corrigen los dos: {uno} está en la {puno} y {otro}, en la {potro}.',
		porque: 'Si no se corrigiera la tabla, la próxima vez que se buscara a uno de los dos se encontraría al otro.'
	},

	'bajar.dos.cambia': {
		t: 'De los hijos de {dato}, el de número más bajo es {mejor}, con {pmejor}. Es menor que {prioridad}: tienen que cambiarse.',
		porque: 'Sube el de número más bajo porque va a quedar como padre del otro.',
		caso: 'Un hijo va antes',
		pregunta: conDosHijos
	},
	'bajar.dos.queda': {
		t: 'Ningún hijo de {dato} tiene un número menor que {prioridad}: {izq} tiene {pizq} y {der}, {pder}. {dato} se queda aquí.',
		caso: 'Ningún hijo va antes',
		pregunta: conDosHijos
	},
	'bajar.uno.cambia': {
		t: '{padre} solo tiene un hijo, {hijo}, con prioridad {phijo}. Es menor que {ppadre}: tienen que cambiarse.',
		caso: 'Su único hijo va antes',
		pregunta: conUnHijo
	},
	'bajar.uno.queda': {
		t: '{padre} solo tiene un hijo, {hijo}, con prioridad {phijo}. No es menor que {ppadre}: {padre} se queda aquí.',
		caso: 'Su único hijo no va antes',
		pregunta: conUnHijo
	},
	'bajar.hoja': { t: '{nombre} no tiene hijos, así que no puede bajar: este es su sitio.' },

	'cambiar.igual': { t: '{nombre} ya tenía prioridad {prioridad}: no cambia nada.' },
	'cambiar.menor': {
		t: 'La prioridad de {nombre} pasa de {antes} a {ahora}. Al ser un número menor, quizá tenga que subir, pero nunca bajar.',
		porque: 'Si tiene hijos, sus números ya eran iguales o mayores que {antes}. Con {ahora}, por debajo no se rompe nada.',
		caso: 'Número menor',
		pregunta: direccion
	},
	'cambiar.mayor': {
		t: 'La prioridad de {nombre} pasa de {antes} a {ahora}. Al ser un número mayor, quizá tenga que bajar, pero nunca subir.',
		porque: 'Si tiene padre, su número era igual o menor que {antes}. Con {ahora}, por encima no se rompe nada.',
		caso: 'Número mayor',
		pregunta: direccion
	},
	'cambiar.fin': { t: '{nombre} se queda en la posición {posicion}, con prioridad {prioridad}.' },

	'sacar.raiz': { t: 'Le toca salir a {raiz}: está en la raíz y nadie tiene un número menor que {prioridad}.' },
	'retirar.hueco': { t: '{nombre} sale y sus datos se borran de la tabla. En el montículo queda un hueco en la posición {posicion}.' },
	'retirar.ultimo': {
		t: '{nombre} ocupaba la última posición: sale, se borran sus datos y no queda ningún hueco.',
		caso: 'Era el último'
	},
	'retirar.tapa': {
		t: 'El último, {ultimo}, tapa el hueco. La tabla anota su nueva posición, la {posicion}.',
		porque: 'El último es el único que se puede mover sin dejar otro hueco en medio.',
		pregunta: { t: 'Hay un hueco en la posición {posicion}. ¿Quién lo tapa?', opciones: ['El hijo con el número más bajo', 'El último del montículo'] }
	},
	'recolocar.noSube': {
		t: '{hijo} tiene prioridad {phijo}, que no es menor que la de su padre, {padre}, con {ppadre}. No sube; falta mirar abajo.',
		porque: 'Quien tapa el hueco viene de otra parte del árbol. Puede ir antes que su nuevo padre o después que sus nuevos hijos: hay que mirar los dos lados.',
		pregunta: intercambio
	},
	'retirar.vacio': { t: 'Al salir {nombre}, el montículo queda vacío.' },
	'retirar.fin': { t: '{nombre} ya está fuera. El siguiente en salir sería {primero}.' }
};
