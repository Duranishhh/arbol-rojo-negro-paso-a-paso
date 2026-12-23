const QUE_HACER_CON_EL_CORTO = {
	t: 'A este nodo {n|le queda|le quedan} {n} y el de detrás tiene {m}. El mínimo es {minimo}, y solo presta quien tiene más que el mínimo. ¿Cómo se arregla?',
	opciones: ['El de detrás presta un valor', 'El de detrás no puede prestar: se juntan los dos']
};
const EN_CUAL_ENTRA = {
	t: 'Contando desde el nodo de {a}, delante de {valor} {dentro|va|van} {dentro} {dentro|valor|valores}. En ese nodo {n|ha quedado|han quedado} {n}. ¿Dónde entra {valor}?',
	opciones: ['En el nodo de {a}', 'En el nuevo']
};
const EN_LA_FRONTERA = 'Si delante van justo los que han quedado en el nodo partido, valdrían los dos: al final de uno o al principio del otro. Se elige el que tenga menos valores y, si empatan, el nuevo.';
const COMO_SE_REPARTE = 'Los dos nodos acaban al menos medio llenos. Si la capacidad es impar, el nodo que va a recibir el valor se queda con uno menos, y así al final quedan iguales.';

export default {
	'vacia': { t: 'La cabeza es nula: la lista está vacía y no hay nada que hacer.' },
	'vaciar': { t: 'La cabeza pasa a ser nula y la lista queda vacía: ya no hay forma de llegar a ningún nodo.' },
	'lleno': { t: 'El dibujo admite {maximo} valores. En memoria cabrían más, pero aquí hay que quitar alguno.' },
	'posicion.fuera': { t: 'La posición {posicion} queda fuera: la lista no es tan larga. Valores que hay: {tamano}, y la primera posición es la 0.' },

	// Cargar
	'cargar.descarta': { t: 'Empezamos de cero: la cabeza pasa a ser nula y los valores que había se descartan.' },
	'cargar.primero': { t: 'La cabeza señala a un primer nodo, que guarda {valores}. En cada nodo caben varios valores seguidos.' },
	'cargar.otro': { t: 'El nodo anterior está lleno, así que se enlaza otro detrás, con {valores}.' },
	'cargar.fin': {
		t: 'Todo cargado. Valores: {n}. Nodos: {nodos}. En una lista simple, con un valor por nodo, {n|haría|harían} falta {n}.',
		porque: 'Cada nodo necesita un enlace. Con menos nodos hay menos enlaces que guardar y que seguir, y los valores de un mismo nodo están juntos en memoria.'
	},

	// Llegar a una posición
	'leer.empieza': { t: 'Buscamos la posición {posicion}. Entramos por la cabeza. Valores que hay que dejar atrás: {posicion}.' },
	'insertar.empieza': { t: '{valor} tiene que quedar en la posición {posicion}. Entramos por la cabeza. Valores que hay que dejar atrás: {posicion}.' },
	'eliminar.empieza': {
		t: 'Vamos a quitar lo que hay en la posición {posicion}. Entramos por la cabeza. Valores que hay que dejar atrás: {posicion}.',
		porque: 'Al avanzar, otro puntero, «anterior», irá un nodo por detrás. Si el último nodo se queda vacío, hará falta cambiar el enlace del que va antes, y los enlaces no dejan volver atrás.'
	},
	'ir.salta': {
		t: 'El nodo de {a} guarda {n} y había que dejar atrás {antes}: la posición {posicion} está más allá. Saltamos el nodo entero, y {quedan|queda|quedan} {quedan}.',
		porque: 'Cada nodo lleva la cuenta de sus valores. Con esa cuenta basta para saber si la posición está dentro, sin mirar los valores uno a uno.',
		pregunta: { t: 'El nodo de {a} guarda {n} y hay que dejar atrás {antes}. ¿Cómo seguimos?', opciones: ['Pasando por sus valores uno a uno', 'Saltando el nodo entero'] }
	},
	'leer.llega': { t: '{quedan|Queda|Quedan} {quedan} por dejar atrás y este nodo guarda {n}: es aquí. En la posición {posicion} está {valor}.' },
	'leer.fin': {
		t: 'Enlaces seguidos: {saltos}. En una lista simple, para llegar a la posición {posicion} {posicion|haría|harían} falta {posicion}.',
		porque: 'Se avanza de nodo en nodo, no de valor en valor. Dentro del nodo, que es un arreglo pequeño, se va directo a la casilla.'
	},

	// Insertar
	'insertar.primerNodo': { t: 'La lista está vacía. Se reserva un nodo para {valor}, y la cabeza pasa a señalarlo.', caso: 'Lista vacía' },
	'final.empieza': { t: '{valor} va al final, pero la cabeza solo dice cuál es el primer nodo. Entramos por él.' },
	'final.salta': { t: 'El nodo de {a} tenía otro detrás: no era el último. Seguimos su enlace, sin mirar sus valores.' },
	'final.llega': { t: 'El enlace de este nodo es nulo: es el último. {valor} tiene que ir detrás de todos sus valores.' },
	'insertar.llega': { t: '{quedan|Queda|Quedan} {quedan} por dejar atrás y este nodo guarda {n}: a {valor} le toca entrar aquí.' },
	'insertar.llegaAlUltimo': { t: '{quedan|Queda|Quedan} {quedan} por dejar atrás, justo los que guarda este nodo. Como es el último, {valor} entra aquí, detrás de todos.' },
	'insertar.hueco': {
		t: 'Hay que hacer sitio: {movidos} {k|da|dan} un paso a la derecha y queda libre la casilla de {valor}.',
		porque: 'Dentro del nodo los valores van seguidos, como en un arreglo. Pero solo se mueven los de este nodo: los demás ni se enteran.'
	},
	'insertar.entra': { t: '{valor} entra en la posición {posicion}. La cuenta de este nodo sube a {n}.' },

	// Partir un nodo lleno
	'partir.reserva': {
		t: 'Pero el nodo está lleno: ya guarda {n}. Hay que partirlo en dos, y para eso se reserva un nodo vacío.', caso: 'Nodo lleno',
		porque: 'Empujar un valor al nodo de detrás no siempre vale: si también está lleno, habría que seguir empujando. Partiendo, solo cambian dos nodos.',
		pregunta: { t: '{valor} va en este nodo, que ya guarda {n} y está lleno. ¿Qué se hace?', opciones: ['Empujar todos los valores de detrás, nodo tras nodo', 'Poner {valor} solo en un nodo nuevo', 'Partir el nodo en dos y repartir sus valores'] }
	},
	'partir.mira': {
		t: 'El enlace del nodo nuevo pasa a señalar al nodo de {b}, que irá detrás.',
		porque: 'El enlace del nodo de {a} es lo único que lleva hasta el de {b}. Si se cambiara primero, se perdería el resto de la lista.'
	},
	'partir.engancha': { t: 'El enlace del nodo de {a} pasa a señalar al nuevo. Ya está en la lista, aunque todavía vacío.' },
	'partir.reparte': { t: 'Se reparte la carga: {pasan} {k|pasa|pasan} al nodo nuevo. En el de {a} {n|queda|quedan} {n}.', porque: COMO_SE_REPARTE },
	'partir.alPrimero': { t: 'Contando desde el nodo de {a}, delante de {valor} {dentro|va|van} {dentro}. En ese nodo {n|ha quedado|han quedado} {n}: {valor} entra en él.', porque: EN_LA_FRONTERA, pregunta: EN_CUAL_ENTRA },
	'partir.alNuevo': { t: 'Contando desde el nodo de {a}, delante de {valor} {dentro|va|van} {dentro}. En ese nodo {n|ha quedado|han quedado} {n}: {valor} entra en el nuevo.', porque: EN_LA_FRONTERA, pregunta: EN_CUAL_ENTRA },

	// Eliminar
	'eliminar.llega': { t: '{quedan|Queda|Quedan} {quedan} por dejar atrás y este nodo guarda {n}: en la posición {posicion} está {valor}, el que hay que quitar.' },
	'eliminar.sale': { t: 'Sale {valor} y su casilla queda libre. La cuenta del nodo baja a {n}.' },
	'eliminar.corre': { t: 'Los valores de un nodo van seguidos, sin huecos: {movidos} {k|da|dan} un paso a la izquierda.' },
	'eliminar.basta': { t: 'En el nodo {n|queda|quedan} {n} de {capacidad}. Sigue al menos medio lleno, así que no hay que tocar nada más.', caso: 'Basta con quitarlo' },
	'eliminar.corto': {
		t: 'En el nodo {n|queda|quedan} {n} y el mínimo es {minimo}. Se ha quedado corto: hay que arreglarlo con el de detrás.',
		porque: 'Sin este arreglo, tras muchos borrados quedarían nodos con un solo valor. Sería una lista simple, y encima con casillas desperdiciadas.'
	},
	'eliminar.ultimoCorto': {
		t: 'En el nodo {n|queda|quedan} {n} de {capacidad}, menos de la mitad. Es el último y no hay otro detrás al que pedirle, así que se queda así.', caso: 'El último nodo',
		porque: 'Un solo nodo medio vacío no estropea nada, por larga que sea la lista.'
	},
	'prestar.toma': { t: 'El de detrás tiene {m}, más que el mínimo, y puede prestar uno: {valor}, su primer valor, pasa al final de este nodo.', caso: 'Tomar prestado', porque: 'Tiene que ser el primero del nodo de detrás: es el que va justo a continuación, y así el orden de la lista no cambia.', pregunta: QUE_HACER_CON_EL_CORTO },
	'prestar.corre': { t: 'En el nodo que ha prestado, {movidos} {k|da|dan} un paso a la izquierda para tapar el hueco. Los dos nodos cumplen el mínimo.' },
	'unir.pasan': { t: 'El de detrás tiene {m}, no más que el mínimo, y no puede prestar. Como todos caben en un nodo, {pasan} {k|pasa|pasan} a este.', caso: 'Unir', pregunta: QUE_HACER_CON_EL_CORTO },
	'unir.salta': { t: 'El nodo de detrás ha quedado vacío. El enlace de este se lo salta y pasa a señalar al nodo de {c}.' },
	'unir.saltaNulo': { t: 'El nodo de detrás ha quedado vacío y era el último. El enlace de este pasa a ser nulo.' },
	'vacio.ultimo': { t: 'El nodo se ha quedado vacío y es el último. El enlace del nodo anterior pasa a ser nulo.', caso: 'El último nodo' },
	'vacio.unico': { t: 'Era el único nodo y se ha quedado vacío. La cabeza pasa a ser nula.', caso: 'El último nodo' },
	'liberar': { t: 'Se libera la memoria del nodo vacío. Nodos que quedan: {nodos}.' }
};
