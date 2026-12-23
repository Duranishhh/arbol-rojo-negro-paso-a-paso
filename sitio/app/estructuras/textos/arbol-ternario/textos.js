const COMPARAR = {
	t: 'Toca la {letra} y el nodo tiene la {nodo}. ¿Qué hacemos?',
	opciones: ['Seguir por menor, todavía con la {letra}', 'Dar la {letra} por acertada', 'Seguir por mayor, todavía con la {letra}']
};
const GUARDADA = { t: 'Hemos acertado la última letra, la {nodo}. ¿Está guardada {palabra}?', opciones: ['Sí: ahí termina una palabra', 'No: solo es el principio de otra'] };
const YA_ESTABA = { t: 'Hemos acertado la última letra, la {nodo}. ¿Estaba ya guardada {palabra}?', opciones: ['No: solo era el principio de otra', 'Sí: ahí termina una palabra'] };
const QUE_PASA = { t: '¿Qué pasa ahora con la {nodo}?', opciones: ['Se borra sin más', 'Se borra y otra letra ocupa su sitio', 'Se queda'] };
const SIGUIENTE = { t: '¿Qué palabra sale ahora?' };

export default {
	'vacio': { t: 'El árbol está vacío: no hay ninguna palabra guardada.' },
	'lleno': { t: 'En el dibujo caben {maximo} palabras. Elimina alguna para seguir.' },
	'vaciar': { t: 'Se borran todas las palabras y sus nodos. La raíz pasa a ser nula.' },

	// ---- Bajar comparando ----
	'bajar.menor': {
		t: 'La {letra} va antes que la {nodo} en el alfabeto. Seguimos por la salida menor, todavía con la {letra}.',
		caso: 'Menor',
		porque: 'Aún no hemos acertado esta letra, así que no se pasa a la siguiente. Solo cambia el nodo con el que se compara.',
		pregunta: COMPARAR
	},
	'bajar.mayor': {
		t: 'La {letra} va después de la {nodo} en el alfabeto. Seguimos por la salida mayor, todavía con la {letra}.',
		caso: 'Mayor',
		porque: 'Aún no hemos acertado esta letra, así que no se pasa a la siguiente. Solo cambia el nodo con el que se compara.',
		pregunta: COMPARAR
	},
	'bajar.igual': {
		t: 'Es la misma letra: {nodo} acertada. Seguimos por la salida igual y ahora toca la {siguiente}.',
		caso: 'Igual',
		porque: 'La salida igual es la única que avanza en la palabra. Por eso en el dibujo es la única que cruza la raya.',
		pregunta: COMPARAR
	},
	'bajar.ultima': {
		t: 'Es la misma letra: {nodo} acertada. Y era la última de {palabra}, así que nos paramos en este nodo.',
		caso: 'Igual, y última',
		pregunta: COMPARAR
	},

	// ---- Insertar ----
	'insertar.primera': { t: 'El árbol está vacío. La {letra}, primera letra de {palabra}, se queda en la raíz.' },
	'insertar.inicio': {
		t: 'Vamos a guardar {palabra}. Empezamos en la raíz con su primera letra, la {letra}.',
		porque: 'Cada nodo guarda una letra y tiene tres salidas. Por menor y por mayor hay otras letras para ese mismo sitio de la palabra. Por igual, las que pueden ir a continuación.'
	},
	'insertar.crea': {
		t: 'Esa salida estaba vacía: la {letra} aún no tenía nodo en este sitio. Se lo creamos aquí.',
		porque: 'Es el lugar al que se llega comparando. Quien busque esta letra dará los mismos pasos y la encontrará.'
	},
	'insertar.resto': {
		t: 'Lo que falta, {resto}, ya no se compara con nadie. Va seguido, un nodo por letra, siempre por la salida igual.',
		porque: 'Detrás de un nodo recién creado no hay nada todavía. No hay con qué comparar.'
	},
	'insertar.marca': {
		t: 'No quedan letras. En la {nodo} ponemos la marca de fin, el contorno doble: ahí termina {palabra}.',
		porque: 'Sin la marca no se sabría si {palabra} está guardada o si es solo el principio de una palabra más larga.'
	},
	'insertar.soloMarca': {
		t: 'Todas las letras tenían ya su nodo. Solo falta ponerle a la {nodo} la marca de fin, el contorno doble.',
		caso: 'Sin nodos nuevos',
		pregunta: YA_ESTABA
	},
	'insertar.repetida': { t: 'La {nodo} ya tiene la marca de fin: {palabra} estaba guardada. No cambia nada.', caso: 'Ya estaba', pregunta: YA_ESTABA },

	// ---- Buscar ----
	'buscar.inicio': { t: 'Buscamos {palabra}. Empezamos en la raíz con su primera letra, la {letra}.' },
	'buscar.falta': {
		t: 'Esa salida está vacía: ninguna palabra guardada sigue por ahí. {palabra} no está.',
		caso: 'Salida vacía',
		porque: 'Al guardar una palabra, todas sus letras tienen nodo. Si falta el de una sola, la palabra no está guardada.'
	},
	'buscar.prefijo': {
		t: 'Están todas las letras, pero la {nodo} no tiene marca de fin. {palabra} es solo el principio de una palabra más larga.',
		caso: 'Solo un principio',
		pregunta: GUARDADA
	},
	'buscar.si': {
		t: 'La {nodo} tiene la marca de fin, el contorno doble: {palabra} está guardada. Letras: {letras}. Comparaciones: {veces}.',
		caso: 'Encontrada',
		porque: 'Hace falta una comparación por letra acertada y otra por cada vez que se sale por menor o por mayor.',
		pregunta: GUARDADA
	},

	// ---- Leer palabras en orden ----
	'completar.inicio': { t: '¿Qué palabras empiezan por {palabra}? Primero acertamos esas letras, empezando por la {letra} en la raíz.' },
	'completar.falta': { t: 'Esa salida está vacía: ninguna palabra guardada empieza por {palabra}.', caso: 'Salida vacía' },
	'completar.zona': {
		t: 'Todo lo que continúa a {palabra} cuelga de la salida igual de la {nodo}. Es lo que queda dentro del recuadro.',
		porque: 'Las salidas menor y mayor de la {nodo} llevan a otras letras para su mismo sitio. Esas palabras no empiezan por {palabra}.'
	},
	'completar.propia': { t: 'La {nodo} tiene marca de fin: {palabra} ya es una palabra, y la primera que apuntamos.' },
	'completar.primera': {
		t: 'En cada nodo se mira primero lo menor, luego su marca, luego lo igual y al final lo mayor. La primera palabra es {palabra}.',
		porque: 'Es leer un árbol de búsqueda en orden: antes lo menor y después lo mayor. Por eso salen por orden alfabético.'
	},
	'completar.sigue': {
		t: 'La {anterior} continúa por igual. Siguiendo por ahí, la próxima marca de fin es la de {palabra}.',
		porque: 'Una palabra sale antes que las que la continúan, como en un diccionario.',
		pregunta: SIGUIENTE
	},
	'completar.vuelve': {
		t: 'Con la {anterior} no queda nada más. En ese mismo sitio, la que le sigue por orden alfabético es la {letra}. Sale {palabra}.',
		pregunta: SIGUIENTE
	},
	'completar.fin': { t: 'No queda nada por mirar en el recuadro. Palabras que empiezan por {palabra}: {cuantas}.', porque: 'Del resto del árbol solo se han mirado las letras del camino hasta aquí.' },
	'completar.sola': {
		t: 'De la salida igual de la {nodo} no cuelga nada. Ninguna otra palabra guardada empieza por {palabra}.',
		caso: 'Solo ella misma'
	},
	'listar.inicio': { t: 'Vamos a leer todas las palabras, empezando por la raíz.' },
	'listar.fin': { t: 'Han salido por orden alfabético sin tener que ordenarlas. Palabras leídas: {cuantas}.' },

	// ---- Eliminar ----
	'eliminar.inicio': { t: 'Vamos a eliminar {palabra}. Primero hay que encontrarla, empezando por la {letra} en la raíz.' },
	'eliminar.marca': {
		t: 'A la {nodo} le quitamos la marca de fin. La palabra ya no está guardada, pero quizá sobren nodos.',
		porque: 'Ahora se revisa cada letra desde la última. Un nodo solo hace falta si ahí termina una palabra o si alguna continúa por igual.'
	},
	'eliminar.otroFin': { t: 'La {nodo} tiene marca de fin: ahí termina otra palabra. Se queda, y también todas las letras anteriores.', caso: 'Termina otra palabra', pregunta: QUE_PASA },
	'eliminar.masLetras': { t: 'La {nodo} continúa por igual: forma parte de otra palabra más larga. Se queda, y también todas las letras anteriores.', caso: 'Otra palabra continúa', pregunta: QUE_PASA },
	'eliminar.hoja': {
		t: 'Por la {nodo} ya no pasa ninguna palabra y no cuelga nada de ella. La borramos y revisamos la letra anterior, la {padre}.',
		caso: 'No cuelga nada',
		pregunta: QUE_PASA
	},
	'eliminar.hojaLado': {
		t: 'Por la {nodo} ya no pasa ninguna palabra y no cuelga nada de ella: la borramos. La {padre} es otra letra para el mismo sitio: a ella no le afecta.',
		caso: 'No cuelga nada',
		pregunta: QUE_PASA
	},
	'eliminar.sube': {
		t: 'Por la {nodo} ya no pasa ninguna palabra, pero de un lado cuelga la {hijo}. Quitamos la {nodo} y la {hijo} ocupa su sitio.',
		caso: 'Cuelga un lado',
		porque: 'Las dos son letras para el mismo sitio de la palabra. Lo que cuelga de la {hijo} sigue estando en el lado correcto.',
		pregunta: QUE_PASA
	},
	'eliminar.busca': {
		t: 'Por la {nodo} ya no pasa ninguna palabra, pero cuelgan letras a los dos lados. Ocupará su sitio la que le sigue por orden alfabético: la {relevo}.',
		caso: 'Cuelgan los dos lados',
		porque: 'La {relevo} es la más pequeña del lado mayor. Puesta ahí, sigue siendo mayor que todo lo de un lado y menor que todo lo del otro.',
		pregunta: QUE_PASA
	},
	'eliminar.releva': { t: 'La {relevo} ocupa el sitio de la {nodo}, con todo lo que ya tenía por igual.', caso: 'Cuelgan los dos lados' },
	'eliminar.relevaDeja': {
		t: 'La {relevo} ocupa el sitio de la {nodo}, con todo lo que ya tenía por igual. Al sitio que deja pasa la {hija}, que colgaba de ella.',
		caso: 'Cuelgan los dos lados'
	},
	'eliminar.ultima': { t: 'La {nodo} era lo único que quedaba. La borramos y el árbol se queda vacío.', caso: 'Árbol vacío' },

	// ---- Salidas vacías ----
	'vacias.aqui': {
		t: 'Cada punto es una salida que no lleva a ninguna parte. Nodos: {nodos}. Salidas: {total}. Vacías: {vacias}.',
		porque: 'Cada nodo ocupa una sola salida de otro, menos la raíz, que no cuelga de nadie. Todas las demás salidas se quedan vacías.'
	},
	'vacias.trie': {
		t: 'Un trie puede reservar en cada nodo una salida para cada letra del alfabeto, {letras} en total. Con estas palabras tendría {vacias} salidas vacías.',
		porque: 'Ese trie tendría {nodos} nodos: los mismos y una raíz sin letra. Gasta mucho más, pero va directo a cada letra. Aquí, para acertar una puede hacer falta más de una comparación. Las vocales con tilde pedirían todavía más salidas.'
	}
};
