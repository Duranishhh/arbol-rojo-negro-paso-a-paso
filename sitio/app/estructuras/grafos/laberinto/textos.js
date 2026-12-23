import { textosGenerar, textosMover } from '../../_comun/rejilla.js';

const SALE = { t: 'Le toca salir a {actual}, la del frente. ¿A cuántas casillas les pondrá número?', opciones: ['A ninguna', 'A una', 'A dos', 'A tres'] };
const ESQUINA = { t: '{actual} y {vecina} solo se tocan por una esquina, entre dos muros. ¿Pasará por ahí la pintura?', opciones: ['Sí, pasa por la esquina', 'No, por ahí no pasa'] };

export default {
	// ---- Cambiar el plano
	'muro.pone': { t: '{casilla} pasa a ser un muro. Para el grafo es como si ese vértice y sus aristas no existieran.' },
	'muro.quita': { t: 'Se quita el muro de {casilla}. Vuelve a ser un vértice, unido a las casillas libres que toca.' },
	'muro.noAhi': { t: 'En {casilla} está la {que}: ahí no se puede poner un muro.' },
	'plano.vacio': { t: 'Se quitan todos los muros. La salida y la meta siguen donde estaban.' },
	...textosMover,
	...textosGenerar,

	// ---- Anchura
	'inicio': {
		t: 'Salimos de {salida}, que está a distancia 0. El plano es un grafo: cada casilla libre es un vértice, unido a las casillas libres que toca.',
		porque: 'Tocarse es compartir un lado. Las esquinas no cuentan: en diagonal no se puede pasar.'
	},
	'sale.primera': {
		t: 'Sale {actual} de la cola. Sus aristas no están apuntadas en ningún sitio: se descubren mirando arriba, a la derecha, abajo y a la izquierda.',
		porque: 'A esto se le llama grafo implícito. No hace falta gastar memoria en listas de vecinas, porque basta con sumar o restar uno a la fila o a la columna.'
	},
	'mira.nueva': {
		t: 'Miramos {lado}: {vecina} está libre y no tiene número. Recibe un {distancia} y entra en la cola.',
		porque: 'El número se pone al entrar en la cola, no al salir. Si se esperase, otra casilla podría meterla por segunda vez. La flecha recuerda desde dónde se llegó.'
	},
	'mira.muro': { t: 'Miramos {lado}: {vecina} es un muro. No es vecina de nadie.' },
	'mira.fuera': {
		t: 'Miramos {lado}: ahí se acaba el plano, no hay ninguna casilla.',
		porque: 'Hay que comprobarlo antes de mirar. Buscar una fila o una columna que no existe es el fallo más corriente en un plano de cuadros.'
	},
	'sale': {
		t: 'Sale {actual}, la que más tiempo lleva en la cola. Alrededor {cuantas|queda una casilla libre|quedan casillas libres} sin número: {nuevas}. {cuantas|Recibe|Reciben} un {distancia}.', pregunta: SALE,
		porque: 'Las que ya tienen número se saltan. Se llegó antes a ellas, y por un camino igual de corto o más.'
	},
	'sale.nada': {
		t: 'Sale {actual}, la que más tiempo lleva en la cola. Alrededor no queda ninguna casilla libre sin número.', pregunta: SALE,
		porque: 'Las que ya tienen número se saltan. Se llegó antes a ellas, y por un camino igual de corto o más.'
	},
	'onda': {
		t: 'Salen todas las que llevan un {distancia}. Las casillas nuevas que tocan reciben un {siguiente} y se ponen a la cola.',
		porque: 'Ninguna con un {siguiente} sale hasta que se acaban las que llevan un {distancia}. Por eso los números crecen como una onda, y cada uno es la distancia más corta.'
	},
	'onda.varias': { t: 'La onda sigue igual, una distancia detrás de otra. Ya tienen número todas las casillas a distancia {hasta} o menos.' },
	'llega': {
		t: 'La onda toca {meta}, la meta, y le pone un {distancia}. Ya podemos parar.',
		pregunta: { t: 'La onda está a punto de tocar la meta. ¿Podremos parar en cuanto llegue?', opciones: ['Sí, no habrá un camino más corto', 'No, hay que terminar con todo el plano'] },
		porque: 'La onda agota cada distancia antes de pasar a la siguiente. Si hubiera un camino más corto hasta {meta}, ya habría llegado por él.'
	},
	'sinCamino': {
		t: 'La cola se ha vaciado y {meta}, la meta, sigue sin número. No hay ningún camino hasta ella.',
		porque: 'La onda ha llegado a todas las casillas que se pueden alcanzar. Las que siguen sin número están al otro lado de los muros.'
	},
	'camino.empieza': {
		t: 'El camino se lee al revés, desde la meta: cada flecha lleva a la casilla desde la que se llegó.',
		pregunta: { t: 'De cada casilla sabemos desde cuál se llegó. ¿Por dónde se empieza a leer el camino?', opciones: ['Por la salida', 'Por la meta'] },
		porque: 'Desde la salida no sabríamos qué flecha tomar, porque pueden llegar varias. En cambio, de cada casilla sale una sola.'
	},
	'camino.atras': {
		t: 'A {v} se llegó desde {previa}, que lleva un {distancia}: uno menos.'
	},
	'camino.fin': { t: 'De flecha en flecha volvemos a {salida}. El camino más corto mide {distancia}, justo el número de la meta.' },

	// ---- Profundidad
	'prof.inicio': {
		t: 'Salimos de {salida}. En cada casilla se prueba siempre en el mismo orden, arriba, derecha, abajo e izquierda, y se toma el primer lado libre.',
		porque: 'La pila guarda el pasillo recorrido, de la salida hasta donde estamos. Hace falta para saber volver.'
	},
	'avanza.arriba': {
		t: 'Desde {desde} hay paso arriba, que es lo primero que se prueba. Avanzamos hasta {hasta}.',
		pregunta: { t: 'Estamos en {desde}. ¿Por dónde se sigue?', opciones: ['Arriba', 'A la derecha', 'Abajo', 'A la izquierda'] },
		porque: 'Mientras se pueda, se sigue adelante. Lo que queda a los lados ya se probará si hay que volver.'
	},
	'avanza': {
		t: 'Desde {desde} no hay paso {cerrados}, pero sí {lado}. Avanzamos hasta {hasta}.',
		pregunta: { t: 'Estamos en {desde}. ¿Por dónde se sigue?', opciones: ['Arriba', 'A la derecha', 'Abajo', 'A la izquierda'] },
		porque: 'No hay paso si hay un muro, si se acaba el plano o si la casilla ya tiene número. El número cuenta los pasos dados por este pasillo.'
	},
	'callejon': { t: '{v} es un callejón sin salida: por los cuatro lados hay muro, borde o casillas ya pisadas.', caso: 'Callejón' },
	'retrocede': {
		t: 'Volvemos atrás, quitando casillas de la pila, hasta {cruce}: es la primera que aún tiene un lado libre.',
		pregunta: { t: 'En {v} no se puede seguir. ¿Hasta qué casilla hay que volver?' },
		porque: 'Las que se quitan están agotadas: ya se han probado sus cuatro lados. No hará falta volver a pisarlas.'
	},
	'prof.llega': { t: 'Hemos pisado {meta}, la meta. El camino es lo que guarda la pila, de la base a la cima, y mide {pasos}.' },
	'prof.largo': {
		t: 'No es el más corto: el que va por las casillas con borde a trazos mide {corto}. La profundidad se queda con el primer camino que encuentra.',
		porque: 'Avanza sin comparar. Que salga un camino corto o una vuelta enorme depende de los muros y del orden en que se prueban los lados.'
	},
	'prof.corto': {
		t: 'Esta vez no hay ninguno más corto. Pero la profundidad no lo sabe: se habría quedado con el primero, fuera como fuera.',
		porque: 'Para estar seguros hace falta la anchura, que llega a cada casilla por el camino más corto.'
	},
	'prof.encerrada': { t: '{salida}, la salida, no tiene ninguna casilla libre al lado. No se puede dar ni un paso: la pila se vacía y no hay camino hasta {meta}.' },
	'prof.sinCamino': { t: 'Hemos vuelto hasta {salida} y tampoco le quedan lados libres. La pila se vacía: no hay camino hasta {meta}.' },

	// ---- Relleno
	'relleno.muro': { t: '{casilla} es un muro y los muros no se pintan. Para rellenar una zona hay que elegir una casilla libre.' },
	'relleno.vacio': { t: 'Se borran los muros y la pintura. Todas las casillas quedan libres y en blanco.' },
	'relleno.igual': {
		t: '{casilla} ya es de color {color}, así que no se hace nada. Hay que comprobarlo antes de empezar.',
		porque: 'La pintura hace de marca: lo que aún tiene el color antiguo está sin hacer. Si los dos colores fueran el mismo, todo parecería pendiente y no se acabaría nunca.'
	},
	'relleno.inicio': {
		t: '{casilla} era de color {antiguo}. Se pinta de {color} y queda pendiente de mirar a su alrededor.',
		porque: 'Se rellena todo lo que tenga el color antiguo y esté conectado con ella. Un muro o una casilla de otro color cortan el paso.'
	},
	'relleno.sale': {
		t: 'Alrededor de {actual} {cuantas|queda una casilla|quedan casillas} de color {antiguo}: {nuevas}. {cuantas|Se pinta y queda pendiente|Se pintan y quedan pendientes}.',
		porque: 'Se pintan al dejarlas pendientes, no cuando les toca. Así ninguna puede quedar pendiente dos veces.'
	},
	'relleno.nada': { t: 'Alrededor de {actual} no queda ninguna de color {antiguo}: no se pinta nada.' },
	'relleno.crece': { t: 'Las pendientes van mirando a su alrededor y la mancha crece. Ya son {total} casillas pintadas.' },
	'relleno.cuela': {
		t: '{vecina} solo toca a {actual} por una esquina, entre dos muros. Con ocho vecinas eso basta: la pintura se cuela.', pregunta: ESQUINA, caso: 'Por la esquina'
	},
	'relleno.noPasa': {
		t: '{vecina} solo toca a {actual} por una esquina, entre dos muros. Con cuatro vecinas las esquinas no cuentan: por ahí no pasa.', pregunta: ESQUINA, caso: 'Por la esquina'
	},
	'relleno.fin': { t: 'No queda ninguna pendiente. Casillas pintadas: {total}, la zona entera.' },

	// ---- Contar zonas
	'zonas.inicio': { t: 'Una zona son casillas conectadas y del mismo color. Para contarlas repasamos el plano fila a fila: cada casilla libre sin número empieza una zona.' },
	'zonas.nueva': {
		t: '{casilla} es la primera que seguía sin número. Con ella empieza la zona {zona}.',
		pregunta: { t: 'Seguimos repasando el plano, fila a fila y de izquierda a derecha. ¿Dónde empieza la zona siguiente?' },
		porque: 'Si estuviera conectada con una zona anterior, aquel relleno ya le habría puesto su número.'
	},
	'zonas.rellena': { t: 'Desde ahí se rellena la zona {zona} entera. Casillas: {cuantas}.' },
	'zonas.fin': { t: 'Todas las casillas libres tienen número. Zonas: {zonas}, tantas como veces ha habido que empezar a rellenar.' },
	'zonas.conEsquinas': { t: '{una} y {otra} solo se tocan por una esquina. Si eso también uniera, el mismo plano daría otra cuenta. Zonas: {otras}.' },
	'zonas.sinEsquinas': { t: 'A {una} y {otra} las une una esquina. Si eso no valiera, el mismo plano daría otra cuenta. Zonas: {otras}.' }
};
