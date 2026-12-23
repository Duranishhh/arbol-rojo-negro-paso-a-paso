const PRIMERO = {
	t: 'Toca el hueco que empieza en la {hueco}, de {hay}, y {bloque} ocupa {tam}. ¿Qué hacemos?',
	opciones: ['Ponerlo ahí', 'Pasar al siguiente hueco', 'Apuntarlo y mirar los demás, por si hay otro más justo']
};
const MEJOR = {
	t: 'Toca el hueco que empieza en la {hueco}, de {hay}, y {bloque} ocupa {tam}. ¿Qué hacemos?',
	opciones: ['Apuntarlo como el mejor y seguir mirando', 'Descartarlo', 'Ponerlo ahí sin mirar más']
};
const VECINOS = {
	t: 'Donde estaba {bloque} hay un hueco nuevo. ¿Se junta con algún otro?',
	opciones: ['No, con ninguno', 'Con el de su izquierda', 'Con el de su derecha', 'Con los dos']
};
const TAMANO = { t: '{bloque} ocupa {tam}. ¿Qué tamaño de trozo necesita?' };
const ELEGIR = { t: '{bloque} necesita un trozo de {justo}. ¿De qué hueco saldrá?' };
const LISTAS = 'Hay una lista de huecos para cada tamaño. Se mira la del tamaño justo y, si está vacía, la del siguiente, así que se encuentra enseguida.';
const PARTIR = {
	t: 'El hueco elegido es de {hay} y {bloque} necesita uno de {justo}. ¿Qué toca?',
	opciones: ['Partirlo en dos mitades', 'Dárselo entero']
};
const COMPANERO = {
	t: 'El hueco es de {tam} y su compañero empieza en la {b}. ¿Se juntan?',
	opciones: ['Sí: el compañero está libre y entero', 'No: el compañero está en uso', 'No: el compañero está partido']
};

