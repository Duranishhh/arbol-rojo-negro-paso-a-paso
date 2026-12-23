// Preguntas que comparten varios pasos.
const TERMINADO = { t: 'La arista {arista} ya está apuntada en un sitio. ¿Hemos terminado?', opciones: ['Sí, ya está', 'No, falta el otro sentido'] };
const DONDE_LLEGAN = { t: 'Faltan las aristas que llegan a {vertice}. ¿Dónde están apuntadas?', opciones: ['Con las que salen de {vertice}', 'Repartidas entre los demás vértices'] };
const CUANTAS_MARCAS = { t: '¿Cuántas casillas de la columna {nombre} van a dejar de ser 0?', opciones: ['Una', 'Dos', 'Todas'] };
const CUAL_CASILLA = '¿Qué casilla dice si hay arista de {de} a {a}?';
const DONDE_BUSCAR = { t: 'Ninguna lista puede seguir nombrando a {vertice}. ¿Cuáles hay que mirar?', opciones: ['Solo las de los vecinos que salen en su lista', 'Todas las demás'] };
const SEGUIR_LISTA = { t: 'Buscamos a {a} en la lista de {de} y acabamos de leer {previo}. ¿Qué toca?', opciones: ['Leer el nodo siguiente', 'Parar: no queda nadie'] };
const SEGUIR_TABLA = { t: 'Hasta la fila {hasta} no ha salido {arista}. ¿Se puede decir ya que no existe?', opciones: ['Sí', 'No, queda tabla por leer'] };
const DA_VECINO = { t: 'La fila {posicion} es {arista}. ¿Da un vecino al que ir desde {vertice}?', opciones: ['Sí', 'No'] };
const UNE = { t: 'La arista {nombre} toca a {vertice}. ¿Llega hasta {a}?', opciones: ['Sí', 'No'] };
const CUANTOS_VECINOS = { t: 'En la casilla de {vertice} pone {ini} y en la de al lado, {fin}. ¿Cuántos vecinos tiene {vertice}?' };
const FALTA_TRAMO = { t: 'La arista {arista} ya no está en un tramo. ¿Hemos terminado?', opciones: ['Sí, ya está', 'No, falta el tramo del otro extremo'] };

const PORQUE_DOS_SENTIDOS = 'En un grafo no dirigido, si {de} es vecino de {a}, {a} también lo es de {de}. Olvidar la segunda mitad es el error más común.';

