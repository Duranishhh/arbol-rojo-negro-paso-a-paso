const LO_ESCRITO = {
	t: 'Después del cursor {detras|queda|quedan} {detras} {detras|letra|letras}. ¿Qué hay que hacer para escribir aquí?',
	opciones: ['Correr una casilla todo lo que viene después', 'Solo llenar una casilla del hueco']
};
const AL_BORRAR = { t: '¿Qué pasa con la casilla de la letra que se borra?', opciones: ['Las letras siguientes se corren para taparla', 'Se la queda el hueco'] };
const AL_CRUZAR = { t: 'El hueco tiene que llegar hasta el cursor, y las letras cruzan de una en una. ¿En qué casilla cae la primera letra que cruza?', opciones: ['En la primera del hueco', 'En la última del hueco'] };
const EN_QUE_CASILLA = { t: '¿En qué casilla del arreglo está la letra de la posición {posicion}?', opciones: ['En la {posicion}', 'En la {saltada}'] };

const AL_ENLAZAR = {
	t: 'Lo nuevo tiene que leerse donde está el cursor. ¿Qué le pasa a la pieza {pieza}?',
	opciones: ['Se parte en dos', 'Se alarga', 'Se queda igual y le sigue una pieza nueva']
};
const AL_RECORTAR = {
	t: 'De la pieza {pieza} hay que borrar {trozo}, lo que queda justo antes del cursor. ¿Cómo queda?',
	opciones: ['Desaparece entera', 'Se acorta por el final', 'Se acorta por el principio', 'Se parte en dos']
};
const ESTA_AQUI = { t: 'Letras que quedan por saltar: {quedan}. La pieza {pieza} tiene {largo}. ¿Está en ella la que buscamos?', opciones: ['Sí, está en esta', 'No, hay que seguir'] };

const deHueco = {
	// ---- Escribir -----------------------------------------------------------------------
	'hueco.escribir.medio': {
		t: 'Escribimos {letra} en la primera casilla del hueco, la {casilla}. Lo que hay después del cursor no se mueve.',
		caso: 'En mitad del texto',
		porque: 'En un arreglo sin hueco habría que correr una casilla a todas las letras siguientes, y otra vez con cada tecla.',
		pregunta: LO_ESCRITO
	},
	'hueco.escribir.final': { t: 'Escribimos {letra} en la primera casilla del hueco, la {casilla}. Después del cursor no hay nada.', caso: 'Al final del texto' },
	'hueco.escribir.resto': { t: 'Con {texto} pasa lo mismo: cada letra ocupa la siguiente casilla del hueco. Casillas libres que quedan: {libres}.' },
	'hueco.escribir.sigue': { t: 'Vuelve a haber hueco, así que {texto} se escribe sin mover nada. Casillas libres que quedan: {libres}.' },
	'hueco.escribir.tope': { t: '{texto} no cabe: este dibujo llega hasta {maximo} letras. Un editor de verdad pediría otro arreglo mayor.' },

	// ---- El hueco se acaba -----------------------------------------------------------------
	'hueco.crecer.lleno': { t: 'Falta por escribir {texto} y el hueco se ha quedado sin casillas. Hace falta un arreglo mayor.', caso: 'Hueco agotado' },
	'hueco.crecer.reserva': {
		t: 'Pedimos un arreglo de {capacidad} casillas. El de ahora tiene {antes} y no se puede alargar.',
		porque: 'Se pide bastante más de lo justo. Así pasará un buen rato hasta la próxima mudanza, como en el arreglo dinámico.'
	},
	'hueco.crecer.antes': { t: 'Lo de antes del cursor, {texto}, se copia al principio, en las mismas casillas que tenía.' },
	'hueco.crecer.despues': {
		t: 'Lo de después, {texto}, se copia al final del todo, a partir de la casilla {casilla}.',
		porque: 'Si se copiara a continuación, las casillas libres quedarían al final y para escribir habría que mover letras otra vez.',
		pregunta: { t: 'Falta copiar lo que hay después del cursor. ¿Dónde se pone?', opciones: ['A continuación de lo ya copiado', 'Pegado al final del arreglo nuevo'] }
	},
	'hueco.crecer.cambia': { t: 'El arreglo nuevo sustituye al viejo, que ya no hace falta. En el cursor hay otra vez hueco, con {libres} casillas.' },

	// ---- Mover ---------------------------------------------------------------------------------
	'hueco.mover.igual': { t: 'El cursor ya estaba en la posición {hasta}. No hay nada que hacer.' },
	'hueco.mover.cursor': {
		t: 'El cursor pasa de la posición {desde} a la {hasta}, y el hueco tiene que ir con él. Letras que hay por medio y tendrán que cruzar: {cuantas}.',
		porque: 'Los editores suelen esperar a que se escriba algo: si solo se pasea el cursor, no hace falta mover el hueco. Aquí lo llevamos ya, para verlo.',
		pregunta: { t: 'El cursor va de la posición {desde} a la {hasta}. El hueco lo acompaña siempre. ¿Cuántas letras habrá que cambiar de casilla?' }
	},
	'hueco.mover.alFinal': {
		t: 'La letra pegada al hueco, {letra}, cruza a la otra punta: la casilla {casilla}, la última libre. El hueco queda una casilla más a la izquierda.',
		pregunta: AL_CRUZAR
	},
	'hueco.mover.alPrincipio': {
		t: 'La letra pegada al hueco, {letra}, cruza a la otra punta: la casilla {casilla}, la primera libre. El hueco queda una casilla más a la derecha.',
		pregunta: AL_CRUZAR
	},
	'hueco.mover.resto': { t: 'Cruza también {texto}, letra a letra, hasta que el hueco alcanza al cursor. Letras que han cruzado en total: {cuantas}.' },
	'hueco.mover.agotado': { t: 'El cursor pasa de la posición {desde} a la {hasta}. El hueco está agotado: sin casillas libres ninguna letra tiene que cruzar. Al escribir sí hará falta un arreglo mayor.' },

	// ---- Borrar ----------------------------------------------------------------------------------
	'hueco.borrar.atras': {
		t: 'Borramos {letra}, la de antes del cursor. Su casilla, la {casilla}, pasa a ser del hueco y ninguna letra se mueve.',
		porque: 'Ni siquiera hace falta limpiarla. La letra sigue en su casilla, aunque ya no se lea, hasta que otra la pise. Activa «Ver los restos del hueco» para comprobarlo.',
		pregunta: AL_BORRAR
	},
	'hueco.suprimir.delante': {
		t: 'Borramos {letra}, la de después del cursor. Su casilla, la {casilla}, pasa a ser del hueco, que crece por la derecha.',
		porque: 'Es lo mismo que borrar hacia atrás, visto desde el otro lado: el hueco puede crecer por cualquiera de sus dos puntas.',
		pregunta: AL_BORRAR
	},
	'hueco.borrar.nada': { t: 'El cursor está al principio del texto: antes no hay ninguna letra que borrar.' },
	'hueco.suprimir.nada': { t: 'El cursor está al final del texto: después no hay ninguna letra que borrar.' },

	// ---- Leer --------------------------------------------------------------------------------------
	'hueco.leer.antes': {
		t: 'La posición {posicion} queda antes del hueco, así que coincide con su casilla. En la {posicion} está {letra}.', caso: 'Antes del hueco',
		pregunta: EN_QUE_CASILLA
	},
	'hueco.leer.despues': {
		t: 'La posición {posicion} queda después del hueco, y hay que saltarse sus casillas: {posicion} + {libres} = {saltada}. Ahí está {letra}.', caso: 'Después del hueco',
		porque: 'La posición cuenta solo las letras del texto; la casilla cuenta también las libres. Confundirlas es el error más típico.',
		pregunta: EN_QUE_CASILLA
	},
	'hueco.leer.agotado': { t: 'El hueco está agotado: no hay casillas libres que saltarse. La posición {posicion} coincide con su casilla y ahí está {letra}.', caso: 'Sin hueco' },
	'hueco.leer.fuera': { t: 'El texto no llega hasta la posición {posicion}: ahí no hay ninguna letra.' },
	'hueco.vaciar': { t: 'Empezamos con un documento en blanco. Las {capacidad} casillas son hueco.' }
};

