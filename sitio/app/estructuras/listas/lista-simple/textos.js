const HASTA_DONDE = { t: '{valor} tiene que quedar en la posición {posicion}. ¿Hasta qué nodo hay que llegar?', opciones: ['Hasta el que va justo antes', 'Hasta el que está ahora en la posición {posicion}'] };
const IR_AL_FINAL = { t: '{valor} va al final. ¿Se puede ir directamente al último nodo?', opciones: ['Sí: es el que tiene el enlace nulo', 'No: hay que pasar por todos'] };
const POR_QUE_ANTES = 'Los enlaces solo van hacia delante. Si llegáramos al de la posición {posicion}, ya no podríamos volver atrás para cambiar el enlace que lleva hasta él.';
const HAY_QUE_LIBERARLOS = 'En algunos lenguajes hay que liberar antes los nodos uno a uno. Si no, seguirán ocupando memoria sin que nadie pueda usarlos.';
const MOVER_CABEZA = { t: 'Vamos a quitar {nodo}, el primero. ¿Hay que mover la cabeza?', opciones: ['Sí, para que señale al siguiente', 'No: cambia el enlace del centinela'] };
const SIEMPRE_HAY_UNO = 'Es el mismo paso para el primero, el último, uno de en medio o el único. Siempre hay un nodo antes al que cambiarle el enlace.';

