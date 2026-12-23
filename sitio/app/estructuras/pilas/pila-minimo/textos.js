export default {
	// ---- Comunes ----
	'tope': { t: 'El dibujo admite {maximo} valores. Para que entre otro, antes tiene que salir alguno.' },
	'vacia.desapilar': { t: 'La pila está vacía: no hay nada que sacar.' },
	'vacia.mirar': { t: 'La pila está vacía: no hay nada en la cima.' },
	'vacia.minimo': { t: 'La pila está vacía: sin valores no hay ningún mínimo.' },
	'queda.vacia': { t: 'No queda nada: ni valores ni apuntes. Una pila vacía no tiene mínimo.', caso: 'Queda vacía' },
	'mirar.esElMenor': { t: 'En la cima está {cima}, que ahora mismo también es el menor.' },
	'mirar.noEsElMenor': {
		t: 'En la cima está {cima}, el último que entró. No es el menor de la pila: ese es {menor}.',
		porque: 'Son dos preguntas distintas. La cima dice quién llegó el último; el mínimo puede estar en cualquier sitio, también abajo del todo.'
	},
	'aMano.mira': {
		t: 'Supón que no hay apuntes. El menor puede estar en cualquier sitio, así que hay que mirar todos los valores, uno a uno.',
		porque: 'Y es peor de lo que parece: en una pila solo se ve la cima. Para mirar los de debajo habría que sacarlos y después volver a meterlos.'
	},
	'aMano.fin': { t: 'El menor es {menor}. Para saberlo se {cuantos|ha mirado|han mirado} {cuantos} {cuantos|valor|valores}. Con los apuntes siempre basta con leer uno.' },

	// ---- Pares ----
	'pares.llega': {
		t: 'Llega {valor}. No va a entrar solo: a su lado llevará un apunte que dice cuál es el menor de la pila, contándolo a él.'
	},
	'pares.apunta.primero': { t: 'No hay nadie más, así que el menor es el propio {valor}. Eso dice su apunte.', caso: 'Pila vacía' },
	'pares.apunta.menor': {
		t: 'El menor hasta ahora era {antes}, y {valor} es más pequeño. En su apunte va él mismo.', caso: 'Nuevo mínimo',
		pregunta: { t: 'El menor hasta ahora es {antes}, y llega {valor}. ¿Qué número va en el apunte de {valor}?', opciones: ['{valor}', '{antes}'] }
	},
	'pares.apunta.mayor': {
		t: 'El menor hasta ahora es {antes}, y {valor} no lo mejora. Se copia el mismo apunte: {antes}.', caso: 'El mínimo no cambia',
		porque: 'Basta una comparación. El apunte de la cima ya resume todo lo que hay debajo, así que no hace falta volver a mirarlo.',
		pregunta: { t: 'El menor hasta ahora es {antes}, y llega {valor}. ¿Qué número va en el apunte de {valor}?', opciones: ['{valor}', '{antes}'] }
	},
	'pares.apunta.igual': { t: 'El menor hasta ahora es {antes}, y {valor} vale lo mismo. El apunte vuelve a decir {antes}.', caso: 'Empate' },
	'pares.entra': { t: '{valor} entra con su apunte y queda en la cima. Para saber el menor de la pila se lee ese apunte: {menor}.' },
	'pares.sale': { t: 'Sale {valor}, el de la cima, y su apunte se va con él.' },
	'pares.queda.vuelve': {
		t: 'En la cima queda {cima}, y su apunte dice {menor}: vuelve a ser el menor. No ha habido que buscarlo.', caso: 'Vuelve el de antes',
		porque: 'Ese apunte se escribió cuando {cima} llegó a la cima. Debajo de {cima} no ha cambiado nada desde entonces, así que sigue siendo verdad.',
		pregunta: { t: 'Cuando se vaya {sale}, ¿cuál será el menor de los que quedan?' }
	},
	'pares.queda.sigue': {
		t: 'En la cima queda {cima}, y su apunte dice {menor}. El menor es el mismo de antes.',
		pregunta: { t: 'Cuando se vaya {sale}, ¿cuál será el menor de los que quedan?' }
	},
	'pares.minimo': {
		t: 'El menor de la pila es {menor}: lo dice el apunte de la cima. No hay que mirar nada más.',
		porque: 'Cuesta lo mismo con siete valores que con un millón: siempre se lee un solo apunte.'
	},

	// ---- Con pila auxiliar ----
	'aux.entra': { t: '{valor} entra en la pila, como en cualquier otra. Falta decidir si también se apunta en la auxiliar.' },
	'aux.apunta.primero': { t: 'No hay nadie más, así que {valor} es el menor. Se apunta en la auxiliar.', caso: 'Pila vacía' },
	'aux.apunta.menor': {
		t: '{valor} es menor que el último apunte, {ultimo}. Se apunta encima.', caso: 'Nuevo mínimo',
		porque: 'El apunte {ultimo} no se borra. Cuando {valor} salga, volverá a hacer falta.',
		pregunta: { t: 'El último apunte es {ultimo}. ¿Hay que apuntar también {valor}?', opciones: ['Sí', 'No'] }
	},
	'aux.apunta.igual': {
		t: '{valor} es igual al último apunte. También se apunta: cada {valor} necesita el suyo.', caso: 'Empate',
		porque: 'Al salir, un valor igual al último apunte se lo lleva. Si varios {valor} compartieran apunte, el primero en salir dejaría a los demás sin él.',
		pregunta: { t: 'El último apunte ya es un {ultimo}. ¿Hay que apuntar también este {valor}?', opciones: ['Sí', 'No'] }
	},
	'aux.noApunta': {
		t: '{valor} es mayor que el último apunte, {ultimo}. No se apunta nada.', caso: 'Sin apunte',
		porque: '{ultimo} está debajo de {valor}, así que saldrá después. Mientras {valor} esté dentro habrá siempre alguien menor: apuntarlo sería gastar memoria.',
		pregunta: { t: 'El último apunte es {ultimo}. ¿Hay que apuntar también {valor}?', opciones: ['Sí', 'No'] }
	},
	'aux.sale': { t: 'Sale {valor}, el de la cima. Falta ver si se lleva también el último apunte, {ultimo}.' },
	'aux.sale.suyo': {
		t: '{valor} es igual al último apunte: era el suyo, y se va con él.',
		pregunta: { t: 'Sale {valor}, y el último apunte es {ultimo}. ¿Se quita también el apunte?', opciones: ['Sí', 'No'] }
	},
	'aux.sale.deOtro': {
		t: 'El último apunte no es un {valor}. Ese {ultimo} es de otro que sigue dentro, así que no se toca.',
		pregunta: { t: 'Sale {valor}, y el último apunte es {ultimo}. ¿Se quita también el apunte?', opciones: ['Sí', 'No'] }
	},
	'aux.queda': {
		t: 'Arriba, en la auxiliar, queda {menor}: es el menor de los que siguen dentro. No ha habido que buscarlo.', caso: 'Vuelve el de antes',
		porque: 'Los apuntes están en el orden en que fueron mínimos. Al irse uno, el de debajo es el que había antes de que llegara.'
	},
	'aux.queda.igual': {
		t: 'Arriba, en la auxiliar, queda otro {menor}. El menor no cambia.', caso: 'Había otro igual',
		porque: 'Cada {menor} se apuntó por su cuenta. Se ha ido uno con su apunte, y la auxiliar sigue contestando bien.'
	},
	'aux.minimo': {
		t: 'El menor de la pila es {menor}, el último apunte de la auxiliar. No hay que mirar nada más.',
		porque: 'Cuesta lo mismo con siete valores que con un millón: siempre se lee un solo apunte.'
	},

	// ---- Con el fallo ----
	'estricta.apunta.primero': { t: 'En la auxiliar no hay ningún apunte con el que comparar, así que {valor} se apunta.', caso: 'Auxiliar vacía' },
	'estricta.apunta.menor': {
		t: '{valor} es menor que el último apunte, {ultimo}. Se apunta encima.', caso: 'La auxiliar ya se equivocaba',
		porque: 'La auxiliar solo compara con su último apunte, {ultimo}. No sabe que debajo de {valor} hay algún valor menor que ese apunte.',
		pregunta: { t: 'El último apunte es {ultimo}. En esta versión, ¿se apunta {valor}?', opciones: ['Sí', 'No'] }
	},
	'estricta.noApunta.igual': {
		t: '{valor} es igual al último apunte, no menor. En esta versión no se apunta.', caso: 'Aquí nace el fallo',
		porque: 'Parece un ahorro, porque el mínimo no ha cambiado. Pero ahora hay más de un {valor} en la pila y un solo apunte para todos ellos.',
		pregunta: { t: 'En esta versión solo se apuntan los que son menores que el último apunte, {ultimo}. ¿Se apunta {valor}?', opciones: ['Sí', 'No'] }
	},
	'estricta.sale.ajeno': {
		t: '{valor} es igual al último apunte y se lo lleva. Pero ese apunte era de otro {valor}, que sigue dentro.', caso: 'Se lleva el de otro',
		porque: 'Al sacar solo se comparan los números, y son iguales: no hay forma de saber de quién era el apunte. Por eso hay que guardar uno para cada uno.',
		pregunta: { t: 'Sale {valor}, y el último apunte es {ultimo}. ¿Se quita también el apunte?', opciones: ['Sí', 'No'] }
	},
	'estricta.sale.sinApuntes': { t: 'Sale {valor}, el de la cima. En la auxiliar no queda ningún apunte que quitar.' },
	'estricta.falla': {
		t: 'Comprobamos: según la auxiliar, el menor es {dice}. No es verdad: dentro hay un {real}.', caso: 'La auxiliar se equivoca',
		porque: 'Nada avisa del fallo. La pila sigue funcionando y contesta con toda seguridad un número equivocado.'
	},
	'estricta.falla.sinApuntes': {
		t: 'Comprobamos: en la auxiliar no queda nada, pero en la pila sigue habiendo valores. El menor es {real}, y no está apuntado.', caso: 'La auxiliar se equivoca'
	},
	'estricta.aMano.fin': { t: 'El menor es {menor}. Para saberlo se {cuantos|ha mirado|han mirado} {cuantos} {cuantos|valor|valores}. La auxiliar no sirve ahora: le falta ese apunte.' },
	'estricta.minimo.bien': {
		t: 'La auxiliar contesta {dice}, y es verdad: en la pila no hay nada menor.',
		pregunta: { t: 'El último apunte de la auxiliar es {dice}. ¿Es de verdad el menor de la pila?', opciones: ['Sí', 'No'] }
	},
	'estricta.minimo.mal': {
		t: 'La auxiliar contesta {dice}, y se equivoca: en la pila hay un {real}.',
		pregunta: { t: 'El último apunte de la auxiliar es {dice}. ¿Es de verdad el menor de la pila?', opciones: ['Sí', 'No'] }
	},
	'estricta.minimo.nadie': { t: 'La auxiliar está vacía y no sabe qué contestar. El menor es {real}, que sigue dentro.' }
};
