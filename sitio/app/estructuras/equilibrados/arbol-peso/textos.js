import { textosArbol } from '../../_comun/arbol.js';

const PESO = 'El peso de una rama es su número de nodos más uno. Ese uno hace que una rama vacía pese 1 y no 0, así que siempre se puede comparar. También es el número de huecos donde cabría un valor nuevo.';

const BALANZA = {
	t: 'Bajo {nodo}, las ramas pesan {izq} a la izquierda y {der} a la derecha. Se permite hasta el triple. ¿Está equilibrado?',
	opciones: ['Sí', 'No: pesa demasiado la izquierda', 'No: pesa demasiado la derecha']
};
const CASO = {
	t: 'Bajo {hijo}, la rama de fuera pesa {fuera} y la de dentro, {dentro}. ¿Cuántos giros hacen falta?',
	opciones: ['Uno: sube {hijo}', 'Dos: antes hay que partir la rama de dentro']
};
const RELEVO = {
	t: '{nodo} tiene dos hijos y necesita un relevo. Nodos a su izquierda: {izq}. A su derecha: {der}. ¿De qué lado conviene sacarlo?',
	opciones: ['De la izquierda', 'De la derecha']
};
const PUESTO = {
	t: 'Buscamos el puesto {puesto} de la rama de {nodo}. Nodos a su izquierda: {izq}. ¿Dónde está?',
	opciones: ['A su izquierda', 'Es {nodo}', 'A su derecha']
};

const PESOS = 'Tamaño de {nodo}: {tam}. Sus ramas pesan {izq} y {der}';

const rompe = lado => ({
	t: `${PESOS}: la ${lado} pasa del triple de la otra. Hay que arreglarlo aquí.`,
	caso: 'Desequilibrado', pregunta: BALANZA, porque: PESO
});

const PORQUE_GIRO = 'Girar cambia quién cuelga de quién, pero leídos de izquierda a derecha los valores siguen en el mismo orden. El signo «?» marca los tamaños que hay que volver a contar.';
const PORQUE_MEDIO = 'Todo lo que hay en la rama de {medio} va, en orden, entre {sube} y {baja}. Por eso cabe justo en el hueco que le queda a {baja}. El signo «?» marca los tamaños que hay que volver a contar.';
const giro = frase => ({ t: `${frase}.`, porque: PORQUE_GIRO });
const giroConMedio = frase => ({ t: `${frase}. {medio} cambia de padre: ahora cuelga de {baja}.`, porque: PORQUE_MEDIO });

const UNICO = 'Un giro hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}';
const PRIMERO = 'Primer giro, hacia la {lado}: {sube} sube sobre {baja}';
const SEGUNDO = 'Segundo giro, hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}';

const VOLVER = 'Volvemos hacia la raíz: todos los de encima tienen ahora un nodo menos.';
const NO_PARAR = 'No se puede parar antes de la raíz: todos los nodos del camino han cambiado de tamaño, y cualquiera puede haberse desequilibrado.';
const PORQUE_RELEVO = 'Tanto el mayor de los menores como el menor de los mayores pueden ocupar ese sitio sin desordenar el árbol. Quitarlo del lado que más tiene ayuda a igualar los dos.';

const puesto = (final, extra) => ({ t: `Nodos a la izquierda de {nodo}: {izq}. Él ocupa el puesto {suyo} de su rama${final}`, pregunta: PUESTO, ...extra });