export default {
	'vacia': { t: 'La cabeza es nula: la lista está vacía y no hay nada que hacer.' },
	'vaciar': { t: 'La cabeza pasa a ser nula, y con eso la lista queda vacía: ya no hay forma de llegar a ningún nodo.', porque: HAY_QUE_LIBERARLOS },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que quitar alguno.' },

	// Insertar
	'insertar.nuevo': { t: 'Se reserva un nodo para {valor}. Su enlace empieza siendo nulo: todavía no lleva a nadie.' },
	'insertar.unico': { t: 'No había ningún nodo, así que la cabeza pasa a señalar a {valor}. Detrás no hay nadie: su enlace sigue siendo nulo.', caso: 'Lista vacía' },
	'insertar.miraAlPrimero': {
		t: 'El enlace de {valor} pasa a señalar a {b}, que hasta ahora es el primero.',
		porque: 'La cabeza es lo único que sabe dónde está {b}. Si la moviéramos ya, perderíamos la lista entera. Primero se guarda en {valor} y después se mueve la cabeza.',
		pregunta: { t: 'Hay que cambiar dos cosas: el enlace de {valor} y la cabeza. ¿Cuál va primero?', opciones: ['El enlace de {valor}', 'La cabeza'] }
	},
	'insertar.alInicio': { t: 'Ahora sí: la cabeza pasa a señalar a {valor}, que ya es el primero.', caso: 'Al principio', porque: 'No se ha recorrido nada. Da igual que la lista tenga diez nodos o un millón: son siempre estos dos cambios.' },
	'insertar.suSiguiente': {
		t: 'El enlace de {valor} pasa a señalar a {b}, el mismo al que señala {a}.',
		porque: 'El enlace de {a} es lo único que sabe dónde está {b}. Si lo cambiáramos ya, se perdería el resto de la lista. El de {valor} se puede tocar sin miedo: nadie lo usa todavía.',
		pregunta: { t: '{valor} tiene que quedar entre {a} y {b}. ¿Qué enlace se cambia primero?', opciones: ['El de {a}', 'El de {valor}'] }
	},
	'insertar.enMedio': { t: 'Ahora sí: el enlace de {a} pasa a señalar a {valor}. Ya está dentro, entre {a} y {b}.', caso: 'En medio', porque: 'En un arreglo habría que mover a todos los de detrás para hacerle sitio. Aquí han bastado dos enlaces.' },
	'insertar.alFinal': { t: 'El enlace de {a}, que era nulo, pasa a señalar a {valor}. Ahora el último es {valor}.', caso: 'Al final' },

	// Llegar a un sitio
	'final.busca': {
		t: '{valor} irá detrás del último, pero la cabeza solo dice quién es el primero. Empezamos por {actual} y miramos su enlace.',
		porque: 'En una lista no se puede saltar al final ni a la mitad. Solo se llega a un nodo pasando por todos los de antes.',
		pregunta: IR_AL_FINAL
	},
	'final.avanza': { t: 'Avanzamos hasta {actual}. En {antes} no podíamos parar: tenía a alguien detrás.' },
	'final.esUltimo': { t: 'Aquí el enlace es nulo: {actual} no tiene a nadie detrás. Ese es el sitio de {valor}.' },
	'posicion.busca': {
		t: 'Para poner {valor} en la posición {posicion} hay que cambiar el enlace del que va justo antes, en la posición {previa}. Salimos de la cabeza.',
		porque: POR_QUE_ANTES, pregunta: HASTA_DONDE
	},
	'posicion.yaEsta': {
		t: 'Para poner {valor} en la posición {posicion} hay que cambiar el enlace del que va justo antes. Es {actual}, el primero: la cabeza lleva directa a él.',
		porque: POR_QUE_ANTES, pregunta: HASTA_DONDE
	},
	'posicion.avanza': { t: 'Seguimos el enlace hasta {actual}, en la posición {i}. Hay que llegar a la {previa}.' },
	'posicion.llega': { t: 'Llegamos a {actual}, en la posición {i}. Paramos aquí: {valor} irá justo detrás.' },
	'posicion.fuera': { t: 'No se puede insertar en la posición {posicion}: la lista no es tan larga. Nodos que hay: {tamano}.' },

	// Buscar
	'buscar.distinto': {
		t: 'Comparamos {valor} con {actual}: no es. Seguimos por su enlace.',
		porque: 'Nada nos dice por dónde puede estar, y tampoco se puede saltar a un nodo cualquiera. Hay que mirarlos uno por uno.'
	},
	'buscar.si': { t: 'Comparamos {valor} con {actual}: es el que buscamos. Comparaciones hechas: {pasos}.' },
	'buscar.no': { t: 'El enlace de {ultimo} es nulo: la lista se ha acabado y {valor} no está.', porque: 'Para saber que algo no está hay que mirar todos los nodos. Es lo más caro que puede pasar al buscar.' },

	// Quitar
	'eliminar.dosPunteros': {
		t: 'Buscamos {valor} con dos punteros: «actual» mira cada nodo y «anterior» irá siempre uno por detrás. Todavía no señala a nadie, porque {actual} es el primero.',
		porque: 'Para quitar un nodo hay que cambiar el enlace del que va antes. Como no se puede volver atrás, hay que llevarlo señalado desde el principio.'
	},
	'eliminar.encuentra': { t: 'Comparamos {valor} con {actual}: es el que hay que quitar.' },
	'eliminar.salta': {
		t: 'El enlace de {a} se salta a {nodo} y pasa a señalar a {b}.', caso: 'En medio',
		porque: 'El enlace de {a} era el único que llevaba hasta {nodo}. Con ese cambio basta: al recorrer la lista ya no se pasará por él.',
		pregunta: { t: '{nodo} está entre {a} y {b}. ¿Qué enlace hay que cambiar para sacarlo?', opciones: ['El de {nodo}', 'El de {a}', 'El de {b}'] }
	},
	'eliminar.primero': {
		t: 'Antes de {nodo} no hay ningún nodo. Quien lo señala es la cabeza, que pasa a señalar a {b}.', caso: 'El primero',
		pregunta: { t: 'Vamos a quitar {nodo}, que es el primero. ¿Qué hay que cambiar?', opciones: ['El enlace de {b}', 'La cabeza', 'Nada: basta con liberarlo'] }
	},
	'eliminar.ultimo': { t: 'Detrás de {nodo} no hay nadie, así que el enlace de {a} pasa a ser nulo. Ahora el último es {a}.', caso: 'El último' },
	'eliminar.unico': { t: '{nodo} era el único nodo: la cabeza pasa a ser nula y la lista queda vacía.', caso: 'El único' },
	'eliminar.fin': {
		t: 'Se libera la memoria de {nodo}. Nodos que quedan: {tamano}.',
		porque: 'Se libera al final, no antes: su enlace hacía falta para saber quién iba detrás.'
	},
	'quitar.primero': { t: 'La cabeza lleva directa al primero, {nodo}. Es el que vamos a quitar.' },
	'quitar.solo': { t: 'Solo hay un nodo, {nodo}, que es a la vez el primero y el último.' },
	'ultimo.busca': {
		t: 'Para quitar el último hay que cambiar el enlace del penúltimo. Salimos de {actual} con dos punteros: «anterior» se quedará siempre en el nodo de antes.',
		porque: 'Cada nodo sabe quién va después, pero no quién va antes. Hay que llegar al penúltimo por el único camino que hay: desde el principio.'
	},
	'ultimo.avanza': { t: 'Detrás de {antes} había alguien: no era el último. Avanzan los dos punteros.' },
	'ultimo.halla': { t: 'El enlace de {actual} es nulo: es el último. Y «anterior» se ha quedado justo antes, en {anterior}.' },

	// Invertir
	'invertir.trivial': { t: 'Con menos de dos nodos no hay nada que girar: al derecho y al revés es lo mismo.' },
	'invertir.empieza': { t: 'Vamos a girar los enlaces uno a uno, para que cada nodo señale al de antes. El primero es {actual}, y antes no tiene a nadie.' },
	'invertir.guarda': {
		t: 'Antes de tocar el enlace de {actual} hay que recordar a quién lleva. De eso se encarga otro puntero, «siguiente», que se queda en {siguiente}.',
		porque: 'Ese enlace es el único camino hacia el resto. Si lo girásemos sin más, se perdería todo desde {siguiente}.',
		pregunta: { t: 'Queremos girar el enlace de {actual}. ¿Se puede hacer ya?', opciones: ['Sí: solo es un enlace', 'No: antes hay que recordar quién va detrás'] }
	},
	'invertir.giraPrimero': { t: 'El enlace de {actual} pasa a ser nulo: era el primero y va a ser el último.', porque: 'En este momento, desde la cabeza solo se llega a {actual}. El resto no se ha perdido porque «siguiente» está en {siguiente}.' },
	'invertir.avanza': {
		t: 'Avanzamos un puesto: «anterior» pasa a {anterior}, ahora toca {actual} y «siguiente» recuerda dónde está {siguiente}.',
		porque: 'Hacen falta los tres punteros: a quién hay que señalar, qué nodo se gira y por dónde se sigue después.'
	},
	'invertir.avanzaUltimo': { t: 'Avanzamos un puesto: «anterior» pasa a {anterior} y toca {actual}. Detrás no tiene a nadie, así que es el último giro.' },
	'invertir.gira': {
		t: 'El enlace de {actual} se da la vuelta: ahora señala a {anterior}.',
		pregunta: { t: 'Toca cambiar el enlace de {actual}. ¿A quién tiene que señalar?', opciones: ['A {anterior}', 'A {siguiente}', 'A nadie: es nulo'] }
	},
	'invertir.cabeza': { t: 'Ya están todos girados. La cabeza pasa a señalar a {primero}, que antes era el último.' },
	'invertir.fin': {
		t: 'Volvemos a dibujarla empezando por la cabeza: ahora se lee {valores}.',
		porque: 'No se ha copiado ni movido ningún dato, y se ha hecho en un solo recorrido. En la memoria los nodos siguen donde estaban: solo han cambiado los enlaces.'
	},

	// En mal orden
	'mal.nada': { t: 'En la posición {posicion} no hay ningún nodo, así que no habría nada que perder.' },
	'mal.enlace': {
		t: 'Empezamos por el enlace equivocado: el de {a} pasa a señalar a {valor}. Ya nadie señala a {b}.', caso: 'Mal orden',
		pregunta: { t: 'Vamos a cambiar antes el enlace de {a}, para que lleve a {valor}. ¿Qué pasará con {b}?', opciones: ['Quedará detrás de {valor}', 'Se borrará', 'Nadie lo señalará'] }
	},
	'mal.cabeza': {
		t: 'Empezamos por donde no toca: la cabeza pasa a señalar a {valor}. Ya nadie señala a {b}.', caso: 'Mal orden',
		pregunta: { t: 'Vamos a mover antes la cabeza, para que lleve a {valor}. ¿Qué pasará con {b}?', opciones: ['Quedará detrás de {valor}', 'Se borrará', 'Nadie lo señalará'] }
	},
	'mal.copiaEnlace': { t: 'Falta enlazar {valor} con {b}. Quien sabía dónde está {b} era el enlace de {a}, pero ahora lleva a {valor}. Al copiarlo, {valor} se queda señalándose a sí mismo.', caso: 'Mal orden' },
	'mal.copiaCabeza': { t: 'Falta enlazar {valor} con {b}. Quien sabía dónde está {b} era la cabeza, pero ahora lleva a {valor}. Al copiarla, {valor} se queda señalándose a sí mismo.', caso: 'Mal orden' },
	'mal.perdidos': {
		t: 'Se ha perdido todo esto: {perdidos}. Sigue en la memoria, pero desde la cabeza ya no hay forma de llegar.', caso: 'Mal orden',
		porque: 'Además, quien recorra la lista se quedará dando vueltas en {valor}, porque nunca encontrará un nulo. Por eso se cambia antes el enlace del nodo nuevo.'
	},
	'mal.deshace': { t: 'En un programa esto no tendría arreglo. Aquí sí: quitamos {valor} y dejamos la lista como estaba.' },

	// Con cola
	'cola.directo': {
		t: 'La cola lleva directa al último, {ultimo}. No hace falta recorrer nada.',
		porque: 'Se guarda un puntero más y hay que mantenerlo al día. A cambio, añadir al final cuesta lo mismo con diez nodos que con un millón.'
	},
	'cola.avanza': {
		t: 'La cola se había quedado en {a}. Pasa a señalar a {valor}, el nuevo último.', caso: 'Al final',
		porque: 'Si se olvida, no se nota enseguida. Pero el próximo nodo que se añada se enganchará a {a}, y {valor} se perderá.',
		pregunta: { t: '{valor} ya está enganchado detrás de {a}. ¿Falta algo?', opciones: ['Sí: mover la cola', 'No: ya está todo'] }
	},
	'cola.tambien': {
		t: 'La cola también pasa a señalar a {valor}: si solo hay un nodo, es el primero y también el último.', caso: 'Lista vacía',
		pregunta: { t: 'La cabeza ya señala a {valor}, el único nodo. ¿Falta algo?', opciones: ['No: ya está todo', 'Sí: mover la cola'] }
	},
	'cola.noBasta': {
		t: 'La cola lleva directa a {ultimo}, pero el enlace que hay que cambiar es el del que va antes. Y {ultimo} no sabe quién es.',
		porque: 'Este es el punto débil de la lista simple. Si cada nodo guardara también quién va antes, bastaría un salto: así es la lista doblemente enlazada.',
		pregunta: { t: 'Queremos quitar {ultimo}, y la cola lo señala. ¿Basta con eso?', opciones: ['Sí: está a un paso', 'No: falta saber quién va antes'] }
	},
	'cola.ultimo': {
		t: 'Hay que salir de la cabeza, como si no hubiera cola. «actual» empieza en {actual}, y «anterior» se quedará siempre en el nodo de antes.',
		porque: 'Añadir al final y quitar del final parecen iguales y no lo son: lo primero cuesta siempre lo mismo y lo segundo obliga a recorrer la lista entera.'
	},
	'cola.retrocede': { t: 'La cola todavía señala a {nodo}. Pasa a {a}, el nuevo último.', caso: 'El último', porque: 'Si se quedara en {nodo}, señalaría a un nodo que está a punto de liberarse.' },
	'cola.vaciar': { t: 'Cabeza y cola pasan a ser nulas, y con eso la lista queda vacía: ya no hay forma de llegar a ningún nodo.', porque: HAY_QUE_LIBERARLOS },
	'cola.nula': { t: 'La cola todavía señala a {nodo}. También pasa a ser nula.', caso: 'El único' },
	'cola.invierte': {
		t: 'La cabeza todavía señala a {ultimo}, que ahora es el último. Llevamos la cola hasta ahí.',
		porque: 'Se hace antes de mover la cabeza. Después ya no quedaría ningún puntero que dijera quién era el primero.'
	},

	// Con centinela
	'centinela.vacia': { t: 'Detrás del centinela no hay nadie: la lista está vacía.' },
	'centinela.vaciar': {
		t: 'El enlace del centinela pasa a ser nulo. Los demás nodos quedan sin nadie que los señale; el centinela no se quita nunca.',
		porque: HAY_QUE_LIBERARLOS
	},
	'centinela.copia': { t: 'El enlace que tiene {a} se copia en {valor}, que ahora también lleva a {b}.' },
	'centinela.copiaNulo': { t: 'El enlace que tiene {a} se copia en {valor}. Es un nulo, y da igual: el paso es el mismo que en cualquier otro sitio.' },
	'centinela.engancha': {
		t: 'Y ahora {a} pasa a señalar a {valor}, que ya está en la lista.',
		porque: 'Sin centinela habría que distinguir dos casos: cambiar un enlace o, si va el primero, cambiar la cabeza. Aquí siempre hay un nodo antes.',
		pregunta: { t: '{valor} va a ser el primero. ¿Hay que mover la cabeza?', opciones: ['No: cambia el enlace del centinela', 'Sí, para que señale a {valor}'] }
	},
	'centinela.salta': { t: 'El enlace de {nodo} se copia en {a}, que ahora lleva a {b} y se salta a {nodo}.', porque: SIEMPRE_HAY_UNO, pregunta: MOVER_CABEZA },
	'centinela.saltaNulo': { t: 'El enlace de {nodo} se copia en {a}. Es nulo, así que ahí se acaba ya la lista.', porque: SIEMPRE_HAY_UNO, pregunta: MOVER_CABEZA },
	'centinela.final': {
		t: '{valor} irá detrás del último. Empezamos en el centinela y seguimos los enlaces hasta dar con uno nulo.',
		porque: 'El centinela evita los casos especiales, pero no ahorra camino: solo se llega a un nodo pasando por todos los de antes.',
		pregunta: IR_AL_FINAL
	},
	'centinela.posicion': {
		t: 'Hay que llegar al nodo que va justo antes de la posición {posicion}. Salimos del centinela, que va antes de la 0.',
		porque: POR_QUE_ANTES, pregunta: HASTA_DONDE
	},
	'centinela.yaEsta': {
		t: 'Justo antes de la posición {posicion} va el centinela, así que no hay que avanzar.',
		porque: 'Sin centinela, la posición 0 es un caso aparte: no hay ningún nodo antes al que cambiarle el enlace.', pregunta: HASTA_DONDE
	},
	'centinela.dosPunteros': {
		t: 'Buscamos {valor}. «actual» empieza en {actual}, porque el centinela no guarda ningún dato. Y «anterior», que va siempre uno por detrás, ya tiene dónde ponerse.',
		porque: 'Para quitar un nodo hay que cambiar el enlace del que va antes. Sin centinela, el primero no tiene a nadie antes y hay que tratarlo aparte.'
	},
	'centinela.primero': { t: 'El primero, {nodo}, es el que va detrás del centinela. Vamos a quitarlo.' },
	'centinela.ultimo': {
		t: 'Hay que cambiar el enlace del que va antes del último. Salimos de {actual}, y «anterior» se quedará siempre en el nodo de antes.',
		porque: 'El centinela quita los casos especiales, pero no ahorra camino: para llegar al final sigue habiendo que pasar por todos.'
	},
	'centinela.invierte': { t: 'Ya están todos girados. El centinela pasa a señalar a {primero}, que antes era el último.' }
};
