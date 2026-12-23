const HAY_RAMA = { t: 'Estamos en {nodo} y toca la {letra}. ¿Se puede seguir?', opciones: ['Sí, hay una rama con esa letra', 'No, falta esa rama'] };
const YA_TIENE = { t: 'Toca el sufijo {sufijo}. Desde la raíz, ¿qué parte suya tiene ya camino?' };
const ACABA = { t: 'Hemos llegado a {nodo}. ¿Es {trozo} un final del texto?', opciones: ['Sí, justo después se acaba el texto', 'No, siempre le sigue otra letra'] };
const EL_MAS_LARGO = {
	t: '¿En qué hay que fijarse para saber cuál de esos nodos es el del trozo más largo?',
	opciones: ['En cuántas ramas salen de cada uno', 'En lo lejos que está cada uno de la raíz', 'En cuántos sufijos pasan por cada uno']
};

export default {
	'vacio': { t: 'Solo está la raíz. Construye primero el trie de algún texto.' },

	// ---- Construir ----
	'construir.inicio': {
		t: 'Vamos a guardar en un trie todos los sufijos de {texto}, o sea, todos sus finales. Antes le añadimos un «$» que señala dónde acaba.',
		porque: 'El «$» solo está al final. Así ningún sufijo puede ser el principio de otro más largo, y cada uno tendrá su propia hoja.'
	},
	'construir.inicioSin': {
		t: 'Vamos a guardar en un trie todos los sufijos de {texto}, o sea, todos sus finales. El nodo donde termine cada uno tendrá el contorno doble.'
	},
	'construir.primero': {
		t: 'El primer sufijo es el texto entero. El trie está vacío, así que creamos una rama por letra. En el último nodo apuntamos el {posicion}, la posición donde empieza.',
		porque: 'Ese número es lo único que se guarda del sufijo. Basta para saber en qué lugar del texto está.'
	},
	'construir.entero': {
		t: 'El siguiente sufijo empieza en la posición {posicion}: {sufijo}. De la raíz no sale ninguna rama con la {letra}, así que se crea entero.',
		pregunta: YA_TIENE
	},
	'construir.soloMarca': {
		t: 'El último sufijo, en la posición {posicion}, es solo el «$». De la raíz no sale ninguna rama con él, así que la creamos.',
		porque: 'Es lo que queda al quitarle al texto todas sus letras. Por eso, con el «$», hay un sufijo más que letras.',
		pregunta: YA_TIENE
	},
	'construir.comparte': {
		t: 'El siguiente sufijo empieza en la posición {posicion}: {sufijo}. Su principio, {comun}, ya tiene camino. Lo seguimos sin crear nada.',
		porque: 'Eso quiere decir que {comun} ya había salido antes en el texto. Las partes repetidas comparten camino.',
		pregunta: YA_TIENE
	},
	'construir.sigue': { t: 'A partir de ahí falta {resto}. Lo creamos y en la hoja apuntamos el {posicion}, la posición donde empieza el sufijo.' },
	'construir.todo': {
		t: 'El siguiente sufijo empieza en la posición {posicion}: {sufijo}. Todas sus letras tienen ya camino, porque es el principio de otro sufijo más largo.',
		caso: 'Sin hoja propia',
		pregunta: YA_TIENE
	},
	'construir.dentro': {
		t: 'No hay ramas que crear, así que este sufijo se queda sin hoja propia. Marcamos el nodo de {sufijo} con el contorno doble y apuntamos el {posicion}.',
		caso: 'Sin hoja propia',
		porque: 'Es lo que evita añadir un «$» al final del texto: con él, este sufijo acabaría en una rama aparte.'
	},
	'construir.fin': {
		t: 'Ya están todos. Letras del texto: {letras}. Sufijos guardados: {cuantos}. Nodos, con la raíz: {nodos}.',
		porque: 'Si no se repite ninguna letra, los sufijos no comparten nada. El primero necesita un nodo por letra, el siguiente uno menos, y así. En un texto largo, con el doble de letras puede haber casi el cuádruple de nodos.'
	},

	// ---- Seguir un trozo ----
	'seguir.rama': { t: 'De {nodo} sale una rama con la {letra}: llegamos a {siguiente}.', pregunta: HAY_RAMA },
	'seguir.falta': {
		t: 'De {nodo} no sale ninguna rama con la {letra}. Ningún sufijo empieza por {trozo}: no está en el texto.',
		caso: 'Falta una rama',
		pregunta: HAY_RAMA
	},

	// ---- Buscar ----
	'buscar.inicio': {
		t: '¿Está {trozo} en {texto}? Todo trozo de un texto es el principio de algún sufijo, así que lo seguimos desde la raíz.',
		porque: 'Si el trozo aparece en la posición 2, el sufijo que empieza en la 2 empieza justo por él. Y ese sufijo está guardado.'
	},
	'buscar.si': {
		t: 'No quedan letras y no ha faltado ninguna rama: {trozo} está en el texto. Letras leídas: {letras}.',
		caso: 'Está',
		porque: 'El trabajo depende solo de lo largo que sea el trozo. El texto podría ser un libro entero y se leerían las mismas letras.'
	},

	// ---- Contar ----
	'contar.inicio': { t: '¿Cuántas veces está {trozo} en {texto}? Primero seguimos sus letras desde la raíz.' },
	'contar.hojas': {
		t: 'Cada sufijo que llega a {nodo} es una aparición, y su número dice dónde empieza. Está {veces} {veces|vez|veces}, en {veces|la posición|las posiciones} {posiciones}.',
		porque: 'Dos sufijos que llegan al mismo nodo empiezan por las mismas letras, pero en lugares distintos del texto. No importa que las apariciones se pisen.',
		pregunta: { t: 'Hemos llegado a {nodo}. ¿Cuántas veces está {trozo} en el texto?' }
	},

	// ---- ¿Acaba así? ----
	'final.inicio': { t: '¿Acaba {texto} en {trozo}? Primero seguimos sus letras desde la raíz.' },
	'final.si': { t: 'De {nodo} sale una rama con el «$»: justo después se acaba el texto. {trozo} es el sufijo que empieza en la posición {posicion}.', caso: 'Es un sufijo', pregunta: ACABA },
	'final.no': { t: 'De {nodo} no sale ninguna rama con el «$»: después siempre viene otra letra. {trozo} está en el texto, pero no al final.', caso: 'No es un sufijo', pregunta: ACABA },
	'final.siSin': { t: '{nodo} tiene el contorno doble: ahí se acaba el texto. Es el sufijo que empieza en la posición {posicion}.', caso: 'Es un sufijo', pregunta: ACABA },
	'final.noSin': { t: '{nodo} no tiene el contorno doble: después siempre viene otra letra. {trozo} está en el texto, pero no al final.', caso: 'No es un sufijo', pregunta: ACABA },

	// ---- Repetido más largo ----
	'repetido.inicio': {
		t: 'Buscamos el trozo más largo que se repite en {texto}. Un trozo se repite si por su nodo pasan dos sufijos o más.'
	},
	'repetido.separan': {
		t: 'Fuera de la raíz, los sufijos se separan en {cuantos} {cuantos|nodo|nodos}: {lista}. {cuantos|Ese trozo se repite, y no hay otro más largo|Todos se repiten, y el más largo tiene que ser uno de ellos}.',
		porque: 'Donde sale una sola rama nadie se separa: la letra siguiente es siempre la misma. Añadiéndola se obtiene un trozo más largo que está las mismas veces.'
	},
	'repetido.separanSin': {
		t: 'Los sufijos se separan, o uno termina y otro sigue, en {cuantos} {cuantos|nodo|nodos} fuera de la raíz: {lista}. {cuantos|Ese trozo se repite, y no hay otro más largo|Todos se repiten, y el más largo tiene que ser uno de ellos}.',
		porque: 'Donde sale una sola rama y no termina nadie, la letra siguiente es siempre la misma. Añadiéndola se obtiene un trozo más largo que está las mismas veces.'
	},
	'repetido.fin': {
		t: '{cuantos|El único es|Ninguno está más lejos de la raíz que} {trozo}. Es el trozo más largo que se repite, y está en las posiciones {posiciones}.',
		pregunta: EL_MAS_LARGO
	},
	'repetido.empate': {
		t: 'Ninguno está más lejos de la raíz que {trozo}, que está en las posiciones {posiciones}. A la misma distancia {iguales|está|están} {otros}: hay empate.',
		caso: 'Empate',
		pregunta: EL_MAS_LARGO
	},
	'repetido.ninguno': { t: 'Fuera de la raíz, por cada nodo pasa un solo sufijo. En este texto no se repite ningún trozo, ni siquiera una letra.', caso: 'Nada se repite' }
};
