import { textosArbol } from '../../_comun/arbol.js';

const AL_SUBIR = {
	t: '{nodo} tiene prioridad {prioridad} y su padre, {padre}, {suya}. ¿Qué toca?',
	opciones: ['{nodo} sube por encima de {padre}', '{nodo} se queda debajo de {padre}']
};
const AL_LLEGAR = {
	t: '{nuevo} tiene prioridad {prioridad} y llega a {nodo}, que tiene {suya}. ¿Qué toca?',
	opciones: ['{nodo} se queda arriba y {nuevo} sigue bajando', '{nuevo} le quita el sitio a {nodo}']
};
const AL_HUNDIR = { t: '{nodo} tiene que bajar un nivel. ¿Cuál de sus dos hijos sube a su sitio?', opciones: ['{izq}', '{der}'] };
const AL_REPARTIR = {
	t: 'El corte está en {corte} y toca {nodo}. ¿A qué lado va y qué queda por repartir?',
	opciones: ['Al izquierdo, y sigue suelta su rama derecha', 'Al derecho, y sigue suelta su rama izquierda']
};
const AL_UNIR = { t: '{izq} y {der} compiten por el hueco. ¿Quién lo ocupa?', opciones: ['{izq}', '{der}'] };

const PORQUE_SORTEO = 'La prioridad no dice nada del valor: solo decide quién va más arriba. Al salir por sorteo, el árbol queda como si los valores hubieran llegado barajados, y así casi nunca se alarga.';
const PORQUE_GIRO = 'Un giro cambia quién está encima de quién, pero nadie se mueve de su columna: de izquierda a derecha, los valores siguen en el mismo orden.';
const PORQUE_MEDIO = 'Todo lo que hay en la rama de {medio} va, en orden, entre los dos que giran. Por eso cabe justo en el lado que le queda libre a {baja}.';

/** Un giro se cuenta de dos maneras: con o sin una rama que cambie de padre. */
const giro = (clave, t, resto = {}) => ({
	[clave]: { t: `${t}.`, porque: PORQUE_GIRO, ...resto },
	[`${clave}.medio`]: { t: `${t}. {medio} cambia de padre: ahora cuelga de {baja}.`, porque: PORQUE_MEDIO, ...resto }
});

const LADO = {
	izq: { va: 'no pasa de {corte}: va al lado izquierdo', fuera: 'izquierda', dentro: 'derecha', porque: 'Todo lo que cuelga a la izquierda de {nodo} no es mayor que él, así que tampoco pasa del corte. {queda|En su rama derecha puede haber de todo: hay que seguir mirando|A su derecha no hay nadie, así que no queda nada que mirar}.' },
	der: { va: 'es mayor que {corte}: va al lado derecho', fuera: 'derecha', dentro: 'izquierda', porque: 'Todo lo que cuelga a la derecha de {nodo} es igual o mayor que él, así que también pasa del corte. {queda|En su rama izquierda puede haber de todo: hay que seguir mirando|A su izquierda no hay nadie, así que no queda nada que mirar}.' }
};
const reparto = (lado, donde) => {
	const { va, fuera, dentro, porque } = LADO[lado];
	return {
		t: `{nodo} ${va}{fuera| con toda su rama ${fuera}|}, ${donde}. {queda|Queda suelta su rama ${dentro}|No tiene rama ${dentro}: no queda nada por repartir}.`,
		porque, pregunta: AL_REPARTIR
	};
};

const competir = (gana, dentro) => ({
	t: `Prioridad de {izq}: {suyaIzq}. Prioridad de {der}: {suyaDer}. {${gana}} gana y ocupa el hueco; el nuevo hueco se abre a su ${dentro}.`,
	pregunta: AL_UNIR,
	porque: `{${gana}} tiene la prioridad más alta de las dos ramas, así que nadie puede ir por encima. Su otra rama no se toca. {queda|Lo que tenía a la ${dentro} vuelve a competir|A la ${dentro} no tenía a nadie: ahí cabrá entera la otra rama}.`
});

