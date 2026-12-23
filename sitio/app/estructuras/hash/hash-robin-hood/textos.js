const QUIEN = {
	t: '{clave} llega a la {i}, a {d} {d|paso|pasos} de su casa. Ahí está {otra}, a {suya} {suya|paso|pasos} de la suya. ¿Quién se queda la casilla?',
	opciones: ['{otra}, que ya estaba', '{clave}, que acaba de llegar']
};
const SEGUIR = {
	t: 'Buscando {clave} hemos avanzado {d} {d|paso|pasos}. En la {i} está {otra}, a {suya} {suya|paso|pasos} de su casa. ¿Qué hacemos?',
	opciones: ['Mirar la siguiente casilla', 'Parar: {clave} no está']
};
const RETROCEDE = {
	t: 'Justo detrás del hueco está {otra}, a {suya} {suya|paso|pasos} de su casa. ¿Qué hace?',
	opciones: ['Retrocede al hueco', 'Se queda donde está']
};

export default {
	'natural': {
		t: 'Dividimos {clave} entre {m} y {i|sobra|sobran} {i}. La casilla {i} es su casa: se empieza ahí, a 0 pasos.',
		porque: 'El resto siempre está entre 0 y {ultima}, así que la casa siempre existe. Para la misma clave sale siempre la misma.'
	},
	'vuelta': {
		t: 'Detrás de la {ultima} no hay más casillas, así que {clave} sigue por la 0. Ese paso también cuenta: ya {d|va|van} {d} desde su casa.', caso: 'Vuelta al principio',
		porque: 'La tabla se recorre como si fuera un círculo.'
	},
	'vaciar': { t: 'Se vacía la tabla entera.' },

	// ---- Insertar ----
	'insertar.empate': {
		t: 'En la {i} está {otra}, a {suya} {suya|paso|pasos} de su casa. {clave} también está a {d}: es un empate y nadie pierde el sitio. {clave} sigue adelante.', caso: 'Empate',
		porque: 'Cambiarlas no serviría de nada: la que saliera estaría igual de lejos. Solo se quita el sitio cuando se viene de más lejos.',
		pregunta: QUIEN
	},
	'insertar.masLejos': {
		t: 'En la {i} está {otra}, a {suya} {suya|paso|pasos} de su casa. {clave} solo está a {d}, así que no le quita el sitio y sigue adelante.', caso: 'La que está viene de más lejos',
		pregunta: QUIEN
	},
	'insertar.gana': {
		t: '{clave} ya está a {d} {d|paso|pasos} de su casa, y {otra} solo a {suya}. La casilla {i} le toca a {clave}, que viene de más lejos.', caso: 'La que llega viene de más lejos',
		porque: 'Como Robin Hood, se quita a quien tiene más suerte para dárselo a quien tiene menos. Así los pasos quedan más igualados.',
		pregunta: QUIEN
	},
	'insertar.cambio': {
		t: '{clave} se queda la {i} y {otra} sale. Ahora es {otra} quien busca sitio, a partir de la casilla siguiente.',
		porque: '{otra} no vuelve a empezar desde su casa. Lo que hay hasta aquí ya lo había recorrido, y conserva la cuenta de sus pasos.'
	},
	'insertar.directa': { t: 'La casilla {i} está vacía, así que {clave} se queda en su casa.', caso: 'A la primera' },
	'insertar.libre': { t: 'La {i} está vacía: {clave} se queda ahí, a {d} {d|paso|pasos} de su casa.' },
	'insertar.recolocada': { t: 'La {i} está vacía: {clave} se queda ahí, a {d} {d|paso|pasos} de su casa. Ya tienen sitio todas.' },
	'insertar.repetida': { t: '{clave} ya estaba, en la casilla {i}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },
	'insertar.llena': {
		t: '{clave} no estaba, pero las {m} casillas están ocupadas y no cabe. Habría que pasar todas las claves a una tabla más grande.', caso: 'Tabla llena',
		porque: 'Tampoco le quita el sitio a nadie: la que saliera no tendría a dónde ir.'
	},

	// ---- Insertar varias ----
	'cargar.inicio': { t: 'Claves que esperan: {cuantas}. {cuantas|Vemos directamente dónde acaba|Entran una a una, y de cada una vemos directamente dónde acaba}.' },
	'cargar.directa': { t: '{clave} encuentra vacía su casa, la {i}.' },
	'cargar.entra': { t: '{clave} no le quita el sitio a nadie y se queda en la {i}, a {d} {d|paso|pasos} de su casa.' },
	'cargar.quita': { t: '{clave} viene de más lejos y se queda la {i}, a {d} {d|paso|pasos} de su casa. {cuantas|Ha tenido que moverse|Han tenido que moverse} {movidas}.' },
	'cargar.repetida': { t: '{clave} ya estaba en la casilla {i}: no se añade otra vez.' },
	'cargar.fuera': { t: 'No queda ninguna casilla vacía: {clave} se queda fuera.' },
	'cargar.fin': { t: 'Casillas ocupadas: {guardadas} de {m}. Ninguna clave está a más de {maximo} {maximo|paso|pasos} de su casa.' },

	// ---- Buscar ----
	'buscar.sigue': {
		t: 'En la {i} está {otra}, a {suya} {suya|paso|pasos} de su casa. {clave} aquí estaría a {d}: no podría quitarle el sitio, así que quizá siguió adelante.',
		porque: 'Buscar es repetir el camino que habría hecho la clave al entrar.',
		pregunta: SEGUIR
	},
	'buscar.si': { t: 'En la {i} está {clave}: ya la tenemos. Casillas miradas: {n}.', caso: 'Encontrada' },
	'buscar.parar': {
		t: '{otra} está a {suya} {suya|paso|pasos} de su casa, y {clave} aquí estaría a {d}. Si {clave} se hubiera guardado, le habría quitado el sitio. No está.', caso: 'Parada temprana',
		porque: 'Es la gran ventaja de llevar la cuenta de los pasos: para saber que una clave no está no hace falta llegar a una casilla vacía.',
		pregunta: SEGUIR
	},
	'buscar.vacia': {
		t: 'La {i} está vacía. Si {clave} se hubiera guardado, estaría aquí o antes. No está en la tabla.', caso: 'No está',
		porque: 'Al insertar, ninguna clave pasa de largo por una casilla vacía. Al eliminar, tampoco se dejan huecos en medio.'
	},
	'buscar.agotado': { t: 'En la {i} está {otra}, y era la última casilla por mirar. Hemos visto las {m} y {clave} no está en ninguna.', caso: 'No está' },

	// ---- Eliminar ----
	'eliminar.esta': { t: 'En la {i} está {clave}. Vamos a sacarla.' },
	'eliminar.hueco': {
		t: 'Sale {clave} y queda un hueco en la {i}. No se puede dejar sin más: miramos si la clave de detrás puede acercarse a su casa.',
		porque: 'Una casilla vacía detiene las búsquedas. Si el hueco se quedara delante de una clave que pasó por ahí, no volveríamos a encontrarla.'
	},
	'atras.mueve': {
		t: '{otra} retrocede de la {j} a la {hueco}. Estaba a {suya} {suya|paso|pasos} de su casa y ahora está a {ahora}. El hueco pasa a la {j}.', caso: 'Retrocede',
		pregunta: RETROCEDE
	},
	'atras.casa': {
		t: '{otra} ya está en su casa, la {j}, y no debe retroceder. Hemos terminado: la {hueco} se queda vacía.', caso: 'Ya está en casa',
		porque: 'Si {otra} se pusiera antes de su casa, al buscarla no la veríamos. Y ninguna de las de detrás viene de antes de la {j}: le habría quitado el sitio a {otra}, que está a 0 pasos.',
		pregunta: RETROCEDE
	},
	'atras.vacia': { t: 'La {j} está vacía: no queda nadie que acercar. La {hueco} ya puede quedarse vacía, sin ninguna marca.', caso: 'No sigue nadie' },

	// ---- Comparar ----
	'comparar.nada': { t: 'La tabla está vacía: no hay claves que comparar.' },
	'comparar.lineal': {
		t: 'Debajo {cuantas|está la misma clave|están las mismas claves, en el mismo orden de llegada}, con sondeo lineal: allí quien llega primero nunca pierde el sitio.',
		porque: 'Las dos tablas avanzan de casilla en casilla. Solo cambia quién se queda cada una.'
	},
	'comparar.suma': {
		t: 'Si sumamos los pasos de todas las claves, en las dos tablas sale {total}. Robin Hood no ahorra pasos: los reparte de otra manera.',
		porque: 'Cuando una clave le quita el sitio a otra, se ahorra los pasos que tendrá que dar la otra. Por eso la media tampoco cambia.'
	},
	'comparar.mejor': {
		t: 'Con sondeo lineal llega a quedar una clave a {otro} pasos de su casa. Aquí ninguna está a más de {maximo}: la más alejada queda más cerca.', caso: 'Mejor reparto'
	},
	'comparar.igual': {
		t: 'En las dos tablas, lo más lejos que queda una clave de su casa es a {maximo} {maximo|paso|pasos}. Con estas claves no se nota la diferencia.', caso: 'Sin diferencia'
	}
};
