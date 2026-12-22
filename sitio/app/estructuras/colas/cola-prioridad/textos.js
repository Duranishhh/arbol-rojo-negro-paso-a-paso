const HUECO = {
	t: '{valor} tiene un {suya}. A su izquierda está {vecino}, con un {otra}. ¿Qué toca?',
	opciones: ['{vecino} se corre a la derecha', '{valor} entra en el hueco']
};

export default {
	// ---- Comunes ----
	'vacia': { t: 'No espera nadie: no hay a quién sacar ni a quién mirar.' },
	'llena': { t: 'Las {capacidad} casillas están ocupadas: {valor}, con un {suya}, se queda fuera.' },
	'insertar.primero': {
		t: 'Llega {valor} con prioridad {suya}. No espera nadie más, así que ocupa la primera casilla.',
		porque: 'El número dice cuánta prisa tiene. Aquí, cuanto menor, más urgente. En otros sitios se cuenta al revés: da igual, siempre que todos usen el mismo acuerdo.'
	},
	'sacar.unico': { t: 'Solo esperaba {valor}, con un {suya}: sale sin compararse con nadie. Ya no espera nadie.' },
	'ver.unico': { t: 'Solo espera {valor}: no hay con quién comparar.' },

	// ---- Sin orden ----
	'sinOrden.insertar.llega': { t: 'Llega {valor} con prioridad {suya}. Cuanto menor es el número, más urgente.' },
	'sinOrden.insertar.entra': {
		t: '{valor} se guarda en la primera casilla libre, la {posicion}. Su prioridad no se mira: aquí nadie se ordena al entrar.',
		porque: 'Entrar cuesta lo mismo con dos personas que con un millón. Pero el trabajo no desaparece: se deja para cuando haya que sacar a alguien.',
		pregunta: { t: '{valor} trae un {suya}. ¿Dónde se guarda?', opciones: ['En la primera casilla libre', 'Delante de quienes sean menos urgentes'] }
	},
	'sinOrden.buscar.inicio': {
		t: 'Nadie está colocado por prioridad, así que hay que mirar a todos. De momento va ganando {valor}, con un {suya}.',
		pregunta: { t: 'Hay que encontrar a la persona más urgente. ¿A cuántas hay que mirar?', opciones: ['Solo a la primera', 'A todas'] }
	},
	'sinOrden.buscar.gana': { t: '{otro} tiene un {otra}, más urgente que el {suya} de {mejor}. Ahora va ganando {otro}.' },
	'sinOrden.buscar.sigue': { t: '{otro} tiene un {otra}, menos urgente que el {suya} de {mejor}. Sigue ganando {mejor}.' },
	'sinOrden.buscar.empate': {
		t: '{otro} también tiene un {otra}, pero {mejor} llegó antes. Sigue ganando {mejor}.', caso: 'Empate',
		porque: 'El número no basta para decidir, y entonces manda el orden de llegada, como en una cola normal. Aquí es fácil saberlo: quien llegó antes está más a la izquierda.',
		pregunta: { t: '{otro} tiene un {otra}, igual que {mejor}. ¿Quién va ganando?', opciones: ['{mejor}', '{otro}'] }
	},
	'sinOrden.sacar.sale': {
		t: 'Ya no queda nadie por mirar: sale {valor}, con un {suya}. Comparaciones hechas: {comparaciones}.',
		porque: 'Son tantas como personas, menos una. Si esperase un millón, harían falta casi un millón de comparaciones cada vez que sale alguien.'
	},
	'sinOrden.sacar.corren': {
		t: 'Para no dejar un hueco en medio, avanza una casilla cada persona que estaba detrás de {valor}.',
		porque: 'Sería más rápido tapar el hueco con la última persona. Pero entonces se perdería el orden de llegada, que es lo que resuelve los empates.'
	},
	'sinOrden.sacar.final': { t: 'Ya no queda nadie por mirar: sale {valor}, con un {suya}. Estaba al final, así que nadie se mueve. Comparaciones hechas: {comparaciones}.' },
	'sinOrden.ver': { t: 'Quien tiene más prisa es {valor}, con un {suya}. No sale de la cola, pero para saberlo ha habido que mirar a todos.' },
	'sinOrden.todos.sale': { t: 'Se compara a las {cuantas} personas que esperaban y sale {valor}, con un {suya}.' },
	'sinOrden.todos.ultimo': { t: 'Solo quedaba {valor}: sale sin compararse con nadie.' },
	'sinOrden.todos.fin': {
		t: 'Han salido por prioridad y, en los empates, por orden de llegada. Comparaciones en total: {comparaciones}.',
		porque: 'Buscar una y otra vez al más urgente de los que quedan es lo que hace la ordenación por selección. Sacarlos a todos es una forma de ordenar.'
	},

	// ---- Ordenada ----
	'ordenada.insertar.llega': {
		t: 'Llega {valor} con prioridad {suya}. La fila va de menos a más urgente, y hay que buscarle su sitio. Se empieza por la derecha, por {vecino}.',
		porque: 'La fila está al revés de lo que parece natural: quien saldrá antes está a la derecha. Así, al salir se vacía la última casilla ocupada y nadie tiene que moverse.'
	},
	'ordenada.insertar.corre': { t: '{vecino} tiene un {otra}, más urgente que el {suya} de {valor}. Saldrá antes, así que se corre a la derecha.', pregunta: HUECO },
	'ordenada.insertar.empate': {
		t: '{vecino} también tiene un {otra}, pero llegó antes y saldrá antes. Se corre a la derecha.', caso: 'Empate', pregunta: HUECO,
		porque: 'Quien llega se pone siempre detrás de sus iguales. Si {valor} se quedara a la derecha de {vecino}, se estaría colando.'
	},
	'ordenada.insertar.para': {
		t: '{vecino} tiene un {otra}, menos urgente que el {suya} de {valor}. Se queda donde está: el hueco es el sitio de {valor}.', pregunta: HUECO,
		porque: 'Más a la izquierda, todos pueden esperar tanto como {vecino} o más. No hace falta mirarlos.'
	},
	'ordenada.insertar.tope': { t: 'A la izquierda ya no queda nadie: de quienes esperan ahora, {valor} saldrá en último lugar.' },
	'ordenada.insertar.entra': { t: '{valor} ocupa el hueco, en la casilla {posicion}. La fila sigue en orden.' },
	'ordenada.sacar': {
		t: 'Sale {valor}, de la última casilla ocupada. No se compara ni se mueve a nadie. La próxima vez saldrá {siguiente}.',
		porque: 'El trabajo ya se hizo al entrar, cuando se buscó sitio a cada persona. Ahora solo hay que recoger.',
		pregunta: { t: 'La fila está en orden. ¿A cuántas personas hay que mirar para saber quién sale?', opciones: ['Solo a una', 'A todas'] }
	},
	'ordenada.ver': { t: '{valor} está en la última casilla ocupada: es quien tiene más prisa. No hace falta mirar a nadie más.' },
	'ordenada.todos': {
		t: 'Salen de derecha a izquierda, sin comparar ni mover a nadie: ya estaban en orden.',
		porque: 'Meterlos uno a uno en su sitio es lo que hace la ordenación por inserción. El trabajo se pagó entonces; ahora sale gratis.'
	},

	// ---- Una cola por nivel ----
	'niveles.insertar.llega': { t: 'Llega {valor} con prioridad {suya}. Hay una cola para cada prioridad, y el número dice cuál es la suya.' },
	'niveles.insertar.entra': {
		t: '{valor} se pone al final de la cola {suya}, detrás de {ultimo}. No se ha comparado con nadie.',
		porque: 'Dentro de una cola todos tienen la misma prioridad. Solo cuenta quién llegó antes, así que funciona como una cola normal.',
		pregunta: { t: '{valor} va a la cola {suya}. ¿En qué lugar se pone?', opciones: ['Al frente', 'Al final'] }
	},
	'niveles.insertar.vacia': { t: 'En la cola {suya} no había nadie: {valor} queda al frente.' },
	'niveles.insertar.sinCola': {
		t: '{valor} trae prioridad {suya}, pero aquí solo hay colas de la 1 a la {niveles}. Se queda fuera.', caso: 'No hay cola',
		porque: 'Este reparto necesita saber de antemano qué prioridades puede haber, y que sean pocas: hace falta una cola para cada una.'
	},
	'niveles.insertar.tope': { t: 'El dibujo admite {maximo} personas: {valor} se queda fuera. En la memoria cabrían más.' },
	'niveles.buscar.vacia': { t: 'En la cola {cola} no hay nadie: se pasa a la siguiente.' },
	'niveles.sacar': {
		t: 'La primera cola con gente era la {cola}. Sale {valor}, que estaba al frente.',
		porque: 'Quien está en una cola de más abajo sigue esperando, aunque haya llegado antes. Si no deja de llegar gente urgente, puede quedarse esperando para siempre.',
		pregunta: { t: 'Las colas se miran en orden, desde la 1. ¿Quién saldrá?' }
	},
	'niveles.ver': { t: 'La primera cola con gente es la {cola}, y al frente está {valor}: es quien saldría ahora.' },
	'niveles.todos.cola': { t: 'Se vacía la cola {cola}, empezando por el frente: {valores}.' },
	'niveles.todos.fin': {
		t: 'Para sacar por prioridad no ha hecho falta comparar a nadie: bastaba con ir de cola en cola.',
		porque: 'Repartir en montones por su número y recogerlos en orden es la idea de la ordenación por cubetas.'
	}
};