export default {
	...textosArbol,

	// ---- El sorteo ----------------------------------------------------------------
	'sorteo': { t: 'Llega {nuevo}. Se sortea su prioridad, un número del 1 al 99, y sale {prioridad}. Es el número que lleva debajo.', porque: PORQUE_SORTEO },
	'elegida': {
		t: 'Llega {nuevo} con la prioridad que has elegido, {prioridad}. Es el número que lleva debajo.',
		porque: 'Elegirla sirve para hacer pruebas. En un treap de verdad siempre se sortea: si alguien pudiera elegirlas, podría estropear el árbol.'
	},
	'elegida.repetida': {
		t: '{nodo} ya tiene la prioridad {prioridad}. Elige otra: aquí no se repiten.',
		porque: 'Con dos prioridades iguales habría que desempatar. En la práctica se sortean números tan grandes que casi nunca coinciden.'
	},
	'insertar.raiz': { t: 'El árbol estaba vacío: {nuevo} es la raíz, sea cual sea su prioridad.' },

	// ---- Con giros ----------------------------------------------------------------
	'insertar.hoja': {
		t: '{nuevo} se cuelga a la {lado} de {padre}, como en cualquier árbol de búsqueda. Falta comprobar las prioridades: ningún hijo puede superar a su padre.',
		porque: 'El treap cumple dos reglas a la vez. Los valores van en orden de izquierda a derecha; las prioridades, de mayor a menor hacia abajo.'
	},
	...giro('subir.giro', '{prioridad} supera a {suya}, la prioridad de {padre}: {nodo} sube a su sitio con un giro hacia la {lado}', { pregunta: AL_SUBIR }),
	'subir.para': {
		t: 'La prioridad de {nodo}, {prioridad}, no supera la de su padre, {padre}, que es {suya}. {nodo} se queda aquí.', pregunta: AL_SUBIR,
		porque: 'Nadie por encima de {padre} tiene menos prioridad que él: no hace falta seguir mirando.'
	},
	'subir.raiz': { t: '{nodo} ha llegado a la raíz: tiene la prioridad más alta de todo el árbol.' },

	'eliminar.elegido': { t: 'Encontrado: {nodo}. Es el que hay que quitar.' },
	'eliminar.cero': {
		t: 'Encontrado: {nodo}. Tiene hijos, así que no se puede quitar todavía. Su prioridad pasa a 0, la más baja, y le toca bajar.',
		porque: 'Es insertar al revés: el nodo baja girando hasta quedarse sin hijos. Entonces se quita sin dejar a nadie suelto.'
	},
	...giro('hundir.dos', 'Prioridades de sus hijos: {suyaIzq} la de {izq} y {suyaDer} la de {der}. Gana {sube}, que sube con un giro hacia la {lado}', { pregunta: AL_HUNDIR }),
	...giro('hundir.uno', 'A {nodo} solo le queda un hijo, {sube}, que sube con un giro hacia la {lado}'),
	'eliminar.hoja': { t: '{nodo} no tenía hijos: se quita y nadie más se mueve.' },
	'eliminar.abajo': { t: '{nodo} ha llegado abajo y ya no tiene hijos: se quita. Las prioridades vuelven a ir de mayor a menor.' },
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },

	// ---- Partiendo y uniendo --------------------------------------------------------
	'llegar.izq': { t: '{nodo} tiene prioridad {suya}, más que {prioridad}: se queda por encima. {nuevo} es menor que {nodo}, así que sigue por la izquierda.', pregunta: AL_LLEGAR },
	'llegar.der': { t: '{nodo} tiene prioridad {suya}, más que {prioridad}: se queda por encima. {nuevo} no es menor que {nodo}, así que sigue por la derecha.', pregunta: AL_LLEGAR },
	'insertar.libre': { t: 'A la {lado} de {padre} no hay nadie: {nuevo} se cuelga ahí y no hay nada que partir.' },
	'insertar.sitio': {
		t: '{prioridad} supera a {suya}, la prioridad de {nodo}: {nuevo} le quita el sitio. La rama de {nodo} queda suelta y hay que repartirla.', pregunta: AL_LLEGAR,
		porque: 'Todos los de esa rama tienen menos prioridad que {nuevo}, así que irán debajo de él. Falta saber quién va a cada lado.'
	},
	'insertar.listo': {
		t: 'Todo repartido: a la izquierda de {nuevo}, lo que no pasa de él; a su derecha, lo mayor. No ha hecho falta girar.',
		porque: 'El árbol que queda es el mismo que habría salido con giros. Con estos valores y estas prioridades no hay otro posible.'
	},

	'partir.empieza': {
		t: 'Hay que separar los valores que no pasan de {corte} de los mayores. Todo el árbol está por repartir, y empezamos por su raíz.',
		porque: 'No hace falta mirar todos los nodos. Basta con bajar por un camino: cada nodo se lleva consigo una rama entera.'
	},
	'repartir.izq.raiz': reparto('izq', 'y es la raíz de ese árbol'),
	'repartir.der.raiz': reparto('der', 'y es la raíz de ese árbol'),
	'repartir.izq.cuelga': reparto('izq', 'colgado de {padre}'),
	'repartir.der.cuelga': reparto('der', 'colgado de {padre}'),
	'partir.fin': {
		t: 'Quedan dos árboles. Hasta {corte}: {izq} {izq|nodo|nodos}. Por encima de {corte}: {der} {der|nodo|nodos}.',
		porque: 'Los dos siguen siendo treaps: nadie ha pasado a estar encima de alguien con más prioridad.'
	},
	'dos.arboles': { t: 'Ahora mismo hay dos árboles separados. Para seguir usando el treap, únelos.' },

	'unir.nada': { t: 'Solo hay un árbol: no hay nada que unir. Primero hay que partirlo.' },
	'unir.empieza': {
		t: 'Falta saber quién será la raíz. Compiten las dos raíces de ahora, y el círculo vacío marca el sitio por el que compiten.',
		porque: 'Solo se pueden unir así dos árboles si todos los valores del izquierdo van antes que los del derecho. Al venir de un corte, se cumple.'
	},
	'unir.vacio': { t: 'Uno de los dos árboles está vacío: no hay nadie con quien competir por la raíz.' },
	'unir.izq': competir('izq', 'derecha'),
	'unir.der': competir('der', 'izquierda'),
	'unir.ultima': {
		t: 'Ya solo queda la rama de {nodo}: ocupa el hueco entera, sin comparar nada más.',
		porque: 'Dentro de esa rama todo estaba ya en orden, y nadie de ella tiene más prioridad que los de arriba.'
	},
	'unir.fin': {
		t: 'Vuelve a haber un solo árbol, con {n} {n|nodo|nodos}, y tiene la misma forma que antes de partirlo.',
		porque: 'Con los mismos valores y las mismas prioridades, solo hay una forma que cumpla las dos reglas.'
	},

	'eliminar.unHijo': { t: '{nodo} se quita. Solo tenía un hijo, {hijo}, que ocupa su sitio con todo lo que cuelga de él.' },
	'eliminar.hueco': {
		t: '{nodo} se quita y deja un hueco. Sus dos ramas, la de {izq} y la de {der}, tienen que unirse en una sola para ocuparlo.',
		porque: 'Lo que había a la izquierda de {nodo} va, en orden, antes que lo que había a su derecha. Por eso se pueden unir sin desordenar nada.'
	}
};
