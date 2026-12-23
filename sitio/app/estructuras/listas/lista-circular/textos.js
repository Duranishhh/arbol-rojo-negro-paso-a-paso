const QUE_FALTA = { t: '{valor} ya está en el anillo, detrás de {a}. ¿Qué falta para que sea el {meta}?', opciones: ['Mover el puntero', 'Nada: ya lo es'] };
const SEGUIR = { t: 'El {sentido} de {antes} es {actual}. ¿Qué toca?', opciones: ['Visitarlo y seguir', 'Parar aquí'] };
const PARAR = { t: 'El {sentido} de {antes} es {inicio}. ¿Qué toca?', opciones: ['Visitarlo y seguir', 'Parar aquí'] };

const UNICO = { t: '{valor} va a ser el único nodo. ¿A quién tiene que señalar?', opciones: ['A nadie', 'A sí mismo'] };
const SIN_NULOS = 'En una lista circular ningún enlace es nulo, ni siquiera cuando hay un solo nodo. El anillo más pequeño es uno que vuelve a sí mismo.';

export default {
	'vacia': { t: 'La lista está vacía: el puntero al {puntero} es nulo y no hay nada que hacer.' },
	'vaciar': { t: 'El puntero al {puntero} pasa a ser nulo. El anillo queda suelto: ya nadie puede llegar a él.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que quitar alguno.' },

	'insertar.nuevo': { t: 'Se reserva un nodo para {valor}. Espera fuera: todavía no señala a nadie.' },
	'insertar.aSiMismo': {
		t: 'No hay nadie más, así que {valor} se señala a sí mismo.', caso: 'Lista vacía',
		porque: SIN_NULOS, pregunta: UNICO
	},
	'insertar.aSiMismoDoble': {
		t: 'No hay nadie más, así que {valor} es su propio siguiente y su propio anterior.', caso: 'Lista vacía',
		porque: SIN_NULOS, pregunta: UNICO
	},
	'insertar.unico': { t: 'El puntero al {puntero} señala a {valor}, que es a la vez el primero y el último.', caso: 'Lista vacía' },
	'insertar.suSiguiente': {
		t: 'El siguiente de {valor} será {b}, el primero. Se llega a él desde el último, {a}.',
		porque: 'Se empieza por el nodo nuevo porque aún no lo señala nadie. Si {a} cambiara antes, se perdería el único enlace que lleva hasta {b}.'
	},
	'insertar.cierra': { t: '{a} deja de señalar a {b} y pasa a señalar a {valor}. El anillo vuelve a estar cerrado.' },
	'insertar.suSiguienteUnico': { t: 'El siguiente de {valor} será {b}, el único que hay: es el primero y también el último.' },
	'insertar.abreLazo': { t: '{a} deja de señalarse a sí mismo y pasa a señalar a {valor}. Ahora el anillo tiene dos nodos.' },
	'insertar.mueve': {
		t: 'Movemos el puntero hasta {valor}, que pasa a ser el {meta}.', pregunta: QUE_FALTA,
		porque: 'Al inicio y al final se entra por el mismo hueco, el que hay entre el último y el primero. Lo único que cambia es dónde se queda el puntero.'
	},
	'insertar.noMueve': {
		t: 'El puntero no se toca. El {puntero} sigue siendo {quien}, así que {valor}, su {lado}, ya es el {meta}.', pregunta: QUE_FALTA,
		porque: 'Al inicio y al final se entra por el mismo hueco, el que hay entre el último y el primero. Lo único que cambia es dónde se queda el puntero.'
	},

	'cuatro.suAnterior': {
		t: 'El anterior de {valor} es {a}.',
		porque: 'Se empieza por los enlaces del nodo nuevo: como nadie lo señala todavía, tocarlos no puede estropear el anillo.'
	},
	'cuatro.suSiguiente': { t: 'El siguiente de {valor} es {b}.' },
	'cuatro.vecinoDerecho': {
		t: 'Ahora cambia {b}: su anterior pasa a ser {valor}.',
		porque: 'Cada pareja de vecinos se señala en los dos sentidos. Mientras solo cambie uno, el anillo se lee bien hacia un lado y mal hacia el otro.'
	},
	'cuatro.vecinoIzquierdo': {
		t: 'Y cambia {a}: su siguiente pasa a ser {valor}. Con este cuarto enlace, el anillo queda cerrado en los dos sentidos.',
		porque: 'En un anillo todo nodo tiene un vecino a cada lado. Por eso son siempre los mismos cuatro enlaces, se entre por donde se entre.'
	},

	'buscar.distinto': { t: 'Comparamos {valor} con {actual}: no es. Seguimos por su enlace siguiente.' },
	'buscar.igual': { t: 'Comparamos {valor} con {actual}: es el que buscamos.' },
	'buscar.si': { t: '{valor} está en la lista. Comparaciones hechas: {pasos}.' },
	'buscar.vuelta': {
		t: 'El siguiente es otra vez {primero}, por donde empezamos: {valor} no está.',
		porque: 'Aquí nunca aparece un nulo que avise del final. Hay que recordar por quién se empezó y parar al volver a verlo.'
	},

	'eliminar.dosPunteros': {
		t: 'Para quitar un nodo hay que cambiar el enlace de su anterior. Por eso buscamos con dos punteros, uno detrás del otro.',
		porque: 'El anterior del primero, {primero}, es el último, {ultimo}. En un anillo todos tienen un anterior, así que no hace falta tratar al primero aparte.'
	},
	'eliminar.inicioDirecto': {
		t: 'Vamos a quitar {primero}. Quien lo señala es el último, {ultimo}, y a ese ya lo tenemos.',
		porque: 'Para quitar un nodo hace falta su anterior. El puntero al último lleva justo a él, sin recorrer nada.'
	},
	'eliminar.faltaPenultimo': {
		t: 'El puntero lleva directo a {ultimo}, pero no dice quién lo señala. Hay que buscarlo dando la vuelta.',
		porque: 'Cada nodo sabe quién va después, no quién va antes. Esto es lo que resuelve la variante doble.',
		pregunta: { t: 'Queremos quitar {ultimo} y tenemos un puntero a él. ¿Basta con eso?', opciones: ['Sí: está a un paso', 'No: falta saber quién lo señala'] }
	},
	'eliminar.avanza': { t: 'El siguiente de {actual} es {sig}, no {ultimo}. Avanzamos.' },
	'eliminar.penultimo': { t: 'El siguiente de {actual} es {ultimo}: este es el penúltimo, el que hay que cambiar.' },
	'eliminar.primeroDirecto': { t: 'Vamos a quitar {primero}, al que lleva directamente el puntero.' },
	'eliminar.ultimoDirecto': {
		t: 'El último, {ultimo}, es el anterior de {primero}: se llega con un solo salto.',
		porque: 'Con un único puntero se alcanzan los dos extremos, y cada nodo conoce a sus dos vecinos. No hace falta recorrer nada.'
	},
	'eliminar.solo': { t: '{nodo} se señala a sí mismo: es el único nodo que hay.', caso: 'El único' },
	'eliminar.unico': { t: 'Sin {nodo} no queda anillo: el puntero al {puntero} pasa a ser nulo.', caso: 'El único' },
	'eliminar.salta': { t: 'El siguiente de {a} salta por encima de {nodo} y pasa a ser {b}. El anillo se cierra sin él.' },
	'eliminar.saltaDerecha': { t: 'Cambia {a}: su siguiente salta por encima de {nodo} y pasa a ser {b}.' },
	'eliminar.saltaIzquierda': { t: 'Y cambia {b}: su anterior pasa a ser {a}. Ya nadie señala a {nodo}.' },
	'eliminar.mudaPuntero': {
		t: 'El puntero al {puntero} seguía en {nodo}. Pasa a {destino} para no quedarse fuera del anillo.', caso: 'Tenía el puntero',
		porque: 'Si el puntero se quedara en un nodo que ya se ha quitado, se perdería la entrada a toda la lista.'
	},
	'eliminar.fin': { t: 'Se libera la memoria de {nodo}. Nodos que quedan: {tamano}.' },

	'recorrer.empieza': { t: 'Empezamos por {inicio} y recordamos que hemos salido de aquí. Seguimos por su enlace {sentido}.' },
	'recorrer.visita': { t: 'Visitamos {actual}. No es {inicio}, así que la vuelta continúa.', pregunta: SEGUIR },
	'recorrer.vuelta': {
		t: 'El {sentido} de {antes} es {inicio}, donde empezamos: vuelta completa. Valores visitados: {valores}.', pregunta: PARAR,
		porque: 'Se comprueba después de visitar, no antes. Si se comprobara al empezar, ya estaríamos en {inicio} y no se visitaría a nadie.'
	},
	'sinFin.visita': { t: 'Visitamos {actual} y seguimos, con la idea de parar cuando aparezca un nulo.' },
	'sinFin.repite': {
		t: 'El siguiente de {ultimo} no es nulo: es {primero}, que ya habíamos visitado.',
		pregunta: { t: 'Acabamos de visitar {ultimo}, el último. ¿Qué hay después?', opciones: ['Un nulo, y se acaba', '{primero}, otra vez'] }
	},
	'sinFin.corta': {
		t: 'Otra vuelta entera: {visitas} visitas para {tamano} {tamano|nodo|nodos}, y ningún nulo. No acabaría nunca, así que lo cortamos.',
		porque: 'Es el error más frecuente con un anillo: usar la condición de parada de una lista normal. Aquí hay que parar al volver al punto de partida.'
	},

	'girar.solo': { t: 'Con un solo nodo, {primero}, girar no cambia nada: su vecino es él mismo.' },
	'girar.avanza': { t: 'El puntero avanza un nodo. El turno es ahora de {primero}, y el último es {ultimo}.' },
	'girar.retrocede': { t: 'El puntero retrocede un nodo. El primero es ahora {primero}, y el último, {ultimo}.' },
	'girar.fin': {
		t: 'Nadie se ha movido ni ha cambiado un solo enlace. Leída desde el primero, la lista es ahora {valores}.',
		porque: 'En un anillo, quién es el primero depende solo de dónde está el puntero. Por eso repartir turnos es tan barato.'
	},

	'josefo.trivial': { t: 'Con un solo nodo, {primero}, no hay nadie con quien contar. Hacen falta dos.' },
	'josefo.inicio': { t: 'Están en corro. Se cuenta hasta {salto} empezando por {primero}, y quien dice «{salto}», sale.' },
	'josefo.cuenta': { t: '{quien} dice «{numero}». Todavía no es «{salto}»: sigue contando el de al lado.' },
	'josefo.toca': { t: '{quien} dice «{salto}»: le toca salir.' },
	'josefo.ronda': {
		t: 'Se vuelve a contar desde {desde}, el que iba detrás de {sale}. Quien dice «{salto}» es {quien}: le toca salir.',
		porque: 'El que ha salido ya no cuenta. Quien dice «uno» es el primero que quedaba detrás de él.',
		pregunta: { t: 'Ha salido {sale}, así que ahora {desde} dice «uno». ¿Quién va a decir «{salto}»?' }
	},
	'josefo.sale': { t: 'Sale {quien}. El siguiente de {a} pasa a ser {b}, y el corro se cierra.' },
	'josefo.saleDoble': { t: 'Sale {quien}. El siguiente de {a} pasa a ser {b}, y el anterior de {b} pasa a ser {a}.' },
	'josefo.saleYQuedaUno': { t: 'Sale {quien}. {a} se queda solo y pasa a señalarse a sí mismo.' },
	'josefo.mudaPuntero': {
		t: 'El puntero al {puntero} seguía en {quien}, que ya no está en el corro. Se muda a {destino}.', caso: 'Tenía el puntero',
		porque: 'Si el puntero se quedara en un nodo que ya ha salido, se perdería la entrada a toda la lista.'
	},
	'josefo.fin': {
		t: '{queda} se señala a sí mismo: no queda nadie más, y se salva. Orden de salida: {salidos}.',
		porque: 'En un arreglo, cada salida obligaría a mover a los demás o a saltarse huecos. Aquí basta con unir a sus dos vecinos y seguir contando.'
	},

	'centinela.clave': {
		t: 'Guardamos {valor} en el centinela antes de empezar. Así, dando la vuelta, seguro que aparece.',
		porque: 'En cada nodo habría que preguntar dos cosas: si es el que buscamos y si se ha acabado la vuelta. Con este truco basta la primera.'
	},
	'centinela.tope': {
		t: 'Es {valor}, pero estamos en el centinela: es la copia que dejamos nosotros. No estaba en la lista.',
		pregunta: { t: 'Hemos llegado al centinela, que contiene {valor}. ¿Qué significa?', opciones: ['Que lo hemos encontrado', 'Que no estaba en la lista'] }
	},
	'centinela.vacia': { t: 'El vecino del centinela es él mismo: no hay ningún dato en la lista.' },
	'centinela.extremo': { t: 'El {extremo} es el {lado} del centinela: {nodo}. Vamos a quitarlo.' },
	'centinela.visita': { t: 'Visitamos {actual} y seguimos por su enlace {lado}.' },
	'centinela.vuelta': { t: 'Hemos llegado al centinela: vuelta completa. No guarda ningún dato, así que no se cuenta. Valores visitados: {valores}.' },
	'centinela.vaciar': { t: 'El centinela vuelve a señalarse a sí mismo en los dos sentidos. Desde él ya no se llega a ningún dato.' }
};
