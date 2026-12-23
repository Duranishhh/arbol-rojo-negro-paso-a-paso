const NI_SE_BORRA = 'Si antes se llevaba a otro nodo, ese ni se borra ni se mueve, pero solo se llegará a él si queda otro camino.';

const SIN_CAMINO = {
	t: 'Ahora {quien} dejará de llevar a {antes}. ¿Qué pasará con ese nodo?',
	opciones: ['Se queda en la memoria, pero sin forma de llegar a él', 'Se sigue llegando a él por otro camino', 'Se borra solo']
};

export default {
	// ---- Qué es cada cosa -------------------------------------------------------
	'explicar.memoria': {
		t: 'La memoria es una fila de casillas. En cada una cabe una sola cosa, y las grises no se están usando.',
		porque: 'Un ordenador tiene miles de millones. Aquí se ven unas pocas, pero todas funcionan igual.'
	},
	'explicar.vacia': { t: 'Ahora están todas libres. Las tres de la izquierda, p, q y r, tienen nombre: servirán para recordar dónde está cada cosa.' },
	'explicar.direccion': {
		t: 'Cada casilla de la fila tiene debajo un número que nunca cambia: su dirección. El {dato} está en la {dir}.',
		porque: 'Van de 4 en 4 porque lo que se numera son los bytes, los trozos más pequeños en que se reparte la memoria, y cada casilla ocupa 4.'
	},
	'explicar.nodo': { t: 'La {a} y la {b} forman un nodo. En la primera va el dato, {dato}. La segunda es su enlace: sirve para decir dónde está otro nodo.' },
	'explicar.enlace': {
		t: 'El enlace de {a} guarda {dir}, y en la {dir} empieza el nodo {b}. Abajo, ese número se dibuja como una flecha.',
		porque: 'En la memoria no hay flechas, solo números. La flecha es nuestra manera de dibujar «aquí está escrita la dirección de aquel».'
	},
	'explicar.nulo': { t: 'El enlace de {nodo} es nulo: no lleva a ningún sitio. Abajo se dibuja como una raya inclinada.' },
	'explicar.puntero': {
		t: 'Las casillas p, q y r tienen nombre y guardan direcciones: son punteros. {quien} guarda {dir}, así que lleva a {nodo}.',
		porque: 'A los nodos no se les pone nombre. Solo se llega a ellos saliendo de un puntero y siguiendo enlaces. Los punteros también están en la memoria, pero su dirección aquí no hace falta.'
	},
	'vaciar': { t: 'Todas las casillas vuelven a estar libres y los tres punteros son nulos.' },

	// ---- Reservar ---------------------------------------------------------------
	'reservar.sitio': {
		t: 'Un nodo necesita dos casillas seguidas. Las pedimos y nos dan la {a} y la {b}. Todavía no hemos escrito nada en ellas.',
		porque: 'El sitio no lo elegimos nosotros. El sistema da el que tenga libre, así que dos nodos pedidos seguidos pueden quedar lejos uno de otro.'
	},
	'reservar.escribe': {
		t: 'Escribimos el dato, {valor}, en la {a}, y nulo en la {b}: este nodo aún no lleva a ningún otro.',
		porque: 'Una casilla recién reservada puede tener restos de lo que hubo antes. Si el enlace no se rellena, parecerá una dirección buena sin serlo.'
	},
	'reservar.apunta': {
		t: 'Guardamos en {quien} la dirección del nodo, {dir}, para poder volver a él.',
		porque: `Un nodo no tiene nombre: se llega a él por su dirección, y hay que tenerla apuntada en alguna parte. ${NI_SE_BORRA}`,
		pregunta: SIN_CAMINO
	},
	'reservar.llena': { t: 'No quedan dos casillas libres: hay que liberar algún nodo antes de pedir otro.', caso: 'Memoria llena' },
	'reservar.llenaDePerdidos': {
		t: 'No quedan dos casillas libres. Y parte del sitio lo {n|ocupa un nodo perdido|ocupan nodos perdidos} que ya nadie puede usar: {perdidos}.', caso: 'Memoria llena',
		porque: 'Un nodo perdido no molesta. Miles de ellos acaban con la memoria, y el programa se para sin que se vea por qué.'
	},

	// ---- Redirigir un puntero -----------------------------------------------------
	'redirigir.puntero': {
		t: 'Copiamos en {quien} lo que guarda {origen}: la dirección {dir}. Ahora los dos llevan a {nodo}.',
		porque: `Se copia la dirección, no el nodo: no se ha creado ninguno nuevo. ${NI_SE_BORRA}`,
		pregunta: SIN_CAMINO
	},
	'redirigir.siguiente': {
		t: 'El enlace de {de} guarda {dir}. Lo copiamos en {quien}, que pasa a llevar a {nodo}.',
		porque: `Así se avanza por una cadena de nodos. ${NI_SE_BORRA}`,
		pregunta: SIN_CAMINO
	},
	'redirigir.nulo': { t: 'El puntero {quien} pasa a ser nulo: ya no guarda ninguna dirección ni lleva a ningún nodo.', porque: NI_SE_BORRA, pregunta: SIN_CAMINO },

	// ---- Cambiar un enlace ----------------------------------------------------------
	'enlazar.llega': { t: 'El puntero {quien} guarda {dir}. Vamos ahí y encontramos el nodo {de}: es su enlace el que vamos a cambiar.' },
	'enlazar.nodo': {
		t: 'En el enlace de {de} escribimos {dir}, la dirección de {nodo}. Ahora {de} lleva a {nodo}.',
		porque: `Para unir dos nodos basta con cambiar un número. ${NI_SE_BORRA}`,
		pregunta: SIN_CAMINO
	},
	'enlazar.nulo': { t: 'El enlace de {de} pasa a ser nulo: detrás de {de} ya no hay nadie.', porque: NI_SE_BORRA, pregunta: SIN_CAMINO },
	'enlazar.mismo': {
		t: 'En el enlace de {de} escribimos {dir}, que es su propia dirección. Quien siga esa flecha volverá siempre a {de}.', caso: 'Se lleva a sí mismo',
		porque: NI_SE_BORRA,
		pregunta: SIN_CAMINO
	},
	'copiar.igual': { t: 'La dirección que guarda {quien} ya es esa, {dir}: no cambia nada.' },
	'copiar.igualNulo': { t: 'Se copia un nulo, pero {quien} ya lo era: no cambia nada.' },
	'copiar.colgante': {
		t: 'Copiamos {dir} en {quien}, pero el nodo que había ahí, {viejo}, ya se liberó. Ahora hay uno más que lleva a un sitio que no es suyo.', caso: 'Copia de un colgante',
		porque: `Una dirección es solo un número: al copiarla, nadie comprueba si sigue siendo buena. ${NI_SE_BORRA}`,
		pregunta: SIN_CAMINO
	},

	'perdido.uno': {
		t: 'Saliendo de p, q o r ya no hay forma de llegar al nodo {nodo}. Sigue ocupando sus casillas, pero está perdido.', caso: 'Nodo perdido',
		porque: 'Se llama fuga de memoria. Algunos lenguajes tienen un recolector que busca los nodos perdidos y los libera. En los demás, el sitio queda ocupado hasta que acaba el programa.'
	},
	'perdido.varios': {
		t: 'Ya no se puede llegar a ninguno de estos: {nodos}. Siguen ocupando sus casillas, pero están perdidos.', caso: 'Nodos perdidos',
		porque: 'Al perder un nodo se pierde también su enlace, y con él todo lo que venía detrás, si no hay otro camino.'
	},

	// ---- Llegar a un nodo -------------------------------------------------------------
	'llegar.nulo': {
		t: 'El puntero {quien} es nulo: no lleva a ningún nodo, así que aquí no se puede hacer nada.', caso: 'Puntero nulo',
		porque: 'Seguir un puntero nulo es uno de los errores más corrientes, y el programa se para en seco. Por eso se comprueba antes de usarlo.'
	},
	'llegar.colgante': {
		t: 'La dirección que guarda {quien}, {dir}, era la de {viejo}, pero ese nodo ya se liberó. Usarla ahora es un error.', caso: 'Puntero colgante',
		porque: 'Lo peor es que a veces parece funcionar, porque lo último que hubo ahí sigue escrito. Falla más tarde, cuando otro ocupa el sitio.'
	},
	'llegar.ajeno': {
		t: 'La dirección que guarda {quien}, {dir}, era la de {viejo}. Ahora ahí vive {nuevo}, y nadie ha avisado del cambio.', caso: 'Puntero colgante',
		porque: 'Las casillas liberadas se vuelven a dar. Quien conserve la dirección antigua leerá, o estropeará, un nodo que no es suyo.'
	},

	'seguir.empieza': { t: 'El puntero {quien} guarda {dir}. Vamos directos a esa casilla y encontramos el nodo {nodo}.' },
	'seguir.salta': {
		t: 'El enlace de {de} guarda {dir}. Saltamos a esa casilla y encontramos {nodo}.',
		porque: 'Da igual que en la memoria estén lejos o desordenados. El orden lo ponen los enlaces, no el sitio que ocupa cada uno.'
	},
	'seguir.fin': { t: 'El enlace de {de} es nulo: no hay más. Hemos pasado por {valores}.' },
	'seguir.vuelta': {
		t: 'El enlace de {de} lleva a {nodo}, por donde ya hemos pasado. Siguiendo las flechas no acabaríamos nunca.', caso: 'Vuelta sin fin'
	},

	// ---- Liberar -----------------------------------------------------------------------
	'liberar.elegido': { t: 'El puntero {quien} lleva a {nodo}, que ocupa la {dir} y la {b}. Como ya no hace falta, vamos a devolver esas dos casillas.' },
	'liberar.libres': {
		t: 'Las casillas vuelven a estar libres. El {nodo} sigue escrito, pero ya no es nuestro: cualquiera puede escribir encima.',
		porque: 'Liberar no borra ni avisa a nadie: solo apunta que ese sitio se puede volver a dar. Por eso {quien} se queda como estaba, guardando {dir}.',
		pregunta: { t: 'Vamos a liberar el nodo {nodo}. ¿Qué guardará {quien} después?', opciones: ['Lo mismo que ahora: {dir}', 'Nulo', 'El dato, {nodo}'] }
	},
	'liberar.cuelga': {
		t: 'El puntero {quien} sigue guardando {dir}, aunque ese sitio ya no es suyo. Se dice que está colgante.', caso: 'Puntero colgante',
		porque: 'Al liberar se devuelven las casillas del nodo, pero no se toca a quien lo señalaba. Por eso, después de liberar, conviene poner el puntero a nulo.'
	},
	'liberar.cuelgan': {
		t: 'Nadie avisa a los que llevaban ahí: {quienes} siguen guardando {dir}, aunque ese sitio ya no es suyo. Son punteros colgantes.', caso: 'Punteros colgantes',
		porque: 'Al liberar se devuelven las casillas del nodo, pero no se avisa a nadie. Hay que saber cuántos llevaban a él y cambiarlos todos.'
	},

	'recoger.marca': {
		t: 'Seguimos todas las flechas que salen de p, q y r. {n|Se llega a este nodo, así que está|Se llega a estos nodos, así que están} en uso: {vivos}.',
		porque: 'Es lo que hace un recolector de basura. No le hace falta saber qué se ha perdido: le basta con ver a qué no puede llegar.'
	},
	'recoger.nadie': { t: 'Salimos de p, q y r, pero ninguno lleva a un nodo: nada de lo que haya en la memoria está en uso.' },
	'recoger.barre': { t: '{n|Hay un nodo al que|Hay nodos a los que} no se ha llegado: {perdidos}. Nadie puede {n|usarlo|usarlos}, así que sus casillas vuelven a estar libres.' },
	'recoger.nada': { t: 'No ha quedado ningún nodo sin alcanzar: no hay nada perdido que recoger.' },

	// ---- Un bloque seguido ----------------------------------------------------------------
	'bloque.memoria': {
		t: 'La memoria es una fila de casillas. El número que tienen debajo es su dirección, y no cambia nunca.',
		porque: 'Van de 4 en 4 porque lo que se numera son los bytes, los trozos más pequeños en que se reparte la memoria, y cada casilla ocupa 4.'
	},
	'bloque.seguidas': {
		t: 'Las {casillas} casillas que van de la {base} a la {fin} se han reservado juntas, de una vez. Forman un bloque.',
		porque: 'Cuántas son se decide al principio. Desde ese momento son nuestras todas, se usen o no.'
	},
	'bloque.recuerda': {
		t: 'Solo hay que recordar dónde empieza: el puntero bloque guarda {base}. No hacen falta enlaces, porque cada casilla está al lado de la anterior.'
	},
	'bloque.ajenas': {
		t: 'Las rayadas ya son de otros. La {fuera} está justo al lado, pero no podemos escribir en ella: por eso el bloque no puede crecer.'
	},
	'bloque.vaciar': { t: 'Las {casillas} casillas quedan sin usar, pero siguen reservadas: el bloque es del mismo tamaño.' },

	'anadir.entra': {
		t: '{valor} va a la primera casilla sin usar del bloque, la {dir}. Casillas reservadas que quedan sin usar: {libres}.',
		porque: 'No hay que pedir sitio: ya estaba reservado. A cambio, las que nunca se usen son memoria desperdiciada.'
	},
	'anadir.lleno': {
		t: 'No cabe: las {casillas} casillas están usadas, y la {fuera} es de otro. El bloque no se puede alargar.', caso: 'Bloque lleno',
		porque: 'La única salida es pedir otro bloque más grande en otra parte y copiarlo todo: escribir en la de al lado estropearía lo de otro. Con nodos sueltos bastaría con reservar uno más.',
		pregunta: { t: 'Las {casillas} casillas del bloque están usadas. ¿Dónde ponemos el {valor}?', opciones: ['En ningún sitio: no cabe', 'En la casilla de al lado, la {fuera}', 'Encima del primero'] }
	},

	'calcular.base': { t: 'Buscamos la posición {posicion} del bloque. Lo único que sabemos es dónde empieza: en la {base}.' },
	'calcular.primera': {
		t: 'La posición 0 es la primera: está justo donde empieza el bloque, en la {base}.', caso: 'La primera',
		porque: 'Se cuenta desde 0 porque la posición dice cuántas casillas hay delante, y delante de la primera no hay ninguna.'
	},
	'calcular.cuenta': {
		t: 'Para llegar a la posición {posicion} hay que saltar {salto} bytes, 4 por casilla. {base} + {salto} = {dir}: vamos directos ahí.',
		porque: 'Delante hay tantas casillas como dice la posición, {posicion}, y cada una ocupa 4 bytes. La cuenta cuesta lo mismo para la 3 que para la 3000: se llega a cualquiera de un salto.',
		pregunta: { t: 'El bloque empieza en la {base} y cada casilla ocupa 4 bytes. ¿En qué dirección está la posición {posicion}?' }
	},
	'leer.dato': { t: 'En la {dir} está {dato}.' },
	'leer.vacia': {
		t: 'La {dir} está reservada, pero ahora mismo no guarda ningún dato.', caso: 'Sin usar',
		porque: 'En la memoria de verdad no hay casillas en blanco: tendría restos de otra cosa, y parecerían un dato bueno.'
	},
	'guardar.escribe': { t: 'Escribimos {valor} en la {dir}. Casillas reservadas que quedan sin usar: {libres}.' },
	'guardar.encima': { t: 'Escribimos {valor} en la {dir}, encima de {viejo}, que se pierde. En una casilla solo cabe una cosa.' }
};
