export default {
	'vacia': { t: '«cabeza» vale −1, que quiere decir «no hay más»: la lista está vacía.' },
	'lleno': {
		t: '«libre» vale −1: no queda ninguna casilla libre y {valor} no cabe.',
		porque: 'El arreglo se creó con {capacidad} casillas y no crece. Que los datos vayan enlazados no quita ese límite: antes de guardar otro hay que eliminar alguno.'
	},

	// Tomar una casilla
	'tomar.primera': {
		t: 'Hay que guardar {valor} en una casilla libre. Siempre se toma la primera, y «libre» dice cuál es: la {k}.',
		porque: 'Las casillas sin usar también forman una lista. Así no hay que mirar todo el arreglo buscando un hueco: el primero ya está señalado.',
		pregunta: { t: 'Hay que guardar {valor}. ¿En qué casilla va a caer?', opciones: ['En la {otra}', 'En la {k}', 'En cualquiera de las libres'] }
	},
	'tomar.avanza': { t: 'El «siguiente» de la casilla {k} es {j}, así que «libre» pasa a valer {j}. La {k} ya no está entre las libres.' },
	'tomar.ultima': { t: 'El «siguiente» de la casilla {k} es −1, que quiere decir «no hay más»: era la última. «libre» pasa a valer −1.' },
	'guardar': { t: 'Escribimos {valor} en la casilla {k}. Aún no está en la lista: ningún número lleva hasta ella.' },

	// Insertar
	'insertar.sinNadie': { t: 'La lista está vacía, así que detrás de {valor} no irá nadie. En su «siguiente» escribimos −1, que quiere decir «no hay más».' },
	'insertar.unico': { t: '«cabeza» pasa a valer {k}, la casilla de {valor}. La lista ya tiene un dato.', caso: 'Lista vacía' },
	'insertar.copiaCabeza': {
		t: 'Detrás de {valor} irá {b}, que ahora es el primero. En el «siguiente» de {valor} escribimos {j}, su casilla.',
		porque: 'Solo «cabeza» sabe en qué casilla empieza la lista. Si la cambiáramos ya, nadie recordaría dónde estaba {b}.'
	},
	'insertar.alInicio': {
		t: 'Y «cabeza» pasa a valer {k}: la lista empieza ahora en {valor}.', caso: 'Al inicio',
		porque: 'Los demás datos no se han movido de su casilla. Para ponerse el primero no hace falta estar en la casilla 0.'
	},
	'insertar.copiaSiguiente': {
		t: 'Detrás de {valor} irá {b}. En el «siguiente» de {valor} copiamos el de {a}: un {j}.',
		porque: 'Se hace antes de tocar el «siguiente» de {a}, que es el único que sabe en qué casilla está {b}.'
	},
	'insertar.copiaFin': { t: 'Detrás de {a} no hay nadie: su «siguiente» vale −1. Lo copiamos en el «siguiente» de {valor}.' },
	'insertar.enMedio': {
		t: 'En el «siguiente» de {a} escribimos {k}, la casilla de {valor}. Ya está en la lista, entre {a} y {b}.', caso: 'En medio',
		porque: 'En un arreglo normal habría que correr todos los de detrás para abrir un hueco. Aquí nadie cambia de casilla: solo se han escrito dos números.',
		pregunta: { t: '{valor} está en la casilla {k} y va detrás de {a}. ¿Qué se escribe en el «siguiente» de {a}?', opciones: ['El {k}', 'El {valor}', 'El {j}'] }
	},
	'insertar.alFinal': {
		t: 'En el «siguiente» de {a}, que valía −1, escribimos {k}: la casilla de {valor}, que ahora es el último.', caso: 'Al final',
		pregunta: { t: '{valor} está en la casilla {k} y va detrás de {a}. ¿Qué se escribe en el «siguiente» de {a}?', opciones: ['El {k}', 'El {valor}', 'Se queda en −1'] }
	},
	'final.llega': {
		t: 'Para ir detrás del último hay que encontrarlo. Saltamos de casilla en casilla hasta ver un −1: es {ultimo}, en la casilla {k}.',
		porque: 'No vale con mirar la última casilla del arreglo. El último de la lista puede estar en cualquiera.'
	},

	'final.unDato': { t: 'Hace falta el último de la lista. Solo hay un dato, {ultimo}, así que es él. Está en la casilla {k}.' },

	// Buscar
	'buscar.empieza': {
		t: 'Buscamos {valor}. La lista empieza donde dice «cabeza»: en la casilla {k}.',
		porque: 'La casilla 0 no tiene nada de especial. Puede guardar el primero, uno de en medio o estar libre.',
		pregunta: { t: 'Buscamos {valor}. ¿Por dónde se empieza?', opciones: ['Por la casilla 0', 'Por la casilla {k}'] }
	},
	'buscar.salta': { t: 'En la casilla {k} está {actual}, y no es {valor}. Su «siguiente» dice {j}: saltamos a esa casilla.' },
	'buscar.si': { t: 'En la casilla {k} está {actual}: es el que buscábamos. Comparaciones hechas: {veces}.' },
	'buscar.no': { t: 'En la casilla {k} está {actual}, y no es {valor}. Su «siguiente» es −1: no hay más, así que {valor} no está.' },

	// Recorrer
	'recorrer.empieza': {
		t: '«cabeza» dice {k}, y en la casilla {k} leemos {actual}. Su «siguiente» dice {j}: esa es la próxima.',
		pregunta: { t: 'Vamos a leer la lista desde el principio. ¿Qué dato sale primero?', opciones: ['El {otro}', 'El {actual}'] }
	},
	'recorrer.visita': { t: 'En la casilla {k} leemos {actual}. Su «siguiente» dice {j}: esa es la próxima.' },
	'recorrer.ultima': { t: 'En la casilla {k} leemos {actual}. Su «siguiente» es −1: no hay más.' },
	'recorrer.fin': {
		t: 'La lista se lee así: {valores}. Para leerla hemos pasado por {n|la casilla|las casillas} {casillas}.',
		porque: 'Son dos órdenes, y no tienen por qué coincidir. El de las casillas depende de cuál estaba libre al insertar. El de la lista lo deciden los números de la columna «siguiente».'
	},

	// Eliminar
	'eliminar.enMedio': {
		t: 'Copiamos el «siguiente» de {nodo}, un {j}, en el «siguiente» de {a}. Ahora detrás de {a} va {b}.', caso: 'En medio',
		pregunta: { t: '{nodo} va entre {a} y {b}. ¿Qué número hay que cambiar para sacarlo de la lista?', opciones: ['El «siguiente» de {nodo}', 'El «siguiente» de {a}', 'El «siguiente» de {b}'] }
	},
	'eliminar.primero': { t: '{nodo} es el primero: quien lleva hasta él es «cabeza». Pasa a valer {j}, la casilla de {b}.', caso: 'El primero' },
	'eliminar.ultimo': { t: '{nodo} era el último: su «siguiente» es −1. Lo copiamos en el de {a}, que ahora es el último.', caso: 'El último' },
	'eliminar.unico': { t: '{nodo} era el único. «cabeza» pasa a valer −1 y la lista queda vacía.', caso: 'El único' },

	// Devolver una casilla
	'devolver.enlaza': {
		t: 'La casilla {k} se vacía y vuelve con las libres. En su «siguiente» escribimos {j}, la primera libre hasta ahora.',
		porque: 'En un programa el dato viejo suele quedarse ahí escrito hasta que otro lo pisa. No molesta, porque ningún número de la lista lleva ya hasta él.'
	},
	'devolver.sola': { t: 'La casilla {k} se vacía y vuelve con las libres. No quedaba ninguna otra, así que en su «siguiente» escribimos −1.' },
	'devolver.primera': {
		t: '«libre» pasa a valer {k}: será la próxima casilla que se use.',
		porque: 'Se devuelven y se toman por el mismo extremo, como en una pila. Ponerla la última obligaría a recorrer todas las libres.',
		pregunta: { t: 'La casilla {k} vuelve con las libres. ¿Cuándo se volverá a usar?', opciones: ['Al insertar el próximo dato', 'Cuando se gasten las demás'] }
	},
	'mal.perdida': {
		t: 'Si el programa acabara aquí, la casilla {k} se perdería: no está en la lista ni entre las libres. Hay que devolverla.', caso: 'Olvido',
		porque: 'Es un fallo silencioso, porque la lista se lee bien. Pero con cada olvido queda una casilla menos, hasta que un día no cabe nada. Se llama fuga de memoria.'
	},

	// Vaciar
	'vaciar.llega': {
		t: 'Vamos a unir las dos listas por el final de la primera. Saltamos de casilla en casilla hasta el último: {ultimo}, en la casilla {k}.',
		porque: 'Esto es lo único que tarda más cuantos más datos hay. Después solo se cambian tres números.'
	},
	'vaciar.une': { t: 'En el «siguiente» del último, {ultimo}, escribimos {j}: la primera de las libres. Las dos listas quedan unidas.' },
	'vaciar.libre': { t: '«libre» pasa a valer {k}, la casilla donde empieza la lista. Desde ahí se llega a todas las casillas.' },
	'vaciar.fin': {
		t: '«cabeza» pasa a valer −1: la lista queda vacía y todas las casillas están libres.',
		porque: 'No ha hecho falta devolver las casillas una a una: han pasado todas juntas a las libres.'
	}
};
