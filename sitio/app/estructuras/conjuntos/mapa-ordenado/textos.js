const POR_QUE_DOBLE = 'No ha hecho falta recorrer la fila: cada entrada sabe quién va delante y quién va detrás. Para eso son los enlaces en los dos sentidos.';
const POR_QUE_NO_SE_MUEVE = 'La clave llegó cuando llegó. Poner otro valor no la hace nueva, así que conserva su sitio. Para mandarla al final hay que quitarla y volver a ponerla.';

export default {
	'vacio': { t: 'El mapa está vacío: no hay nada que recorrer.' },
	'vaciar': { t: 'El mapa se queda sin entradas.' },
	'lleno': { t: 'El dibujo admite {maximo} entradas, así que {clave} se queda fuera. En memoria cabrían más.' },

	// ---- La cubeta y su cadena ----
	'cubeta': {
		t: 'El resto de dividir {clave} entre {m} es {i}: a la clave {clave} le toca la cubeta {i}.',
		porque: 'El resto siempre está entre 0 y {ultima}, y para la misma clave sale siempre igual. Por eso basta con mirar esa cubeta.',
		pregunta: { t: 'Hay {m} cubetas, de la 0 a la {ultima}. ¿Cuál le toca a {clave}?' }
	},
	'cubeta.no': { t: 'En la cubeta {i} no está {clave}, y no puede estar en otra: esa clave no está en el mapa.', caso: 'No está' },
	'cadena.otra': { t: 'En esa cubeta está {otra}, que no es {clave}. Seguimos por su cadena, la línea discontinua.' },
	'cadena.ultima': { t: 'En esa cubeta está {otra}, que no es {clave}, y detrás no hay ninguna más: ahí acaba su cadena.' },

	// ---- Poner ----
	'poner.nueva': {
		t: '{clave} no estaba. Se crea su entrada, con su valor, {valor}. Falta engancharla en dos sitios: en su cubeta y al final de la fila.', caso: 'Clave nueva',
		pregunta: { t: '{clave} no está en el mapa, así que se añade. ¿En qué parte de la fila irá?', opciones: ['Al principio, delante de todas', 'Al final, detrás de todas', 'En medio, entre una menor y una mayor'] }
	},
	'poner.enCubeta': { t: 'Primero, en la tabla: la cubeta {i} pasa a señalar a {clave}. Ya se la puede encontrar con la cuenta.' },
	'poner.enCadena': {
		t: 'Primero, en la tabla. La cubeta {i} ya tenía entradas, así que {clave} se añade al final de su cadena, detrás de {a}.', caso: 'Colisión',
		porque: 'Dos claves distintas pueden dar el mismo resto. Las que coinciden forman una cadena y no se pierde ninguna.'
	},
	'poner.cambia': {
		t: '{clave} ya estaba. Cambia su valor, de {viejo} a {nuevo}, y la entrada se queda donde estaba.', caso: 'Clave repetida', porque: POR_QUE_NO_SE_MUEVE,
		pregunta: { t: 'Llega {clave}, que ya está en el mapa, con otro valor. ¿Dónde queda su entrada?', opciones: ['En el mismo sitio, con el valor cambiado', 'Al final, como si acabara de llegar'] }
	},
	'poner.cambiaPorUso': { t: '{clave} ya estaba. Cambia su valor, de {viejo} a {nuevo}.', caso: 'Clave repetida' },

	// ---- La fila ----
	'fila.unica': { t: 'Después, en la fila. Está vacía, así que {clave} es a la vez la primera y la última.', caso: 'La única' },
	'fila.anterior': {
		t: 'Después, en la fila. {clave} va detrás de la última, así que su anterior es {a}.',
		porque: 'La fila une todas las entradas, estén en la cubeta que estén. Como hay un puntero a la última, no hay que recorrerla.'
	},
	'fila.siguiente': { t: 'El siguiente de {a} pasa a ser {clave}, que ahora es la última de la fila.' },
	'fila.saltaSiguiente': { t: 'En la fila, el siguiente de {a} pasa a ser {b}, sin pasar por {clave}.', porque: POR_QUE_DOBLE, caso: 'En medio' },
	'fila.saltaAnterior': { t: 'Y el anterior de {b} pasa a ser {a}. La fila ya no pasa por {clave}.', porque: POR_QUE_DOBLE, caso: 'En medio' },
	'fila.nuevaPrimera': { t: '{clave} iba la primera de la fila. Ahora la fila empieza en {b}, que ya no tiene anterior.', caso: 'La primera' },
	'fila.nuevaUltima': { t: '{clave} iba la última de la fila. Ahora la fila termina en {a}, que ya no tiene siguiente.', caso: 'La última' },
	'fila.vacia': { t: '{clave} era la única de la fila, que se queda vacía.', caso: 'La única' },

	// ---- Buscar ----
	'buscar.si': {
		t: 'Aquí está {clave}. Su valor es {valor}. Comparaciones: {veces}.', caso: 'Encontrada',
		porque: 'Para buscar solo se usan la cuenta y la cadena de su cubeta. La fila no interviene: sirve para recorrer.'
	},
	'buscar.valor': {
		t: 'El valor de {clave} es {valor}. Casillas de los índices que se han mirado: {veces}.', caso: 'Encontrada',
		porque: 'Se llega con la cuenta, sin repasar las entradas una a una.'
	},

	// ---- Orden de uso ----
	'uso.seMueve': {
		t: '{clave} se acaba de usar, así que tiene que pasar al final de la fila.', caso: 'Orden de uso',
		porque: 'Así, al principio de la fila queda siempre la que hace más tiempo que no se usa. Es la que descarta una caché cuando le falta sitio.',
		pregunta: { t: 'La fila va por orden de uso, y {clave} se acaba de usar. ¿Qué pasa con ella?', opciones: ['Se queda donde está', 'Pasa al final'] }
	},
	'uso.yaEsLaUltima': { t: '{clave} se acaba de usar, pero ya era la última de la fila: no hay nada que mover.', caso: 'Orden de uso' },
	'uso.anterior': { t: '{clave} se va al final: su anterior pasa a ser {a}, y ya no tiene siguiente.', caso: 'Orden de uso' },

	// ---- Quitar ----
	'quitar.esta': { t: 'Aquí está {clave}. Hay que soltarla de los dos sitios: de su cubeta y de la fila.' },
	'cubeta.vacia': { t: 'En la tabla, {clave} estaba sola en la cubeta {i}, que se queda vacía.' },
	'cubeta.salta': { t: 'En la tabla, la cubeta {i} pasa a señalar a {b}, la que venía detrás en su cadena.' },
	'cadena.salta': { t: 'En la cadena de la cubeta {i}, {a} pasa a señalar a {b} y se salta {clave}.' },
	'cadena.termina': { t: '{clave} era la última de la cadena de la cubeta {i}, que ahora termina en {a}.' },
	'quitar.fin': { t: 'Nadie señala ya a {clave} y su memoria se libera. Entradas que quedan: {quedan}.' },

	// ---- Recorrer la fila ----
	'recorrer.primera': { t: 'Empezamos por la primera de la fila: {clave}, con valor {valor}. Las cubetas no hace falta mirarlas.' },
	'recorrer.visita': { t: 'Su enlace siguiente lleva a {clave}, con valor {valor}.' },
	'recorrer.ultima': { t: 'Llegamos a {clave}, con valor {valor}. No tiene siguiente: aquí termina la fila.' },
	'recorrer.unica': { t: 'La fila solo tiene una entrada: {clave}, con valor {valor}. Las cubetas no hace falta mirarlas.' },
	'recorrer.finUna': { t: 'Ha salido {claves}, la única entrada del mapa.' },
	'recorrer.fin': {
		t: 'Han salido {claves}: el orden en que llegaron. Cubeta por cubeta habrían salido {porCubetas}.',
		porque: 'Orden de llegada no es de menor a mayor. Este mapa recuerda quién llegó antes, no quién es más pequeño.'
	},
	'recorrer.finPorUso': { t: 'Han salido {claves}: primero la que hace más tiempo que no se usa y, al final, la más reciente.' },

	// ---- La tabla de índices ----
	'indices.natural': {
		t: 'El resto de dividir {clave} entre {m} es {i}: empezamos por la casilla {i} de los índices.',
		porque: 'El resto siempre está entre 0 y {ultima}. Los índices no guardan claves: solo dicen en qué entrada hay que mirar.',
		pregunta: { t: 'Hay {m} casillas de índices, de la 0 a la {ultima}. ¿Por cuál empezamos con {clave}?' }
	},
	'indices.vacia': {
		t: 'La casilla {i} está vacía, así que {clave} no está en el mapa.', caso: 'No está',
		porque: 'Al guardar una clave se toma la primera casilla libre de su camino. Si {clave} estuviera, no habríamos llegado a una vacía sin encontrarla.'
	},
	'indices.esta': { t: 'La casilla {i} dice {posicion}, y en la entrada {posicion} está {clave}: es la que buscábamos.' },
	'indices.otra': {
		t: 'La casilla {i} dice {posicion}, y en la entrada {posicion} está {otra}, no {clave}. Probamos con la casilla de al lado.', caso: 'Colisión',
		porque: 'Aquí no hay cadenas. Si una casilla está ocupada, la clave se apunta en la siguiente libre, y al buscarla se sigue el mismo camino.'
	},
	'indices.lapida': {
		t: 'En la casilla {i} hay una lápida, la marca de una clave que se quitó. {clave} puede estar más adelante: seguimos.', caso: 'Lápida',
		porque: 'Si {clave} se guardó cuando esa casilla estaba ocupada, se apuntó más adelante. Pararse aquí sería darla por perdida.'
	},
	'indices.vuelta': { t: 'La {ultima} era la última casilla: seguimos por el principio, por la 0.' },

	// ---- Poner en el mapa compacto ----
	'entradas.alFinal': {
		t: '{clave} y su valor, {valor}, se guardan en la entrada {posicion}, la primera que está sin usar.', caso: 'Clave nueva',
		porque: 'Las entradas no dependen de la cuenta: se van llenando según llegan. Los huecos no se aprovechan: así, leerlas seguidas da el orden de llegada.',
		pregunta: { t: '{clave} es nueva. ¿En qué entrada se guarda?' }
	},
	'indices.apunta': { t: 'Y en la casilla {i} de los índices se apunta un {posicion}: la entrada en la que ha quedado.' },
	'indices.apuntaEnLapida': {
		t: 'Se apunta un {posicion} en la casilla {i}, donde estaba la lápida: ya hemos comprobado que {clave} no estaba más adelante.', caso: 'Lápida',
		porque: 'La lápida se puede usar, pero solo después de comprobar que {clave} no estaba. Si no, podría quedar apuntada dos veces.'
	},

	// ---- Rehacer la tabla ----
	'rehacer.aviso': {
		t: 'No queda sitio detrás de la última entrada. Hay que hacer otra tabla antes de guardar {clave}. Entradas que quedan: {vivas}. Huecos: {huecos}.', caso: 'Sin sitio',
		porque: 'Se usan como mucho dos tercios de las casillas de índices. Con la tabla más llena, las colisiones se harían muy frecuentes.'
	},
	'rehacer.sinHuecos': {
		t: '{vivas|La entrada que queda se copia al principio|Las entradas que quedan se copian seguidas, en el mismo orden}, y {vivas|no queda ningún hueco|los huecos desaparecen}. Los índices empiezan vacíos, con {m} casillas.', caso: 'Tabla nueva',
		porque: 'El tamaño se elige según cuántas entradas quedan. Si son pocas, basta con quitar los huecos y la tabla no crece.'
	},
	'rehacer.desdeCero': { t: 'No queda ninguna entrada que copiar: los huecos desaparecen y los índices empiezan vacíos, con {m} casillas.', caso: 'Tabla nueva' },
	'rehacer.copia': { t: 'Las entradas se copian en el mismo orden, y ahora caben {capacidad}. Los índices empiezan vacíos, con {m} casillas.', caso: 'Tabla nueva' },
	'rehacer.indices': {
		t: 'Cada clave repite su cuenta, dividiendo entre {m}, y en los índices se apunta dónde ha quedado.', caso: 'Tabla nueva',
		porque: 'Rehacer la tabla cuesta una vuelta entera, pero pasa pocas veces: antes han tenido que llegar muchas claves. Repartido entre todas, cada una paga muy poco.'
	},
	'rehacer.clave': { t: 'Volvemos a {clave}. Entre {m}, el resto es {natural}, y la primera casilla libre desde ahí es la {i}.' },

	// ---- Quitar del mapa compacto ----
	'entradas.hueco': {
		t: '{clave} sale de la entrada {posicion} y deja un hueco. Las de detrás no se mueven.',
		porque: 'Si se corrieran para taparlo, cambiarían de posición y habría que corregir los índices de todas ellas.',
		pregunta: { t: 'Hay que quitar {clave}, que está en la entrada {posicion}. ¿Qué hacen las que van detrás?', opciones: ['Se corren un sitio para tapar el hueco', 'Se quedan donde están'] }
	},
	'entradas.huecoFinal': {
		t: '{clave} sale de la entrada {posicion} y deja un hueco. Detrás no hay ninguna otra.',
		porque: 'El hueco se queda como está: la próxima clave que llegue irá detrás de él. Los huecos solo se quitan al hacer una tabla nueva.'
	},
	'indices.ponLapida': {
		t: 'En la casilla {i} de los índices se pone una lápida: una marca que dice «aquí hubo una clave».', caso: 'Lápida',
		porque: 'Si se dejara vacía, cortaría el camino de las claves que la encontraron ocupada y se apuntaron más adelante.'
	},

	// ---- Recorrer las entradas ----
	'entradas.lee': { t: 'Entrada {posicion}: clave {clave}, valor {valor}.' },
	'entradas.salta': { t: 'La entrada {posicion} es un hueco: se pasa de largo.' },
	'recorrer.finCompacto': {
		t: 'Han salido {claves}: el orden en que llegaron. Los índices no se han mirado; siguiéndolos habrían salido {porIndices}.',
		porque: 'Orden de llegada no es de menor a mayor. Este mapa recuerda quién llegó antes, no quién es más pequeño.'
	}
};
