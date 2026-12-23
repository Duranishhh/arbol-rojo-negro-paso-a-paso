const REPARTO = { t: 'Toca colocar a {entrada}. ¿Qué grupo crece menos con él?', opciones: ['El de {a}', 'El de {b}'] };
const TRAS_QUITAR = { t: 'Si {rect} sale de {nodo}, ¿qué pasa con ese nodo?', opciones: ['Sigue con los que le quedan', 'Se deshace, porque se queda corto'] };
const ENCOGE = { t: '{caja} abarcaba también al que se ha ido. ¿Encoge ahora?', opciones: ['Sí', 'No, se queda igual'] };
const CUANTAS = { t: '¿Por cuántas de las cajas que cuelgan de {nodo} hay que bajar?', opciones: ['Por ninguna', 'Por una', 'Por varias'] };

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún rectángulo.' },
	'lleno': { t: 'Ya hay {tope} rectángulos, el tope de este dibujo. Elimina alguno para seguir.' },
	'vaciar': { t: 'Fuera todo: queda una raíz sin nada dentro.' },

	// ---- Insertar
	'insertar.plano': { t: 'Ese rectángulo no tiene ancho o no tiene alto: no se vería. Separa más sus lados.' },
	'insertar.repetido': { t: '{igual} es exactamente igual. En el dibujo no se distinguirían, así que no lo añadimos.' },
	'insertar.llega': { t: 'Llega {nuevo}. Mide {ancho} de ancho y {alto} de alto, contando en cuadros. Un cuadro es el hueco entre cuatro puntos del plano.' },
	'elegir.menos': {
		t: 'Cuadros que crecería cada caja para abarcar a {entrada}: {crecen}. Bajamos por {elegida}, la que menos crece.',
		porque: 'Una caja grande y medio vacía atrae búsquedas que no encuentran nada dentro. Por eso se estira lo menos posible. No gana la más cercana, sino la que menos crece.',
		pregunta: { t: '¿Qué caja crecería menos para abarcar a {entrada}?' }
	},
	'elegir.empate': {
		t: 'Cuadros que crecería cada caja: {crecen}. Hay empate a {menos}, y de las empatadas gana la más pequeña: {elegida}.',
		caso: 'Empate'
	},
	'elegir.igual': { t: 'Cuadros que crecería cada caja: {crecen}. Empatan hasta en tamaño, así que vale cualquiera: bajamos por {elegida}.', caso: 'Empate' },
	'colocar.primero': { t: '{entrada} entra en {nodo}, que estaba vacía.' },
	'colocar.cabe': { t: '{entrada} entra en {nodo}. Había {hay} y caben {maximo}: hay sitio.' },
	'colocar.noCabe': {
		t: '{entrada} entra en {nodo}, pero ya había {hay} y no caben más. Hay que dividir ese nodo en dos.',
		caso: 'No cabe',
		porque: 'Es lo mismo que hace un árbol B cuando se llena un nodo. La diferencia es que aquí no hay un orden que diga por dónde partir.'
	},
	'ajustar.crece': { t: 'La caja {caja} se estira lo justo para abarcar también a {entrada}.' },
	'ajustar.nada': { t: '{entrada} ya cabía dentro de las cajas que tiene por encima: ninguna ha tenido que crecer.' },

	// ---- Dividir
	'dividir.semillas': {
		t: 'Los que peor quedarían juntos son {a} y {b}: si a su caja común se le resta lo que ocupa cada uno, {sobra|sobra|sobran} {sobra} {sobra|cuadro|cuadros}. Cada uno empieza un grupo.',
		caso: 'Dos semillas',
		porque: 'Se prueban todas las parejas. Lo que sobra es, más o menos, sitio perdido: cuanto más sobra, peor idea es meterlos en la misma caja.',
		pregunta: { t: 'Se separa la pareja a la que más le sobra: el área de su caja común menos las áreas de los dos. ¿Cuál es?' }
	},
	'dividir.semillasPegadas': {
		t: 'Están tan juntos que, al restar de la caja común lo que ocupa cada uno, a ninguna pareja le sobra nada. Los que más se acercan son {a} y {b}: cada uno empieza un grupo.',
		caso: 'Dos semillas'
	},
	'dividir.siguiente': {
		t: 'Va antes {entrada}, a quien más le cambia ir a un grupo o a otro: el de {a} crecería {enA} {enA|cuadro|cuadros} y el de {b}, {enB}: va con {semilla}.',
		caso: 'Reparto',
		porque: 'Se coloca antes a quien más cambia de un grupo a otro. A los que les da casi igual se los puede dejar para el final.',
		pregunta: REPARTO
	},
	'dividir.ultima': { t: 'Solo queda {entrada}. El grupo de {a} crecería {enA} {enA|cuadro|cuadros} y el de {b}, {enB}: va con {semilla}.', caso: 'Reparto', pregunta: REPARTO },
	'dividir.empate': { t: '{entrada} haría crecer lo mismo a los dos grupos: {enA} {enA|cuadro|cuadros}. Va al de {semilla}, {motivo}.', caso: 'Reparto' },
	'dividir.minimo': {
		t: 'Solo queda {entrada}, y el grupo de {semilla} lo necesita para llegar al mínimo de {minimo}. Va con él sin comparar nada.',
		caso: 'Reparto',
		porque: 'Sin un mínimo, una mala racha podría dejar nodos con un solo rectángulo, y el árbol tendría más niveles de los necesarios.'
	},
	'dividir.hecho': { t: 'Los dos grupos son ya dos nodos hermanos. {uno} se queda con {deUno}; {otro} es nuevo y lleva {deOtro}. Cada uno, con su caja justa.' },
	'dividir.rebosa': {
		t: 'Los dos grupos son ya dos nodos: {uno}, con {deUno}, y {otro}, con {deOtro}. Pero ahora de {padre} cuelgan más de {maximo}: también se divide.',
		caso: 'El padre tampoco tiene sitio'
	},
	'dividir.raiz': {
		t: 'Se ha partido la raíz, así que nace otra encima, con las cajas {uno} y {otro}. El árbol gana un nivel.',
		caso: 'Raíz nueva',
		porque: 'El árbol crece por arriba, nunca por abajo. Por eso todas las hojas siguen a la misma altura.'
	},

	// ---- Buscar
	'buscar.zona': { t: '¿Qué rectángulos tocan esta zona? Empezamos por la raíz. Tocarse solo en un borde también cuenta.' },
	'buscar.varias': {
		t: 'La zona toca {cuales}: hay que mirar dentro de todas, una detrás de otra.',
		caso: 'Varios caminos',
		porque: 'En un árbol B hay un solo camino. Aquí las cajas pueden pisarse y la zona puede caer sobre varias: la respuesta puede estar repartida.',
		pregunta: CUANTAS
	},
	'buscar.una': {
		t: 'La zona solo toca {cuales}. Las demás cajas se descartan, con todo lo que llevan dentro.',
		porque: 'Si la zona no toca una caja, no puede tocar nada de lo que hay dentro de ella. Eso es lo que ahorra trabajo.',
		pregunta: CUANTAS
	},
	'buscar.ninguna': { t: 'La zona no toca ninguna de las cajas que cuelgan de {nodo}: por aquí no hay nada.', pregunta: CUANTAS },
	'buscar.salen': { t: 'En {nodo} miramos los rectángulos uno a uno. Tocan la zona: {cuales}.' },
	'buscar.hueco': {
		t: 'En {nodo} no hay ningún rectángulo que toque la zona. Su caja sí la tocaba, pero en un hueco vacío: viaje en balde.',
		caso: 'Un hueco',
		porque: 'La caja dice que dentro podría haber algo, no que lo haya. Cuanto más sitio vacío abarcan las cajas, más viajes como este.'
	},
	'buscar.fin': { t: 'Tocan la zona: {cuales}. Nodos abiertos: {abiertos} de {nodos}.' },
	'buscar.nada': { t: 'Ningún rectángulo toca la zona. Nodos abiertos: {abiertos} de {nodos}.' },

	// ---- Eliminar
	'eliminar.noHay': { t: 'No hay ningún rectángulo {cual}: nada que eliminar.' },
	'hallar.varias': { t: 'Buscamos la hoja de {rect}. En {nodo}, varias cajas lo abarcan entero: {cuales}. Puede estar en cualquiera, así que se prueba en orden.' },
	'hallar.una': { t: 'Buscamos la hoja de {rect}. En {nodo}, la única caja que lo abarca entero es {cuales}: tiene que estar por ahí.' },
	'hallar.siEsta': { t: 'En {nodo}, la única caja que abarca entero a {rect} es {cuales}. Si está en esta rama, es por ahí.' },
	'hallar.ninguna': { t: 'De {nodo} no cuelga ninguna caja que abarque entero a {rect}. Por aquí no está.' },
	'hallar.noEsta': { t: 'En {nodo} no está {rect}, aunque su caja lo abarca. Seguimos con la siguiente caja que lo abarque.' },
	'eliminar.esta': { t: '{rect} está en {nodo}. Vamos a quitarlo.' },
	'quitar.raiz': { t: '{rect} ya no está. La raíz puede quedarse con los que sea: para ella no hay mínimo.' },
	'quitar.ultimo': { t: '{rect} era el último: el árbol queda vacío.' },
	'quitar.basta': { t: '{rect} sale. En {nodo} quedan {quedan}, y el mínimo es {minimo}: el nodo sigue como está.', pregunta: TRAS_QUITAR },
	'quitar.corto': {
		t: '{rect} sale y en {nodo} solo queda {queda}. El mínimo es {minimo}: ese nodo se va a deshacer.',
		caso: 'Nodo corto',
		pregunta: TRAS_QUITAR
	},
	'encoger.si': { t: '{caja} encoge hasta quedar justa otra vez.', porque: 'Si no se encogiese, seguiría abarcando un hueco y atrayendo búsquedas que no encuentran nada.', pregunta: ENCOGE },
	'encoger.no': { t: '{caja} se queda igual: {rect} no marcaba él solo ninguno de sus bordes.', pregunta: ENCOGE },
	'deshacer': {
		t: '{nodo} desaparece, con su caja. {queda} se queda fuera, esperando a volver a entrar.',
		caso: 'Nodo corto',
		porque: 'Se podría juntar con un hermano, como en el árbol B. Volver a insertar es igual de fácil y además le busca un buen sitio entre las cajas de ahora.'
	},
	'deshacer.sigue': { t: '{nodo} desaparece y {queda} espera fuera. A {padre} le queda una sola caja, así que también se deshace.', caso: 'Nodo corto' },
	'reinsertar.rect': { t: '{entrada} vuelve a entrar desde la raíz, como si fuera nuevo.', caso: 'Volver a entrar' },
	'reinsertar.nodo': {
		t: '{entrada} vuelve a entrar con todo lo que lleva dentro. Tiene que colgar a la misma altura que antes.',
		caso: 'Volver a entrar',
		porque: 'Si un nodo entero se metiera en una hoja, sus rectángulos quedarían un nivel más abajo que los demás.'
	},
	'eliminar.bajaNivel': { t: 'De la raíz solo colgaba {caja}, así que sobra. Su nodo pasa a ser la raíz, y el árbol pierde un nivel.', caso: 'Un nivel menos' }
};
