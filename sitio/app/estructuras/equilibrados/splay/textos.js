import { textosArbol } from '../../_comun/arbol.js';

const CASO = {
	t: '{nodo} tiene que subir, y su padre es {padre}. ¿Qué giros tocan?',
	opciones: ['Uno solo: sube {nodo} y ya es la raíz', 'Dos: primero sube {padre} y luego {nodo}', 'Dos: {nodo} sube las dos veces']
};
const AUSENTE = {
	t: 'Por ahí ya no hay nadie: {valor} no está en el árbol. ¿Qué se hace ahora?',
	opciones: ['Nada: no hay a quién subir', 'Subir a la raíz a {ultimo}, el último visitado']
};
const ARRIBA = {
	t: 'Hay que juntar los dos árboles en uno. ¿Quién tiene que quedar arriba en el de la izquierda?',
	opciones: ['{raiz}, que ya lo está', '{mayor}, el último por la derecha']
};

const PORQUE_GIRO = 'Girar cambia quién cuelga de quién, pero leídos de izquierda a derecha los valores siguen en el mismo orden.';
const PORQUE_MEDIO = 'Todo lo que hay en la rama de {medio} va, en orden, entre {sube} y {baja}. Por eso cabe justo en el hueco que le queda a {baja}.';
const PORQUE_SUBE = 'Lo que se acaba de usar suele volver a hacer falta pronto. Arriba se encuentra enseguida, y de paso se acorta el camino recorrido.';
const PORQUE_ALTURA = 'Este árbol no promete ser bajo en cada momento. Promete que recorrer un camino largo lo acorta, y así muchas operaciones seguidas salen baratas de media.';

const MEDIO = '{medio} cambia de padre: ahora cuelga de {baja}.';

/** Las dos frases de un giro: sin rama en medio y con una que cambia de padre. */
const giro = (clave, caso, frase) => ({
	[clave]: { t: frase, caso, porque: PORQUE_GIRO },
	[`${clave}.medio`]: { t: `${frase} ${MEDIO}`, caso, porque: PORQUE_MEDIO }
});

const UNO = 'Un giro (zig)';
const LINEA = 'En línea (zig-zig)';
const CODO = 'En zigzag (zig-zag)';

