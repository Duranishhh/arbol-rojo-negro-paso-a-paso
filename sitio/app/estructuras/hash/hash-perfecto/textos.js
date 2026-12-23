const CABE = {
	t: 'Entre todas las cubetas tienen que pedir menos de {limite} casillas. ¿Sirve este reparto?',
	opciones: ['Sí, no llega al límite', 'No, pide demasiadas']
};
const ENTRA = {
	t: 'Con {clave}, la cuenta deja {r}. Falta tomar el resto entre las {casillas} casillas de la cubeta {j}. ¿Qué pasará?',
	opciones: ['Entra: la casilla está libre', 'Choca: ya hay otra clave']
};
const ESTA = opciones => ({ t: 'A {clave} solo le puede tocar la casilla {s}. ¿Qué sabemos al mirarla?', opciones });

export default {
	// ---- Primer nivel ----
	'construir.repetidas': { t: 'Cada clave se guarda una sola vez. De las {escritas} escritas, {n|queda|quedan} {n} {n|distinta|distintas}.' },
	'construir.claves': {
		t: 'Hay {n} {n|clave|claves} y ya no {n|cambiará|cambiarán}. Se {n|prepara|preparan} {n} {n|cubeta|cubetas}: tantas como claves.',
		porque: 'Conocer todas las claves de antemano es lo que permite este truco: se pueden probar funciones hasta dar con las que no provocan colisiones.'
	},
	'construir.deNuevo': {
		t: 'La tabla anterior solo servía para sus claves. Se tira y se empieza de cero: ahora hay {n} {n|clave|claves}.', caso: 'Construir otra vez',
		porque: 'Una clave nueva podría caer en una casilla ocupada. Las funciones se eligieron para otras claves, así que no prometen nada sobre ella.'
	},
	'reparto.funcion': {
		t: 'La función de reparto: multiplicar por {a}, sumar {b} y tomar el resto entre {primo}. El resto de eso entre {m} será la cubeta.',
		porque: '{primo} es primo y mayor que todas las claves. Por eso, hasta ese primer resto, dos claves distintas nunca coinciden. Las colisiones solo pueden aparecer en la última división.'
	},
	'reparto.primera': { t: '{clave} por {a}, más {b}, da {producto}. Su resto entre {primo} es {r}, y el de {r} entre {m} es {j}: va a la cubeta {j}.' },
	'reparto.sola': { t: 'Con {clave}, la misma cuenta deja {r}, y su resto entre {m} es {j}. Va a la cubeta {j}, que estaba vacía.' },
	'reparto.colision': {
		t: 'Con {clave}, la cuenta deja {r}, y su resto entre {m} es {j}. En la cubeta {j} ya {otras|hay otra clave|hay otras claves}: es una colisión.', caso: 'Colisión en el primer nivel',
		porque: 'En este nivel se permiten. De separar a las que caen juntas se encargará después una segunda tabla, propia de cada cubeta.'
	},
	'reparto.otra': { t: 'Se sortea otra función: multiplicar por {a} y sumar {b}. Con ella se reparten de nuevo todas las claves.' },

	// ---- El espacio ----
	'espacio.cuadrado': {
		t: 'Cada cubeta con claves tendrá su propia tabla. La de la cubeta {j}, para {k} {k|clave|claves}, pide {k} por {k}: {cuadrado} {cuadrado|casilla|casillas}.',
		porque: 'Con tanto sitio de sobra, más de la mitad de las funciones colocan las claves de una cubeta sin que choquen. Con tantas casillas como claves, casi todas fallarían en cuanto hubiera unas pocas.',
		pregunta: { t: 'La cubeta {j} tiene {k} claves, que irán a una tabla propia. ¿Cuántas casillas se piden para que sea fácil que no choquen?', opciones: ['{k}', 'El doble', '{cuadrado}'] }
	},
	'espacio.vale': {
		t: 'En total {total|es|son} {total} {total|casilla|casillas}, menos de {limite}, que es el límite: cuatro por clave. El reparto sirve.', caso: 'Cabe', pregunta: CABE,
		porque: 'Una cubeta suelta puede pedir mucho, pero si las claves están repartidas, la suma se queda en unas pocas casillas por clave. Al menos la mitad de las funciones cumplen este límite.'
	},
	'espacio.excede': {
		t: 'En total son {total} casillas, y tienen que ser menos de {limite}, cuatro por clave. Este reparto no sirve.', caso: 'Demasiado espacio', pregunta: CABE,
		porque: 'Demasiadas claves han caído juntas. Lo peor es que caigan todas en la misma cubeta: {n} claves piden entonces {juntas} casillas.'
	},
	'reservar': {
		t: 'Cada cubeta con claves recibe su tabla secundaria: juntas forman el segundo nivel. Debajo de cada una esperan las claves que tienen que entrar.',
		porque: 'Se dibuja en cuadrado para ver de dónde sale su tamaño. En la memoria son casillas seguidas, numeradas desde el 0.'
	},

	// ---- Segundo nivel ----
	'segundo.solas': { t: '{cuantas|La cubeta|Las cubetas} {cubetas} {cuantas|tiene una sola clave|tienen una sola clave cada una}. {cuantas|Le|Les} basta una casilla: no hay con quién chocar.' },
	'segundo.funcion': {
		t: 'La cubeta {j} sortea su propia función: multiplicar por {a} y sumar {b}. Tras el resto entre {primo}, se toma el resto entre sus {casillas} casillas.',
		porque: 'La función de reparto ha juntado estas claves; ahora se busca una que las separe. Cada cubeta tiene la suya porque solo tiene que servir para sus claves.'
	},
	'segundo.coloca': { t: 'Con {clave}, la cuenta deja {r}, y su resto entre {casillas} es {s}. La casilla {s} está libre, así que entra.', pregunta: ENTRA },
	'segundo.completa': { t: 'A {clave} le toca la casilla {s}, también libre. Las {k} claves de la cubeta {j} caben sin chocar: esta función se queda.', pregunta: ENTRA },
	'segundo.choca': {
		t: 'A {clave} le toca la casilla {s}, pero ahí ya está {otra}. Esta función no sirve para la cubeta {j}.', caso: 'Colisión en el segundo nivel', pregunta: ENTRA,
		porque: 'Es mala suerte, no un fallo. Con {k} claves hay {parejas} {parejas|pareja que puede|parejas que pueden} chocar, y cada pareja coincide más o menos una de cada {casillas} veces. Falla menos de la mitad de las funciones.'
	},
	'segundo.otra': {
		t: 'Se vacía la tabla de la cubeta {j} y se sortea otra función: multiplicar por {a} y sumar {b}. Las demás cubetas no se tocan.',
		pregunta: { t: 'Dos claves de la cubeta {j} han chocado. ¿Qué se hace?', opciones: ['Poner la segunda en otra casilla libre', 'Probar otra función solo en esta cubeta', 'Repartir otra vez todas las claves'] }
	},
	'construir.fin': {
		t: 'Tabla terminada, sin colisiones en el segundo nivel. Para saber si una clave está, bastará con mirar una cubeta y, como mucho, una casilla.',
		porque: 'Eso significa «perfecto»: no es que las colisiones sean raras, es que con estas claves no queda ninguna en las tablas secundarias. Construirla ha llevado trabajo, pero solo se hace una vez.'
	},

	// ---- Buscar ----
	'buscar.sinTabla': { t: 'No hay tabla donde buscar {clave}. Primero hay que construirla con sus claves.' },
	'buscar.cubeta': { t: 'Primer salto: la función de reparto da {r}, y su resto entre {m} es {j}. Si {clave} está, es en la cubeta {j}.' },
	'buscar.vacia': {
		t: 'La cubeta {j} está vacía: {clave} no está en la tabla.', caso: 'Cubeta vacía',
		pregunta: { t: 'La cubeta {j} no tiene tabla secundaria. ¿Qué se hace con {clave}?', opciones: ['Nada más: no está', 'Mirar en la cubeta siguiente'] }
	},
	'buscar.unica': { t: 'Segundo salto: la cubeta {j} tiene una sola casilla. No hace falta ninguna cuenta para elegirla.' },
	'buscar.casilla': { t: 'Segundo salto: la función de la cubeta {j}, multiplicar por {a} y sumar {b}, da {r}. Su resto entre {casillas} es {s}: casilla {s}.' },
	'buscar.si': { t: 'En la casilla está {clave}: encontrada. Han bastado dos saltos y una comparación.', porque: 'Cuesta lo mismo con todas las claves guardadas, sin excepciones ni mala suerte. Es lo que no puede prometer una tabla hash corriente.' },
	'buscar.hueco': { t: 'La casilla {s} está vacía: {clave} no está en la tabla.', caso: 'Casilla vacía', pregunta: ESTA(['Que {clave} no está', 'Nada: podría estar en otra casilla']) },
	'buscar.otra': {
		t: 'En la casilla {s} está {hay}, que no es {clave}. No hay otro sitio donde mirar: {clave} no está.', caso: 'Casilla ocupada por otra',
		pregunta: ESTA(['Que {clave} no está', 'Que {clave} está, porque la casilla está ocupada', 'Nada: podría estar en otra casilla']),
		porque: 'Las funciones evitan que choquen las claves guardadas, no las de fuera. Por eso siempre hay que comparar al final.'
	}
};
