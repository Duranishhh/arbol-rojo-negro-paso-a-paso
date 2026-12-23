export default {
	// ---- Construir
	'construir.valores': {
		t: 'La primera fila son los propios valores. Un bloque de un solo valor tiene ese valor como mínimo, así que no hay nada que calcular.',
		porque: 'Vamos a apuntar por adelantado el mínimo de muchos bloques de valores seguidos. Luego, para saber el mínimo de un tramo cualquiera, bastará con mirar lo apuntado.'
	},
	'fila.nueva': {
		t: 'Añadimos la fila de los bloques de {largo}. Cada casilla está en la columna donde empieza su bloque; {casillas|el único|el último} que cabe empieza en la posición {ultima}.',
		porque: 'Un bloque que empezara más a la derecha se saldría de los valores. Por eso cada fila es más corta que la anterior y la tabla tiene forma de escalera.'
	},
	'bloque.pareja': {
		t: 'El bloque de 2 que empieza en la posición {inicio} junta {primera} y {segunda}. Apuntamos el menor: {menor}.'
	},
	'bloque.junta': {
		t: 'El bloque de {largo} que empieza en {inicio} junta dos de {mitad}: el que empieza en {inicio}, con mínimo {primera}, y el que empieza en {otro}, con mínimo {segunda}. Apuntamos el menor: {menor}.',
		porque: 'El menor de todo el bloque está en una mitad o en la otra, y el mínimo de cada mitad ya estaba apuntado en la fila de arriba. Con una sola comparación queda resuelto, mida lo que mida.',
		pregunta: {
			t: 'Falta el bloque de {largo} que empieza en {inicio}. ¿Qué dos bloques de {mitad} lo forman?',
			opciones: ['Los que empiezan en {inicio} y en {vecina}', 'Los que empiezan en {inicio} y en {otro}']
		}
	},
	'bloque.resto': {
		t: 'Los demás de la fila, del que empieza en {desde} al que empieza en {hasta}, salen igual: el menor de dos bloques seguidos de la fila de arriba.'
	},
	'construir.fin': {
		t: 'El siguiente bloque mediría {largo} y no cabe en {valores} {valores|valor|valores}: la tabla está completa, con {casillas} {casillas|casilla|casillas}.',
		porque: 'Como cada fila dobla el tamaño, hacen falta muy pocas: con un millón de valores serían 20 filas.'
	},

	// ---- El mínimo de un tramo
	'minimo.uno': { t: 'Un tramo de un solo valor: el mínimo es él mismo, {valor}. Está en la primera fila, en la posición {desde}.', caso: 'Un solo valor' },
	'minimo.pide': { t: 'Queremos el menor valor entre las posiciones {desde} y {hasta}, las dos incluidas. Son {largo} valores, pero no los vamos a recorrer: miraremos la tabla.' },
	'minimo.tamano': {
		t: 'Primero, qué fila mirar: la del bloque más grande que cabe en {largo} valores. Es la de {bloque}, porque el doble, {doble}, ya se saldría.',
		porque: 'El bloque más grande que cabe siempre ocupa más de la mitad del tramo. Por eso, como mucho, harán falta dos.',
		pregunta: { t: 'El tramo tiene {largo} valores. ¿Cuál es el bloque más grande de la tabla que cabe dentro?' }
	},
	'minimo.justo': {
		t: 'El tramo mide justo {bloque}: un solo bloque lo cubre entero, el que empieza en {desde}. Su casilla tiene la respuesta: {valor}.', caso: 'Tamaño justo'
	},
	'minimo.primero': {
		t: 'Ponemos un bloque de {bloque} pegado al principio del tramo: el que empieza en {desde}. Su mínimo es {valor}. {faltan|Falta|Faltan} por cubrir {faltan} {faltan|valor|valores}.'
	},
	'minimo.segundo': {
		t: 'Ponemos otro bloque de {bloque}, pegado al final. Para acabar en la posición {hasta} tiene que empezar en la {segundo}. Su mínimo es {valor}.',
		porque: 'Justo detrás del primero no puede ir, porque se saldría del tramo y podría traer un valor que no nos han pedido.',
		pregunta: {
			t: 'Hace falta otro bloque de {bloque} para cubrir hasta la posición {hasta}, sin salirse. ¿Dónde empieza?',
			opciones: ['En la {siguiente}, justo detrás del primero', 'En la {segundo}, aunque pise al primero']
		}
	},
	'minimo.solape': {
		t: 'Los dos bloques se pisan en {cuantos} {cuantos|posición|posiciones}. No pasa nada: mirar un valor dos veces no cambia cuál es el menor.',
		porque: 'El menor de 5 y 5 es 5. También funciona con el máximo. Con una suma no, porque lo repetido se contaría dos veces.',
		pregunta: { t: 'Hay valores que están en los dos bloques. ¿Estropea eso el mínimo?', opciones: ['Sí: hay que quitar los repetidos', 'No: el menor sigue siendo el mismo'] }
	},
	'minimo.fin': {
		t: 'El menor de {primero} y {otro} es {total}. Ese es el mínimo del tramo, y solo hemos mirado dos casillas de la tabla.',
		porque: 'Entre los dos bloques están todos los valores del tramo y ninguno de fuera. Daría igual que el tramo tuviera un millón: seguirían siendo dos casillas.'
	},
	'minimo.empate': {
		t: 'Los dos bloques dicen {total}, así que ese es el mínimo del tramo. Solo hemos mirado dos casillas de la tabla.',
		porque: 'Puede ser el mismo valor, si está en la parte que comparten, o dos iguales en sitios distintos. Para el mínimo da lo mismo.'
	},

	// ---- El mismo truco, con sumas
	'suma.bloques': {
		t: 'Imagina que la tabla guardara sumas. Para sumar de la posición {desde} a la {hasta} usaríamos los mismos dos bloques de {bloque}: uno suma {primero} y el otro, {otro}.'
	},
	'suma.mal': {
		t: 'Juntos dan {total}, pero el tramo suma {buena}. {cuantos|El valor compartido se ha|Los valores compartidos se han} contado dos veces, y {cuantos|vale|suman} {repetido}.',
		porque: 'El truco de pisarse solo vale cuando repetir no cambia el resultado, como con el mínimo o el máximo. Para sumar tramos están las sumas prefijas.',
		pregunta: { t: 'Un bloque suma {primero} y el otro, {otro}. Si los juntamos, ¿sale la suma del tramo?', opciones: ['Sí: entre los dos lo cubren entero', 'No: sale de más', 'No: sale de menos'] }
	},
	'suma.justo': {
		t: 'Con una tabla de sumas, este tramo saldría bien: mide justo {bloque} y lo cubre un solo bloque, que suma {suma}. Nada se repite.', caso: 'Tamaño justo'
	}
};