export default {
	...textosArbol,

	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz.' },
	'insertar.hoja': {
		t: '{valor} se cuelga de {padre}, como en cualquier árbol de búsqueda. Ahora, a base de giros, subirá hasta la raíz.',
		porque: PORQUE_SUBE
	},

	'buscar.si': { t: 'Encontrado: {nodo}. Aquí buscar también cambia el árbol: {nodo} subirá, a base de giros, hasta la raíz.', porque: PORQUE_SUBE },
	'buscar.si.arriba': { t: '{nodo} está en la raíz: se encuentra a la primera y no hay nada que subir.' },
	'buscar.no': {
		t: 'Aquí ya no hay nadie: {valor} no está en el árbol. Aun así, sube a la raíz el último visitado, {ultimo}.',
		pregunta: AUSENTE,
		porque: 'Si no se subiera nada, buscar una y otra vez un valor ausente recorrería siempre el mismo camino largo, sin acortarlo nunca.'
	},
	'buscar.no.arriba': { t: 'Aquí ya no hay nadie: {valor} no está en el árbol. El último visitado, {ultimo}, ya es la raíz: no hay nada que subir.' },

	'caso.uno': {
		t: '{padre}, el padre de {nodo}, es la raíz: basta con un giro.', caso: UNO, pregunta: CASO,
		porque: 'Los nodos suben de dos en dos niveles mientras tengan padre y abuelo. Este giro suelto solo aparece al final, cuando queda un único nivel.'
	},
	'caso.linea': {
		t: 'Desde {abuelo} se baja a la {ladoPadre} hasta {padre}, y otra vez a la {lado} hasta {nodo}: van en línea. Primero subirá {padre} y después {nodo}.',
		caso: LINEA, pregunta: CASO,
		porque: 'Si {nodo} subiera las dos veces, llegaría igual de arriba, pero lo que hubiera en orden entre {nodo} y {padre} seguiría igual de abajo. Empezando por {padre}, esa parte también sube, y así se acortan los caminos largos.'
	},
	'caso.codo': {
		t: 'Desde {abuelo} se baja a la {ladoPadre} hasta {padre}, y luego a la {lado} hasta {nodo}: el camino hace un codo. {nodo} subirá las dos veces.',
		caso: CODO, pregunta: CASO,
		porque: 'Subir antes a {padre} no serviría: {nodo} cambiaría de padre, pero seguiría igual de abajo.'
	},

	...giro('giro.uno', UNO, 'Giro hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}.'),
	...giro('giro.linea.primero', LINEA, 'Primer giro, hacia la {lado}: {sube} ocupa el sitio de {baja}. {nodo} sigue colgando de {sube} y sube con él.'),
	...giro('giro.linea.segundo', LINEA, 'Segundo giro, también hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}.'),
	...giro('giro.codo.primero', CODO, 'Primer giro, hacia la {lado}: {sube} ocupa el sitio de {baja}, y el codo desaparece.'),
	...giro('giro.codo.segundo', CODO, 'Segundo giro, hacia la {lado}: {sube} vuelve a subir y {baja} baja a su {lado}.'),

	'fin.cambia': { t: '{nodo} ya es la raíz. El árbol tenía {antes} niveles y ahora tiene {ahora}.', porque: PORQUE_ALTURA },
	'fin.igual': { t: '{nodo} ya es la raíz. El árbol sigue teniendo {ahora} niveles.', porque: PORQUE_ALTURA },

	'eliminar.sube': {
		t: 'Encontrado: {nodo}. Antes de quitarlo, sube a la raíz.',
		porque: 'Desde la raíz es fácil de quitar: solo hay que juntar lo que cuelga a cada lado. Además, el camino recorrido se acorta, como al buscar.'
	},
	'eliminar.arriba': { t: '{nodo} está en la raíz: ya se puede quitar.' },
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },
	'eliminar.unLado': { t: 'Se quita {nodo}. Solo le colgaba algo a la {lado}: {hijo} es la nueva raíz.' },
	'eliminar.partir': {
		t: 'Se quita {nodo} y quedan dos árboles sueltos, con raíces {izq} y {der}. En orden, todo lo del primero va antes que lo del segundo.',
		porque: 'Uno estaba a la izquierda de {nodo} y el otro a su derecha.'
	},
	'unir.directo': {
		t: 'Para unirlos hace falta un hueco a la derecha de la raíz del primero. {mayor} ya lo tiene: es el último de su árbol.',
		porque: 'El segundo árbol va detrás de todo el primero, así que solo puede colgarse a la derecha del último.'
	},
	'unir.buscar': {
		t: 'Para unirlos, arriba tiene que quedar el último del primer árbol, porque a su derecha no hay nadie. Lo buscamos desde {raiz}, siempre por la derecha.',
		pregunta: ARRIBA,
		porque: 'El segundo árbol va detrás de todo el primero. Colgado a la derecha de su último nodo, el orden se mantiene.'
	},
	'unir.baja': { t: 'Seguimos por la derecha: {nodo}.' },
	'unir.mayor': { t: '{nodo} no tiene a nadie a la derecha: es el último de su árbol. Ahora sube hasta su raíz con los mismos giros.' },
	'unir.hueco': { t: '{mayor} ya es la raíz de su árbol. Como es el último, a su derecha queda un hueco.' },
	'unir.cuelga': {
		t: '{suelto} se cuelga a la derecha de {mayor}, con todo lo que lleva debajo. Vuelve a haber un solo árbol.',
		porque: 'Ha bastado un enlace: no hace falta mover los nodos del segundo árbol de uno en uno.'
	}
};
