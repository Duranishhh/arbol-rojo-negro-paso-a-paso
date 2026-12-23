import { textosArbol } from '../../_comun/arbol.js';

const VOLVER = {
	t: 'Miramos los enlaces horizontales que salen de {nodo}. ¿Qué toca?',
	opciones: [
		'Torcer: tiene uno hacia la izquierda',
		'Partir: ninguno hacia la izquierda y dos seguidos hacia la derecha',
		'Nada: solo hay uno, hacia la derecha'
	]
};
const BAJAR = {
	t: 'Una de las ramas de {nodo} ha perdido un nivel. ¿Qué hace {nodo}?',
	opciones: ['Baja un nivel, él solo', 'Baja un nivel, y su hijo derecho con él', 'Se queda en su nivel']
};

const TORCER = 'Giro a la derecha: {izq} pasa a ser el padre y {nodo}, su hijo derecho.';
const PORQUE_TORCER = 'Los dos siguen siendo la misma pareja, en el mismo nivel y en el mismo orden. Solo cambia quién señala a quién.';
const PARTIR = 'Giro a la izquierda: {centro}, el segundo de la fila, sube al nivel {nivel}. {nodo} y {der} quedan debajo, uno a cada lado.';
const PORQUE_PARTIR = 'Partir es la única manera de subir de nivel. El que sube se queda con un vecino a cada lado, así que ninguna de sus dos ramas queda corta.';
const NIVEL = 'Un nodo tiene que estar justo un nivel por encima de su hijo más bajo. El de {nodo} es {hijo}, de nivel {nivelHijo}:';
const VUELTA = 'Ahora volvemos hacia la raíz, comprobando niveles.';

