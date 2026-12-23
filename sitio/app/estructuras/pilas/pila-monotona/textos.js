const queEspera = {
	t: 'En la cima espera {cima} y acaba de llegar {valor}. ¿Qué pasa con {cima}?',
	opciones: ['Ya tiene su siguiente mayor', 'Tiene que seguir esperando']
};

const queHaceElUltimo = {
	t: 'El último de la bicola es {ultimo} y acaba de llegar {valor}. ¿Qué pasa con {ultimo}?',
	opciones: ['Se quita: ya no puede ser el máximo', 'Se queda: aún podría ser el máximo']
};

const queHaceElFrente = {
	t: 'La ventana ha avanzado y en el frente está {frente}, de la posición {pos}. ¿Qué toca?',
	opciones: ['Quitarlo: se ha quedado fuera', 'Dejarlo: sigue dentro']
};

export default {
	// ---- Comunes ----
	'recorrer': { t: 'Empezamos con la fila vacía. {cuantos|Llegará un solo valor:|Los valores llegarán de uno en uno, en este orden:} {valores}.' },
	'vaciar': { t: 'Lo quitamos todo. Podemos empezar una fila nueva.' },
	'vaciar.nada': { t: 'La fila ya estaba vacía: no hay nada que quitar.' },

	// ---- Siguiente mayor ----
	'mayor.otraFila': { t: 'La fila anterior ya estaba resuelta, así que la quitamos. Con {valor} empieza otra.' },
	'mayor.tope': { t: 'En el dibujo solo caben {maximo} valores, así que {valor} no entra. Termina esta fila para poder empezar otra.' },
	'mayor.llega.primero': { t: 'Llega {valor}, a la posición {pos}. En la pila no hay nadie esperando, así que no hay con quién compararlo.' },
	'mayor.llega': {
		t: 'Llega {valor}, a la posición {pos}. Puede ser la respuesta de alguno de los que esperan; empezamos a mirar por la cima.',
		porque: 'Los que esperan están ordenados: el menor, en la cima. Si {valor} no supera a ese, no supera a ninguno.'
	},
	'mayor.anota': {
		t: '{valor} es mayor que {cima} y es el primero que lo supera. Lo anotamos debajo de {cima}, en la posición {pos}.', caso: 'El que llega es mayor',
		porque: 'Si antes hubiera llegado otro mayor que {cima}, {cima} ya no estaría en la pila. Por eso {valor} tiene que ser el primero.',
		pregunta: queEspera
	},
	'mayor.sale': { t: '{sale} ya tiene respuesta y sale de la pila. Ahora la cima es {cima}, y toca compararla también.' },
	'mayor.sale.ultimo': { t: '{sale} ya tiene respuesta y sale de la pila. No queda nadie esperando.' },
	'mayor.sigue': {
		t: '{cima} es mayor que {valor}, así que sigue esperando. No hace falta mirar más abajo: ahí nadie es menor que {cima}.', caso: 'El que llega es menor',
		porque: 'Es la ventaja de tener la pila ordenada. Una sola comparación basta para saber que los demás tampoco han encontrado respuesta.',
		pregunta: queEspera
	},
	'mayor.sigue.solo': {
		t: '{cima} es mayor que {valor}, así que sigue esperando. Debajo no hay nadie más, así que hemos terminado de comparar.', caso: 'El que llega es menor',
		pregunta: queEspera
	},
	'mayor.igual': {
		t: '{cima} y {valor} valen lo mismo. Buscamos uno mayor, no uno igual: el de la cima sigue esperando, y los de debajo también.', caso: 'Empate',
		porque: 'Los dos iguales esperarán juntos en la pila. Cuando llegue uno mayor, será la respuesta de ambos.',
		pregunta: queEspera
	},
	'mayor.igual.solo': {
		t: '{cima} y {valor} valen lo mismo. Buscamos uno mayor, no uno igual: el de la cima sigue esperando.', caso: 'Empate',
		porque: 'Los dos iguales esperarán juntos en la pila. Cuando llegue uno mayor, será la respuesta de ambos.',
		pregunta: queEspera
	},
	'mayor.entra': { t: '{valor} se pone en la cima: ahora también él espera a que llegue uno mayor.' },
	'mayor.entra.sola': { t: '{valor} entra en la pila, que estaba vacía. Ahora es él quien espera a que llegue uno mayor.' },
	'mayor.terminar': {
		t: 'No llega nadie más. {cuantos|El que sigue|Los que siguen} en la pila no {cuantos|tiene|tienen} a nadie mayor detrás: {cuantos|le|les} anotamos una raya.',
		porque: 'El último de la fila siempre acaba así, porque detrás de él no hay nadie.'
	},
	'mayor.terminar.fin': {
		t: 'La pila se vacía y la fila queda resuelta. Valores que han entrado en la pila: {total}. Salidas: {total}.',
		porque: 'Una llegada puede sacar a muchos de golpe, pero cada valor entra una sola vez y sale una sola vez. Con el doble de valores hay el doble de trabajo, no el cuádruple.'
	},
	'mayor.terminar.ya': { t: 'Esta fila ya está terminada: cada valor tiene su respuesta.' },
	'mayor.terminar.nada': { t: 'La fila está vacía: no hay nada que resolver.' },

	// ---- Ventana ----
	'ventana.tope': { t: 'En el dibujo solo caben {maximo} valores, así que {valor} no entra. Vacía la fila para empezar otra.' },
	'ventana.falta': { t: 'Llega {valor}. La ventana abarca {ancho} valores y {faltan|falta|faltan} {faltan} por llegar, así que todavía no anotaremos ningún máximo.' },
	'ventana.completa': { t: 'Llega {valor} y la ventana ya tiene sus {ancho} valores. Al acabar esta llegada anotaremos el primer máximo.' },
	'ventana.avanza': { t: 'Llega {valor} y la ventana avanza: ahora va de la posición {desde} a la {hasta}. Se queda fuera {viejo}, el de la posición {sale}.' },
	'ventana.caduca': {
		t: '{frente} era el del frente, pero su posición, la {pos}, ha quedado fuera de la ventana. Lo quitamos por el frente.', caso: 'Fuera de la ventana',
		porque: 'Para saberlo hace falta su posición, no solo su valor: podría haber otro igual que siga dentro. Y basta con mirar el frente, que es el más antiguo.',
		pregunta: queHaceElFrente
	},
	'ventana.sigueDentro': {
		t: 'El del frente, {frente}, es de la posición {pos}, y sigue dentro. {viejo} ya no era candidato: lo quitó uno mayor que llegó después.',
		porque: 'Con cada llegada solo sale uno de la ventana. Si estaba entre los candidatos, tenía que ser el del frente, el más antiguo.',
		pregunta: queHaceElFrente
	},
	'ventana.descarta': {
		t: '{ultimo} es menor que {valor} y saldrá antes de la ventana: ya nunca será el máximo. Lo quitamos por el final.', caso: 'El que llega es mayor',
		porque: 'Mientras {ultimo} siga en la ventana, {valor} también estará, y es mayor. Guardarlo no serviría de nada.',
		pregunta: queHaceElUltimo
	},
	'ventana.aguanta': {
		t: '{ultimo} es mayor que {valor}, así que se queda. No hace falta mirar más: por delante de él nadie es menor.', caso: 'El que llega es menor',
		porque: 'Los candidatos están ordenados, con el menor al final. Si ese aguanta, aguantan todos.',
		pregunta: queHaceElUltimo
	},
	'ventana.aguanta.solo': {
		t: '{ultimo} es mayor que {valor}, así que se queda. Era el único candidato: no hay más que comparar.', caso: 'El que llega es menor',
		porque: 'Está en la ventana y nadie de los que han llegado después lo supera. Por ahora sigue siendo el máximo.',
		pregunta: queHaceElUltimo
	},
	'ventana.igual': {
		t: '{ultimo} y {valor} valen lo mismo. Solo se quitan los menores, así que se queda y dejamos de mirar.', caso: 'Empate',
		porque: 'También se podría quitar el antiguo, porque su igual durará más. Aquí los guardamos los dos y cada uno saldrá cuando le toque.'
	},
	'ventana.entra': { t: '{valor} entra por el final. Llegará al frente cuando {delante|salga el que|salgan los que} tiene delante, si antes no llega uno mayor.' },
	'ventana.entra.solo': { t: '{valor} entra en la bicola, que estaba vacía. Es el único candidato y queda en el frente.' },
	'ventana.maximo': {
		t: 'El máximo de la ventana, de la posición {desde} a la {hasta}, es el del frente: {frente}. Lo anotamos debajo.',
		porque: 'No se ha comparado toda la ventana. Los candidatos van de mayor a menor, y el primero siempre es el máximo.'
	},
	'ventana.consultar': { t: 'El máximo está siempre en el frente: {frente}. Basta con mirarlo, sin tocar nada.' },
	'ventana.consultar.nada': { t: 'Todavía no ha llegado ningún valor, así que no hay máximo.' }
};
