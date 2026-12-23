export default {
	'natural': {
		t: 'Dividimos {clave} entre {m} y {i|sobra|sobran} {i}. A {clave} le toca la cubeta {i}.',
		porque: 'El resto siempre está entre 0 y {ultima}, así que siempre es una cubeta que existe. Y para la misma clave sale siempre igual.',
		pregunta: { t: 'La cubeta de una clave es el resto de dividirla entre el número de cubetas. {clave} entre {m}: ¿en cuál hay que mirar?' }
	},
	'vaciar': { t: 'Se vacía la tabla entera, también lo que se había desbordado.' },

	// ---- Insertar ----
	'insertar.estrena': { t: 'En {donde} no había ninguna clave, así que {clave} ocupa su primera plaza.', caso: 'Cabe en su cubeta' },
	'insertar.conSitio': {
		t: 'Ninguna clave de {donde} es {clave}. Y como queda sitio, tampoco puede estar en la zona de desbordamiento.', caso: 'Cabe en su cubeta',
		porque: 'Primero se comprueba que no esté ya, para no guardarla dos veces. A la zona de desbordamiento solo van las claves que no caben en su cubeta, y aquí caben todas.'
	},
	'insertar.entra': { t: '{clave} ocupa la primera plaza libre de {donde}.' },
	'insertar.repetida': { t: '{clave} ya estaba, en {donde}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },
	'insertar.llena': {
		t: '{clave} no está en la cubeta {i}, y tampoco cabe: está llena. Miramos en la zona de desbordamiento, adonde van las que no caben.', caso: 'Cubeta llena',
		porque: 'La zona de desbordamiento son unas plazas de más, aparte de las cubetas. Las comparten todas las cubetas y solo se usan cuando una se llena.',
		pregunta: { t: 'La cubeta {i} no tiene plazas libres y {clave} no está en ella. ¿Dónde acabará {clave}?', opciones: ['En la primera cubeta con sitio', 'En la zona de desbordamiento', 'En ningún sitio: se rechaza'] }
	},
	'insertar.zonaVacia': { t: 'La zona estaba vacía, así que {clave} no estaba ahí. Ocupa la primera plaza.', caso: 'Se desborda' },
	'insertar.desborda': {
		t: '{clave} tampoco estaba en la zona. Se queda ahí, en la primera plaza libre.', caso: 'Se desborda',
		porque: 'Junto a cada clave de la zona pone de qué cubeta viene. Ese dato no se guarda: se vuelve a calcular con la división cuando hace falta.'
	},
	'insertar.fuera': {
		t: 'La zona también está llena: {clave} se queda fuera. Habría que pasar todas las claves a una tabla más grande.', caso: 'Sin sitio',
		porque: 'Puede pasar aunque otras cubetas tengan plazas libres. Una clave solo puede estar en su cubeta o en la zona: en cualquier otro sitio nadie la buscaría.'
	},

	// ---- Recorrer la zona ----
	'zona.ajena': { t: 'En la zona está {otra}, que se desbordó de la cubeta {suya}. No es {clave}.' },
	'zona.hermana': { t: 'En la zona está {otra}, que también es de la cubeta {suya}. Pero no es {clave}.' },

	// ---- Buscar con zona ----
	'buscar.enCubeta': { t: '{clave} está en {donde}. No hace falta mirar nada más.', caso: 'Encontrada' },
	'buscar.vacia': { t: 'La cubeta {i} está vacía. Si {clave} se hubiera guardado, estaría aquí. No está en la tabla.', caso: 'No está' },
	'buscar.conSitio': {
		t: '{clave} no está en la cubeta {i}, donde todavía queda sitio. Entonces no está en la tabla: no hace falta mirar la zona.', caso: 'No está',
		porque: 'A la zona solo van las claves que no caben. Si a la cubeta le quedan plazas, ninguna de las suyas está fuera.',
		pregunta: { t: '{clave} no está en la cubeta {i}. ¿Hay que mirar también en la zona?', opciones: ['No, con mirar la cubeta basta', 'Sí, podría estar allí'] }
	},
	'buscar.llena': {
		t: '{clave} no está en la cubeta {i}, pero la cubeta está llena. Quizá no cupo, así que hay que mirar en la zona.', caso: 'Cubeta llena',
		porque: 'Pararse aquí es el fallo típico: las claves desbordadas parecerían perdidas.',
		pregunta: { t: '{clave} no está en la cubeta {i}. ¿Hay que mirar también en la zona?', opciones: ['No, con mirar la cubeta basta', 'Sí, podría estar allí'] }
	},
	'buscar.enZona': { t: '{clave} está en {donde}. No cupo en su cubeta y por eso ha costado más encontrarla.', caso: 'Encontrada' },
	'buscar.zonaVacia': { t: 'La zona está vacía: {clave} no está en la tabla.', caso: 'No está' },
	'buscar.zonaFin': {
		t: 'En la zona no quedan más claves. {clave} no está en la tabla.', caso: 'No está',
		porque: 'Es la búsqueda más cara: la cubeta entera y la zona entera, también las claves de otras cubetas. Con muchas desbordadas la tabla se vuelve lenta.'
	},

	// ---- Buscar con páginas ----
	'pagina.sigue': {
		t: 'Leemos {donde}. {clave} no está, pero hay otra página enlazada: seguimos el enlace.',
		porque: 'Una página es lo que el disco trae de una vez. Comparar las claves que vienen dentro apenas cuesta: lo lento es cada lectura.'
	},
	'pagina.vacia': { t: 'Leemos {donde} y no hay ninguna clave: {clave} no está en la tabla.', caso: 'No está' },
	'pagina.fin': {
		t: 'Leemos {donde}. {clave} no está y no hay más páginas enlazadas, así que no está en la tabla.', caso: 'No está',
		porque: 'Solo se han leído las páginas de esta cubeta. Las de las demás no importan: ahí no podría estar.'
	},
	'buscar.enPagina': { t: 'Leemos {donde} y ahí está {clave}. Páginas leídas: {n}.', caso: 'Encontrada' },

	// ---- Insertar con páginas ----
	'pagina.libre': { t: 'Leemos {donde}, que está vacía: hay sitio para {clave}.', caso: 'Hay sitio' },
	'pagina.conSitio': {
		t: 'Leemos {donde}. {clave} no estaba y queda sitio.', caso: 'Hay sitio',
		porque: 'Primero hay que comprobar que la clave no esté ya, para no guardarla dos veces.'
	},
	'pagina.llena': { t: 'Leemos {donde}. {clave} no está, no queda ninguna plaza libre y no hay más páginas enlazadas.', caso: 'Cubeta llena' },
	'pagina.nueva': {
		t: 'Pedimos una página de desbordamiento, vacía, y la enlazamos al final de la cubeta {i}.', caso: 'Página nueva',
		porque: 'Es solo para las claves de esta cubeta. Así las búsquedas en las demás no se alargan.',
		pregunta: { t: 'En la cubeta {i} no queda ninguna plaza libre. ¿Dónde se guardará {clave}?', opciones: ['En otra cubeta que tenga sitio', 'En una página nueva, enlazada a esta cubeta', 'En la página más vacía de la tabla'] }
	},
	'pagina.tope': {
		t: 'Esta cubeta ya tiene {n} páginas y en el dibujo no caben más: {clave} se queda fuera.', caso: 'Cadena demasiado larga',
		porque: 'En un disco de verdad se podría enlazar otra. Pero con cadenas tan largas cada búsqueda lee muchas páginas, y conviene pasar las claves a una tabla con más cubetas.'
	},

	// ---- Eliminar ----
	'eliminar.esta': { t: 'En {donde} está {clave}. Vamos a sacarla.' },
	'eliminar.sale': { t: 'Sale {clave}. Su plaza de {donde} queda libre.' },
	'eliminar.vuelve': {
		t: '{otra} es de la cubeta {i} y estaba en la zona porque no cabía. Ahora hay sitio: vuelve a su cubeta.', caso: 'Vuelve de la zona',
		porque: 'Si se quedara fuera, al buscarla veríamos sitio libre en su cubeta y diríamos que no está. Seguiría guardada, pero nadie la encontraría.',
		pregunta: { t: 'La cubeta {i} estaba llena y ahora le queda una plaza. ¿Hay que traer alguna clave de la zona?', opciones: ['Sí, una que es de esta cubeta', 'No, ninguna es de esta cubeta'] }
	},
	'eliminar.nadieVuelve': {
		t: 'La cubeta estaba llena, así que miramos la zona. Ninguna clave de allí es de la cubeta {i}, así que no vuelve ninguna.', caso: 'No vuelve ninguna',
		pregunta: { t: 'La cubeta {i} estaba llena y ahora le queda una plaza. ¿Hay que traer alguna clave de la zona?', opciones: ['Sí, una que es de esta cubeta', 'No, ninguna es de esta cubeta'] }
	},
	'hueco.cierra': {
		t: '{otra}, la última clave de {donde}, pasa al hueco. Así no queda ninguna plaza libre delante de una clave.', caso: 'Se cierra el hueco',
		porque: 'Dentro de una cubeta el orden no importa, así que basta con mover una clave. Y al llegar a una plaza libre se sabe que detrás no hay nada.',
		pregunta: { t: 'Hay un hueco en {donde}. Moviendo una sola clave, no puede quedar ninguna plaza libre delante de otra clave. ¿Cuál se mueve?' }
	},
	'pagina.suelta': {
		t: 'La página {n} de la cubeta {i} se había quedado vacía: la desenlazamos y desaparece.', caso: 'Página de menos',
		porque: 'Una página vacía obligaría a hacer una lectura que no sirve para nada.'
	},

	// ---- Insertar varias ----
	'cargar.inicio': { t: 'Claves que esperan: {cuantas}. De cada una veremos solo dónde acaba.' },
	'cargar.cabe': { t: '{clave} cabe en su cubeta, la {i}.' },
	'cargar.desborda': { t: 'La cubeta de {clave} es la {i}, pero está llena. {clave} acaba en {sitio}.', caso: 'Se desborda' },
	'cargar.repetida': { t: '{clave} ya estaba en la tabla: no se añade otra vez.' },
	'cargar.fuera': { t: 'La cubeta de {clave} es la {i}. No queda sitio en ella ni en la zona de desbordamiento: {clave} se queda fuera.', caso: 'Sin sitio' },
	'cargar.tope': {
		t: 'La cubeta de {clave} es la {i}. Sus páginas están llenas y en el dibujo no caben más: {clave} se queda fuera.', caso: 'Cadena demasiado larga',
		porque: 'En un disco de verdad se podría enlazar otra página.'
	},
	'cargar.fin': {
		t: 'Claves que han llegado: {cuantas}. En {propio} hay ahora {dentro}. En el desbordamiento, {desbordadas}.',
		porque: 'Cuantas menos desbordadas, más rápidas son las búsquedas. Prueba las mismas claves con otro número de cubetas o de plazas y compara.'
	}
};
