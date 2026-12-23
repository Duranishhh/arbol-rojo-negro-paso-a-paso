const CUAL_SALE = { t: 'En la memoria está el primero que le queda a cada tramo de los que se mezclan. ¿Cuál va ahora al disco?' };
const CABE_O_ESPERA = {
	t: 'Sale {menor} y en su hueco entra {siguiente}. ¿Puede ir en el mismo tramo?',
	opciones: ['Sí: cabe detrás de {menor}', 'No: tiene que esperar al tramo siguiente']
};

export default {
	'cargar': { t: 'Un archivo de {cuantos} {cuantos|valor|valores}, guardado en el disco. En la memoria solo hay sitio para {caben}.' },
	'generar.azar': { t: 'Un archivo con {cuantos} valores al azar.' },
	'generar.casi': { t: 'Un archivo con {cuantos} valores casi ordenados: cada uno está en su sitio o justo al lado.' },
	'generar.reves': { t: 'Un archivo con {cuantos} valores al revés, de mayor a menor.' },
	'terminado': { t: 'El archivo ya está ordenado. Prueba con otros valores o cambia el tamaño de la memoria.' },

	// ---- Crear los tramos ---------------------------------------------------------

	'tramo.lee': {
		t: 'El archivo no cabe entero en la memoria. Se leen del disco los {caben} primeros valores, que son los que caben.',
		porque: 'Para ordenar hay que tener los valores en la memoria: en el disco no se pueden comparar. Como no caben todos, se va a trozos.'
	},
	'tramo.cabe': { t: 'Valores en el archivo: {cuantos}. Sitios en la memoria: {caben}. {cuantos|Cabe entero, así que basta una lectura|Caben todos, así que se leen seguidos}.', caso: 'Cabe entero' },
	'tramo.ordena': {
		t: 'Ya en la memoria, se ordenan como siempre. Esto es rapidísimo comparado con ir al disco.',
		porque: 'Traer un dato del disco puede costar miles de veces más que comparar dos que ya están en la memoria. Por eso aquí solo contamos lecturas y escrituras.'
	},
	'tramo.uno': { t: 'Con un solo valor no hay nada que ordenar.' },
	'tramo.escribe': { t: 'Se escriben en otra parte del disco. Son el tramo {nombre}: un trozo pequeño del archivo, pero ya ordenado.' },
	'tramo.unico': { t: 'Se escribe en otra parte del disco, ya en orden. Es un solo tramo, el {nombre}.' },
	'tramo.otros': { t: 'La memoria vuelve a estar libre. Se leen los {caben} siguientes y se ordenan.' },
	'tramo.ultimos': { t: 'Lo último que queda no llena la memoria, pero se hace igual: se lee y se ordena.', caso: 'El último trozo' },
	'tramo.guarda': { t: '{cuantos|Se escribe|Se escriben} en el disco, detrás de los anteriores. {cuantos|Es|Son} el tramo {nombre}.' },

	// ---- Selección por reemplazo -----------------------------------------------------

	'reemplazo.carga': {
		t: 'Se llena la memoria con los {caben} primeros valores. Esta vez no saldrán todos juntos: saldrán de uno en uno, empezando por el menor.',
		porque: 'Cada valor que sale deja un sitio libre, y ahí puede entrar otro del archivo. Con suerte, también cabe en este tramo, y el tramo sale más largo que la memoria.'
	},
	'reemplazo.cabe': {
		t: 'Sale {menor}, el menor de los que pueden salir, y se escribe en el tramo {nombre}. En su hueco entra {siguiente}, que no es menor: aún cabe en este tramo.', caso: 'Llega a tiempo',
		pregunta: CABE_O_ESPERA
	},
	'reemplazo.espera': {
		t: 'Sale {menor} y se escribe. En su hueco entra {siguiente}, pero es menor que {menor}, que ya está escrito: tendrá que esperar al tramo siguiente.', caso: 'Llega tarde',
		porque: 'Un tramo se escribe siempre de menor a mayor. Poner {siguiente} detrás de {menor} lo estropearía.',
		pregunta: CABE_O_ESPERA
	},
	'reemplazo.cierra': {
		t: 'Todos los de la memoria están esperando. El tramo {nombre} se cierra con {cuantos} valores y empieza el {otro}.',
		porque: 'En la memoria caben {caben}, y un tramo nunca sale más corto que eso, salvo quizá el último. En un archivo largo con datos al azar, los tramos miden de media cerca del doble.'
	},
	'reemplazo.resto': { t: 'En el archivo ya no queda nada por leer. Lo que no espera sale en orden, {resto}, y ahí termina el tramo {nombre}.' },
	'reemplazo.final': { t: 'En el archivo ya no queda nada por leer. Lo que hay en la memoria sale en orden, {resto}, y ahí termina el tramo {nombre}.' },
	'reemplazo.ultimo': { t: 'Falta lo que estaba esperando: {esperaban}. Sale también en orden y forma el último tramo, el {nombre}.' },

	// ---- Mezclar --------------------------------------------------------------------

	'vuelta.primera': {
		t: 'Ya hay {tramos} tramos, cada uno ordenado por dentro. Pasan arriba: ahora toca leerlos y mezclarlos.',
		porque: 'En el disco no se ha movido nada. Solo cambian los papeles: donde antes se escribía, ahora se lee.'
	},
	'vuelta.reparto': {
		t: 'La memoria se reparte: una casilla para cada tramo que se mezcla y otra para la salida. Se pueden mezclar hasta {aLaVez} a la vez.',
		porque: 'La casilla de salida guarda el valor elegido mientras se escribe en el disco. Con datos de verdad, cada casilla sería un bloque de miles de valores, para no ir al disco a por cada uno.',
		pregunta: { t: 'En la memoria caben {caben} valores. ¿Cuántos tramos se pueden mezclar a la vez?', opciones: ['{aLaVez}, porque hace falta un sitio para la salida', '{caben}, uno por casilla'] }
	},
	'vuelta.otra': { t: 'Quedan {tramos} tramos, menos que antes. Hace falta otra vuelta: lo recién escrito pasa arriba para leerlo de nuevo.' },
	'mezcla.carga': {
		t: 'De cada tramo que se mezcla se lee solo el primer valor: {valores}. El menor de estos tramos tiene que ser uno de ellos.',
		porque: 'Cada tramo está ordenado, así que su primer valor es el menor que tiene. No hace falta leer el resto para saberlo.'
	},
	'mezcla.elige': { t: 'El menor de la memoria es {menor}. Pasa a la casilla de salida.', pregunta: CUAL_SALE },
	'mezcla.eligeEmpate': { t: 'El menor de la memoria, {menor}, está repetido. Pasa a la salida el del tramo {nombre}, que va antes.', caso: 'Empate' },
	'mezcla.escribe': { t: '{menor} se escribe en el disco. Es el primero de un tramo nuevo, el {nuevo}.' },
	'mezcla.repone': {
		t: 'En el hueco entra {siguiente}, el que iba detrás de {menor} en el tramo {nombre}. Desde aquí, elegir, escribir y reponer irán en un solo paso.',
		porque: 'Tiene que venir del mismo tramo. Así en la memoria está siempre el menor que le queda a cada uno, y el siguiente en salir será uno de ellos.'
	},
	'mezcla.noRepone': { t: 'El tramo {nombre} se ha acabado. No hay nadie que ocupe el hueco, así que la casilla se queda vacía.', caso: 'Tramo agotado' },
	'mezcla.sigue': { t: 'De {enMemoria}, el menor es {menor}: se escribe. En su hueco entra {siguiente}, el siguiente del tramo {nombre}.', pregunta: CUAL_SALE },
	'mezcla.empate': {
		t: 'De {enMemoria}, el menor está repetido. Sale {menor} del tramo {nombre}, que va antes, y en su hueco entra {siguiente}.', caso: 'Empate',
		porque: 'Valen lo mismo, así que las dos formas quedan ordenadas. Eligiendo siempre el tramo que va antes, los iguales no se adelantan unos a otros.'
	},
	'mezcla.empateAgota': { t: 'De {enMemoria}, el menor está repetido. Sale {menor} del tramo {nombre}, que va antes. Era su último valor: su casilla se queda vacía.', caso: 'Empate' },
	'mezcla.agota': { t: 'De {enMemoria}, el menor es {menor}: se escribe. El tramo {nombre} se ha acabado y su casilla se queda vacía.', caso: 'Tramo agotado', pregunta: CUAL_SALE },
	'mezcla.resto': {
		t: 'De los que se mezclaban, solo queda el tramo {nombre}. Lo que le falta por escribir, {resto}, va al disco tal cual.', caso: 'Queda uno',
		porque: 'Ya está en orden y no hay nadie más con quien compararlo. Aun así, hay que leerlo y escribirlo.'
	},
	'mezcla.fin': { t: 'El tramo {nombre} está completo: {cuantos} valores en orden.' },
	'mezcla.sola': {
		t: 'El tramo {nombre} se queda sin nadie con quien mezclarse. Pasa a la vuelta siguiente tal como está.', caso: 'Sin pareja',
		porque: 'Ya está ordenado, así que no hace falta leerlo ni escribirlo otra vez. Aquí lo dibujamos abajo con los demás, pero en el disco no se mueve de donde estaba.'
	},

	// ---- El final -------------------------------------------------------------------

	'fin': {
		t: 'Queda un solo tramo: el archivo entero está ordenado. En total, contando la creación de los tramos: {lecturas} lecturas, {escrituras} escrituras y {vueltas} {vueltas|vuelta|vueltas} de mezcla.',
		porque: 'Crear los tramos cuesta leer y escribir el archivo una vez, y cada vuelta de mezcla cuesta, como mucho, otra. Con más memoria salen menos tramos, se mezclan más a la vez y hacen falta menos vueltas.'
	},
	'fin.unTramo': {
		t: 'Ha salido un solo tramo, así que el archivo entero ya está ordenado. No hay nada que mezclar. Lecturas: {lecturas}. Escrituras: {escrituras}.', caso: 'Un solo tramo'
	}
};