export default {
	...textosArbol,

	'insertar.raiz': {
		t: 'El árbol estaba vacío: {valor} es la raíz y está en el nivel 1.',
		porque: 'Cada nodo lleva anotado su nivel. Abajo del todo es 1, y va creciendo hacia la raíz.'
	},
	'insertar.hoja': {
		t: '{valor} se cuelga de {padre} y entra en el nivel 1. Ahora volvemos hacia la raíz, mirando los enlaces horizontales.',
		porque: 'Un enlace es horizontal cuando une dos nodos del mismo nivel. Solo se admite uno, sin otro detrás, y siempre hacia la derecha.'
	},

	'torcer.ver': {
		t: '{izq} está a la izquierda de {nodo}, en su mismo nivel. Un enlace horizontal solo puede ir hacia la derecha: hay que torcerlo.', caso: 'Torcer', pregunta: VOLVER,
		porque: 'Se mira esto antes que nada. Con todos los enlaces horizontales hacia el mismo lado, el otro arreglo solo tiene que buscar en una dirección.'
	},
	'torcer.hace': { t: `${TORCER} Nadie cambia de nivel.`, caso: 'Torcer', porque: PORQUE_TORCER },
	'torcer.hace.medio': { t: `${TORCER} {medio}, que iba entre los dos, cuelga ahora de {nodo}.`, caso: 'Torcer', porque: PORQUE_TORCER },
	'partir.ver': {
		t: 'Desde {nodo} hay dos enlaces horizontales seguidos: a {centro} y de ahí a {der}. Tres en fila no se admiten: hay que subir al segundo.', caso: 'Partir', pregunta: VOLVER,
		porque: 'Si se dejaran crecer las filas, el árbol acabaría siendo una lista. Con dos nodos por fila como mucho, ningún camino se alarga demasiado.'
	},
	'partir.hace': { t: PARTIR, caso: 'Partir', porque: PORQUE_PARTIR },
	'partir.hace.medio': { t: `${PARTIR} {medio} cuelga ahora de {nodo}.`, caso: 'Partir', porque: PORQUE_PARTIR },

	'horizontal.sigue': {
		t: '{hijo} está a la derecha de {nodo}, en su mismo nivel, y eso se admite. Pero {padre} también está en ese nivel: hay que mirarlo desde él.', pregunta: VOLVER
	},
	'horizontal.para': {
		t: '{hijo} está a la derecha de {nodo}, en su mismo nivel. Un solo enlace horizontal se admite: no hay nada que arreglar.', pregunta: VOLVER,
		porque: 'Por encima de {nodo} no hay nadie en ese nivel. Así que esta fila no puede haberse juntado con otra.'
	},
	'subir.para': {
		t: 'Arriba queda {nodo}, en el nivel {nivel}, y su padre {padre} está en el {nivelPadre}. No hay más enlaces horizontales nuevos: hemos terminado.'
	},
	'subir.raiz': {
		t: 'Arriba queda {nodo}, que es la raíz, en el nivel {nivel}. No hay nadie más que revisar.',
		porque: 'El árbol crece por arriba: gana un nivel cuando se parte la fila de la raíz. Por eso todas las ramas suben a la vez.'
	},

	'eliminar.hoja': { t: 'Encontrado: {nodo}. No tiene hijos, así que se puede quitar directamente.' },
	'eliminar.conDerecho': { t: 'Encontrado: {nodo}. Solo tiene un hijo, {der}, a su derecha y en su mismo nivel.' },
	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el mayor de los menores.', caso: 'Dos hijos',
		porque: 'El mayor de los menores, su predecesor, puede ocupar ese sitio sin desordenar nada. Y siempre es una hoja del nivel 1, fácil de quitar.'
	},
	'eliminar.menores': { t: 'Los menores están a su izquierda: un paso hacia ese lado, hasta {nodo}…', caso: 'Dos hijos' },
	'eliminar.menores.uno': { t: 'A su izquierda solo está {nodo}, así que ese es el mayor de los menores.', caso: 'Dos hijos' },
	'eliminar.predecesor': { t: '…y a la derecha mientras se pueda: {nodo}.', caso: 'Dos hijos' },
	'eliminar.copia': { t: '{valor} se copia en el sitio de {viejo}. Ahora sobra el {valor} de abajo, y ese es el nodo que se quita.', caso: 'Dos hijos' },
	'quitar.ocupa': {
		t: '{der} ocupa el sitio de {nodo}. Como estaba en su mismo nivel, para los de arriba no ha cambiado nada: hemos terminado.'
	},
	'quitar.hoja': { t: `{nodo} se quita, y donde estaba queda un hueco, que cuenta como nivel 0. ${VUELTA}` },
	'quitar.hoja.abajo': { t: `El {nodo} de abajo se quita y deja un hueco, que cuenta como nivel 0. ${VUELTA}`, caso: 'Dos hijos' },
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },

	'nivel.bien': {
		t: `${NIVEL} {nodo} ya está donde le toca. No hay nada que arreglar, ni aquí ni más arriba.`, pregunta: BAJAR
	},
	'nivel.baja': {
		t: `${NIVEL} {nodo} baja al nivel {nivel}.`, caso: 'Bajar de nivel', pregunta: BAJAR,
		porque: 'Si se quedara donde estaba, ese lado tendría un nivel menos que el otro, y el árbol se iría desequilibrando.'
	},
	'nivel.bajan': {
		t: `${NIVEL} {nodo} baja al nivel {nivel}, y {der}, que estaba a la par, baja con él.`, caso: 'Bajar de nivel', pregunta: BAJAR,
		porque: 'Un hijo nunca puede estar por encima de su padre. Los de abajo no se mueven, así que ahora puede haber varios seguidos en la misma fila.'
	},
	'bajar.igual': {
		t: 'Arriba ha quedado {nodo}, en el nivel {nivel}, el mismo que había antes en ese sitio. Más arriba nada cambia: hemos terminado.'
	},
	'bajar.raiz': {
		t: '{nodo} es la raíz, ahora en el nivel {nivel}: el árbol entero tiene un nivel menos y todo vuelve a estar en regla.'
	}
};
