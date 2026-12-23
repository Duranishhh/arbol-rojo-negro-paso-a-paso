import { textosArbol } from '../../_comun/arbol.js';

const UNO = 'Arreglo 1: rojo a la derecha';
const DOS = 'Arreglo 2: dos rojos seguidos';
const TRES = 'Arreglo 3: dos hijos rojos';

const VOLVER = {
	t: 'Volvemos a {nodo} y miramos los rojos que tiene debajo. ¿Qué toca?',
	opciones: [
		'Girar a la izquierda: su único hijo rojo es el derecho',
		'Girar a la derecha: tiene dos rojos seguidos a la izquierda',
		'Invertir colores: sus dos hijos son rojos',
		'Nada: no es ninguno de los tres casos'
	]
};
const FALTA = {
	t: 'Hay que bajar a {hijo}, y ahí no hay ningún rojo. ¿De dónde sale el que le falta?',
	opciones: ['De {nodo}: se junta con sus dos hijos', 'De {hermano}, que tiene uno de sobra']
};

const LLEVAR = 'Quitar un nodo rojo de abajo sale gratis, porque ningún camino pierde un negro. Quitar uno negro dejaría un camino con menos negros que los demás. Por eso se prepara todo durante la bajada.';
const MIRAR = 'Antes de entrar en {hijo} se mira si es rojo él o su hijo izquierdo. Si no lo es ninguno de los dos, primero hay que llevarle un rojo.';
const GRATIS = 'era rojo y no tenía hijos: se quita sin más. Volvemos hacia la raíz repasando los tres arreglos.';
const PORQUE_GRATIS = 'Ningún camino ha perdido un negro. Lo que sí puede quedar mal es algún rojo que hemos movido al bajar.';

