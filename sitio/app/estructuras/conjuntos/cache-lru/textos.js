const SU_SITIO = { t: '{x} acaba de usarse. ¿Cambia su sitio en la lista?', opciones: ['Sí, pasa al principio', 'No, se queda donde está'] };
const A_QUIEN = 'La caché está llena. ¿A quién se olvida?';
const MANECILLA = { t: 'Ahora la manecilla mira a {x}. ¿Qué hace?', opciones: ['Le quita la marca y la deja quedarse', 'La olvida y aprovecha su casilla'] };

export default {
	'vaciar': { t: 'Se borra todo. La caché queda vacía y la cuenta de aciertos y fallos vuelve a cero.' },

	// ---- Consultar ----
	'consultar.acierto': {
		t: 'La clave {x} está en la tabla: es un acierto. La tabla lleva directamente a su entrada, y su dato es {dato}.', caso: 'Acierto',
		porque: 'Sin la tabla habría que recorrer la lista entrada por entrada. Con ella se llega de una vez, haya las que haya.'
	},
	'consultar.fallo': {
		t: 'La clave {clave} no está en la tabla: es un fallo. Quien la pide tendrá que ir a buscar el dato al almacén lento.', caso: 'Fallo',
		porque: 'Consultar no guarda nada: lo que hay en la caché sigue igual. Si después interesa conservar el dato, se guarda aparte.'
	},

	// ---- Guardar ----
	'guardar.existe': {
		t: 'La clave {x} ya está en la tabla: no necesita otra entrada. Su dato era {viejo} y ahora es {nuevo}.', caso: 'Clave que ya estaba',
		porque: 'Por eso se mira la tabla antes de hacer sitio. Al revés, se olvidaría a alguien sin necesidad.',
		pregunta: { t: 'La caché está llena y hay que guardar la clave {x}, que ya está dentro. ¿Se olvida a alguien?', opciones: ['Sí: no queda sitio', 'No: solo cambia su dato'] }
	},
	'guardar.hayHueco': { t: 'La clave {clave} no está en la tabla, y queda sitio. Entradas ocupadas: {n} de {capacidad}.', caso: 'Queda sitio' },
	'guardar.llena': {
		t: 'La clave {clave} no está en la tabla, y ya no queda sitio. Entradas ocupadas: {n} de {capacidad}. Hay que olvidar una.', caso: 'Caché llena',
		porque: 'Una caché es pequeña a propósito: así puede ser rápida. Lo que se olvida no se pierde, porque sigue en el almacén lento.'
	},

	// ---- A quién se olvida ----
	'lru.elige': {
		t: 'La última de la lista es {x}, la que lleva más tiempo sin usarse. Es la que se va.',
		porque: 'Lo que se ha usado hace poco suele volver a hacer falta pronto. Es una apuesta: suele salir bien, pero no siempre.',
		pregunta: { t: A_QUIEN }
	},
	'fifo.elige': {
		t: 'La última de la lista es {x}, la que llegó antes. Es la que se va, y nadie mira si se ha usado hace poco.',
		pregunta: { t: A_QUIEN }
	},
	'expulsar.salta': { t: 'Para sacar a {x} cambian sus dos vecinos. El siguiente de {a} pasa a ser {b}.' },
	'expulsar.vuelta': { t: 'Y el anterior de {b} pasa a ser {a}. Nadie de la lista señala ya a {x}.' },
	'expulsar.tabla': {
		t: 'La clave {x} se borra también de la tabla. Ya no queda nada que lleve a su entrada, y se libera.',
		porque: 'Cada entrada guarda su clave además del dato justo para esto: sin ella no se sabría qué borrar de la tabla.',
		pregunta: { t: '{x} ya está fuera de la lista. ¿Falta algo para olvidarla del todo?', opciones: ['Sí, borrar su clave de la tabla', 'No, con eso basta'] }
	},

	// ---- Mover al principio ----
	'lru.yaPrimera': { t: '{x} acaba de usarse, pero ya era la primera de la lista: no hay que mover nada.', caso: 'Ya era la primera' },
	'mover.salta': {
		t: '{x} acaba de usarse y le toca ir al principio. Primero se saca de su sitio: el siguiente de {a} pasa a ser {b}.',
		porque: 'Si cada entrada usada pasa al principio, al final queda siempre la que lleva más tiempo sin usarse. No hace falta apuntar ninguna hora.',
		pregunta: SU_SITIO
	},
	'mover.vuelta': {
		t: 'Y el anterior de {b} pasa a ser {a}. Nadie de la lista señala ya a {x}, pero la tabla sí: no se pierde.',
		porque: 'Con enlaces en los dos sentidos se conocen los dos vecinos al momento. Con una lista simple habría que recorrerla para encontrar al anterior.'
	},
	'mover.anterior': { t: 'Ahora {x} se coloca al principio. Primero sus propios enlaces: su anterior pasa a ser inicio.' },
	'enlazar.siguiente': {
		t: 'El siguiente de {x} pasa a ser {b}, que es lo que ahora va detrás de inicio.',
		porque: 'Inicio y fin son dos nodos fijos que no guardan datos. Gracias a ellos siempre hay un vecino a cada lado, también con la caché vacía.'
	},
	'enlazar.vecina': { t: 'Ahora los vecinos. El anterior de {b} pasa a ser {x}.' },
	'enlazar.inicio': { t: 'Y el siguiente de inicio pasa a ser {x}, que ya es la primera de la lista.' },

	// ---- Una entrada nueva ----
	'nueva.crea': { t: 'Se crea la entrada de {x}, con su clave y su dato, {dato}. Todavía no está en la lista.' },
	'nueva.anterior': {
		t: 'La recién llegada va al principio. Primero sus propios enlaces: el anterior de {x} es inicio.',
		pregunta: { t: '¿Por qué extremo de la lista entra {x}?', opciones: ['Por el principio, junto a inicio', 'Por el final, junto a fin'] }
	},
	'nueva.tabla': { t: 'La tabla anota la clave {x} con un enlace a su entrada. Entradas ocupadas: {n} de {capacidad}.' },

	// ---- FIFO ----
	'fifo.quieta': {
		t: '{x} acaba de usarse, pero no se mueve: aquí la lista guarda el orden de llegada.',
		porque: 'Es más sencillo, porque usar una entrada no cambia ningún enlace. A cambio, puede olvidar algo que se usa sin parar.',
		pregunta: SU_SITIO
	},

	// ---- Reloj ----
	'reloj.acierto': { t: 'La clave {x} está en la tabla: es un acierto. Su entrada está en la casilla {i}, y su dato es {dato}.', caso: 'Acierto' },
	'reloj.marca': {
		t: '{x} no se mueve de su casilla: solo se le pone la marca de usada.',
		porque: 'Poner una marca es mucho más barato que cambiar seis enlaces. Por eso los sistemas operativos prefieren esta idea para manejar la memoria.',
		pregunta: { t: '{x} acaba de usarse. ¿Qué cambia en el anillo?', opciones: ['Se le pone una marca', 'Pasa a otra casilla', 'La manecilla va hasta ella'] }
	},
	'reloj.yaMarcada': { t: '{x} ya tenía la marca de usada: no hay nada que cambiar.' },
	'reloj.perdona': {
		t: 'La manecilla mira a {x}, que tiene marca. Se la quita, pero la deja quedarse: es su segunda oportunidad.', caso: 'Segunda oportunidad',
		porque: 'La marca dice que se ha usado desde la última vez que pasó la manecilla. Si nadie vuelve a usarla, en la próxima pasada ya no la tendrá.',
		pregunta: MANECILLA
	},
	'reloj.elige': {
		t: 'La manecilla mira a {x}, que no tiene marca: nadie la ha usado desde la última pasada. Es la que se va.', caso: 'Sin marca',
		pregunta: MANECILLA
	},
	'reloj.vuelta': {
		t: 'Todas tenían marca y la han perdido. La manecilla ha dado la vuelta entera y está otra vez en {x}, ya sin marca: se va.', caso: 'Vuelta entera',
		porque: 'Si todas se han usado, la marca no ayuda a elegir. Entonces se va la primera que miró la manecilla, como en una cola.'
	},
	'reloj.borra': { t: 'La clave {x} se borra de la tabla y la casilla {i} queda libre.' },
	'reloj.entra': {
		t: '{x} entra en la casilla {i}, la que señala la manecilla, con su dato, {dato}. Lleva la marca, porque acaba de usarse.',
		porque: 'Hay versiones en las que se entra sin marca. Entonces, lo que se pide una sola vez se olvida antes.'
	},
	'reloj.anota': { t: 'La tabla anota que la clave {x} está en la casilla {i}.' },
	'reloj.avanza': { t: 'La manecilla avanza a la casilla {i}. Así, {x} será la última a la que vuelva a llegar.' },

	// ---- Pedir varias ----
	'pedir.entra': { t: 'Fallo: la clave {x} no estaba. Se trae del almacén lento y ocupa un sitio libre.' },
	'pedir.expulsa': { t: 'Fallo: la clave {x} no estaba. Se trae del almacén lento y, para hacerle sitio, se olvida la {olvidada}.' },
	'lru.pide': { t: 'Acierto: la clave {x} ya estaba. Queda la primera de la lista.' },
	'fifo.pide': { t: 'Acierto: la clave {x} ya estaba. No cambia de sitio.' },
	'reloj.pide': { t: 'Acierto: la clave {x} ya estaba. Queda con la marca de usada.' },
	'pedir.fin': {
		t: 'Listo. Peticiones: {n}. Aciertos: {aciertos}. Fallos: {fallos}.',
		porque: 'Cada acierto ahorra un viaje al almacén lento. Una forma de elegir a quién se olvida es mejor que otra si acierta más con las mismas peticiones.'
	}
};
