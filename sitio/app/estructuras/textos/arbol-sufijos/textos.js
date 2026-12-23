const YA_TIENE = { t: 'Toca el sufijo {sufijo}. Desde la raíz, ¿qué parte suya tiene ya camino?' };
const DONDE_CUELGA = {
	t: 'Falta {resto}. ¿Qué hay que hacer para añadirlo?',
	opciones: ['Colgarlo ya: hemos llegado justo a un nodo', 'Partir antes una rama: nos hemos quedado a la mitad', 'Colgarlo directamente de la raíz']
};
const COMPARAR = {
	t: 'Estamos en {nodo} y queda por leer {resto}. ¿Qué rama encontramos?',
	opciones: ['Una que coincide entera', 'Una que empieza igual y luego se separa', 'Una más larga: el trozo se acaba a la mitad', 'Ninguna empieza por esa letra']
};
const EL_MAS_LARGO = {
	t: '¿En qué hay que fijarse para saber cuál es el trozo más largo?',
	opciones: ['En cuántas ramas hay desde la raíz hasta su nodo', 'En cuántas letras se leen desde la raíz hasta su nodo', 'En cuántas hojas hay después de su nodo']
};

export default {
	'vacio': { t: 'Solo está la raíz. Construye primero el árbol de algún texto.' },

	// ---- Construir ----
	'construir.inicio': {
		t: 'Vamos a guardar todos los sufijos de {texto}, o sea, todos sus finales. Antes le añadimos un «$» que señala dónde acaba.',
		porque: 'El «$» solo está al final. Así ningún sufijo puede ser el principio de otro más largo, y cada uno tendrá su propia hoja.'
	},
	'construir.primero': {
		t: 'El primer sufijo es el texto entero. Basta una rama con todas sus letras. En la hoja apuntamos el {posicion}, la posición donde empieza.',
		porque: 'La rama no copia las letras: guarda solo los números de debajo, la posición del texto donde empieza y la posición donde acaba. Las letras se dibujan para poder leerlas.'
	},
	'construir.entero': {
		t: 'El sufijo de la posición {posicion} es {sufijo}. De la raíz no sale ninguna rama que empiece como él, así que le ponemos una para él solo.',
		caso: 'Rama nueva',
		pregunta: YA_TIENE
	},
	'construir.soloMarca': {
		t: 'El último sufijo, en la posición {posicion}, es solo el «$». Ninguna rama de la raíz empieza por él, así que le ponemos la suya.',
		caso: 'Rama nueva',
		porque: 'Es lo que queda al quitarle al texto todas sus letras. Por eso hay una hoja más que letras.',
		pregunta: YA_TIENE
	},
	'construir.comparte': {
		t: 'El sufijo de la posición {posicion} es {sufijo}. Su principio, {comun}, ya tiene camino. Lo seguimos sin crear nada.',
		porque: 'Eso quiere decir que {comun} ya había salido antes en el texto. Las partes repetidas comparten camino.',
		pregunta: YA_TIENE
	},
	'construir.parte': {
		t: 'Nos hemos quedado a mitad de {rama}: la rama sigue con {otra} y el sufijo, con {letra}. La partimos en {primera} y {segunda}, con un nodo en medio.',
		caso: 'Partir la rama',
		porque: 'Dos sufijos solo pueden separarse en un nodo. Partir es barato por larga que sea la rama: basta con cambiar las posiciones apuntadas debajo.',
		pregunta: DONDE_CUELGA
	},
	'construir.cuelgaNuevo': { t: 'Del nodo nuevo sale otra rama con lo que falta, {resto}. En su hoja apuntamos el {posicion}, donde empieza el sufijo.', caso: 'Partir la rama' },
	'construir.cuelga': {
		t: 'En {comun} ya había un nodo, porque ahí se separaban otros sufijos. Colgamos de él lo que falta, {resto}, y en la hoja apuntamos el {posicion}.',
		caso: 'Sin partir nada',
		pregunta: DONDE_CUELGA
	},
	'construir.fin': {
		t: 'Ya están todos los sufijos. Letras del texto: {letras}. Hojas: {hojas}. Nodos, con la raíz: {nodos}.',
		porque: 'Cada sufijo añade una hoja y, como mucho, un nodo más. Así que nunca hay más del doble de nodos que de hojas. Ir sufijo a sufijo es lento con textos largos; el método de Ukkonen llega al mismo árbol con un trabajo proporcional al texto.'
	},

	// ---- Seguir un trozo ----
	'seguir.rama': { t: 'De {nodo} sale una rama con {rama}, justo lo que toca leer ahora. La recorremos entera y llegamos a {siguiente}.', pregunta: COMPARAR },
	'seguir.corta': {
		t: 'La rama {rama} empieza por {iguales} y ahí se acaba el trozo, a mitad de la rama. No importa: ya lo hemos leído entero.',
		caso: 'Se acaba a la mitad',
		porque: 'Un trozo no tiene por qué terminar en un nodo. Los nodos solo están donde los sufijos se separan.',
		pregunta: COMPARAR
	},
	'seguir.separa': {
		t: 'La rama {rama} coincide en {iguales}, pero luego sigue con {otra} y el trozo pide {letra}. El trozo {trozo} no está en el texto.',
		caso: 'Se separan',
		porque: 'De un nodo no salen dos ramas que empiecen igual. Si esta no sirve, no hay otra que probar.',
		pregunta: COMPARAR
	},
	'seguir.falta': {
		t: 'De {nodo} no sale ninguna rama que empiece por {letra}. Ningún sufijo empieza por {trozo}: no está en el texto.',
		caso: 'Falta una rama',
		pregunta: COMPARAR
	},

	// ---- Buscar ----
	'buscar.inicio': {
		t: '¿Está {trozo} en {texto}? Todo trozo de un texto es el principio de algún sufijo, así que lo seguimos desde la raíz.',
		porque: 'Si el trozo aparece en la posición 2, el sufijo que empieza en la 2 empieza justo por él. Y ese sufijo está guardado.'
	},
	'buscar.si': {
		t: 'Hemos podido leer {trozo} desde la raíz: está en el texto. Letras comparadas: {letras}.',
		caso: 'Está',
		porque: 'El trabajo depende solo de lo largo que sea el trozo. El texto podría ser un libro entero y se compararían las mismas letras.'
	},

	// ---- Contar ----
	'contar.inicio': { t: '¿Cuántas veces está {trozo} en {texto}? Primero seguimos sus letras desde la raíz.' },
	'contar.hojas': {
		t: '{veces|La hoja del recuadro es el único sufijo que empieza|Las hojas del recuadro son los sufijos que empiezan} por {trozo}. Está {veces} {veces|vez|veces}, en {veces|la posición|las posiciones} {posiciones}.',
		porque: 'Cada hoja es un sufijo distinto, y su número dice en qué posición del texto empieza. No importa que las apariciones se pisen.',
		pregunta: { t: 'Ya hemos leído {trozo} entero. ¿Cuántas veces está en el texto?' }
	},

	// ---- Repetido más largo ----
	'repetido.inicio': {
		t: 'Buscamos el trozo más largo que se repite en {texto}. Un trozo se repite si después de él hay al menos dos hojas.'
	},
	'repetido.separan': {
		t: 'Fuera de la raíz, los sufijos se separan en {cuantos} {cuantos|nodo|nodos}: {lista}. {cuantos|Ese trozo se repite|Todos se repiten, y el más largo es uno de ellos}.',
		porque: 'A mitad de una rama no hay que mirar: ahí la letra siguiente es siempre la misma, y al añadirla sale un trozo más largo que está las mismas veces.'
	},
	'repetido.fin': {
		t: '{cuantos|Solo hay un candidato:|A más letras de la raíz está} {trozo}, con {largo} {largo|letra|letras}. Es el trozo repetido más largo, y está en las posiciones {posiciones}.',
		porque: 'El número que hay sobre cada nodo dice cuántas letras se leen hasta él. Contar ramas no sirve, porque una sola puede llevar muchas letras.',
		pregunta: EL_MAS_LARGO
	},
	'repetido.empate': {
		t: 'Ninguno está a más letras de la raíz que {trozo}, con {largo} {largo|letra|letras}. Está en las posiciones {posiciones}. {iguales|Empata|Empatan} con él {otros}.',
		caso: 'Empate',
		pregunta: EL_MAS_LARGO
	},
	'repetido.ninguno': { t: 'De la raíz salen directamente todas las hojas: ningún sufijo comparte camino con otro. En este texto no se repite ninguna letra.', caso: 'Nada se repite' },

	// ---- Comparar con el trie de sufijos ----
	'desplegar.inicio': { t: 'Este árbol tiene {nodos} nodos, contando la raíz. Vamos a ver cuántos tendría si cada rama llevara una sola letra.' },
	'desplegar.abre': {
		t: 'Este es el trie de sufijos del mismo texto: {total} nodos. {ahorro|El|Los} de trazo discontinuo solo {ahorro|está|están} de paso.',
		porque: 'En un nodo de paso no termina ni se separa ningún sufijo. Quien llega a él solo puede seguir hacia delante.'
	},
	'desplegar.cierra': {
		t: 'Al plegarlo, las letras seguidas se juntan en una sola rama y se leen los mismos sufijos. Nodos que nos ahorramos: {ahorro}.',
		porque: 'Con un texto el doble de largo, el trie puede necesitar casi el cuádruple de nodos. El árbol plegado, más o menos el doble.'
	}
};
