const QUE_HACER = { t: 'La casilla del {valor} dice posición {p}, y dentro hay {n}. ¿Qué toca ahora?', opciones: ['Responder que no está', 'Mirar qué hay en la posición {p}', 'Responder que está'] };

export default {
	'vacio': { t: 'No hay ningún número dentro: no hay nada que leer.' },

	// ---- Consultar, con las dos comprobaciones ----
	'consultar.lee': {
		t: 'Cada número tiene su casilla en el disperso, así que se va directo a la del {valor}. Dice: posición {p}.',
		porque: 'No hay que buscar nada. Pero lo que pone puede ser verdad o puede haber quedado escrito de antes, y a simple vista no se distingue. Hay que comprobarlo.'
	},
	'consultar.vacio': { t: 'Dentro no hay ninguno, así que ninguna posición vale. Da igual lo que diga la casilla: el {valor} no está.', caso: 'Está vacío', pregunta: QUE_HACER },
	'consultar.fuera': {
		t: 'Primera comprobación: dentro hay {n}, así que solo valen las posiciones menores que {n}. La {p} no lo es: el {valor} no está.', caso: 'Señala fuera',
		porque: 'Los números de dentro ocupan siempre las primeras posiciones. Si una casilla señala más allá, lo que dice es de antes.',
		pregunta: QUE_HACER
	},
	'consultar.vale': {
		t: 'Primera comprobación: dentro hay {n}, así que valen las posiciones menores que {n}. La {p} sirve. Falta mirar quién está ahí.',
		porque: 'Una casilla que nunca se ha usado también tiene algo escrito, y puede ser por casualidad una posición que vale.',
		pregunta: QUE_HACER
	},
	'consultar.esta': {
		t: 'Segunda comprobación: en la posición {p} está el {valor}. Los dos arreglos dicen lo mismo: el {valor} está.', caso: 'Está',
		porque: 'Han bastado dos miradas, y bastarían las mismas dos con un millón de números dentro.'
	},
	'consultar.otro': {
		t: 'Segunda comprobación: en la posición {p} está el {otro}, no el {valor}. La casilla engañaba: el {valor} no está.', caso: 'La casilla engaña',
		porque: 'Una casilla con restos de antes puede señalar una posición que vale, pero no puede conseguir que ahí esté su número. En las posiciones que valen solo hay números que se han añadido.'
	},

	// ---- Las mismas comprobaciones, antes de añadir o quitar ----
	'comprobar.vacio': { t: '¿Está el {valor}? No puede estar: dentro no hay ninguno, y lo que dice su casilla no cuenta.' },
	'comprobar.fuera': { t: '¿Está el {valor}? Su casilla dice posición {p}, pero solo valen las menores que {n}. No está.' },
	'comprobar.otro': {
		t: '¿Está el {valor}? Su casilla dice posición {p}, pero ahí está el {otro}. No está.',
		porque: 'Una casilla sin usar no está en blanco: tiene un 0 o lo que hubiera antes en la memoria. Por eso no basta con leerla y hay que mirar quién está en esa posición.'
	},

	// ---- Añadir ----
	'anadir.repetido': { t: 'El {valor} ya está dentro: su casilla dice posición {p}, y ahí está. No hay que añadirlo otra vez.', caso: 'Ya estaba' },
	'anadir.denso': {
		t: 'El {valor} se escribe en la primera posición libre del denso, la {p}.',
		porque: 'Los que están ocupan las primeras posiciones, sin huecos. Por eso el número de cuántos hay es también el de la primera posición libre.',
		pregunta: { t: 'Dentro hay {p}, seguidos y sin huecos. ¿En qué posición del denso entra el {valor}?' }
	},
	'anadir.disperso': { t: 'En la casilla del {valor} se apunta dónde ha quedado: posición {p}. Se escribe encima de lo que hubiera.' },
	'anadir.cuenta': {
		t: 'Se cuenta uno más: ahora hay {n}. La posición {p} ya vale, y el {valor} está dentro.',
		porque: 'Hasta ahora estaba escrito, pero no contaba. Lo único que decide quién está dentro es hasta qué posición vale el denso.'
	},

	// ---- Quitar ----
	'quitar.nada': { t: 'El {valor} no está, así que no hay nada que quitar.' },
	'quitar.esta': { t: 'La casilla del {valor} dice posición {p}, y ahí está. Este es el que hay que quitar.' },
	'quitar.ultimo': {
		t: 'El {valor} ocupaba la última posición que vale. Basta con contar uno menos: ahora hay {n}. No se borra nada.', caso: 'Era el último',
		porque: 'Su posición ha dejado de valer. Lo que queda escrito es basura, y si alguien pregunta ahora por él, la primera comprobación lo descubre.',
		pregunta: { t: 'El {valor} está en la posición {p}, la última que vale. ¿Qué hay que hacer para quitarlo?', opciones: ['Borrar sus dos casillas', 'Contar uno menos, y ya está', 'Traer otro número a su sitio'] }
	},
	'quitar.tapa': {
		t: 'El último, {ultimo}, se copia encima del {valor}, en la posición {p}. Así no queda ningún hueco.', caso: 'No era el último',
		porque: 'Correr un sitio a todos los de detrás costaría más cuantos más hubiera. Mover solo el último cuesta siempre lo mismo. A cambio, puede perderse el orden de llegada.',
		pregunta: { t: 'El {valor} sale de la posición {p} y no puede quedar un hueco. ¿Quién lo tapa?', opciones: ['Todos los de detrás, corriéndose un sitio', 'Solo el último'] }
	},
	'quitar.avisa': {
		t: 'La casilla del {ultimo} todavía decía posición {fin}. Se cambia por la {p}, que es donde está ahora.',
		porque: 'Si se olvidara este paso, su casilla señalaría una posición que está a punto de dejar de valer, y el conjunto diría que el {ultimo} no está.'
	},
	'quitar.cuenta': {
		t: 'Se cuenta uno menos: ahora hay {n}. La posición {fin} deja de valer, aunque lo que tiene escrito siga ahí.',
		porque: 'La casilla del {valor} tampoco se borra y sigue diciendo posición {p}. No hace daño: al mirar ahí aparece el {ultimo}, y la segunda comprobación lo descubre.'
	},

	// ---- Vaciar ----
	'vaciar.nada': { t: 'Ya estaba vacío: no hay nada que cambiar.' },
	'vaciar': {
		t: 'Se pone la cuenta a 0 y ya está vacío: ninguna posición vale. No se ha tocado ni una casilla.',
		porque: 'Todo lo escrito pasa a ser basura, y aquí la basura no molesta porque cada respuesta se comprueba. Vaciar cuesta lo mismo con {n} {n|número|números} que con un millón.',
		pregunta: { t: 'Dentro hay {n}. ¿Cuántas casillas hay que borrar para vaciarlo?' }
	},

	// ---- Elegir y recorrer ----
	'elegir.sortea': { t: 'Dentro hay {n}, así que se sortea una posición menor que {n}. Sale la {p}.' },
	'elegir.sale': {
		t: 'En la posición {p} está el {valor}: es el elegido. Un sorteo y una mirada.',
		porque: 'Como no hay huecos, en cualquier posición que valga hay un número, y todos tienen la misma suerte. Sorteando en el disperso podría salir una casilla con basura, y habría que repetir.'
	},
	'recorrer.lee': {
		t: 'Se leen seguidas las posiciones que valen, desde la 0: {valores}.',
		porque: 'Salen por su orden en el denso. No tienen por qué ir de menor a mayor y, si se ha quitado alguno, puede que tampoco por orden de llegada.'
	},
	'recorrer.fin': {
		t: 'Casillas leídas: {n}. Con una casilla de sí o no por cada número posible habría que leer las {universo}.',
		porque: 'Con 3 números dentro y un millón de posibles, aquí se leen 3 casillas y de la otra manera, un millón.'
	}
};