export default {
	...textosArbol,

	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz. Su tamaño es 1, porque en su rama solo está él.' },
	'insertar.hoja': {
		t: '{valor} se cuelga de {padre}. Todos los de encima tienen un nodo más: volvemos hacia la raíz contando y mirando si están equilibrados.',
		porque: 'El número junto a cada nodo es su tamaño: cuántos nodos hay en su rama, contándolo a él. Los que no están en el camino tienen los mismos que antes.'
	},

	'revisar.sigue': { t: `${PESOS}: ninguna pasa del triple de la otra. Seguimos subiendo.`, pregunta: BALANZA, porque: `${PESO} ${NO_PARAR}` },
	'revisar.raiz': { t: `${PESOS}: ninguna pasa del triple de la otra. Es la raíz, así que hemos terminado.`, pregunta: BALANZA, porque: PESO },
	'revisar.rompe.izq': rompe('izquierda'),
	'revisar.rompe.der': rompe('derecha'),

	'caso.uno': {
		t: 'Bajo {hijo}, la rama de dentro, que cae entre {nodo} y él, pesa {dentro}. La de fuera, {fuera}. No llega al doble: basta con un giro.',
		caso: 'Un giro', pregunta: CASO,
		porque: 'Al girar, la rama de dentro pasa entera al otro lado. Como no pesa mucho, allí no estropea nada.'
	},
	'caso.dos': {
		t: 'Bajo {hijo}, la rama de dentro, que cae entre {nodo} y él, pesa {dentro}. La de fuera, {fuera}. Es el doble o más: hay que partirla por {nieto}, y son dos giros.',
		caso: 'Dos giros', pregunta: CASO,
		porque: 'Con un solo giro, la rama de dentro pasaría entera al otro lado y, con lo que pesa, casi siempre quedaría algo desequilibrado. Con dos, {nieto} sube hasta el sitio de {nodo} y su rama se reparte entre los dos lados.'
	},

	'giro.unico': giro(UNICO),
	'giro.unico.medio': giroConMedio(UNICO),
	'giro.primero': giro(PRIMERO),
	'giro.primero.medio': giroConMedio(PRIMERO),
	'giro.segundo': giro(SEGUNDO),
	'giro.segundo.medio': giroConMedio(SEGUNDO),

	'arreglado.sigue': {
		t: 'Se vuelven a contar los que han girado, de abajo arriba. Ahora {nodo} tiene tamaño {tam} y sus ramas pesan {izq} y {der}: equilibrado. Seguimos por {padre}.',
		porque: 'Girar no añade ni quita nodos, pero el que entró o salió sigue contando para los de encima. Por eso aquí un arreglo no permite parar, como sí pasa en un AVL al insertar.'
	},
	'arreglado.raiz': {
		t: 'Se vuelven a contar los que han girado, de abajo arriba. {nodo} es la nueva raíz, con tamaño {tam}, y sus ramas pesan {izq} y {der}: equilibrado.',
		porque: 'El triple y el doble no están puestos al azar. Está demostrado que son los únicos números enteros con los que este arreglo funciona siempre, tanto al insertar como al eliminar.'
	},

	'eliminar.elegido': { t: 'Encontrado: {nodo}. Como no tiene dos hijos, se puede quitar directamente.' },
	'eliminar.dosHijos.izq': {
		t: 'Encontrado: {nodo}, con dos hijos. Nodos a su izquierda: {izq}. A su derecha: {der}. El relevo sale de la izquierda, que tiene más.',
		caso: 'Dos hijos', pregunta: RELEVO, porque: PORQUE_RELEVO
	},
	'eliminar.dosHijos.der': {
		t: 'Encontrado: {nodo}, con dos hijos. Nodos a su izquierda: {izq}. A su derecha: {der}. El relevo sale de la derecha, que tiene más.',
		caso: 'Dos hijos', pregunta: RELEVO, porque: PORQUE_RELEVO
	},
	'eliminar.dosHijos.empate': {
		t: 'Encontrado: {nodo}, con dos hijos. Nodos a su izquierda: {izq}. A su derecha, los mismos. Da igual de qué lado salga el relevo: tomamos la derecha.',
		caso: 'Dos hijos', porque: PORQUE_RELEVO
	},
	'eliminar.copia.izq': {
		t: 'El relevo es {valor}, el mayor de los menores. Se copia en el sitio de {viejo}, y ahora sobra el {valor} de abajo.', caso: 'Dos hijos',
		porque: 'Para llegar a él se da un paso a la izquierda y después siempre a la derecha, mientras se pueda. Nunca tiene dos hijos, así que quitarlo es fácil.'
	},
	'eliminar.copia.der': {
		t: 'El relevo es {valor}, el menor de los mayores. Se copia en el sitio de {viejo}, y ahora sobra el {valor} de abajo.', caso: 'Dos hijos',
		porque: 'Para llegar a él se da un paso a la derecha y después siempre a la izquierda, mientras se pueda. Nunca tiene dos hijos, así que quitarlo es fácil.'
	},
	'eliminar.hoja': { t: `Se quita {quien}, que no tenía hijos. ${VOLVER}` },
	'eliminar.unHijo': { t: `Se quita {quien}, y su único hijo, {hijo}, ocupa el sitio. ${VOLVER}` },
	'eliminar.raizUnHijo': { t: 'Se quita {quien}, y su único hijo, {hijo}, es la nueva raíz. No hay nadie por encima que revisar.' },
	'eliminar.vacio': { t: '{quien} era el único nodo: el árbol queda vacío.' },

	'puesto.izq': puesto(' y buscamos el {puesto}: está a su izquierda.', { porque: 'No se compara ningún valor. Los nodos de la izquierda van todos antes que él, así que basta con saber cuántos son.' }),
	'puesto.der': puesto(' y buscamos el {puesto}: está a su derecha. Descontando los que dejamos atrás, allí será el puesto {quedan}.', {
		porque: 'Quedan atrás {nodo} y todos los de su izquierda. En la rama derecha se empieza a contar otra vez desde el 1.'
	}),
	'puesto.es': puesto(', justo el que buscamos. En todo el árbol, es el puesto {pedido}.', {
		porque: 'Ha bastado con bajar por un camino. Sin los tamaños habría que recorrer el árbol en orden, contando uno a uno.'
	}),
	'puesto.fuera': { t: 'Nodos en el árbol: {nodos}. Nadie ocupa el puesto {puesto}.' }
};