export default {
	// ---- Comunes a todas las representaciones ----
	'noEsta': { t: 'El vértice {vertice} no está en el grafo.' },
	'bucle': { t: 'Aquí no se admiten aristas de {vertice} a sí mismo. Elige dos vértices distintos.' },
	'yaUnidos': {
		t: 'La arista {arista} ya existe y no se repite.',
		porque: 'Este grafo admite una sola arista entre dos vértices. Antes de añadir otra hay que comprobarlo, y eso cuesta lo mismo que preguntar si están unidos.'
	},
	'sinSitio': { t: 'Con {maximo} aristas el dibujo ya está lleno. Quita alguna antes de añadir otra.' },
	'noUnidos': { t: 'La arista {arista} no existe: no hay nada que cortar.' },
	'lleno': { t: 'Con {maximo} vértices el dibujo ya está lleno.' },

	'unir.dibujo': { t: 'Se traza la arista {arista} en el dibujo. Falta apuntarla en {donde}.' },
	'unaSola': {
		t: 'Con eso basta: la arista va de {de} a {a}, y no al revés.', pregunta: TERMINADO,
		porque: 'En un grafo dirigido las aristas son flechas. Si también se pudiera ir de {a} a {de}, sería otra arista distinta.'
	},
	'separar.dibujo': { t: 'Se corta la arista {arista} en el dibujo. Falta borrarla de {donde}.' },
	'vertice.dibujo': { t: 'Aparece el vértice {vertice}, todavía sin aristas. Falta hacerle sitio en {donde}.' },
	'quitar.marca': {
		t: 'Se va {vertice} y, con él, {cuantas|su arista|sus aristas}: {aristas}.',
		porque: 'Una arista une dos vértices. Si falta uno de los dos, no tiene sentido guardarla.'
	},
	'quitar.suelto': { t: 'Se va {vertice}. No tiene ninguna arista: los demás se quedan como estaban.' },

	// ---- Matriz de adyacencia ----
	'matriz.apunta': {
		t: 'En la fila de {de}, columna de {a}, el 0 pasa a ser 1.',
		pregunta: { t: 'Hay que apuntar {arista}. ¿En qué casilla va el 1?' },
		porque: 'La fila dice de dónde sale la arista y la columna, adónde llega. Un 1 quiere decir que la arista existe.'
	},
	'matriz.apuntaEnfrente': { t: 'Y en la fila de {a}, columna de {de}, otro 1: por esta arista se va en los dos sentidos.', pregunta: TERMINADO, porque: PORQUE_DOS_SENTIDOS },
	'matriz.borra': { t: 'En la fila de {de}, columna de {a}, el 1 vuelve a ser 0.' },
	'matriz.borraEnfrente': {
		t: 'Y en la fila de {a}, columna de {de}, lo mismo.',
		pregunta: { t: 'Ya hay un 0 en la fila de {de}, columna de {a}. ¿Hemos terminado de borrar {arista}?', opciones: ['Sí, ya está', 'No, falta la casilla de enfrente'] },
		porque: 'Si ese 1 se quedara, la matriz diría que de {a} aún se puede ir a {de}.'
	},
	'matriz.crece': {
		t: 'La matriz gana la fila y la columna de {vertice}, llenas de 0. Como no cabe donde estaba, se copia a otro sitio. Casillas copiadas: {copias}.',
		porque: 'La matriz se guarda toda seguida en memoria, sin hueco para crecer. Se pide otra mayor y se copia entera: es lo más caro que se le puede pedir.'
	},
	'matriz.estrena': { t: 'La matriz estaba vacía. Con {vertice} pasa a tener una sola casilla, con un 0.' },
	'matriz.sobra': { t: '{vertice} ya no está en el dibujo. En la matriz sobran su fila y su columna.' },
	'matriz.corre': {
		t: 'Se quitan, y {cuantos|la fila y la columna|las filas y columnas} de {detras} se corren un puesto. Casillas que cambian de sitio: {movidas}.',
		porque: 'La matriz no puede tener huecos en medio. Los vértices que iban detrás de {vertice} estrenan fila y columna.'
	},
	'matriz.recorta': { t: 'Eran la última fila y la última columna: se recortan y nada más se mueve.' },
	'matriz.cruce': { t: 'Se va directo a la fila de {de} y la columna de {a}.', pregunta: { t: CUAL_CASILLA }, porque: 'No hay que buscar nada: cada vértice tiene su fila y su columna, y se sabe cuáles son.' },
	'matriz.si': {
		t: 'En el cruce hay un 1: hay arista de {de} a {a}. Ha bastado con leer una casilla.',
		porque: 'Da igual cuántos vértices haya. Aquí se ha leído 1 casilla de {casillas}: esta es la gran ventaja de la matriz.'
	},
	'matriz.no': {
		t: 'En el cruce hay un 0: no hay arista de {de} a {a}. Ha bastado con leer una casilla.',
		porque: 'La matriz también guarda lo que no existe. Ocupa más, pero decir que no cuesta tan poco como decir que sí.'
	},
	'matriz.fila': {
		t: 'Los vecinos de {vertice} están en su fila, un 1 por cada uno. Hay que leerla entera.',
		pregunta: { t: 'Queremos todos los vecinos de {vertice}. ¿Qué hay que leer?', opciones: ['Solo las casillas con un 1', 'Su fila entera', 'La matriz entera'] },
		porque: 'No se sabe dónde están los 1 hasta mirar. {casillas|Es|Son} {casillas} {casillas|casilla|casillas}, tenga los vecinos que tenga.'
	},
	'matriz.ceros': { t: 'En {columnas} hay un 0. Por ahí no hay vecino, pero había que mirarlo.' },
	'matriz.uno': { t: 'Hay un 1 en la columna de {vecino}: desde {vertice} se llega a {vecino}.' },
	'matriz.fin': { t: 'Fila terminada. Vecinos de {vertice}: {vecinos}. Casillas leídas: {casillas}.' },
	'matriz.grado': {
		t: 'Cada 1 en la fila de {vertice} es una arista suya. Su grado es {grado}.',
		porque: 'El grado de un vértice es el número de aristas que lo tocan. Para contarlas hay que leer la fila entera.'
	},
	'matriz.salen': { t: 'En la fila de {vertice} están las aristas que salen de él: {grado}.', porque: 'En un grafo dirigido hay dos grados: cuántas aristas salen y cuántas llegan.' },
	'matriz.llegan': {
		t: 'Las que llegan a {vertice} están en su columna: {grado}.',
		pregunta: { t: 'Faltan las aristas que llegan a {vertice}. ¿Dónde se leen?', opciones: ['En su fila', 'En su columna', 'No están en la matriz'] },
		porque: 'Cada fila dice adónde va un vértice. Leyendo hacia abajo la columna de {vertice} se ve quién va hacia él.'
	},

	// ---- Listas de adyacencia ----
	'listas.nodo': {
		t: 'Para la lista de {en} nace un nodo {quien}. Señala {adonde}.', pregunta: TERMINADO,
		porque: 'En la lista de {en} están sus vecinos. La arista {arista} dice que {quien} es uno de ellos.'
	},
	'listas.engancha': {
		t: 'La cabecera de {en} pasa a señalar al nodo {quien}: ya está en la lista.',
		porque: 'Entra por delante porque así siempre cuesta lo mismo. Para ponerlo al final habría que recorrer la lista, y el orden de los vecinos da igual.'
	},
	'listas.busca': { t: 'Se recorre la lista de {en} hasta dar con {quien}. Nodos leídos: {leidos}.' },
	'listas.buscaOtra': {
		t: 'La arista también está en la lista de {en}, apuntada como {quien}. Nodos leídos: {leidos}.',
		pregunta: { t: 'Una lista ya no tiene {arista}. ¿Hemos terminado?', opciones: ['Sí, ya está', 'No, falta la lista del otro extremo'] },
		porque: 'En un grafo no dirigido cada arista son dos nodos, uno en cada lista. Si se borra solo uno, el grafo queda a medias.'
	},
	'listas.salta': { t: '{anterior} señala ahora a {siguiente}. El nodo {quien} se queda fuera y desaparece.' },
	'listas.cabecera': {
		t: 'Basta con una cabecera más para {vertice}. Su lista empieza vacía.',
		porque: 'No hay que copiar ni mover nada de lo que ya estaba. En la matriz, en cambio, esto obligaba a copiarla entera.'
	},
	'listas.guia': {
		t: 'La lista de {vertice} dice en {cuantas|cuál|cuáles} más aparece: {cuantas|la|las} de {listas}.', pregunta: DONDE_BUSCAR,
		porque: 'En un grafo no dirigido, si {vertice} tiene un vecino, ese vecino también lo tiene a él. No hace falta mirar las demás.'
	},
	'listas.barrido': {
		t: 'La lista de {vertice} solo dice adónde iba. Para saber quién iba hacia él hay que leer todas las demás.', pregunta: DONDE_BUSCAR,
		porque: 'Un nodo que nombrase a {vertice} señalaría a un vértice que ya no existe. Hay que encontrarlos todos.'
	},
	'listas.noAparece': { t: 'Listas que no nombran a {vertice}: {listas}. {cuantas|No cambia, pero había que leerla|No cambian, pero había que leerlas}.' },
	'listas.limpia': { t: 'La lista de {en} nombraba a {vertice}: ese nodo se quita.' },
	'listas.sinCabecera': { t: 'Desaparece la cabecera de {vertice} con su lista. Ya nadie lo nombra.' },
	'listas.vacia': { t: 'La lista de {vertice} está vacía. De aquí no se va a ningún sitio.' },
	'listas.otro': { t: 'En la lista de {de} hay un nodo {nodo}. Buscamos a {a}, así que no es este.', pregunta: SEGUIR_LISTA },
	'listas.esta': { t: 'Aquí está {a}: hay arista de {de} a {a}. Nodos leídos: {leidos}.', pregunta: SEGUIR_LISTA },
	'listas.seAcaba': {
		t: 'La lista de {de} se acaba sin que aparezca {a}: no hay arista. Nodos leídos: {leidos}.', pregunta: SEGUIR_LISTA,
		porque: 'Para decir que no, hay que leer la lista entera. Cuantos más vecinos tenga {de}, más cuesta.'
	},
	'listas.primero': { t: 'La cabecera de {vertice} lleva al primer nodo: {nodo} es vecino suyo.' },
	'listas.siguiente': { t: 'Su enlace lleva al siguiente nodo: {nodo} también es vecino.' },
	'listas.demas': { t: 'Siguiendo los enlaces salen los demás: {vecinos}.' },
	'listas.fin': {
		t: 'Ahí se acaba la lista. Vecinos de {vertice}: {vecinos}. Nodos leídos: {leidos}, ni uno de más.',
		porque: 'La lista solo guarda a los vecinos de verdad. Por eso recorrer un grafo suele hacerse con listas y no con una matriz.'
	},
	'listas.grado': {
		t: 'En la lista de {vertice} hay un nodo por cada arista suya. Su grado es {grado}.',
		porque: 'El grado de un vértice es el número de aristas que lo tocan.'
	},
	'listas.salen': { t: 'En la lista de {vertice} están las aristas que salen de él: {grado}.', porque: 'En un grafo dirigido hay dos grados: cuántas aristas salen y cuántas llegan.' },
	'listas.llegan': {
		t: 'Las que llegan están repartidas por las demás listas. Nodos leídos: {leidos}. Llegan a {vertice}: {grado}.', pregunta: DONDE_LLEGAN,
		porque: 'La lista de {vertice} no sabe quién apunta hacia él. Si se pregunta mucho, conviene guardar además las listas al revés.'
	},

	// ---- Lista de aristas ----
	'tabla.anade': {
		t: 'Se añade una fila al final con sus dos extremos, {de} y {a}. Una sola, aunque se pueda ir en los dos sentidos.',
		pregunta: { t: '{arista} se puede recorrer en los dos sentidos. ¿Cuántas filas se añaden?', opciones: ['Una', 'Dos, una por sentido'] },
		porque: 'Cada fila es una arista. Con dos filas para la misma, las cuentas saldrían dobles.'
	},
	'tabla.anadeDirigida': {
		t: 'Se añade una fila al final: sale de {de} y llega a {a}.',
		pregunta: { t: '¿Dónde entra la fila de {arista}?', opciones: ['Al final de la tabla', 'Junto a las otras que salen de {de}'] },
		porque: 'La tabla no guarda ningún orden, así que se pone donde menos cuesta: detrás de la última.'
	},
	'tabla.busca': { t: 'Se lee la tabla desde arriba hasta dar con {arista}: es la fila {posicion}.' },
	'tabla.quitaUltima': { t: 'Era la última fila. Se quita {arista} y no hay que mover nada.' },
	'tabla.tapa': {
		t: 'La última fila, {ultima}, ocupa el hueco. Las demás no se mueven.',
		pregunta: { t: 'Al quitar la fila {posicion} queda un hueco. ¿Cómo se tapa con menos trabajo?', opciones: ['Subiendo un puesto las de abajo', 'Trayendo la última'] },
		porque: 'El orden de las filas no significa nada. Por eso da igual cuál tape el hueco, y basta con mover una.'
	},
	'tabla.vertice': {
		t: 'Se apunta {vertice} en la lista de vértices. En la tabla no sale, porque aún no tiene aristas.',
		porque: 'Un vértice suelto no aparece en ninguna fila. Sin la lista de vértices nadie sabría que existe.'
	},
	'tabla.sobran': { t: 'Se lee la tabla entera. Filas que nombran a {vertice}: {cuantas}. Leídas: {leidas}.' },
	'tabla.junta': { t: '{cuantas|Se quita|Se quitan} sin dejar huecos. Filas que quedan: {quedan}.' },
	'tabla.sinVertice': { t: 'Y {vertice} sale también de la lista de vértices.' },
	'tabla.vacia': { t: 'La tabla no tiene ninguna fila: en este grafo aún no hay aristas.' },
	'tabla.sigue': { t: 'Se lee hasta la fila {hasta} y {arista} no aparece.', porque: 'La tabla no tiene orden. No hay forma de saber dónde estará una arista sin ir mirando.' },
	'tabla.esta': { t: 'La fila {posicion} es la que buscábamos: hay arista de {de} a {a}.', pregunta: SEGUIR_TABLA },
	'tabla.noEsta': {
		t: 'Se acabó la tabla y no ha salido: no hay arista de {de} a {a}.', pregunta: SEGUIR_TABLA,
		porque: 'Para decir que no, ha habido que leer todas las aristas del grafo.'
	},
	'tabla.sinEl': { t: 'De la {desde} a la {hasta}, ninguna fila nombra a {vertice}. No sirven, pero había que leerlas.' },
	'tabla.unaSinEl': { t: 'La fila {hasta} no nombra a {vertice}. No sirve, pero había que leerla.' },
	'tabla.vecino': { t: 'La fila {posicion} es {arista}: {vecino} es vecino de {vertice}.', pregunta: DA_VECINO },
	'tabla.llega': { t: 'La fila {posicion} es {arista}: llega a {vertice}, no sale de él. No cuenta.', pregunta: DA_VECINO },
	'tabla.fin': {
		t: 'Tabla terminada. Vecinos de {vertice}: {vecinos}. Filas leídas: {leidas}.',
		porque: 'Las aristas de un vértice pueden estar en cualquier fila. Por eso se leen todas, aunque solo interese una.'
	},
	'tabla.grado': {
		t: 'Se lee la tabla entera contando las filas que nombran a {vertice}. Su grado es {grado}.',
		porque: 'El grado de un vértice es el número de aristas que lo tocan.'
	},
	'tabla.gradoDirigido': { t: 'Se lee la tabla entera. Aristas que salen de {vertice}: {salen}. Que llegan: {llegan}.' },

	// ---- Matriz de incidencia ----
	'incidencia.columna': {
		t: 'La arista nueva se llama {nombre} y estrena columna: una casilla por vértice, de momento a 0.',
		porque: 'Aquí las columnas son aristas, no vértices. Cada arista nueva ocupa una columna entera.'
	},
	'incidencia.extremos': {
		t: 'Se pone un 1 en la fila de {de} y otro en la de {a}: los dos extremos de {nombre}.', pregunta: CUANTAS_MARCAS,
		porque: 'Una arista toca a dos vértices, ni más ni menos. Por eso cada columna tiene dos marcas.'
	},
	'incidencia.sentido': {
		t: 'Se pone −1 en la fila de {de}, de donde sale {nombre}, y +1 en la de {a}, adonde llega.', pregunta: CUANTAS_MARCAS,
		porque: 'El signo guarda el sentido de la flecha. Algunos libros los ponen al revés; lo importante es no mezclar.'
	},
	'incidencia.busca': { t: 'Se busca la columna que toca a {de} y a {a}: es {nombre}.' },
	'incidencia.buscaSentido': { t: 'Se busca la columna con −1 en la fila de {de} y +1 en la de {a}: es {nombre}.' },
	'incidencia.corre': { t: 'Se quita la columna {nombre} y {detras|la|las} de detrás se {detras|corre|corren} un puesto.' },
	'incidencia.recorta': { t: 'La columna {nombre} era la última: se quita y nada más se mueve.' },
	'incidencia.fila': {
		t: 'La matriz gana una fila para {vertice}, toda a 0. Las columnas ya no caben donde estaban y se copian. Casillas copiadas: {copias}.',
		porque: 'La matriz se guarda columna a columna, todo seguido. Una columna más cabe al final; una fila más alarga todas las columnas.'
	},
	'incidencia.filaVacia': { t: 'La matriz gana una fila para {vertice}. Aún no hay aristas, así que no tiene ninguna casilla.' },
	'incidencia.sobran': { t: '{vertice} ya no está en el dibujo. {cuantas|La columna que lo toca se quedaría|Las columnas que lo tocan se quedarían} con un solo extremo: {nombres}.' },
	'incidencia.junta': { t: '{cuantas|Se quita|Se quitan} sin dejar huecos. Columnas que quedan: {quedan}.' },
	'incidencia.sinFila': { t: 'Se quita la fila de {vertice}, donde no hay ninguna marca.' },
	'incidencia.ceros': { t: 'En {columnas}, la fila de {vertice} tiene un 0. Eso quiere decir que {cuantas|esa arista no lo toca|esas aristas no lo tocan}.' },
	'incidencia.llega': {
		t: 'La arista {nombre} tiene un +1 en la fila de {vertice}: es de las que llegan. Por ella no se sale.',
		porque: 'Con las aristas dirigidas solo se puede ir desde el −1 hacia el +1.'
	},
	'incidencia.une': { t: 'La arista {nombre} toca a {vertice} y también a {a}: es la arista que buscábamos.', pregunta: UNE },
	'incidencia.noUne': { t: 'La arista {nombre} toca a {vertice}, pero en la fila de {a} hay un 0: lleva a otro sitio.', pregunta: UNE },
	'incidencia.ninguna': { t: 'No quedan columnas por mirar: no hay arista de {de} a {a}.' },
	'incidencia.vecino': {
		t: 'La arista {nombre} toca a {vertice}. Al recorrer su columna, la otra marca está en {vecino}: es vecino.',
		porque: 'La fila dice qué aristas tocan a {vertice}, pero no con quién lo unen. Para eso hay que leer la columna.'
	},
	'incidencia.fin': { t: 'Fila terminada. Vecinos de {vertice}: {vecinos}.', porque: 'Son dos vueltas: la fila para encontrar las aristas y cada columna para encontrar al vecino. Es la representación más lenta para esto.' },
	'incidencia.grado': {
		t: 'Cada marca en la fila de {vertice} es una arista que lo toca. Su grado es {grado}.',
		porque: 'El grado de un vértice es el número de aristas que lo tocan. Aquí es justo la suma de su fila.'
	},
	'incidencia.gradoDirigido': { t: 'En la fila de {vertice}, los −1 son aristas que salen ({salen}) y los +1, aristas que llegan ({llegan}).' },

	// ---- Representación compacta ----
	'compacta.entra': {
		t: '{quien} entra al final del tramo de {en}, en la posición {posicion}. Destinos que se corren para hacerle hueco: {detras}.', pregunta: TERMINADO,
		porque: 'Los destinos van todos seguidos, sin huecos. Por eso no se puede meter uno en medio sin empujar a los de detrás.'
	},
	'compacta.entraAlFinal': { t: '{quien} entra al final del tramo de {en}, en la posición {posicion}. Es la última: no empuja a nadie.', pregunta: TERMINADO },
	'compacta.suma': { t: 'Lo que va detrás del tramo de {en} empieza ahora un puesto más allá: se suma 1 a esos comienzos.' },
	'compacta.sumaFinal': { t: 'Detrás del tramo de {en} no empieza ningún otro: solo se suma 1 al final.' },
	'compacta.sale': {
		t: 'En el tramo de {en}, {quien} estaba en la posición {posicion}. Sale, y los de detrás se corren un puesto. Destinos movidos: {detras}.', pregunta: FALTA_TRAMO,
		porque: 'No puede quedar un hueco en medio: un tramo es todo lo que hay entre dos comienzos.'
	},
	'compacta.saleUltimo': { t: 'En el tramo de {en}, {quien} estaba en la posición {posicion}, la última de todas. Sale y nadie se mueve.', pregunta: FALTA_TRAMO },
	'compacta.resta': { t: 'Lo que va detrás del tramo de {en} empieza un puesto antes: se resta 1 a esos comienzos.' },
	'compacta.restaFinal': { t: 'Detrás del tramo de {en} no empieza ningún otro: solo se resta 1 al final.' },
	'compacta.vertice': { t: 'Basta con un comienzo más. El tramo de {vertice} empieza y acaba en {fin}: está vacío.' },
	'compacta.sobran': { t: 'Se leen todos los destinos. Sobran el tramo de {vertice} y las veces que otros lo nombran. En total: {cuantas}.' },
	'compacta.junta': { t: 'Se quitan sin dejar huecos. Destinos que quedan: {quedan}. Los comienzos ya no cuadran.' },
	'compacta.recalcula': { t: 'Desaparece el comienzo de {vertice} y los demás se vuelven a calcular con los tramos nuevos.' },
	'compacta.sinComienzo': { t: 'El tramo de {vertice} estaba vacío: basta con quitar su comienzo.' },
	'compacta.tramo': {
		t: 'El tramo de {vertice} empieza en la posición {ini}. La casilla de al lado dice {fin}: acaba justo antes.', pregunta: CUANTOS_VECINOS,
		porque: 'No hace falta guardar dónde acaba cada tramo: acaba justo donde empieza el siguiente. Restando se sabe cuántos hay.'
	},
	'compacta.tramoVacio': {
		t: 'El tramo de {vertice} empieza en la posición {ini} y la casilla de al lado dice lo mismo. Está vacío: desde {vertice} no se va a ningún sitio.', pregunta: CUANTOS_VECINOS
	},
	'compacta.esta': { t: 'Leyendo ese tramo aparece {a} en la posición {posicion}: hay arista de {de} a {a}.' },
	'compacta.noEsta': { t: 'Se lee ese tramo entero y {a} no aparece: no hay arista de {de} a {a}.' },
	'compacta.vecinos': {
		t: 'Ese tramo es la lista de vecinos de {vertice}, toda seguida: {vecinos}.',
		porque: 'No hay enlaces que seguir. Leer casillas seguidas es lo que mejor se le da a un ordenador.'
	},
	'compacta.grado': {
		t: 'Al número de al lado, {fin}, se le resta su comienzo, {ini}. El grado de {vertice} es {grado}, y no se ha leído ni un destino.',
		porque: 'El grado de un vértice es el número de aristas que lo tocan. Cada una ocupa una casilla de su tramo.'
	},
	'compacta.salen': {
		t: 'Al número de al lado, {fin}, se le resta su comienzo, {ini}. Aristas que salen de {vertice}: {grado}, sin leer ni un destino.',
		porque: 'En un grafo dirigido hay dos grados: cuántas aristas salen y cuántas llegan.'
	},
	'compacta.llegan': { t: 'Las que llegan están repartidas por todos los tramos. Leídos todos los destinos, llegan a {vertice}: {grado}.', pregunta: DONDE_LLEGAN },

	'construir.nada': { t: 'No hay vértices: no hay nada que construir.' },
	'construir.empieza': {
		t: 'Partimos solo de las aristas, sin ningún orden. Hará falta sitio para {total} destinos.',
		porque: 'Si se fueran metiendo una a una, cada arista empujaría a todas las de detrás. Construirlo de una vez cuesta mucho menos.'
	},
	'construir.cuenta': { t: 'Primera pasada por las aristas: se cuenta cuántas tocan a cada vértice. Eso ocupará su tramo.' },
	'construir.cuentaSalen': { t: 'Primera pasada por las aristas: se cuenta cuántas salen de cada vértice. Eso ocupará su tramo.' },
	'construir.primero': { t: 'El tramo de {vertice} es el primero, así que empieza en la posición 0.' },
	'construir.segundo': {
		t: 'El de {anterior} ocupa {cuantos}, así que el de {vertice} empieza justo detrás: en la {suma}.',
		pregunta: { t: 'El tramo de {anterior} empieza en 0 y ocupará {cuantos}. ¿Dónde empieza el de {vertice}?' }
	},
	'construir.resto': {
		t: 'Y así con todos: cada comienzo es el anterior más lo que ocupa el anterior. El último es {total}, los destinos que hay en total.'
	},
	'construir.huecos': {
		t: 'Para repartir hay que saber cuál es el primer hueco libre de cada tramo. Al principio es su comienzo.'
	},
	'construir.reparte': {
		t: '{arista}: {a} cae en el primer hueco de {de}, la posición {posicion}. Ese hueco avanza un puesto.',
		pregunta: { t: 'Toca {arista}. ¿En qué posición de los destinos cae {a}?' }
	},
	'construir.reparteDos': {
		t: '{arista}: {a} cae en el hueco de {de}, la posición {posicion}, y {de} en el de {a}, la {otra}. Los dos huecos avanzan.',
		pregunta: { t: 'Toca {arista}. ¿En qué posición de los destinos cae {a}?' }
	},
	'construir.vacios': { t: 'No hay aristas que repartir: todos los tramos se quedan vacíos.' },
	'construir.fin': { t: 'Todo repartido con dos pasadas. Cada tramo ha quedado lleno justo hasta donde empieza el siguiente.' }
};
