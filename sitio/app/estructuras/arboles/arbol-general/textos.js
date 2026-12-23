const QUIEN = 'Acaba de salir {anterior}. ¿Quién sale ahora?';
const SOLO_BAJAN = 'Los enlaces solo bajan: ningún nodo sabe quién es su padre. Muchos programas guardan un enlace más, hacia arriba, para no tener que buscarlo desde la raíz.';
const IGUALES = 'Con una lista de hijos, unos nodos ocupan más que otros. Así todos son iguales, y al árbol no se le pone ningún límite.';

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo.' },
	'noEsta': { t: 'En el árbol no hay ningún nodo {nombre}.' },

	// ---- Añadir -------------------------------------------------------------------
	'agregar.repetido': { t: 'Ya hay un nodo {nodo}. Elige otro nombre, para no confundirlos.' },
	'agregar.lleno': { t: 'El dibujo admite {maximo} nodos. En la memoria cabrían más, pero aquí hay que quitar alguno.' },
	'agregar.hondo': { t: '{padre} está en el nivel {maximo} y el dibujo no baja más. Cuélgalo más arriba.' },
	'agregar.raiz': { t: 'El árbol estaba vacío: {nodo} es su raíz, el único nodo que no cuelga de nadie.' },

	'hijos.agregar.nuevo': { t: 'Se crea {nodo}, con su lista de hijos vacía. Todavía no lo señala nadie: falta colgarlo de {padre}.' },
	'hijos.agregar.unico': { t: 'La lista de {padre} estaba vacía. Ahora tiene un enlace, que lleva a {nodo}.', caso: 'Primer hijo' },
	'hijos.agregar.final': {
		t: 'La lista de {padre} gana un enlace al final, que lleva a {nodo}. Los demás ni se mueven.', caso: 'Al final',
		porque: 'La lista puede crecer lo que haga falta. Por eso un nodo tiene los hijos que quiera: no hay un número de sitios fijado de antemano.'
	},
	'hijos.agregar.primero': {
		t: 'El enlace a {nodo} se pone el primero en la lista de {padre}. Los que ya estaban se corren un sitio.', caso: 'El primero',
		porque: 'El orden de los hijos importa: es el orden en que saldrán al recorrer el árbol.'
	},

	'hermano.agregar.nuevo': { t: 'Se crea {nodo}, con sus dos enlaces nulos: ni hijos ni hermanos. Todavía no lo señala nadie: falta colgarlo de {padre}.' },
	'hermano.agregar.unico': { t: '{padre} no tenía hijos. Su enlace de primer hijo pasa a señalar a {nodo}.', caso: 'Primer hijo' },
	'hermano.agregar.antes': {
		t: '{nodo} señala como siguiente hermano a {hijo}, que hasta ahora era el primero.', caso: 'El primero',
		porque: 'Este enlace va antes que el otro. Si {padre} señalara ya a {nodo}, nadie señalaría a {hijo} y se perderían los hijos que había.',
		pregunta: { t: '{nodo} va a ser el primer hijo de {padre}. ¿Qué enlace se cambia antes?', opciones: ['El de siguiente hermano de {nodo}', 'El de primer hijo de {padre}'] }
	},
	'hermano.agregar.primero': { t: 'Ahora sí: {padre} señala a {nodo} como primer hijo, y {hijo} va detrás. Han bastado dos enlaces, sin mirar a los demás hermanos.', caso: 'El primero' },
	'hermano.agregar.busca': {
		t: '{padre} solo conoce a su primer hijo, {hijo}. Para poner a {nodo} al final hay que llegar hasta el último hermano.', caso: 'Al final',
		porque: 'Los hijos forman una cadena: cada uno señala al siguiente. Quien tiene que señalar a {nodo} es el último, {ultimo}, y no {padre}.',
		pregunta: { t: '{nodo} va a ser el último hijo de {padre}. ¿Qué enlace habrá que cambiar?', opciones: ['El de primer hijo de {padre}', 'El de siguiente hermano de {ultimo}', 'El de primer hijo de {ultimo}'] }
	},
	'hermano.agregar.sigue': { t: 'Pasamos al siguiente hermano, {hijo}.', caso: 'Al final' },
	'hermano.agregar.final': { t: '{ultimo} no tenía a nadie detrás: su enlace de hermano pasa a señalar a {nodo}. En {padre} no ha cambiado nada.', caso: 'Al final' },

	// ---- Quitar -------------------------------------------------------------------
	'quitar.hoja': { t: 'Hay que quitar {nodo}. No tiene hijos: no se lleva a nadie más.' },
	'quitar.rama': {
		t: 'Al quitar {nodo} se va también todo lo que cuelga de ahí: {resto}.',
		porque: 'Es lo que pasa al borrar una carpeta: se va con lo que tiene dentro. A un nodo con todo lo que cuelga de él se le llama rama o subárbol.'
	},
	'quitar.raiz': { t: '{nodo} es la raíz: todo cuelga de ella, así que se va el árbol entero.' },
	'quitar.raizSola': { t: '{nodo} es la raíz y el único nodo que queda: al quitarla, el árbol se queda sin nada.' },
	'quitar.todo': { t: 'La raíz pasa a ser nula y la memoria se libera. El árbol queda vacío.' },
	'quitar.libera': {
		t: 'La rama se libera de abajo arriba: {orden}. Nodos que quedan en el árbol: {quedan}.',
		porque: 'Si se empezara por {nodo}, se perderían los enlaces a lo que cuelga de él: esa memoria quedaría ocupada sin que nadie pudiera llegar a ella.'
	},
	'quitar.liberaHoja': { t: 'Se libera la memoria de {nodo}. Nodos que quedan en el árbol: {quedan}.' },

	'hijos.quitar.enMedio': { t: 'La lista de {padre} pierde el enlace a {nodo}, y los que iban detrás se corren un sitio. La rama queda suelta.', porque: SOLO_BAJAN },
	'hijos.quitar.ultimo': { t: 'La lista de {padre} pierde su último enlace, el de {nodo}. La rama queda suelta.', porque: SOLO_BAJAN },

	'hermano.quitar.busca': {
		t: '{padre} no señala a {nodo}, sino a su primer hijo, {hijo}. Desde ahí buscamos al hermano que va delante de {nodo}.',
		porque: 'A {nodo} no lo señala su padre, sino {anterior}, el hermano que tiene delante. Ese es el enlace que hay que cambiar.',
		pregunta: { t: 'Hay que sacar a {nodo}. ¿Qué enlace se cambia?', opciones: ['El de primer hijo de {padre}', 'El de siguiente hermano de {anterior}'] }
	},
	'hermano.quitar.sigue': { t: 'Detrás de {previo} va {hijo}. Aún no es {nodo}: nos quedamos con {hijo} y seguimos.' },
	'hermano.quitar.enMedio': { t: 'Detrás de {anterior} va {nodo}. El enlace de {anterior} salta por encima y pasa a señalar a {hermano}.', caso: 'En medio' },
	'hermano.quitar.ultimo': { t: 'Detrás de {anterior} va {nodo}, que es el último. El enlace de hermano de {anterior} pasa a ser nulo.', caso: 'El último' },
	'hermano.quitar.primero': {
		t: 'A {nodo} lo señala su padre. El enlace de primer hijo de {padre} pasa a señalar al hermano siguiente, {hermano}.', caso: 'Primer hijo',
		pregunta: { t: 'Hay que sacar a {nodo}. ¿Qué enlace se cambia?', opciones: ['El de primer hijo de {padre}', 'El de primer hijo de {nodo}'] }
	},
	'hermano.quitar.unico': { t: '{nodo} era el único hijo de {padre}. El enlace de primer hijo de {padre} pasa a ser nulo.', caso: 'Hijo único' },
	'hermano.quitar.corta': {
		t: '{nodo} todavía señalaba a {hermano}. Ese enlace se corta antes de liberar nada.',
		porque: 'Para vaciar la rama se siguen sus enlaces. Si este siguiera puesto, también se borrarían {hermano} y los que van detrás, que no son hijos de {nodo}.'
	},

	// ---- Preorden -----------------------------------------------------------------
	'pre.raiz': {
		t: 'En preorden, cada nodo sale antes que todo lo que cuelga de él. Empieza la raíz, {nodo}.',
		porque: 'Es como se escribe el contenido de un disco: primero el nombre de la carpeta y, debajo, lo que hay dentro.'
	},
	'hijos.pre.baja': { t: 'Detrás de {padre} van sus hijos. El primero de su lista es {nodo}.', pregunta: { t: QUIEN } },
	'hijos.pre.hermano': { t: '{anterior} no tiene hijos. Sigue el siguiente de la lista de {padre}: {nodo}.' },
	'hijos.pre.vuelve': { t: 'Ya ha salido todo lo que cuelga de {rama}. Sigue el siguiente de la lista de {padre}: {nodo}.', pregunta: { t: QUIEN } },
	'hijos.pre.fin': { t: 'No queda nadie. Cada nodo ha salido delante de todo lo que cuelga de él, como en un listado de carpetas.' },

	'hermano.pre.baja': { t: 'Detrás de {padre} van sus hijos: su enlace de primer hijo lleva a {nodo}.', pregunta: { t: QUIEN } },
	'hermano.pre.hermano': { t: '{anterior} no tiene hijos. Su enlace de siguiente hermano lleva a {nodo}.' },
	'hermano.pre.vuelve': {
		t: 'Ya ha salido todo lo que cuelga de {rama}. Su enlace de siguiente hermano lleva a {nodo}.', pregunta: { t: QUIEN },
		porque: 'Desde el fondo ningún enlace vuelve a subir. Hay que recordar los nodos por los que se ha bajado, y para eso sirve una pila.'
	},
	'hermano.pre.fin': {
		t: 'No queda nadie. Yendo siempre primero al hijo y luego al hermano, sale el mismo listado que con las listas de hijos.',
		porque: 'Girado como binario también es su preorden: el nodo, después lo de su izquierda y después lo de su derecha.'
	},

	// ---- Postorden ----------------------------------------------------------------
	'post.inicio': {
		t: 'En postorden, cada nodo espera a que salga todo lo que cuelga de él. Bajamos por los primeros hijos hasta {nodo}, que no espera a nadie.',
		pregunta: { t: 'Vamos a recorrerlo en postorden: cada nodo sale después de todo lo que cuelga de él. ¿Quién será el primero?' }
	},
	'post.hoja': { t: '{nodo} no tiene hijos a los que esperar: sale ya.' },
	'post.nodo': { t: 'Todo lo que cuelga de {nodo} ya ha salido. Ahora le toca a {nodo}.', pregunta: { t: QUIEN } },
	'hijos.post.fin': {
		t: 'La raíz, {raiz}, cierra la lista. Así se borra un disco: primero lo de dentro y después la carpeta.',
		porque: 'También es el orden para calcular cuánto ocupa una carpeta: hace falta saber antes cuánto ocupa todo lo que contiene.'
	},
	'hermano.post.fin': {
		t: 'La raíz, {raiz}, cierra la lista. Así se borra un disco: primero lo de dentro y después la carpeta.',
		porque: 'Girado como binario, este orden es su inorden: primero la izquierda, que son los hijos; después el nodo, y al final la derecha, que son los hermanos.'
	},

	// ---- Por niveles --------------------------------------------------------------
	'niv.raiz': { t: 'Por niveles se lee de arriba abajo, fila a fila. En el nivel 1 solo está la raíz, {nodo}.' },
	'niv.endereza': { t: 'Girado, los hermanos están a alturas distintas. Enderezamos el dibujo, para que cada fila vuelva a ser un nivel.' },
	'niv.nivel': { t: 'Nivel {k}. Son los hijos de la fila anterior, de izquierda a derecha: {nodos}.' },
	'niv.uno': { t: 'Nivel {k}. De la fila anterior solo cuelga un nodo: {nodo}.' },
	'niv.fin': {
		t: 'En la última fila nadie tiene hijos: no queda nada que leer. Niveles del árbol: {niveles}.',
		porque: 'Para hacerlo de uno en uno se usa una cola: cada nodo, al salir, pone a sus hijos al final.'
	},

	// ---- Medir --------------------------------------------------------------------
	'altura.sola': { t: 'No hay más nodo que {raiz}, que es raíz y hoja a la vez. El árbol mide 1 nivel.' },
	'altura.hojas': {
		t: 'La altura de un nodo son los niveles que hay desde él hasta el más hondo de los que cuelgan de él. Las hojas, que no tienen hijos, miden 1.',
		porque: 'Se empieza por abajo porque la altura de cada nodo depende de la de sus hijos.'
	},
	'altura.hojas.girado': {
		t: 'La altura es la del árbol, no la del dibujo girado: lo que va a la derecha son hermanos. Los que no tienen hijos, las hojas, miden 1.',
		porque: 'La altura de un nodo son los niveles que hay desde él hasta el más hondo de los que cuelgan de él. Un hermano está en su mismo nivel.'
	},
	'altura.uno': { t: '{nodo} tiene un solo hijo, {hijo}, que mide {mayor}. {nodo} añade un nivel: mide {altura}.' },
	'altura.nodo': {
		t: 'Los hijos de {nodo} miden {alturas}. Cuenta solo el más alto, y {nodo} añade un nivel: mide {altura}.',
		porque: 'La altura es la del camino más largo. Las otras ramas van en paralelo: tener más hijos no hace el árbol más alto.',
		pregunta: { t: 'Los hijos de {nodo} miden {alturas}. ¿Cuánto mide {nodo}?' }
	},
	'hijos.altura.fin': {
		t: 'El árbol mide lo mismo que su raíz: {altura}. Son los niveles del camino más largo, de {raiz} a {fondo}.',
		porque: 'Algunos libros cuentan los enlaces del camino en vez de los nodos. Entonces sale uno menos, y un árbol de un solo nodo mide 0.'
	},
	'hermano.altura.fin': {
		t: 'El árbol mide {altura}, de {raiz} a {fondo}. Girado como binario mide {binaria}, porque allí cada hermano queda un nivel por debajo del anterior.',
		porque: 'La altura del árbol y la del binario que lo guarda son cosas distintas. Al medir hay que tener claro de cuál se habla.'
	},
	'hermano.altura.igual': { t: 'El árbol mide {altura}, de {raiz} a {fondo}. Girado como binario mide lo mismo: ningún hermano queda más abajo que ese camino.' },

	'grado.hoja': { t: '{nodo} no tiene hijos: su grado es 0. A los nodos de grado 0 se les llama hojas.' },
	'hijos.grado': { t: 'El grado de un nodo es cuántos hijos tiene. Basta con mirar lo larga que es su lista: el de {nodo} es {grado}.' },
	'hermano.grado.primero': { t: 'El grado de un nodo es cuántos hijos tiene. {nodo} no lo lleva apuntado, así que hay que contarlos. El primero, {hijo}.' },
	'hermano.grado.sigue': { t: 'Su siguiente hermano, {hijo}: van {cuenta}.' },
	'hermano.grado.fin': { t: '{ultimo} no tiene siguiente hermano: no hay más. El grado de {nodo} es {grado}.' },
	'grado.arbol': { t: 'Repetimos la cuenta en todos los nodos: junto a cada uno está su grado. El del árbol entero es el mayor de todos: {grado}.' },

	// ---- Girar --------------------------------------------------------------------
	'girar.enlaces': {
		t: 'Cada nodo guarda dos enlaces, tenga los hijos que tenga: a su primer hijo y a su siguiente hermano. Los de {nodo} llevan a {hijo} y a {hermano}.',
		porque: IGUALES
	},
	'girar.enlaces.nulo': {
		t: 'Cada nodo guarda dos enlaces, tenga los hijos que tenga: a su primer hijo y a su siguiente hermano. Si no hay hijo o no hay hermano, ese enlace es nulo.',
		porque: IGUALES
	},
	'girar.gira': {
		t: 'Sin tocar ni un enlace, ladeamos el dibujo. El primer hijo queda a la izquierda y el siguiente hermano, a la derecha: es un árbol binario.',
		porque: 'Un árbol binario es el que tiene dos sitios por nodo, izquierda y derecha. Aquí cada nodo tiene justo dos enlaces, así que ya lo era.',
		pregunta: { t: 'Queremos verlo como un árbol binario, con dos sitios por nodo. ¿Qué enlaces habrá que cambiar?', opciones: ['Ninguno', 'Los de siguiente hermano', 'Todos'] }
	},
	'girar.hermanos': { t: 'Cuidado al leerlo: {hermano} cuelga a la derecha de {nodo}, pero no es hijo suyo. Es su hermano, y los dos son hijos de {padre}.' },
	'girar.raiz': {
		t: 'A la derecha de {raiz} no hay nada, porque la raíz no tiene hermanos.',
		porque: 'Ese sitio sirve para guardar un bosque, que es un grupo de árboles sueltos: la raíz de cada uno señala a la del siguiente como si fuera su hermana.'
	},
	'girar.vuelta': { t: 'Enderezamos el dibujo: los hermanos vuelven a estar en la misma fila. Los enlaces son los mismos.' }
};
