const DONDE = {
	t: 'Toca mirar la fila {fila}, {final}. Buscamos la primera que empiece por {patron}. ¿Qué nos dice esta?',
	opciones: ['Va después: hay que mirar más arriba', 'Va antes: hay que mirar más abajo', 'Ya empieza así: la primera puede ser ella']
};

export default {
	'sinTexto': { t: 'Todavía no hay ningún texto con el que trabajar. Pon uno con «{boton}».' },

	// ---- Listar y ordenar ----
	'lista.entero': {
		t: 'Vamos a escribir todos los finales de {texto}, uno por fila. El primero es el texto entero, que empieza en la posición 0.',
		porque: 'Un final, o sufijo, es lo que queda del texto desde una posición hasta que se acaba.'
	},
	'lista.unico': { t: 'Con una sola letra no hay más finales. La tabla ya está en orden.', caso: 'Una letra' },
	'lista.todos': {
		t: 'Quitamos la primera letra y queda otro final, {segundo}. Seguimos igual hasta la última. Son {cuantos}, y apuntamos en qué posición empieza cada uno.',
		porque: 'Cualquier trozo del texto es el principio de alguno de sus finales. Por eso, teniendo todos los finales a mano, se puede encontrar cualquier trozo.'
	},
	'ordena.primera': {
		t: 'Ahora los ponemos en orden alfabético, como en un diccionario. De momento miramos solo la primera letra de cada uno.'
	},
	'ordena.empate': {
		t: '{cuantas} finales empiezan por {letra} y empatan. Deciden las letras siguientes: {primera} va antes que {segunda}.',
		porque: 'Se comparan letra a letra hasta la primera distinta.',
		caso: 'Empate',
		pregunta: { t: 'Hay {cuantas} finales que empiezan por {letra}. De estos, ¿cuál va primero?' }
	},
	'ordena.acaba': {
		t: '{cuantas} finales empiezan por {letra} y empatan. {segunda} empieza igual que {primera}, pero {primera} se acaba antes: va primero.',
		porque: 'Es la regla del diccionario: «sol» va antes que «solar». Dos finales nunca empatan del todo, porque cada uno tiene un largo distinto.',
		caso: 'Uno se acaba antes',
		pregunta: { t: 'Hay {cuantas} finales que empiezan por {letra}. De estos, ¿cuál va primero?' }
	},
	'guardado': {
		t: 'Ya están en orden. Se guarda solo la columna de posiciones: {posiciones}. Eso es el arreglo de sufijos.',
		porque: 'Los finales no hace falta escribirlos: sabiendo dónde empieza uno, se lee del propio texto. Con un millón de letras se guardan un millón de números, y no medio billón de letras.'
	},

	// ---- Comparar vecinos ----
	'vecinos.inicio': {
		t: 'Vamos a contar cuántas letras del principio tiene iguales cada fila y la de encima. Empezamos por el final de la posición 0 y seguimos el orden del texto.',
		porque: 'Ir en el orden del texto, y no de arriba abajo, permite aprovechar cada cuenta en la siguiente. Se llama método de Kasai.'
	},
	'vecinos.arriba': { t: 'El final de la posición {inicio}, {final}, está en la primera fila. No tiene a nadie encima: apuntamos 0.', caso: 'La primera fila' },
	'vecinos.ninguna': { t: 'Posición {inicio}: {final} tiene encima a {vecino}. Ni la primera letra es igual: apuntamos 0.' },
	'vecinos.cuenta': { t: 'Posición {inicio}: {final} tiene encima a {vecino}. {total|Coincide|Coinciden} {total} {total|letra|letras} del principio.' },
	'vecinos.aprovecha': {
		t: '{final} es el final anterior sin su primera letra. De las {antes} iguales de antes, {seguras} {seguras|sigue segura|siguen seguras}. Miramos desde ahí: con {vecino} {total|coincide|coinciden} {total}.',
		caso: 'Se aprovecha la cuenta anterior',
		porque: 'El final anterior y su vecino empezaban igual. Si a los dos se les quita la primera letra, siguen en el mismo orden y pierden una sola letra común. Entre ellos solo caben finales que empiecen igual, así que el nuevo vecino comparte por lo menos eso.',
		pregunta: { t: 'El final anterior tenía {antes} letras iguales a su vecino. Le quitamos la primera y queda {final}. Sin mirar nada, ¿cuántas iguales tiene seguras con su nuevo vecino?' }
	},
	'vecinos.fin': {
		t: 'La columna está completa. Lo sombreado en cada fila es lo que ya estaba al principio de la fila de encima.',
		porque: 'Estos números se conocen por sus siglas en inglés, LCP: el principio común más largo.'
	},
	'vecinos.finCeros': { t: 'La columna está completa y solo tiene ceros: ningún final empieza como el de encima.' },

	// ---- Trozo repetido ----
	'repetido.falta': { t: 'Para esto hace falta saber cuántas letras comparte cada fila con la de encima. Calcúlalo antes con «{boton}».' },
	'repetido.maximo': {
		t: 'El número más alto es {largo}, en la fila {fila}. Por eso {trozo} se repite: está en las posiciones {posiciones}. Ningún trozo más largo se repite.',
		porque: 'Si un trozo aparece dos veces, hay dos finales que empiezan por él. Al ordenar, los que empiezan igual quedan juntos, así que basta comparar vecinos.'
	},
	'repetido.empate': {
		t: 'El número más alto es {largo} y sale en {veces} filas. Tomamos la primera, la fila {fila}: {trozo} está en las posiciones {posiciones}. Ningún trozo más largo se repite.',
		porque: 'Si dos filas tienen el mismo número, puede ser por dos trozos distintos igual de largos, o por uno solo que aparece tres veces o más.',
		caso: 'Empate en lo más alto'
	},
	'repetido.nada': { t: 'Todos los números son 0. En {texto} no se repite ningún trozo, ni siquiera una letra.', caso: 'Sin repeticiones' },
	'distintos': {
		t: 'La tabla también dice cuántos trozos distintos hay: tantos como letras sin sombrear. {distintos|Es|Son} {distintos}.',
		porque: 'Cada letra de una fila cierra un trozo: el que va desde el principio de la fila hasta ella. Si está sombreada, ese trozo ya salía en la fila de encima. De {todas} letras, {sombreadas|está sombreada|están sombreadas} {sombreadas}.'
	},
	'distintos.todos': {
		t: 'La tabla también dice cuántos trozos distintos hay: uno por cada letra escrita en ella. {distintos|Es|Son} {distintos}.',
		porque: 'Cada letra de una fila cierra un trozo: el que va desde el principio de la fila hasta ella. Aquí no hay ninguno repetido.'
	},

	// ---- Buscar ----
	'buscar.inicio': {
		t: '¿Dónde aparece {patron}? Allí donde un final empiece por ese trozo. Buscamos la primera fila que empiece así; por ahora, todas están en duda.',
		porque: 'La tabla está en orden, como un diccionario. Mirando la fila del medio se descarta de golpe la mitad.'
	},
	'primera.despues': { t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. Va después de {patron}, así que ni ella ni ninguna de debajo empieza así. Las descartamos.', pregunta: DONDE },
	'primera.antes': { t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. Va antes que {patron}, así que ni ella ni ninguna de encima empieza así. Las descartamos.', pregunta: DONDE },
	'primera.empieza': {
		t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. Empieza por {patron}, pero queremos la primera que lo haga. Si no es esta, estará más arriba: seguimos por ahí.',
		pregunta: DONDE
	},
	'primera.empiezaYa': {
		t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. Empieza por {patron}, y por encima no queda ninguna en duda: es la primera.',
		pregunta: DONDE
	},
	'primera.hallada': {
		t: 'La primera que empieza por {patron} es la fila {fila}. Las que empiezan igual van seguidas: falta ver hasta dónde llegan. Más abajo {quedan|queda|quedan} {quedan} sin descartar.',
		porque: 'En una lista ordenada, entre dos finales que empiezan por un trozo solo puede haber otros que también empiecen por él. La última se halla igual, por mitades, y lo que ya se ha descartado no se vuelve a mirar.'
	},
	'primera.completa': { t: 'La primera que empieza por {patron} es la fila {fila}. Más abajo tampoco queda ninguna en duda: el grupo está completo.' },
	'primera.falta': {
		t: 'No queda ninguna en duda. {patron} iría justo delante de la fila {fila}, {final}, que no empieza así: no está en el texto.',
		caso: 'No está'
	},
	'primera.ninguna': { t: 'No queda ninguna en duda. Todos los finales van antes que {patron} y ninguno empieza así: no está en el texto.', caso: 'No está' },
	'ultima.dentro': { t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. También empieza por {patron}: el grupo llega por lo menos hasta ella.' },
	'ultima.fuera': { t: '{enDuda|Solo queda en duda|En el medio está} la fila {fila}, {final}. Ya no empieza por {patron}: el grupo acaba más arriba.' },
	'buscar.fin': {
		t: 'El grupo tiene {cuantas} {cuantas|fila|filas}, y cada una es una aparición. {patron} está en {cuantas|la posición|las posiciones} {posiciones} del texto.',
		porque: 'Para saber cuántas veces aparece basta con la primera fila y la última. Con el doble de texto solo hay que mirar un par de filas más: una al buscar la primera y otra al buscar la última.'
	}
};