const dePiezas = {
	'piezas.abrir': {
		t: 'Abrimos {texto}. Sus letras quedan en el búfer original y basta una pieza para leerlas todas, de la primera casilla a la última.',
		porque: 'Un búfer es un sitio donde se dejan letras seguidas. El original no se va a tocar nunca más, por mucho que cambie el texto.'
	},
	'piezas.abrir.vacio': { t: 'Abrimos un documento en blanco. No hay letras en ningún búfer ni piezas en la tabla.' },
	'piezas.tope': { t: 'En este dibujo caben {maximo} piezas. Un editor de verdad seguiría, aunque cuantas más hay, más cuesta encontrar una posición.' },

	// ---- Escribir ---------------------------------------------------------------------------
	'piezas.escribir.guarda': {
		t: 'Lo nuevo, {texto}, se apunta al final del búfer de añadidos, desde la casilla {inicio}. El texto aún no cambia: ninguna pieza lo usa.',
		porque: 'Se apunta ahí se escriba donde se escriba. Así nunca hay que hacer sitio en medio ni mover una sola letra.'
	},
	'piezas.escribir.parte': {
		t: 'El cursor cae en mitad de {pieza}. La partimos en dos, {primera} y {segunda}: dos filas de la tabla, con las mismas letras de antes.',
		caso: 'En mitad de una pieza',
		pregunta: AL_ENLAZAR
	},
	'piezas.escribir.enMedio': {
		t: 'Entre los dos trozos va una pieza nueva, {nueva}, que señala lo que acabamos de apuntar. Ahora sí se lee.',
		caso: 'En mitad de una pieza',
		porque: 'De una pieza hemos pasado a tres. En los búferes no se ha movido nada: solo ha cambiado la tabla.'
	},
	'piezas.escribir.alarga': {
		t: 'La pieza de antes del cursor, {pieza}, termina justo donde empieza lo nuevo. Basta con alargarla: ahora son {largo} letras.',
		caso: 'Se sigue escribiendo',
		porque: 'Es lo normal al teclear seguido. Sin este atajo habría una pieza por cada tecla y la tabla crecería sin parar.',
		pregunta: AL_ENLAZAR
	},
	'piezas.escribir.entre': {
		t: 'El cursor está justo donde acaba {pieza}: no hay nada que partir. La pieza nueva, {nueva}, entra como la número {lugar}.',
		caso: 'En el borde de una pieza',
		porque: 'Una pieza solo se puede alargar si sus letras y las nuevas están seguidas en el búfer de añadidos. Aquí no lo están.',
		pregunta: AL_ENLAZAR
	},
	'piezas.escribir.primera': { t: 'El cursor está al principio del todo. La pieza nueva, {nueva}, se pone la primera de la tabla.', caso: 'Al principio' },
	'piezas.escribir.lleno': {
		t: '{texto} no cabe: el búfer de añadidos llega aquí hasta {maximo} letras. Abre otro documento para empezar de cero.',
		porque: 'Ese búfer solo crece. Borrar y deshacer cambian la tabla, pero no le quitan letras.'
	},

	// ---- Borrar -------------------------------------------------------------------------------
	'piezas.borrar.nada': { t: 'El cursor está al principio del texto: antes no hay ninguna letra que borrar.' },
	'piezas.borrar.marca': {
		t: 'Vamos a borrar {texto}. Las letras no se quitan de los búferes: hay que retocar las piezas para que nadie las lea.',
		porque: 'Los búferes pueden ser enormes y borrar en medio obligaría a mover letras. La tabla, en cambio, es pequeña.'
	},
	'piezas.borrar.entera': { t: 'Toda la pieza {pieza} cae dentro de lo borrado: su fila sale de la tabla.', caso: 'Desaparece', pregunta: AL_RECORTAR },
	'piezas.borrar.final': {
		t: 'A {pieza} le sobra {trozo}, que está al final. Empieza en la misma casilla, pero ahora lee menos: solo {queda}.', caso: 'Se acorta por el final', pregunta: AL_RECORTAR
	},
	'piezas.borrar.principio': {
		t: 'A {pieza} le sobra {trozo}, que está al principio. Ahora empieza más adelante, en la casilla {inicio}, y solo lee {queda}.', caso: 'Se acorta por el principio', pregunta: AL_RECORTAR
	},
	'piezas.borrar.medio': {
		t: 'A {pieza} le sobra {trozo}, que está en medio. Hay que partirla y dejar lo de cada lado: {primera} y {segunda}.', caso: 'Se parte en dos',
		porque: 'Una pieza solo puede señalar letras seguidas. Por eso, borrando una sola letra, la tabla puede acabar con más piezas que antes.', pregunta: AL_RECORTAR
	},

	// ---- Deshacer --------------------------------------------------------------------------------
	'piezas.deshacer': {
		t: 'Volvemos a poner la tabla que había antes del último cambio. No hay que recuperar letras: siguen todas en los búferes.',
		porque: 'Por eso deshacer es tan barato: se guarda la tabla, que es pequeña, y no una copia del texto.',
		pregunta: { t: '¿Qué hace falta para volver al texto de antes?', opciones: ['Quitar o reponer letras en los búferes', 'Una copia completa del texto anterior', 'Solo la tabla de piezas anterior'] }
	},
	'piezas.deshacer.nada': { t: 'No hay ninguna tabla anterior guardada: el documento está como se abrió.' },

	// ---- Mover y leer --------------------------------------------------------------------------------
	'piezas.mover': {
		t: 'El cursor pasa de la posición {desde} a la {hasta}. Es solo un número: no se mueve ninguna letra ni cambia ninguna pieza.',
		porque: 'En el búfer de hueco, este mismo viaje cuesta tantas copias como letras se salten.'
	},
	'piezas.mover.igual': { t: 'El cursor ya estaba en la posición {hasta}. No hay nada que hacer.' },
	'piezas.leer.salta': {
		t: 'Letras por saltar para llegar a la posición {posicion}: {quedan}. La pieza {pieza} solo tiene {largo}: la dejamos atrás y quedan {resto}.', caso: 'No está en esta', pregunta: ESTA_AQUI
	},
	'piezas.leer.aqui': {
		t: 'Letras por saltar: {quedan}. La pieza {pieza} tiene {largo}, así que está aquí. En el búfer {bufer} su casilla es {inicio} + {quedan} = {casilla}, y ahí está {letra}.', caso: 'Está en esta', pregunta: ESTA_AQUI,
		porque: 'No se puede ir directo a una posición: hay que sumar piezas desde la primera. Con miles de ellas, los editores las guardan en un árbol para no mirarlas todas.'
	},
	'piezas.leer.fuera': { t: 'El texto no llega hasta la posición {posicion}: ahí no hay ninguna letra.' }
};

export default { ...deHueco, ...dePiezas };
