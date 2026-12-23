const EN_QUE_CASILLA = 'La tabla tiene {m} casillas, de la 0 a la {ultima}. ¿En cuál cae {clave}?';
const SIN_SITIO = ['Va a la casilla más cercana', 'No tiene casilla'];

export default {
	'vaciar': { t: 'Se quitan todas las claves. La tabla sigue teniendo las mismas casillas.' },
	'vaciar.nada': { t: 'La tabla ya estaba vacía: no hay nada que quitar.' },
	'lleno': { t: 'El dibujo admite {maximo} claves y ya están todas. Vacía la tabla para seguir probando.' },

	// ---- Dónde ha caído ----
	'cae.libre': {
		t: 'La casilla {i} estaba libre: {clave} se apunta ahí.', caso: 'Casilla libre',
		porque: 'Para volver a encontrar {clave} no habrá que mirar las demás casillas. Se repite lo mismo, sale otra vez {i}, y ahí está.'
	},
	'cae.colision': {
		t: 'En la casilla {i} ya {cuantas|estaba|estaban} {otras}, y ahora llega {clave}. Claves distintas en el mismo sitio: es una colisión.', caso: 'Colisión',
		porque: 'No es un fallo de la cuenta. Hay muchísimas más claves posibles que casillas, así que alguna tiene que repetir. Cada tipo de tabla hash lo resuelve a su manera.'
	},
	'cae.anagrama': {
		t: 'Chocan {clave} y {otra}. Siempre que dos palabras tengan las mismas letras, sumarlas dará una colisión.', caso: 'Colisión',
		porque: 'Al sumar se pierde el orden de las letras. Por eso casi nadie suma sin más: antes de cada letra se multiplica lo que se lleva, y así el orden cuenta.'
	},
	'cae.repetida': {
		t: 'En la casilla {i} ya estaba {clave}. La misma clave da siempre la misma casilla, así que no hay nada que añadir.', caso: 'Clave repetida',
		porque: 'Una función hash no puede usar el azar ni la hora. Si hoy diera una casilla y mañana otra, no habría forma de volver a encontrar la clave.'
	},

	// ---- Muchas de una vez ----
	'cargar.inicio': { t: '{cuantas|Espera|Esperan} {cuantas} {cuantas|clave|claves}. {cuantas|Pasará|Pasarán una a una} por la cuenta y al final veremos {cuantas|dónde cae|cómo se reparten}.' },
	'directa.inicio': { t: '{cuantas|Espera|Esperan} {cuantas} {cuantas|clave|claves}. Cada una irá directa a su casilla, si la tabla llega hasta ella.' },
	'cargar.libre': { t: 'En la casilla {i}, que estaba libre, cae {clave}.' },
	'cargar.colision': { t: 'En la casilla {i} cae {clave}, pero ya {cuantas|estaba|estaban} {otras}: colisión.' },
	'cambiar.igual': { t: 'La tabla ya tiene {m} casillas, así que todo sigue igual.' },
	'cambiar.vacia': { t: 'La tabla pasa a tener {m} casillas. Todavía no hay claves que recolocar.' },
	'cambiar.tamano': {
		t: 'La tabla pasa de {antes} a {m} casillas. La cuenta usa ese número, así que hay que repetirla con todas las claves.',
		porque: 'No vale dejarlas donde estaban: al buscarlas se haría la cuenta nueva y se miraría en otra casilla.'
	},

	'reparto.limpio': {
		t: 'Ni una colisión: hay {cuantas} {cuantas|clave|claves} en {m} casillas, {cuantas|y no tiene con quién chocar|cada una en la suya}.',
		porque: 'Con estas claves ha salido perfecto, pero no es una garantía. Con otras puede haber choques, y toda tabla hash tiene que saber qué hacer entonces.'
	},
	'reparto.colisiones': {
		t: '{choques|Ha llegado|Han llegado} {choques} {choques|clave|claves} a una casilla ya ocupada, y todavía {libres|queda|quedan} {libres} {libres|casilla libre|casillas libres}.',
		porque: 'Las colisiones llegan mucho antes de llenar la tabla. Pasa igual con los cumpleaños: en un grupo de 23 personas, lo más probable es que dos coincidan.'
	},
	'reparto.mismoResto': {
		t: 'La distancia entre estas claves siempre es múltiplo de {m}, justo lo que mide la tabla. Por eso todas dan el mismo resto.',
		porque: 'Es lo que pasa con 10 casillas y claves que acaban en la misma cifra: el resto entre 10 es la última cifra, y las demás no cuentan. Con un tamaño primo, como 11 o 13, cuesta mucho más que ocurra.'
	},
	'reparto.patron': {
		t: 'La distancia entre estas claves siempre es múltiplo de {g}, y {m} también lo es. Solo pueden caer en {posibles} de las {m} casillas.',
		porque: 'El resto repite el mismo patrón que las claves. Si el número de casillas es primo, no comparte divisores con ellas y el patrón se rompe. Por eso se eligen tamaños como 11 o 13.'
	},
	'reparto.anagramas': {
		t: 'Las mismas letras en otro orden: {palabras}. La suma no lo nota y las manda a todas al mismo sitio.',
		porque: 'Además, las palabras cortas dan sumas pequeñas y parecidas. En una tabla grande se amontonarían todas al principio.'
	},
	'reparto.base': {
		t: 'Chocan {palabras}, aunque se multiplique. Con {m} casillas, multiplicar por {base} es como multiplicar por 1: el orden deja de contar.',
		porque: 'Lo que importa es el resto de {base} entre {m}, y es 1. El número por el que se multiplica y el de casillas tienen que llevarse bien. Con 11 o 13 casillas no pasa.'
	},

	// ---- División ----
	'division.clave': {
		t: 'Hay que convertir {clave} en un número de casilla, entre 0 y {ultima}. Lo dividimos entre las {m} casillas y miramos lo que sobra.',
		porque: 'Al dividir entre {m}, lo que sobra nunca llega a {m}. Sea cual sea la clave, siempre sale una casilla que existe.'
	},
	'division.cabe': { t: 'El {m} cabe {veces} {veces|vez|veces} en {clave}, y eso {veces|es|son} {producto}.' },
	'division.noCabe': { t: 'El {m} no cabe ninguna vez en {clave}, que es más pequeño.' },
	'division.resto': {
		t: 'Lo que sobra es {clave} − {producto} = {i}. Ese resto es la casilla.',
		porque: 'La división en sí no interesa. Solo importa el resto, porque reparte todas las claves entre las casillas que hay.',
		pregunta: { t: EN_QUE_CASILLA }
	},

	// ---- Multiplicación ----
	'multiplicacion.producto': {
		t: 'Multiplicamos {clave} por un número fijo, {constante}. Sale {producto}.',
		porque: 'Vale casi cualquier número entre 0 y 1, pero {constante} es famoso porque viene de la proporción áurea: con claves seguidas, cada una cae en uno de los huecos más grandes que quedan.'
	},
	'multiplicacion.parte': {
		t: 'La parte entera, {entera}, se tira. Nos quedamos con los decimales, {parte}. Siempre será un número entre 0 y 1.',
		porque: 'Los decimales parecen elegidos al azar, pero salen siempre iguales para la misma clave. Justo lo que hace falta.'
	},
	'multiplicacion.casilla': {
		t: 'Miramos la tabla como una regla de 0 a 1. {parte} por {m} casillas son {punto}, así que caemos en la {i}.',
		porque: 'El tamaño solo dice en cuántas partes se divide la regla. El punto no cambia, así que aquí no hace falta que sea un número primo.',
		pregunta: { t: 'Los decimales son {parte} y la tabla tiene {m} casillas. ¿En cuál cae {clave}?' }
	},

	// ---- Plegado ----
	'plegado.trozos': {
		t: 'Cortamos {clave} en trozos de {trozo} cifras, empezando por la izquierda: {trozos}.',
		porque: 'Si solo se miraran las últimas cifras, dos claves que acabaran igual chocarían siempre. Con los trozos cuentan todas. Si las cifras no dan justas, el último trozo es más corto.'
	},
	'plegado.unTrozo': { t: '{clave} no pasa de {trozo} cifras. Sale un solo trozo, así que no habrá nada que sumar.', caso: 'Un solo trozo' },
	'plegado.giro': {
		t: 'Damos la vuelta a uno sí y a otro no, empezando por el primero. Quedan así: {trozos}.', caso: 'Trozos del revés',
		porque: 'Es lo que pasa al doblar una tira de papel escrita: los trozos vecinos quedan mirando a lados contrarios. De ahí el nombre de plegado.'
	},
	'plegado.giroUnico': { t: 'También se le da la vuelta: queda {trozos}.', caso: 'Trozos del revés' },
	'plegado.suma': { t: 'Sumamos los trozos: {total}. Han participado todas las cifras.' },
	'plegado.resto': {
		t: 'Dividimos {total} entre las {m} casillas y {i|sobra|sobran} {i}: esa es la casilla.',
		pregunta: { t: 'Hay que dividir {total}, y la tabla tiene {m} casillas. ¿En cuál cae {clave}?' }
	},

	// ---- Palabras: sumar ----
	'suma.letras': {
		t: 'Con letras no se pueden hacer cuentas, así que cada una vale su puesto en el alfabeto: {valores}.',
		porque: 'Los ordenadores hacen lo mismo con otra tabla: cada carácter tiene su número. Aquí la a vale 1 y la z, 27, para que las cuentas sean cortas.'
	},
	'suma.total': { t: '{letras|Como solo hay una letra, la suma es|Sumamos todas las letras:} {total}.' },
	'suma.resto': {
		t: 'Dividimos {total} entre {m} y {i|sobra|sobran} {i}: esa es la casilla de {clave}.',
		pregunta: { t: 'Las letras suman {total} y la tabla tiene {m} casillas. ¿En cuál cae {clave}?' }
	},
	'suma.mismoResto': {
		t: 'Dividimos {total} entre {m} y {i|sobra|sobran} {i}: la misma casilla que {otra}, porque las letras son las mismas.',
		pregunta: { t: 'Las letras de {clave} son las mismas que las de {otra}, en otro orden. ¿Caerán en la misma casilla?', opciones: ['Sí, en la misma', 'No, el orden es distinto'] }
	},

	// ---- Palabras: letra a letra ----
	'texto.primera': {
		t: 'Cada letra vale su puesto en el alfabeto. Empezamos por la {letra}: {valor}. Lo dividimos entre {m} y nos quedamos con el resto, {resto}.',
		porque: 'Los ordenadores hacen lo mismo con otra tabla: cada carácter tiene su número. Aquí la a vale 1 y la z, 27, para que las cuentas sean cortas.'
	},
	'texto.letra': {
		t: 'Sigue la {letra}, que vale {valor}. Lo que llevamos, {lleva}, por {base} y más {valor} da {total}. Entre {m} {resto|sobra|sobran} {resto}.',
		porque: 'Multiplicar antes de sumar hace que cuente el sitio de cada letra. Y quedarse con el resto en cada vuelta evita que el número crezca sin parar; el resultado final es el mismo.'
	},
	'texto.ultima': {
		t: 'La última es la {letra}, que vale {valor}. La cuenta da {total}, y entre {m} {resto|sobra|sobran} {resto}: esa es la casilla.',
		pregunta: { t: 'Última letra de {clave}: {lleva} por {base}, más {valor}, son {total}. Con {m} casillas, ¿en cuál cae?' }
	},
	'texto.unica': { t: 'Solo hay una letra, la {letra}, que vale {valor}. Entre {m} {resto|sobra|sobran} {resto}: esa es la casilla.', caso: 'Una sola letra' },

	// ---- Directa ----
	'directa.clave': {
		t: 'Aquí no hay cuenta: la propia clave dice su casilla. {clave} va a la {i}.',
		porque: 'Es lo más rápido que existe, pero solo sirve si las claves son números pequeños. Hay que reservar una casilla para cada clave posible, se use o no.'
	},
	'directa.resta': {
		t: 'La casilla 0 es para {primera}. A {clave} le restamos {primera} y sale su casilla, la {i}.',
		porque: 'Si las claves no empiezan en 0, se resta la más pequeña. Si no, habría que tener {primera} casillas vacías delante.'
	},
	'directa.antes': {
		t: '{clave} no tiene casilla: esta tabla empieza en {primera}.', caso: 'Fuera de la tabla',
		pregunta: { t: 'La tabla guarda claves de {primera} a {ultima} y llega {clave}. ¿Qué pasa?', opciones: SIN_SITIO }
	},
	'directa.fuera': {
		t: '{clave} no tiene casilla: esta tabla llega hasta {ultima}. Para admitirla harían falta {harian} casillas.', caso: 'Fuera de la tabla',
		porque: 'Con números de teléfono harían falta miles de millones de casillas para guardar unos pocos. Ahí entran las funciones hash: encogen la clave hasta que cabe, a cambio de tener colisiones.',
		pregunta: { t: 'La tabla guarda claves de {primera} a {ultima} y llega {clave}. ¿Qué pasa?', opciones: SIN_SITIO }
	},
	'directa.fin': {
		t: 'Aquí nunca hay colisiones, porque cada casilla es de una sola clave. Hay {usadas} {usadas|ocupada|ocupadas} y {libres} sin usar.',
		porque: 'Lo que se gana en rapidez se paga en memoria: la tabla mide lo mismo aunque solo haya una clave.'
	}
};