export default {
	// ---- Explicar el dibujo ------------------------------------------------------
	'explicar.tira': { t: 'Esto es la memoria: {total} seguidas, numeradas de la 0 a la {ultima}. Los programas piden trozos y, cuando acaban con ellos, los devuelven.' },
	'explicar.bloque': { t: '{bloque} es un bloque: alguien pidió {tam} y nadie más puede usarlas hasta que se devuelvan. Cuantas más ocupa, más ancho se dibuja.' },
	'explicar.hueco': { t: 'Los trozos sin letra son huecos: casillas que nadie usa. El que empieza en la {hueco} tiene {hay}.' },
	'explicar.sinHuecos': { t: 'No hay ningún hueco: todas las casillas están en uso.' },
	'explicar.lista': {
		t: 'Las flechas unen los huecos por orden, de izquierda a derecha. Para buscar sitio se siguen, sin pasar por los bloques.',
		porque: 'Esta lista no gasta memoria: cada hueco lleva escrito dentro, en sus propias casillas, su tamaño y dónde empieza el siguiente.'
	},
	'compa.explicar.tamanos': {
		t: 'Aquí no se dan trozos de cualquier medida. Solo de {tamanos}, y todos, menos el mayor, salen de partir otro por la mitad.',
		porque: 'Con tan pocos tamaños, encontrar un hueco y volver a juntar trozos es cuestión de unas pocas cuentas.'
	},
	'compa.explicar.arbol': {
		t: 'Arriba se ve de dónde salió cada trozo. Este {tam} se partió en dos mitades de {mitad}, que son compañeras. Solo dos compañeras pueden volver a juntarse.'
	},
	'compa.explicar.sobra': { t: 'El bloque {bloque} recibió un trozo de {tam}, pero solo pidió {usa}. Lo rayado está reservado y no lo usa nadie.' },

	'vaciar.nada': { t: 'No hay ningún bloque que devolver: la memoria ya es un solo hueco de {total}.' },
	'vaciar': { t: 'Se devuelven todos los bloques. La memoria vuelve a ser un solo hueco de {total}.' },

	// ---- Buscar sitio: primer ajuste -----------------------------------------------
	'primero.pedir': {
		t: 'Hay que buscar sitio para {bloque}, que ocupa {tam}. Seguiremos las flechas y pararemos en el primer hueco donde quepa.',
		porque: 'Tienen que ser casillas seguidas. Al programa solo se le da el número de la primera, y él cuenta con que las demás van detrás.'
	},
	'primero.corto': { t: 'El hueco que empieza en la {hueco} tiene {hay}: {bloque} no cabe. Pasamos al siguiente.', pregunta: PRIMERO },
	'primero.cortoUltimo': { t: 'El hueco que empieza en la {hueco} tiene {hay}: {bloque} no cabe, y ya no hay más huecos.' },
	'primero.cabe': {
		t: 'El hueco que empieza en la {hueco} tiene {hay}: {bloque} cabe. No hace falta mirar más.', pregunta: PRIMERO,
		porque: 'Aunque más adelante hubiera un hueco más justo, buscarlo lleva tiempo. Aquí se prefiere acabar pronto.'
	},

	// ---- Buscar sitio: mejor ajuste --------------------------------------------------
	'mejor.pedir': {
		t: 'Hay que buscar sitio para {bloque}, que ocupa {tam}. Miraremos los huecos uno a uno y elegiremos aquel donde menos sobre.',
		porque: 'La idea es no gastar un hueco grande en un bloque pequeño: el grande puede hacer falta después.'
	},
	'mejor.corto': { t: 'El hueco que empieza en la {hueco} tiene {hay}: {bloque} no cabe.', pregunta: MEJOR },
	'mejor.primero': {
		t: 'El hueco que empieza en la {hueco} tiene {hay}: {bloque} cabe. De momento es el mejor de los que hemos visto.', pregunta: MEJOR
	},
	'mejor.gana': { t: 'El hueco que empieza en la {hueco} tiene {hay}: también cabe, y sobra menos que en el de la {antes}. Este pasa a ser el mejor.', pregunta: MEJOR },
	'mejor.pierde': { t: 'El hueco que empieza en la {hueco} tiene {hay}: cabe, pero no es más justo que el de la {antes}. Lo dejamos.', pregunta: MEJOR },
	'mejor.justo': {
		t: 'El hueco que empieza en la {hueco} tiene {hay}, justo lo que ocupa {bloque}. No puede haber otro mejor, así que dejamos de buscar.', caso: 'Ajuste exacto', pregunta: MEJOR
	},
	'mejor.elegido': {
		t: 'No quedan huecos por mirar. El más justo es el de la {hueco}, de {hay}: ahí va {bloque}.',
		porque: 'Para saber cuál es el mejor hay que haberlos visto todos. Es el precio de elegir bien.'
	},

	// ---- Colocar -------------------------------------------------------------------------
	'colocar.sobra': {
		t: '{bloque} se pone al principio del hueco. Lo que sobra, {sobra}, sigue libre: es un hueco más pequeño.', caso: 'Sobra sitio',
		porque: 'Si se le diera el hueco entero, lo que sobra quedaría reservado sin que nadie lo usara.'
	},
	'colocar.justo': {
		t: '{bloque} llena el hueco entero. Ese hueco ya no existe, así que las flechas dejan de pasar por ahí.', caso: 'Hueco lleno'
	},

	'falla.imposible': { t: '{bloque} ocupa {tam} y toda la memoria tiene {total}. No puede caber de ninguna manera.' },
	'falla.llena': { t: 'No queda ni una casilla libre: {bloque}, que ocupa {tam}, se queda sin sitio. Habría que liberar algo antes.', caso: 'Memoria llena' },
	'falla.falta': { t: '{bloque} no cabe. Ocupa {tam}, y entre todos los huecos solo suman {libres}.', caso: 'Falta memoria' },
	'falla.separados': {
		t: '{bloque} ocupa {tam} y en total hay {libres} libres, pero no cabe: están separadas, y el hueco mayor tiene {mayor}.', caso: 'Fragmentación',
		porque: 'A esto se le llama fragmentación externa: el sitio libre está repartido en huecos sueltos. No se pueden mover los bloques para juntarlos: los programas tienen apuntado en qué casilla empieza cada uno, y dejarían de encontrarlos.'
	},

	// ---- Liberar -------------------------------------------------------------------------
	'liberar.noEsta': { t: 'No hay ningún bloque {bloque} que devolver.' },
	'liberar.elegido': {
		t: 'El bloque {bloque}, de {tam}, ya no hace falta. Vamos a devolverlo.',
		porque: 'Quien lo devuelve solo dice en qué casilla empieza. El tamaño lo tiene apuntado el que reparte la memoria.'
	},
	'liberar.hueco': {
		t: 'Donde estaba {bloque} hay ahora un hueco. Entra en la lista en el lugar que le toca por su posición.',
		porque: 'Con la lista ordenada, el hueco anterior y el siguiente son los más cercanos en la memoria. Basta con mirar esos dos para saber si alguno lo toca.'
	},
	'unir.nadie': { t: 'Ningún hueco toca al que dejó {bloque}: se queda como está, con {hay}.', caso: 'Sin huecos al lado', pregunta: VECINOS },
	'unir.derecha': {
		t: 'A su derecha, pegado, hay otro hueco de {otro}. Se juntan en uno solo de {total}.', caso: 'Hueco a la derecha', pregunta: VECINOS,
		porque: 'Si siguieran por separado, un bloque de {total} no cabría en ninguno de los dos, aunque las casillas libres vayan seguidas.'
	},
	'unir.izquierda': {
		t: 'A su izquierda, pegado, hay otro hueco de {otro}. Se juntan en uno solo de {total}.', caso: 'Hueco a la izquierda', pregunta: VECINOS,
		porque: 'Si siguieran por separado, un bloque de {total} no cabría en ninguno de los dos, aunque las casillas libres vayan seguidas.'
	},
	'unir.tambien': { t: 'Y a su izquierda hay otro más, de {otro}. También se junta: de tres huecos queda uno, de {total}.', caso: 'Huecos a los dos lados' },

	// ---- Compañeros: reservar ---------------------------------------------------------------
	'compa.pedir': { t: 'Hay que buscar sitio para {bloque}, que ocupa {tam}. Pero aquí solo se dan trozos de {tamanos}.' },
	'compa.redondea': {
		t: 'Se redondea hacia arriba: {bloque} necesita un trozo de {justo}, el más pequeño en el que cabe.', pregunta: TAMANO,
		porque: 'Se pierden las casillas que sobran. A cambio, todos los trozos encajan entre sí al partirlos y al juntarlos.'
	},
	'compa.exacto': { t: 'Hay un tamaño que le viene justo: {bloque} necesita un trozo de {justo}.', pregunta: TAMANO },
	'compa.elige': {
		t: 'De los huecos en los que cabe un trozo de {justo}, el más pequeño es el que empieza en la {hueco}, de {hay}.',
		pregunta: ELEGIR, porque: LISTAS
	},
	'compa.unico': {
		t: 'Solo hay un hueco en el que cabe un trozo de {justo}: el que empieza en la {hueco}, de {hay}.',
		pregunta: ELEGIR, porque: LISTAS
	},
	'compa.empate': {
		t: 'Los huecos más pequeños en los que cabe un trozo de {justo} son de {hay}, y hay {iguales}. Da igual cuál: cogemos el primero, el que empieza en la {hueco}.',
		porque: LISTAS
	},
	'compa.parte': {
		t: 'Un trozo de {hay} es demasiado. Se parte en dos mitades de {mitad}, que se llaman compañeras: una empieza en la {a} y la otra, en la {b}.', pregunta: PARTIR,
		porque: 'Se parte siempre por la mitad, nunca por donde haga falta. Así se sabe sin apuntarlo quién es el compañero de cada trozo.'
	},
	'compa.entra': { t: '{bloque} se queda con el trozo de {hay} y lo usa entero.', caso: 'Justo', pregunta: PARTIR },
	'compa.sobra': {
		t: '{bloque} se queda con el trozo de {hay}, pero solo usa {tam}. Lo rayado, {sobra}, queda reservado sin que nadie lo use.', caso: 'Sobra dentro', pregunta: PARTIR,
		porque: 'A esto se le llama fragmentación interna: el sitio perdido no está entre los bloques, sino dentro de ellos.'
	},
	'compa.falta': { t: 'No hay ningún hueco de {justo} ni mayor: {bloque} no cabe. Entre todos suman {libres}.', caso: 'Falta memoria' },
	'compa.separados': {
		t: 'Los huecos suman {libres}, pero el mayor es de {mayor}. {bloque} necesita un trozo entero de {justo}, así que no cabe.', caso: 'Fragmentación',
		porque: 'Dos huecos seguidos tampoco valen si no son compañeros: aquí no se juntan, aunque se toquen.'
	},

	// ---- Compañeros: liberar ------------------------------------------------------------------
	'compa.libre': {
		t: 'El trozo de {bloque} vuelve a ser un hueco de {tam}. Miramos a su compañero, la otra mitad del trozo del que salió, que empieza en la {b}.',
		porque: 'No hay que buscarlo. Un trozo de {tam} que empieza en la {a} tiene su compañero {tam} {tam|casilla|casillas} más allá o más acá, según qué mitad sea.'
	},
	'compa.une': {
		t: 'El compañero, el de la {b}, está libre y entero. Se juntan, y vuelve a haber un trozo de {doble} como antes de partirlo.', caso: 'Compañero libre', pregunta: COMPANERO
	},
	'compa.sigue': {
		t: 'Este nuevo hueco también tiene compañero, el de la {b}, y está libre. Se juntan otra vez: ya es de {doble}.', caso: 'Compañero libre', pregunta: COMPANERO,
		porque: 'Una sola devolución puede deshacer varias particiones seguidas. Como mucho, tantas como tamaños hay.'
	},
	'compa.enUso': { t: 'El compañero de este hueco, el de la {b}, está en uso. No se juntan, y aquí se acaba.', caso: 'Compañero en uso', pregunta: COMPANERO },
	'compa.partido': {
		t: 'El compañero de este hueco empieza en la {b}, pero está partido y algo de él sigue en uso. No se juntan, y aquí se acaba.', caso: 'Compañero partido', pregunta: COMPANERO
	},
	'compa.vecino': {
		t: 'El compañero, el de la {b}, está {estado}. El hueco de la {vecino} también toca a este y es igual de grande, pero salió de partir otro trozo: no se juntan.', caso: 'Vecino, no compañero', pregunta: COMPANERO,
		porque: 'Si se juntaran, saldría un trozo que no viene de partir ninguno por la mitad, y después no se sabría con quién juntarlo.'
	},
	'compa.entera': { t: 'El trozo de {bloque} era la memoria entera. Vuelve a ser un hueco de {total} y no tiene compañero con quien juntarse.' }
};
