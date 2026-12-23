const EN_QUE_CASILLA = { t: 'En {nodo}, el bit del trozo {trozo} es 1. ¿En qué casilla está lo que hay por ese camino?' };
const DONDE_ENTRA = { t: 'En {nodo}, el bit del trozo {trozo} es 0: el camino está libre. ¿En qué casilla se guardará {clave}?' };
const JUNTAS_O_NO = { t: 'Compara los dos hash. ¿Qué hacemos con {clave}?', opciones: ['Crear un nodo debajo y mirar el trozo siguiente', 'Guardarla en una cubeta con la otra: el hash es el mismo'] };
const SEGUIMOS = { t: 'Buscamos {clave}. Fíjate en lo que hay en su camino. ¿Qué toca?', opciones: ['Probar en las demás casillas del nodo', 'Parar: ya sabemos que no está'] };
const SOBRA = { t: 'Mira lo que queda en {nodo}. ¿Qué pasa con él?', opciones: ['Desaparece, y lo que guarda sube a su padre', 'Se queda'] };

export default {
	// ---- Insertar ----
	'insertar.inicio': {
		t: 'Guardamos {clave}. Su hash es el resto de dividirla entre 64: {resto}. Con seis bits se escribe {hash}, y cada trozo de dos elegirá el camino en un nivel.',
		porque: 'Un bit es una cifra que solo vale 0 o 1. El hash es un número que se calcula a partir de la clave y que siempre sale igual. Por eso sirve para volver a encontrarla.'
	},
	'insertar.entra': {
		t: 'En {nodo}, el bit del trozo {trozo} era 0: camino libre. Lo ponemos a 1 y guardamos {clave}. Delante hay {delante} {delante|bit|bits} a 1, así que va en la {casilla} casilla.',
		porque: 'Las casillas siguen el orden de los bits que valen 1. Si había alguna detrás, se corre un puesto. Los bits a 0 no gastan casilla: ese es el ahorro.',
		caso: 'Camino libre',
		pregunta: DONDE_ENTRA
	},
	'insertar.repetida': { t: 'Ahí está {clave}: ya estaba guardada. No cambia nada.', caso: 'Ya estaba' },
	'insertar.ocupada': { t: 'Esa casilla ya la ocupa {otra}. Escribimos su hash debajo del de {clave} para compararlos.' },
	'insertar.ocupadaCubeta': { t: 'Esa casilla lleva a una cubeta: una lista de claves con el mismo hash. Escribimos el de {primera}, que es el de todas, debajo del de {clave}.' },
	'insertar.otraVez': { t: 'Otra vez coinciden: ahí está {otra}. Con este trozo tampoco se separa de {clave}.' },
	'insertar.nodo': {
		t: 'Los hash no son iguales: algún trozo los separará. La casilla pasa a enlazar un nodo nuevo y {otra} baja a él, por su {orden} trozo, {trozo}.',
		porque: 'Hasta aquí las dos seguían el mismo camino. Un nivel más abajo se lee otro trozo del hash, que puede ser distinto en cada una.',
		caso: 'Bajar un nivel',
		pregunta: JUNTAS_O_NO
	},
	'insertar.cubeta': {
		t: 'El hash entero es el mismo: por mucho que bajáramos, {clave} y {otra} no se separarían. Las guardamos juntas en una cubeta.',
		porque: 'Una cubeta es una lista pequeña de claves con el mismo hash. Para distinguirlas hay que comparar las claves, no el hash.',
		caso: 'Mismo hash',
		pregunta: JUNTAS_O_NO
	},
	'insertar.aCubeta': { t: 'Las claves de esa cubeta tienen el mismo hash que {clave}. Entra con ellas.', caso: 'Mismo hash' },
	'lleno': { t: 'En el dibujo caben {maximo} claves. Elimina alguna para seguir.' },

	// ---- Seguir el hash ----
	'mirar': {
		t: 'En {nodo}, el bit del trozo {trozo} es 1: por ahí hay algo. Delante hay {delante} {delante|bit|bits} a 1, así que está en la {casilla} casilla.',
		porque: 'La fila de arriba de cada nodo es su mapa: un bit por cada trozo posible. Debajo solo hay casillas para los que valen 1, y en el mismo orden. Por eso, contar los unos de delante dice cuántas casillas hay que saltarse.',
		pregunta: EN_QUE_CASILLA
	},
	'bajar': { t: 'Esa casilla enlaza con otro nodo. Bajamos: estamos en {nodo} y toca el {orden} trozo del hash, {trozo}.', porque: 'Cada nodo lleva por nombre los trozos que hay que seguir desde la raíz para llegar a él.' },

	// ---- Buscar ----
	'buscar.inicio': {
		t: 'Buscamos {clave}. Calculamos su hash igual que al guardarla: el resto de dividirla entre 64 es {resto}, que en bits se escribe {hash}.',
		porque: 'La misma clave da siempre el mismo hash, así que buscarla es repetir el camino que siguió, o habría seguido, al guardarse.'
	},
	'buscar.sinBit': {
		t: 'En {nodo}, el bit del trozo {trozo} es 0: por ese camino no hay nada. {clave} no está.',
		porque: 'Si estuviera guardada, su hash habría dejado ese bit a 1.',
		caso: 'Camino cortado',
		pregunta: SEGUIMOS
	},
	'buscar.otra': {
		t: 'En su casilla está {otra}, que es otra clave. {clave} no está: su hash no la dejaría en ningún otro sitio.',
		caso: 'Hay otra clave',
		pregunta: SEGUIMOS
	},
	'buscar.noCubeta': { t: 'Comparamos con todas las claves de la cubeta y ninguna es {clave}. No está.', caso: 'No está en la cubeta' },
	'buscar.si': {
		t: 'La clave de esa casilla es {clave}: encontrada.',
		porque: 'Que coincida el camino no basta, porque otra clave podría compartirlo. Por eso al final se compara la clave entera.',
		caso: 'Encontrada'
	},
	'buscar.enCubeta': { t: 'Comparamos una a una las claves de la cubeta hasta dar con {clave}: encontrada.', caso: 'Encontrada en la cubeta' },

	// ---- Eliminar ----
	'eliminar.inicio': { t: 'Para eliminar {clave} hay que llegar hasta ella. El resto de dividirla entre 64 es {resto}, así que su hash es {hash}.' },
	'eliminar.quita': {
		t: 'La clave de esa casilla es {clave}: la quitamos. En {nodo}, el bit del trozo {trozo} vuelve a 0 y su casilla desaparece.',
		porque: 'Tiene que haber tantas casillas como unos. Si había alguna detrás, se corre para no dejar un hueco.'
	},
	'eliminar.deCubeta': { t: 'Entre las claves de la cubeta está {clave}: la quitamos. El bit no cambia, porque por ese camino sigue habiendo algo.' },
	'eliminar.cubetaSobra': { t: 'En la cubeta solo quedaba {otra}, y una clave sola no la necesita. Vuelve a la casilla y la cubeta desaparece.' },
	'eliminar.sube': {
		t: 'En {nodo} solo quedaba {otra}: ya no hay nada que separar. Sube a la casilla que enlazaba con ese nodo, en {padre}, y el nodo desaparece.',
		porque: 'Así las búsquedas son más cortas y, al terminar, el árbol queda como si la clave eliminada no hubiera entrado nunca.',
		caso: 'El nodo sobra',
		pregunta: SOBRA
	},
	'eliminar.queda': { t: 'En {nodo} quedan {n} casillas. El nodo todavía hace falta para separar lo que hay en ellas. Hemos terminado.', caso: 'El nodo se queda' },
	'eliminar.enlace': {
		t: 'En {nodo} solo queda una casilla, pero enlaza con otro nodo. No puede subir: las claves de debajo coinciden también en este trozo.',
		porque: 'Cada nivel lee un trozo concreto del hash. Si un nodo subiera un nivel, se leería con el trozo equivocado.',
		caso: 'Solo queda un enlace',
		pregunta: SOBRA
	},
	'eliminar.raiz': { t: 'Estamos en la raíz, que se queda siempre, tenga las casillas que tenga. Hemos terminado.' },
	'vaciar': { t: 'Quitamos todas las claves. Queda la raíz, con sus cuatro bits a 0 y sin casillas.' }
};
