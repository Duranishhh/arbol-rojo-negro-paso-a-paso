const EN_CUAL = { t: 'La casilla {antes} no le sirve a {clave}. ¿En cuál prueba ahora?' };
const COMO_QUEDA = ['Vacía, como si no se hubiera usado nunca', 'Con una marca: aquí hubo una clave'];
const RETROCEDE = { t: '{otra} está en la {j}, su casilla natural es la {natural} y el hueco está en la {hueco}. ¿Retrocede?', opciones: ['Sí, ocupa el hueco', 'No, se queda donde está'] };

export default {
	'natural': {
		t: 'Dividimos {clave} entre {m} y {i|sobra|sobran} {i}. Su casilla natural es la {i}: ahí es donde hay que mirar primero.',
		porque: 'El resto siempre está entre 0 y {ultima}, así que siempre es una casilla que existe. Y para la misma clave sale siempre igual.',
		pregunta: { t: 'Se empieza por el resto de dividir la clave entre el número de casillas. {clave} entre {m}: ¿dónde hay que mirar primero?' }
	},
	'vaciar': { t: 'Se vacía la tabla entera. También desaparecen las lápidas.' },

	// ---- La primera casilla no sirve ----
	'sondeo.choca': {
		t: 'En la casilla {i} ya está {otra}: es una colisión. {clave} tiene que probar en otra.', caso: 'Colisión',
		porque: 'Aquí no hay listas ni nada fuera de la tabla: en cada casilla cabe una sola clave. Si la suya está ocupada, hay que buscarle sitio dentro.'
	},
	'sondeo.otra': {
		t: 'En la casilla {i} está {otra}, no {clave}. Pero {clave} pudo encontrarla ocupada al entrar, así que seguimos por donde habría ido.',
		porque: 'Buscar es repetir el camino que se hizo al insertar. Mientras no aparezca una casilla vacía, la clave todavía puede estar más adelante.'
	},
	'sondeo.ocupada': { t: 'En la {i} está {otra}. Hay que seguir.' },

	// ---- Lineal ----
	'lineal.ocupada': { t: 'La siguiente es la {i}. Ahí está {otra}: hay que seguir.' },
	'lineal.vuelta': {
		t: 'Después de la {ultima} no hay más casillas, así que se sigue por la primera, la {i}.', caso: 'Vuelta al principio',
		porque: 'La tabla se recorre como si fuera un círculo. Si no, las claves que caen cerca del final se quedarían sin sitio aunque sobrara al principio.',
		pregunta: { t: 'La {antes} es la última casilla y no le sirve a {clave}. ¿Dónde se mira ahora?' }
	},
	'lineal.racimo': {
		t: 'Esto es un racimo: {largo} casillas usadas seguidas. Cualquier clave nueva que caiga dentro tendrá que recorrerlo hasta el final.',
		porque: 'Y si se queda al final, lo alarga. Cuanto más grande es un racimo, más fácil es que caigan claves dentro y siga creciendo. No es culpa de la primera cuenta: pasa aunque reparta de maravilla.'
	},

	// ---- Cuadrático ----
	'cuadratica.ocupada': {
		t: 'Ahora el avance es {t} × {t} = {avance}, contado desde la natural. Llegamos a la {i}, y ahí está {otra}.',
		porque: 'Los avances son 1, 4, 9, 16… y se cuentan siempre desde la casilla natural, no desde la última que se ha mirado. Así la clave se aleja enseguida de la zona llena.',
		pregunta: EN_CUAL
	},
	'cuadratica.vuelta': {
		t: 'Ahora toca {natural} + {avance} = {suma}, que se sale de la tabla. Seguimos contando desde el principio y llegamos a la {i}.', caso: 'Vuelta al principio',
		porque: 'Es otra vez el resto: {suma} entre {m} deja {i}.',
		pregunta: EN_CUAL
	},
	'cuadratica.senda': {
		t: '{clave} ha pasado por las mismas casillas que {otras}. Todas salen de la {natural} y dan los mismos saltos.',
		porque: 'Se llama agrupamiento secundario. Ya no se forman racimos pegados, pero las claves que coinciden al principio se siguen estorbando en cada salto.'
	},
	'cuadratica.sinSitio': {
		t: 'A partir de aquí los saltos repiten casillas ya miradas, y {clave} se queda fuera. Casillas libres a las que no llega: {libres}.', caso: 'No encuentra sitio',
		porque: 'Con {m} casillas solo se llega a {vistas} desde cada una. Si el tamaño es primo y como mucho está ocupada la mitad, siempre se encuentra sitio. Por encima de la mitad ya no es seguro.'
	},

	// ---- Doble ----
	'doble.salto': {
		t: 'Otra cuenta decide el salto: {clave} entre {menos}, una menos que las casillas, deja {resto}. Le sumamos 1: irá de {salto} en {salto}.',
		porque: 'Así el salto queda siempre entre 1 y {menos}. Nunca es 0, que no se movería del sitio. Y como depende de la clave, dos que coinciden en la primera casilla no suelen seguir el mismo camino.'
	},
	'doble.ocupada': { t: 'Un salto de {salto} nos lleva a la {i}. Ahí está {otra}.', pregunta: EN_CUAL },
	'doble.vuelta': {
		t: 'Un salto de {salto} se sale de la tabla. Seguimos contando desde el principio y llegamos a la {i}.', caso: 'Vuelta al principio',
		porque: 'Es otra vez el resto. Desde la natural hemos avanzado {avance}: {natural} + {avance} = {suma}, y {suma} entre {m} deja {i}.',
		pregunta: EN_CUAL
	},
	'doble.caminos': {
		t: '{clave} y {otra} salen de la misma casilla, la {natural}. Pero una salta de {salto} en {salto} y la otra de {suSalto} en {suSalto}: no se persiguen.',
		porque: 'Con el sondeo lineal o el cuadrático habrían pasado por las mismas casillas. Aquí se separan después del primer intento, aunque sus caminos pueden volver a cruzarse más adelante.'
	},
	'doble.sinSitio': {
		t: 'El siguiente salto de {salto} vuelve a una casilla ya mirada, y {clave} se queda fuera. Casillas libres a las que no llega: {libres}.', caso: 'No encuentra sitio',
		porque: '{salto} y {m} tienen un divisor común, así que los saltos caen siempre en las mismas {vistas} casillas. Con un número primo de casillas se pasa por todas.'
	},

	// ---- Insertar ----
	'insertar.directa': { t: 'La casilla {i} está vacía, así que {clave} se queda ahí. Ha bastado un intento.', caso: 'A la primera' },
	'insertar.libre': { t: 'La {i} está vacía: {clave} se queda ahí. Casillas que ha habido que mirar: {n}.', pregunta: EN_CUAL },
	'insertar.repetida': { t: '{clave} ya estaba, en la casilla {i}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },
	'insertar.lapida': {
		t: 'En la {i} hay una lápida: ahí hubo una clave que se borró. Es un buen sitio para {clave}, pero antes hay que comprobar que no esté ya más adelante.', caso: 'Lápida',
		porque: 'Si se metiera aquí sin mirar más, y {clave} ya estuviera más adelante, quedaría guardada dos veces. Al borrarla, la otra seguiría ahí.',
		pregunta: { t: '{clave} llega a la {i}, donde hay una lápida. ¿Se queda ya ahí?', opciones: ['Sí, es un sitio libre', 'Todavía no: podría estar ya más adelante'] }
	},
	'insertar.otraLapida': { t: 'En la {i} hay otra lápida. Ya tenemos apuntada la de la {lapida}, que salió antes. Seguimos.', caso: 'Lápida' },
	'insertar.noEstaba': { t: 'La {i} está vacía, así que {clave} no estaba en la tabla. Ya podemos usar la lápida de la {lapida}.', caso: 'Lápida' },
	'insertar.todasVistas': { t: 'No quedan casillas nuevas que mirar: {clave} no estaba en la tabla. Ya podemos usar la lápida de la {lapida}.', caso: 'Lápida' },
	'insertar.reutiliza': {
		t: '{clave} ocupa el sitio de la lápida, en la {lapida}. Así no se gasta otra casilla.', caso: 'Lápida',
		porque: 'Además es el primer sitio aprovechable de su camino: cuanto antes quede, menos casillas habrá que mirar al buscarla.'
	},
	'insertar.llena': {
		t: 'No queda ni una casilla libre: {clave} se queda fuera. Habría que pasar todas las claves a una tabla más grande.', caso: 'Tabla llena',
		porque: 'Aquí nunca puede haber más claves que casillas. Y mucho antes de llenarse ya va muy lenta.'
	},
	'carga.alta': {
		t: 'Ya se han usado {usadas} de las {m} casillas. Con la tabla tan llena harán falta cada vez más intentos: tocaría pasar a una más grande.', caso: 'Demasiado llena',
		porque: 'Con sondeo lineal y media tabla llena, comprobar que una clave no está cuesta 2 o 3 intentos de media. Con nueve de cada diez casillas llenas cuesta unos 50. Las lápidas también cuentan como llenas.'
	},
	'carga.mitad': {
		t: 'Ya está ocupada más de la mitad: {usadas} de las {m} casillas. Desde ahora puede haber claves que no encuentren sitio.', caso: 'Más de media tabla',
		porque: 'Hasta la mitad, con un número primo de casillas, siempre se encuentra sitio. Por eso las tablas de este tipo se mudan a otra mayor al llegar a la mitad.'
	},

	// ---- Insertar varias ----
	'cargar.inicio': { t: 'Claves que esperan: {cuantas}. {cuantas|Al entrar, veremos solo por dónde pasa|Entrarán una a una, y de cada una veremos solo por dónde pasa}.' },
	'cargar.directa': { t: '{clave} encuentra libre su casilla natural, la {i}.' },
	'cargar.entra': { t: 'La natural de {clave} es la {natural}, pero está ocupada. Acaba en la {i}, después de {n} intentos.' },
	'cargar.lapida': { t: '{clave} aprovecha la lápida de la {i}. Antes hubo que comprobar que no estaba más adelante: {n} {n|intento|intentos}.' },
	'cargar.repetida': { t: '{clave} ya estaba en la casilla {i}: no se añade otra vez.' },
	'cargar.sinSitio': { t: '{clave} no encuentra sitio y se queda fuera. Casillas que ha mirado: {n}.' },
	'cargar.fin': {
		t: 'Claves que han llegado: {cuantas}. Intentos en total: {intentos}. Casillas ocupadas: {guardadas} de {m}.',
		porque: 'Lo mejor posible sería un solo intento por clave. Prueba las mismas claves con los otros sondeos y compara el total.'
	},

	// ---- Buscar ----
	'buscar.primera': { t: '{clave} está en su casilla natural, la {i}. Encontrada al primer intento.', caso: 'Encontrada' },
	'buscar.si': { t: 'En la {i} está {clave}: ya la tenemos. Casillas miradas: {n}.', caso: 'Encontrada' },
	'buscar.lapida': {
		t: 'En la {i} hay una lápida: ahí hubo una clave y se borró. {clave} pudo pasar por aquí cuando estaba ocupada, así que seguimos.', caso: 'Lápida',
		porque: 'Por eso una lápida no es lo mismo que una casilla vacía. Vacía quiere decir que nadie ha pasado nunca de largo.',
		pregunta: { t: 'Buscando {clave} llegamos a la {i}, donde hay una lápida. ¿Qué hacemos?', opciones: ['Seguir mirando', 'Parar: {clave} no está'] }
	},
	'buscar.vacia': {
		t: 'La {i} está vacía. Si {clave} se hubiera guardado, estaría aquí o antes. No está en la tabla.', caso: 'No está',
		porque: 'Al insertar, una clave se queda en la primera casilla vacía que encuentra. Nunca se la salta, así que más adelante no puede estar.',
		pregunta: { t: 'Buscando {clave} llegamos a la {i}, que está vacía. ¿Qué significa?', opciones: ['Que {clave} no está', 'Que hay que seguir mirando'] }
	},
	'buscar.agotado': { t: 'Ya no quedan casillas nuevas que mirar: {clave} no está. Casillas miradas: {n}.', caso: 'No está' },

	// ---- Eliminar ----
	'eliminar.esta': { t: 'En la {i} está {clave}. Vamos a sacarla.' },
	'eliminar.hueco': {
		t: 'Si la {i} se quedara vacía, la búsqueda de {otra} acabaría ahí y diría que no está. Pero sí está: pasó de largo cuando la {i} estaba ocupada.', caso: 'El hueco corta el camino',
		porque: 'Es el fallo más típico de estas tablas: se borra una clave y, sin tocarlas, desaparecen otras.',
		pregunta: { t: 'Al sacar {clave}, ¿cómo dejamos la casilla {i}?', opciones: COMO_QUEDA }
	},
	'eliminar.lapida': {
		t: 'Por eso dejamos una lápida en la {i}: no hay clave, pero avisa a quien busque de que tiene que seguir.', caso: 'Lápida',
		porque: 'La lápida se podrá aprovechar para otra clave. Mientras tanto, las búsquedas tienen que pasar por ella como si estuviera ocupada.'
	},
	'eliminar.lapidaSola': {
		t: 'Sale {clave} y en la {i} queda una lápida, que avisa a quien busque de que ahí hubo una clave y tiene que seguir.', caso: 'Lápida',
		porque: 'Ahora mismo ninguna otra clave necesita pasar por ahí, y podría quedar vacía. Pero habría que averiguarlo cada vez, y poner la marca es siempre seguro.'
	},

	// ---- Eliminar sin lápidas ----
	'atras.hueco': {
		t: 'Sale {clave} y queda un hueco en la {i}. En vez de poner una lápida, miramos si alguna de las que siguen tiene que retroceder.', caso: 'Sin lápidas',
		porque: 'Si el hueco se quedara así, las claves que pasaron por él ya no se encontrarían. Las únicas que pudieron pasar son las que siguen, hasta la primera casilla vacía.'
	},
	'atras.mueve': {
		t: '{otra} pasó por el hueco, porque su casilla natural es la {natural}. Retrocede a la {hueco}, y el hueco pasa a la {j}.', caso: 'Retrocede',
		pregunta: RETROCEDE
	},
	'atras.queda': {
		t: '{otra} no pasó por el hueco: su casilla natural es la {natural}, que viene después. Se queda en la {j}.', caso: 'Se queda',
		porque: 'Si retrocediera a la {hueco}, quedaría antes de su casilla natural. Al buscarla se empezaría por la {natural} y nunca aparecería.',
		pregunta: RETROCEDE
	},
	'atras.fin': { t: 'La {j} está vacía: aquí acaba el racimo y nadie más pudo pasar por el hueco. La {hueco} ya puede quedarse vacía.' },
	'atras.vuelta': { t: 'Hemos dado la vuelta completa: ya no queda ninguna clave por revisar.' },

	// ---- Quitar las lápidas ----
	'limpiar.nada': { t: 'No hay ninguna lápida que quitar.' },
	'limpiar.saca': {
		t: 'Sacamos {cuantas|la única clave|las claves} y dejamos la tabla vacía de verdad, sin lápidas. Ahora {cuantas|volverá a entrar|volverán a entrar una a una}.',
		porque: 'Una lápida no se puede quitar sin más: alguna clave puede necesitarla para que la encuentren. Lo seguro es volver a insertarlo todo.'
	},
	'limpiar.vuelve': { t: '{clave} vuelve a entrar y se queda en la {i}. Intentos: {n}.' },
	'limpiar.fin': { t: 'Lápidas que se han quitado: {lapidas}. Ahora las búsquedas solo pasan por claves de verdad.' }
};
