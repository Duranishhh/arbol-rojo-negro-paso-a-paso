const RESTO = 'El resto siempre está entre 0 y {ultima}, así que siempre sale una casilla que existe. Y para la misma clave sale siempre la misma.';
const NATURAL = { t: 'La casilla natural de una clave es el resto de dividirla entre {m}. ¿Cuál le toca a {clave}?' };
const DONDE = { t: 'La {natural} está ocupada y {clave} no puede quedarse ahí. ¿En qué casilla se guardará?' };
const COLISION = 'Dos claves distintas pueden dar el mismo resto. Aquí no hay listas aparte: la segunda se guarda en otra casilla de la tabla, y un enlace dice en cuál.';

export default {
	'calculo': { t: 'El resto de dividir {clave} entre {m} es {i}: su casilla natural es la {i}.', porque: RESTO, pregunta: NATURAL },
	'calculo.sotano': {
		t: 'Se divide entre las {m} casillas de la zona principal, sin contar el sótano. El resto de {clave} es {i}: su casilla natural es la {i}.',
		porque: `${RESTO} Como nunca pasa de {ultima}, ninguna clave tiene su casilla natural en el sótano.`, pregunta: NATURAL
	},
	'vaciar': { t: 'Se vacían todas las casillas, y el puntero libre vuelve a la última.' },

	// ---- Seguir una cadena ----
	'choque.sigue': {
		t: 'En la {i} ya está {otra}: es una colisión. Quizá {clave} esté más adelante, así que vamos a la siguiente de la cadena, la {sig}.', caso: 'Colisión', porque: COLISION
	},
	'choque.fin': {
		t: 'En la {i} ya está {otra}: es una colisión. Su siguiente es nulo, así que no hay nadie más en la cadena, y {clave} no está repetida.', caso: 'Colisión', porque: COLISION
	},
	'fusion': {
		t: 'En la {i} está {otra}, que no es de aquí: su casilla natural es la {suya}. {clave} tendrá que engancharse a la cadena de {otra}.', caso: 'Fusión',
		porque: '{otra} chocó en la {suya} y ocupó la {i} porque estaba vacía. No se puede mover sin rehacer los enlaces que llegan a ella, y quien busque {clave} empezará por la {i}. Así que su cadena tiene que pasar por aquí.',
		pregunta: { t: 'La {i} es la casilla natural de {clave}, pero dentro está {otra}, que es de la {suya}. ¿Qué pasa?', opciones: ['{otra} le deja el sitio y se va a otra casilla', '{clave} se une a la cadena de {otra}'] }
	},
	'choque.ajena': {
		t: 'En la {i} está {otra}, que no es de aquí: su casilla natural es la {suya}. Aun así, hay que seguir su cadena para saber si {clave} ya está.', caso: 'Colisión'
	},
	'cadena.sigue': { t: 'En la {i} está {otra}, y su siguiente es la {sig}: seguimos por ahí.' },
	'cadena.fin': { t: 'En la {i} está {otra}, y su siguiente es nulo: la cadena acaba aquí. {clave} no está repetida.' },

	// ---- Insertar ----
	'insertar.directa': { t: 'La {i} está vacía, así que {clave} se queda en su casilla natural. Su siguiente es nulo: no hay nadie detrás.', caso: 'A la primera' },
	'insertar.repetida': { t: '{clave} ya estaba, en la {i}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },
	'libre.retrocede': {
		t: 'El puntero libre busca una casilla vacía desde el final hacia el principio, y la encuentra en la {j}. Ahí irá {clave}.',
		porque: 'Las casillas que el puntero va dejando atrás están todas ocupadas, así que no hay que volver a mirarlas. También se podría buscar desde el principio: lo importante es hacerlo siempre igual.',
		pregunta: DONDE
	},
	'libre.sotano': {
		t: 'El puntero libre busca desde el final, así que empieza por el sótano. La {j} está vacía: ahí irá {clave}.', caso: 'Al sótano',
		porque: 'Ninguna clave tiene su casilla natural en el sótano. Por eso, quien se guarda ahí no le quita el sitio a nadie.',
		pregunta: DONDE
	},
	'libre.sale': {
		t: 'El sótano está lleno. El puntero libre sigue hacia el principio, ya por la zona principal, y encuentra vacía la {j}.', caso: 'Sótano lleno',
		porque: 'Desde ahora, las claves que choquen ocuparán casillas que son la natural de otras. Podrá haber fusiones, igual que si no hubiera sótano.',
		pregunta: DONDE
	},
	'libre.ninguna': {
		t: 'El puntero libre llega al principio sin encontrar ninguna vacía. La tabla está llena y {clave} se queda fuera.', caso: 'Tabla llena',
		porque: 'Las cadenas viven dentro de la tabla, así que nunca puede haber más claves que casillas.'
	},
	'insertar.guarda': {
		t: '{clave} entra en la {j}, con nulo como siguiente. Pero aún no la señala nadie: si la buscáramos, no aparecería.',
		porque: 'La {j} también es la casilla natural de otras claves. La primera que llegue se la encontrará ocupada, y las dos cadenas se unirán.'
	},
	'insertar.guarda.sotano': { t: '{clave} entra en la {j}, con nulo como siguiente. Pero aún no la señala nadie: si la buscáramos, no aparecería.' },
	'insertar.enlaza': {
		t: 'El siguiente de {ultima} pasa a ser la {j}. Ahora sí: desde la {natural}, siguiendo los enlaces, se llega a {clave}.',
		porque: 'También se podría enganchar justo detrás de la casilla natural. Aquí va al final porque ya habíamos recorrido la cadena hasta ahí.'
	},
	'fundida': {
		t: 'Las claves de la {suya} y las de la {natural} forman ya una sola cadena. Al buscar una clave de una casilla, quizá haya que pasar por las de la otra.', caso: 'Fusión',
		porque: 'De ahí viene el nombre de la tabla. No es un error, todo se sigue encontrando, pero la cadena es más larga de lo que haría falta.'
	},

	// ---- Varias de una vez ----
	'cargar.inicio': { t: 'Claves que esperan: {cuantas}. {cuantas|Entrará en un solo paso|Entrarán una detrás de otra, con un solo paso por clave}.' },
	'entra.directa': { t: '{clave} encuentra vacía su casilla natural, la {i}, y se queda ahí.' },
	'entra.enlazada': { t: 'La natural de {clave} es la {natural}, que está ocupada. Va a la {i} y se engancha detrás de {ultima}.' },
	'entra.fundida': {
		t: 'En la {natural}, que es la natural de {clave}, está {otra}, que es de la {suya}. {clave} va a la {i}, y las dos cadenas se funden.', caso: 'Fusión'
	},
	'entra.repetida': { t: '{clave} ya estaba en la {i}: no se añade otra vez.' },
	'entra.llena': { t: 'No queda ninguna casilla vacía: {clave} se queda fuera.' },
	'cargar.fin': {
		t: 'Para buscar una vez cada clave de la tabla, casillas miradas en total: {miradas}. Con sondeo lineal, en una tabla del mismo tamaño: {lineal}.', caso: 'Comparación',
		porque: 'El sondeo lineal prueba la casilla de al lado, y la siguiente, aunque estén llenas de claves que no tienen nada que ver. Aquí el enlace lleva directamente a la próxima de la cadena. A cambio, cada casilla gasta memoria en guardar su siguiente.'
	},

	// ---- Buscar ----
	'buscar.vacia': {
		t: 'La {i} está vacía: {clave} no está en la tabla.', caso: 'No está',
		porque: 'Si {clave} se hubiera guardado, su casilla natural estaría ocupada: por ella o por otra que llegó antes.',
		pregunta: { t: 'La casilla natural de {clave} es la {i}, y está vacía. ¿Qué quiere decir?', opciones: ['Que {clave} no está', 'Que puede estar en otra casilla'] }
	},
	'buscar.ajena': {
		t: 'En la {i} está {otra}, que es de la {suya}. Aun así hay que seguir su cadena: si {clave} se guardó, se enganchó a ella.', caso: 'Cadena de otra casilla'
	},
	'buscar.sigue': { t: 'En la {i} está {otra}, no {clave}. Su siguiente es la {sig}: vamos allí.' },
	'buscar.no': {
		t: 'En la {i} está {otra}, y su siguiente es nulo: la cadena se acaba y {clave} no está. Casillas miradas: {n}.', caso: 'No está',
		porque: 'Las demás casillas ocupadas no hace falta mirarlas. Si {clave} estuviera en la tabla, algún enlace de esta cadena llevaría hasta ella.'
	},
	'buscar.si': { t: 'En la {i} está {clave}: ya la tenemos. Casillas miradas: {n}.', caso: 'Encontrada' },

	// ---- Eliminar ----
	'eliminar.esta': { t: 'En la {i} está {clave}. Vamos a sacarla.' },
	'eliminar.corta': {
		t: 'Si la {i} quedara vacía y ya está, la cadena se cortaría. Quien buscara {otra} se pararía aquí, y {otra} sí está en la tabla.', caso: 'La cadena se corta',
		porque: 'Tampoco vale con saltarse la {i}, como en una lista. Puede ser la casilla natural de alguna de las que siguen, y su búsqueda empieza justo ahí.',
		pregunta: { t: 'La cadena sigue detrás de {clave}. ¿Basta con vaciar la {i}?', opciones: ['Sí, lo demás no se toca', 'No, la cadena se cortaría'] }
	},
	'eliminar.salen': {
		t: 'Sale {clave}, y {cuantas|sale también la que iba|salen también las que iban} detrás: {salen}. {cuantas|Volverá a entrar, como si llegara|Volverán a entrar una a una, como si llegaran} ahora.', caso: 'Rehacer la cadena',
		porque: 'Es la forma más sencilla de no equivocarse. Otra es dejar una señal de «aquí hubo una clave», pero esas señales ocupan sitio y alargan las búsquedas.'
	},
	'eliminar.ultima': { t: '{clave} era la última de su cadena: la {i} queda vacía y el siguiente de {previa} pasa a ser nulo.', caso: 'La última' },
	'eliminar.sola': { t: '{clave} estaba sola: nadie la señalaba ni ella señalaba a nadie. La {i} queda vacía, sin más.', caso: 'Sola' },
	'eliminar.libre': {
		t: 'El puntero libre vuelve hasta la {j}, que ahora está vacía.',
		porque: 'Si no volviera, nunca más pasaría por ahí. Esa casilla se desperdiciaría, y la tabla parecería llena antes de tiempo.'
	}
};