export default {
	...textosArbol,

	'insertar.raizVacia': { t: 'El árbol estaba vacío: {valor} es la raíz, y la raíz siempre es negra.', caso: 'Primer nodo' },
	'insertar.rojo': {
		t: '{valor} se cuelga de {padre} con un enlace rojo. Ahora volvemos hacia la raíz, mirando en cada nodo si toca alguno de los tres arreglos.',
		porque: 'Un enlace rojo quiere decir «este va en el mismo nodo que su padre» en el árbol 2-3. Como solo se cuentan los negros, ningún camino se alarga.'
	},

	'derecho.ver': {
		t: 'El único hijo rojo de {nodo} es {der}, y está a la derecha. Aquí los rojos solo pueden ir a la izquierda.', caso: UNO, pregunta: VOLVER,
		porque: 'No es que el árbol esté peor así. Se elige un lado, siempre el mismo, para no tener que pensar cada caso dos veces.'
	},
	'derecho.gira': {
		t: 'Giro a la izquierda: {sube} sube con el color que tenía {baja}, y {baja} queda a su izquierda, en rojo.', caso: UNO,
		porque: 'En el árbol 2-3 no cambia nada: los dos valores siguen en el mismo nodo. Solo cambia cuál de los dos cuelga del otro.'
	},
	'seguidos.ver': {
		t: 'Bajando desde {nodo} por la izquierda hay dos rojos seguidos: {izq} y {nieto}. Hay que deshacerlos.', caso: DOS, pregunta: VOLVER,
		porque: 'Son tres valores unidos por enlaces rojos, y un nodo del árbol 2-3 admite dos. Habrá que partirlo, y para eso el del centro tiene que estar arriba.'
	},
	'seguidos.gira': {
		t: 'Giro a la derecha: {sube} sube con el color que tenía {baja}. Ahora tiene un hijo rojo a cada lado, {otro} y {baja}.', caso: DOS,
		porque: 'El giro no quita ningún rojo, solo los reparte. Por eso después de este arreglo siempre toca el siguiente.'
	},
	'colores': {
		t: 'Los dos hijos de {nodo} eran rojos. Se invierten los colores: {izq} y {der} pasan a negro, y {nodo}, a rojo.', caso: TRES, pregunta: VOLVER,
		porque: 'En el árbol 2-3 había un nodo con tres valores: se parte en dos y el del centro sube al nodo de encima. Si no hay ninguno encima, pasa a ser la nueva raíz. Cada camino conserva los mismos negros.'
	},

	'volver.nada': {
		t: 'El único hijo rojo de {nodo} es {hijo}, y está a la izquierda. {nodo} es negro: no queda nada que arreglar.', pregunta: VOLVER,
		porque: 'Al resto del árbol solo le afectaría que {nodo} se volviera rojo, y sigue siendo negro.'
	},
	'volver.sigue': {
		t: 'Visto desde {nodo} no toca ningún arreglo. Pero él y su hijo {hijo} son dos rojos seguidos: se arreglará desde su padre, {padre}.', pregunta: VOLVER,
		porque: 'Para separar dos rojos seguidos hay que girar el nodo que tienen encima. Por eso el arreglo le toca a él.'
	},
	'volver.para': {
		t: 'Arriba ha quedado {nodo}, en negro, el mismo color que había antes en ese sitio. El resto del árbol no nota el cambio: hemos terminado.'
	},
	'raiz.negra': {
		t: '{raiz}, la raíz, había quedado en rojo. Se pinta de negro, porque la raíz siempre es negra.', caso: 'La raíz',
		porque: 'La raíz está en todos los caminos. Un negro más en ella es un negro más para todos a la vez, así que siguen empatados.'
	},

	'eliminar.empieza': {
		t: 'Una búsqueda corriente confirma que {valor} está en el árbol. Ahora se empieza otra vez desde la raíz, llevando un rojo hacia donde haga falta.', porque: LLEVAR
	},
	'menor.empieza': { t: 'El menor es {valor}, el que está más a la izquierda. Bajaremos hasta él llevando un rojo por el camino.', porque: LLEVAR },
	'eliminar.raizRoja': {
		t: '{raiz}, la raíz, no tiene ningún hijo rojo. Se pinta de rojo: ese es el rojo que iremos bajando.',
		porque: 'La raíz está en todos los caminos. Quitarle un negro los acorta a todos por igual, así que siguen empatados.'
	},
	'ir.izq': { t: '{valor} es menor que {actual}: hay que bajar por la izquierda, hacia {hijo}.', porque: MIRAR },
	'ir.der': { t: '{valor} es mayor que {actual}: hay que bajar por la derecha, hacia {hijo}.', porque: MIRAR },
	'menor.baja': { t: 'Desde {nodo} se sigue siempre por la izquierda, hacia {hijo}.', porque: MIRAR },

	'enfrente.ver': { t: 'Vamos por la derecha, pero el rojo de {nodo} está a la izquierda: es {izq}. Hay que pasarlo al otro lado.' },
	'enfrente.gira': {
		t: 'Giro a la derecha: {sube} sube con el color que tenía {nodo}, y {nodo} baja a su derecha, en rojo.',
		porque: 'Un rojo a la derecha no está permitido, pero este es de paso: cuando acabe la operación no quedará ninguno.'
	},
	'fundir': {
		t: 'A {hijo} le falta un rojo, y a su hermano {hermano} no le sobra ninguno. Se lo cede {nodo}: él pasa a negro y sus dos hijos, a rojo.', caso: 'Juntar', pregunta: FALTA,
		porque: 'En el árbol 2-3, {nodo} baja y forma un solo nodo con sus dos hijos. El negro que antes ponía cada hijo ahora lo pone {nodo}, y la cuenta no cambia.'
	},
	'prestar.colores': {
		t: 'A {hijo} le falta un rojo, y a su hermano {hermano} le sobra uno: {sobra}. Primero, {nodo} pasa a negro y sus dos hijos, a rojo.', caso: 'Pedir prestado', pregunta: FALTA,
		porque: 'En el árbol 2-3, el nodo de al lado tiene dos valores y puede ceder uno: sube al nodo de encima, y el que estaba allí baja junto a {hijo}.'
	},
	'prestar.gira': { t: 'Giro a la derecha: {sobra} sube sobre {hermano}. Es el valor que va a ocupar el sitio de arriba.', caso: 'Pedir prestado' },
	'prestar.sube': { t: 'Giro hacia {hijo}: {sube} ocupa el sitio de {nodo}, y {nodo} baja junto a {hijo}.', caso: 'Pedir prestado' },
	'prestar.fin': {
		t: 'Se invierten otra vez los colores: {sube} pasa a rojo; {izq} y {der}, a negro. {hijo} se queda en rojo, que es lo que hacía falta.', caso: 'Pedir prestado'
	},

	'aqui.unHijo': { t: 'Aquí está {nodo}. Tiene un solo hijo, {izq}, que es rojo. Con un giro, {nodo} quedará abajo del todo.', caso: 'Un hijo' },
	'aqui.dosHijos': {
		t: 'Aquí está {nodo}, y tiene dos hijos. Su sitio lo ocupará el menor de los que hay a su derecha: seguimos hacia {der}.', caso: 'Dos hijos',
		porque: 'Ese valor, el sucesor, es el siguiente en orden: puede ocupar el sitio sin desordenar nada. Y siempre está abajo, donde quitar es fácil.'
	},
	'sucesor.copia': {
		t: 'El menor de la derecha es {sucesor}: su valor ocupa el sitio de {viejo}. Ahora sobra el {sucesor} de abajo, y hay que bajar a quitarlo.', caso: 'Dos hijos'
	},
	'quitar.hoja': { t: `{nodo} ${GRATIS}`, porque: PORQUE_GRATIS },
	'quitar.hoja.abajo': { t: `El {nodo} de abajo ${GRATIS}`, caso: 'Dos hijos', porque: PORQUE_GRATIS },
	'eliminar.fin': { t: 'De vuelta en la raíz: {valor} se ha quitado y se cumplen todas las reglas.' },
	'eliminar.vacio': { t: '{valor} era el único nodo: el árbol queda vacío.' }
};
