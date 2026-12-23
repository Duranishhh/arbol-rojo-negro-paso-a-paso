const QUE_RESPONDE = { t: 'Toca mirar el bit «ocupada» de la casilla natural, la {q}. Según lo que valga, ¿qué se sabe de {clave}?', opciones: ['Que seguro que no está', 'Que puede estar: hay que buscar su resto', 'Que seguro que está'] };
const QUE_SE_SABE = { t: 'Buscamos el resto {r} y en la casilla {p} hay un {otro}. Los restos de un tramo van de menor a mayor. ¿Qué hace el filtro?', opciones: ['Sigue mirando hacia la derecha', 'Responde «puede que sí»', 'Responde «seguro que no»'] };
const DONDE_VA = { t: 'El resto nuevo es {r} y en la casilla {p} hay un {otro}. El tramo va de menor a mayor. ¿Qué toca?', opciones: ['Seguir hacia la derecha', 'No guardar nada', 'Ponerlo ahí, delante del {otro}'] };

export default {
	'vaciar': { t: 'La tabla queda sin restos y con todos los bits a 0. La lista de claves añadidas también queda vacía.' },
	'lleno': {
		t: 'Ya hay {maximo} claves añadidas, el máximo en este ejemplo de {total} casillas. Vacía el filtro para seguir probando.', caso: 'Límite de claves',
		porque: 'La tabla nunca debe llenarse del todo: cuanto más llena está, más largos son los racimos. Un filtro de verdad se pasa entonces a una tabla mayor. No necesita las claves: con cada resto y sus bits recupera la huella.'
	},

	// ---- Partir la huella ----
	'huella': {
		t: 'De cada clave se usa solo su huella: sus dos últimas cifras. La de {clave} es {huella}.',
		porque: 'Así se puede seguir a ojo. Un filtro de verdad saca la huella con una función hash, que reparte mejor. En los dos casos, claves distintas pueden tener la misma.'
	},
	'partir': {
		t: 'La huella {huella} se parte en dos. El cociente, {q}, dice cuál es su casilla natural. El resto, {r}, es lo que se guarda en la tabla.',
		porque: 'Son el cociente y el resto de dividir {huella} entre 10. Si el resto está en su casilla natural, no hace falta escribir el cociente: lo dice la propia casilla. En un ordenador se parte igual, pero con bits.'
	},

	// ---- Encontrar un tramo ----
	'racimo.natural': { t: 'El bit «desplazada» de la casilla {q} está a 0: su resto está en su sitio. El tramo del {q} empieza aquí mismo.' },
	'racimo.inicio': {
		t: 'El resto de la casilla {q} está desplazado: es de otro tramo. Vamos a la izquierda hasta el primero sin desplazar, en la {inicio}. Ahí empieza el racimo.',
		porque: 'Un racimo son restos seguidos que se han ido empujando. El primero es el único que está en su casilla natural, y por eso se empieza a contar desde él. A la izquierda de la casilla 0 está la 9, como en un círculo.'
	},
	'racimo.contar': {
		t: 'Cada «ocupada» a 1 avisa de un tramo. De la casilla {inicio} a la {q} hay {n}, así que el del {q} es el {n}.º del racimo.',
		porque: 'Los tramos van siempre en el mismo orden que sus casillas naturales. Por eso basta con contar avisos.'
	},
	'racimo.llegar': {
		t: 'Saltamos {delante|el tramo|los tramos} de delante: un tramo acaba donde «continúa» vuelve a estar a 0. El del {q} empieza en la casilla {p}.'
	},
	'racimo.detras': {
		t: 'Saltamos {delante|el tramo|los tramos} de delante: un tramo acaba donde «continúa» vuelve a estar a 0. El del {q} empezará justo detrás, en la casilla {p}.', caso: 'Tramo nuevo',
		pregunta: { t: 'El tramo del {q} todavía no existe y será el {n}.º del racimo, que empieza en la casilla {inicio}. ¿Dónde tiene que empezar?' }
	},

	// ---- Consultar ----
	'consultar.vacia': {
		t: 'La casilla {q} tiene «ocupada» a 0: ninguna huella añadida tiene cociente {q}. Seguro que {clave} no está.', caso: 'Seguro que no',
		pregunta: QUE_RESPONDE
	},
	'consultar.ajena': {
		t: 'La casilla {q} tiene un {otro}, pero su «ocupada» está a 0: ese resto viene de otra casilla. Seguro que {clave} no está.', caso: 'Seguro que no',
		porque: '«Ocupada» no dice si hay algo dentro. Dice si existe algún resto cuya casilla natural sea esta, esté donde esté.',
		pregunta: QUE_RESPONDE
	},
	'consultar.hay': {
		t: 'La casilla {q} tiene «ocupada» a 1: hay algún resto con cociente {q}. Los que comparten cociente van seguidos y forman un tramo. Hay que encontrar el del {q}.',
		porque: '«Ocupada» no asegura que el tramo empiece en la casilla {q}: otros restos pueden haberlo empujado hacia la derecha.',
		pregunta: QUE_RESPONDE
	},
	'mirar.menor': { t: 'En la casilla {p} hay un {otro}, menor que {r}. El tramo va de menor a mayor, así que {r} puede venir después.', pregunta: QUE_SE_SABE },
	'mirar.igual': {
		t: 'En la casilla {p} está el mismo resto, {r}. Mismo cociente y mismo resto: la huella está. El filtro responde «puede que sí».', caso: 'Puede que sí',
		pregunta: QUE_SE_SABE
	},
	'mirar.mayor': {
		t: 'En la casilla {p} hay un {otro}, que ya es mayor que {r}. En lo que quede de tramo no puede salir un {r}: seguro que {clave} no está.', caso: 'Seguro que no',
		pregunta: QUE_SE_SABE
	},
	'mirar.fin': { t: 'La casilla {p} tiene «continúa» a 0: el tramo del {q} se ha acabado sin que salga {r}. Seguro que {clave} no está.', caso: 'Seguro que no' },
	'consultar.acierto': { t: 'Esta vez es verdad: {clave} se añadió. Lo sabemos por la lista de abajo; el filtro no tiene forma de comprobarlo.', caso: 'Puede que sí' },
	'consultar.falso': {
		t: 'Pero {clave} no está en la lista: es un falso positivo. La huella {huella} la dejó {otra}, y para el filtro las dos son iguales.', caso: 'Falso positivo',
		porque: 'Es el precio de ocupar tan poco. Con huellas más largas pasa menos. Por eso un «puede que sí» se comprueba después en el sitio de verdad, y un «no» ahorra ese viaje.'
	},

	// ---- Añadir ----
	'marcar': {
		t: 'La casilla {q} pone su bit «ocupada» a 1. Así avisa de que hay un resto que le corresponde, aunque acabe en otra casilla.',
		porque: 'Este bit es de la casilla, no de lo que tenga dentro. Los otros dos hablan del resto guardado y se van con él si se mueve.'
	},
	'marcada': {
		t: 'La casilla {q} ya tiene «ocupada» a 1: hay algún resto con cociente {q}. Los que comparten cociente van seguidos y forman un tramo. Ahí tiene que entrar el {r}.',
		porque: 'Cada casilla lleva tres bits, que son marcas de 0 o 1. «Ocupada» habla de la casilla. «Continúa» y «desplazada» hablan del resto guardado: si sigue al de su izquierda en el mismo tramo y si está fuera de su casilla natural.'
	},
	'sitio.menor': { t: 'En la casilla {p} hay un {otro}, menor que {r}. El tramo va de menor a mayor, así que el {r} irá más a la derecha.', pregunta: DONDE_VA },
	'sitio.igual': { t: 'En la casilla {p} ya hay un {r}. Mismo cociente y mismo resto: esta huella ya está guardada.', caso: 'Huella repetida', pregunta: DONDE_VA },
	'sitio.mayor': {
		t: 'En la casilla {p} hay un {otro}, mayor que {r}. Para que el tramo siga en orden, el {r} va justo ahí, delante del {otro}.',
		porque: 'Con el tramo en orden, una consulta puede parar en cuanto ve un resto mayor.',
		pregunta: DONDE_VA
	},
	'sitio.fin': { t: 'La casilla {p} tiene «continúa» a 0: el tramo del {q} acaba justo antes, sin ningún resto mayor que {r}. El {r} va al final, en la casilla {p}.' },
	'correr.antes': { t: 'Hay que hacer sitio en la casilla {p}. La primera vacía hacia la derecha es la {libre}: {n|tiene|tienen} que correrse {n} {n|resto|restos}.' },
	'correr': {
		t: '{n|El resto pasa|Los restos pasan} a la casilla de la derecha con su bit «continúa». {n|Queda|Quedan} fuera de su casilla natural: «desplazada» a 1.',
		porque: '«Ocupada» no se mueve, porque habla de la casilla. Si viajara con el resto, se perdería la pista de los tramos.'
	},
	'correr.vuelta': {
		t: '{n|El resto pasa|Los restos pasan} a la casilla siguiente, con «desplazada» a 1. Tras la 9 viene la 0, como si la tabla fuera un círculo.', caso: 'Da la vuelta'
	},
	'colocar.natural': { t: 'El {r} entra en su casilla natural, la {q}. Es el primero de su tramo y está en su sitio: «continúa» y «desplazada» se quedan a 0.' },
	'colocar.abre': { t: 'El {r} entra en la casilla {p} y abre el tramo del {q}: «continúa» a 0. Como no está en su casilla natural, «desplazada» a 1.' },
	'colocar.sigue': { t: 'El {r} entra en la casilla {p}. Sigue al resto de su izquierda en el mismo tramo: «continúa» a 1. Y no está en su casilla natural: «desplazada» a 1.' },
	'destronado': { t: 'El {otro} era el primero del tramo y ahora va detrás del {r}. Su «continúa» pasa a 1.' },
	'anadir.fin': {
		t: 'La clave {clave} queda añadida. De ella, el filtro solo guarda el resto, {r}. El cociente, {q}, se puede deducir con los bits.',
		porque: 'Se busca de qué tramo es el resto y qué casilla avisa de ese tramo. Esa casilla es el cociente.'
	},
	'anadir.repetida': { t: 'La clave {clave} ya se había añadido. No hay nada que cambiar.', caso: 'Repetida' },
	'anadir.mismaHuella': {
		t: 'No se guarda nada más: para el filtro, {clave} y {otra} son iguales, porque las dos tienen la huella {huella}.', caso: 'Misma huella',
		porque: 'Un resto repetido no daría más información: el filtro ya responde «puede que sí» a las dos.'
	}
};
