import { textosArbol } from '../../_comun/arbol.js';

const SUBIR = {
	t: '{hijo} y su padre, {padre}, tienen el mismo rango. ¿Cómo se arregla?',
	opciones: ['{padre} sube un rango', 'Con un giro', 'Con dos giros']
};
const BAJAR = {
	t: 'Entre {padre} y {hijo} hay diferencia 3. ¿Cómo se arregla?',
	opciones: ['{padre} baja un rango', '{padre} y {hermano} bajan un rango cada uno', 'Con un giro', 'Con dos giros']
};
const conDatos = (pregunta, cambios) => JSON.parse(Object.entries(cambios).reduce((texto, [de, a]) => texto.replaceAll(`{${de}}`, `{${a}}`), JSON.stringify(pregunta)));

const FIN_RAIZ = '{nodo} es la raíz: no hay nadie más arriba y se termina.';

/** El mismo cambio de rango, con lo que pasa después entre el nodo y su padre. */
const conFinales = (clave, texto, { para, sigue }) => ({
	[`${clave}.para`]: { ...texto, t: `${texto.t} ${para}` },
	[`${clave}.sigue`]: { ...texto, t: `${texto.t} ${sigue}` },
	[`${clave}.raiz`]: { ...texto, t: `${texto.t} ${FIN_RAIZ}` }
});
const AL_SUBIR = {
	para: 'Con su padre, {arriba}, queda a diferencia 1: se termina.',
	sigue: 'Pero ahora empata con su padre, {arriba}: el problema pasa un nivel más arriba.'
};
const AL_BAJAR = {
	para: 'Con su padre, {arriba}, queda a diferencia 2: se termina.',
	sigue: 'Pero ahora está a diferencia 3 de su padre, {arriba}: el problema pasa un nivel más arriba.'
};

const PORQUE_GIRO = 'Girar cambia quién cuelga de quién, pero leídos de izquierda a derecha los valores siguen en el mismo orden. Los rangos aún son los de antes: por eso alguna diferencia no vale todavía.';
const PORQUE_MEDIO = 'Todo lo que hay en la rama de {medio} va, en orden, entre {sube} y {baja}. Por eso cabe justo en el hueco que le queda a {baja}. Los rangos aún son los de antes: por eso alguna diferencia no vale todavía.';
const giro = (clave, caso, frase, despues = '') => ({
	[clave]: { t: `${frase}.${despues}`, caso, porque: PORQUE_GIRO },
	[`${clave}.medio`]: { t: `${frase}. {medio} cambia de padre: ahora cuelga de {baja}.${despues}`, caso, porque: PORQUE_MEDIO }
});

const FALTAN = ' Falta ajustar los rangos.';

const PORQUE_CODO = 'Con un solo giro, {nieto} cambiaría de padre pero no subiría, y la diferencia prohibida aparecería en el otro lado.';
const PORQUE_FIN = '{arriba} tiene ahora el rango que tenía {baja} en ese mismo sitio. Para los de más arriba no ha cambiado nada.';
const PORQUE_FIN_TRES = '{arriba} tiene ahora el rango que tenía {padre} en ese mismo sitio. Para los de más arriba no ha cambiado nada.';

const PORQUE_UNICO = 'Un hijo único nunca tiene hijos: el hueco del otro lado, con rango 0, no deja que su padre pase de rango 2.';
const HUECO = 'En su sitio queda un hueco, que cuenta como rango 0.';

export default {
	...textosArbol,

	'insertar.raiz': {
		t: 'El árbol estaba vacío: {valor} es la raíz. Como no tiene hijos, su rango es 1.',
		porque: 'El rango es el número pequeño junto al nodo. Dice, más o menos, cuántos niveles hay desde él hasta abajo. Donde no hay hijo se cuenta rango 0.'
	},
	'insertar.cabe': {
		t: '{valor} se cuelga de {padre} con rango 1. Entre los dos hay diferencia 1: está permitida y no hay que tocar nada.',
		porque: 'La diferencia es el rango del padre menos el del hijo, y está escrita en el enlace. Solo valen 1 y 2.'
	},
	'insertar.choca': {
		t: '{valor} se cuelga de {padre} con rango 1, el mismo que tiene {padre}. Diferencia 0: hay que arreglarlo.',
		porque: 'La diferencia es el rango del padre menos el del hijo, y está escrita en el enlace. Solo valen 1 y 2: un padre siempre está por encima.'
	},

	...conFinales('sube.uno', {
		t: 'Al otro lado de {nodo} la diferencia era 1: hay margen y {nodo} sube a rango {rango}.',
		caso: 'Subir un rango', pregunta: conDatos(SUBIR, { padre: 'nodo' }),
		porque: 'Al subir {nodo}, sus dos diferencias aumentan en 1: la que era 0 pasa a 1 y la que era 1 pasa a 2. Las dos valen.'
	}, AL_SUBIR),

	'sube.caso.recto': {
		t: '{padre} no puede subir: al otro lado pasaría de diferencia 2 a 3. Toca girar. {hijo} es hijo {lado} y {nieto}, su hijo a diferencia 1, también: basta un giro.',
		caso: 'Un giro', pregunta: SUBIR,
		porque: 'La rama que ha crecido baja recta por {hijo} y {nieto}. Al subir {hijo}, toda ella sube con él.'
	},
	'sube.caso.codo': {
		t: '{padre} no puede subir: al otro lado pasaría de diferencia 2 a 3. Toca girar. {hijo} es hijo {lado}, pero {nieto}, su hijo a diferencia 1, es {ladoNieto}: harán falta dos giros.',
		caso: 'Dos giros', pregunta: SUBIR, porque: PORQUE_CODO
	},
	'sube.rangos.recto': { t: '{baja} baja a rango {rango}. Todas las diferencias vuelven a ser 1 o 2 y se termina.', caso: 'Un giro', porque: PORQUE_FIN },
	'sube.rangos.codo': {
		t: '{arriba} sube a rango {rangoArriba}; {padre} y {hijo} bajan a rango {rangoPadre}. Todas las diferencias vuelven a ser 1 o 2 y se termina.',
		caso: 'Dos giros', porque: PORQUE_FIN_TRES
	},

	...giro('giro.unico', 'Un giro', 'Un giro hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}', FALTAN),
	...giro('giro.primero', 'Dos giros', 'Primer giro, hacia la {lado}: {sube} sube sobre {baja} y la rama queda recta'),
	...giro('giro.segundo', 'Dos giros', 'Segundo giro, hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}', FALTAN),

	'eliminar.elegido': { t: 'Encontrado: {nodo}. Como no tiene dos hijos, se puede quitar directamente.' },
	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el mayor de los menores.', caso: 'Dos hijos',
		porque: 'El mayor de los menores, su predecesor, puede ocupar ese sitio sin desordenar el árbol. Y nunca tiene dos hijos, así que quitarlo de abajo es fácil.'
	},
	'eliminar.menores': { t: 'Los menores están a su izquierda: un paso hacia ese lado, hasta {nodo}…', caso: 'Dos hijos' },
	'eliminar.predecesor': { t: '…y a la derecha mientras se pueda: {nodo}.', caso: 'Dos hijos' },
	'eliminar.copia': {
		t: '{valor} se copia en el sitio de {viejo}, que conserva su rango. Ahora sobra el {valor} de abajo, y ese es el nodo que se quita.', caso: 'Dos hijos',
		porque: 'El rango es del sitio, no del valor: ahí arriba el árbol sigue teniendo la misma forma.'
	},
	'eliminar.hoja': { t: `{nodo} no tenía hijos y se quita sin más. ${HUECO}` },
	'eliminar.hoja.abajo': { t: `El {nodo} de abajo no tenía hijos y se quita sin más. ${HUECO}`, caso: 'Dos hijos' },
	'eliminar.unHijo': { t: '{hijo}, su único hijo, ocupa el sitio de {nodo}. Conserva su rango, que es 1.', porque: PORQUE_UNICO },
	'eliminar.unHijo.abajo': { t: '{hijo}, su único hijo, ocupa el sitio del {nodo} de abajo. Conserva su rango, que es 1.', caso: 'Dos hijos', porque: PORQUE_UNICO },
	'eliminar.raizUnHijo': { t: '{hijo}, su único hijo, ocupa el sitio de {nodo} y es la nueva raíz. No hay nadie por encima que revisar.' },
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },

	'quitado.cabe': {
		t: 'Entre {padre} y {hijo} la diferencia pasa de 1 a 2. Está permitida: no hay que tocar nada.',
		porque: 'Ese margen es la gracia del árbol WAVL: muchos borrados terminan aquí, sin cambiar rangos ni girar.'
	},
	'quitado.tres': {
		t: 'Entre {padre} y {hijo} la diferencia pasa de 2 a 3. El máximo es 2: hay que arreglarlo.',
		porque: 'Una diferencia 3 significa que esa rama se ha quedado demasiado baja para el rango de {padre}.'
	},

	...conFinales('baja.hoja', {
		t: '{nodo} se ha quedado sin hijos y con rango 2. Un nodo sin hijos siempre lleva rango 1, así que baja.',
		caso: 'Bajar un rango',
		porque: 'Si se permitiera, habría rangos altos sin nodos debajo que los justificasen, y el árbol podría estirarse más de la cuenta.'
	}, AL_BAJAR),
	...conFinales('baja.uno', {
		t: '{hermano} estaba a diferencia 2: hay margen y {nodo} baja a rango {rango}.',
		caso: 'Bajar un rango', pregunta: conDatos(BAJAR, { padre: 'nodo' }),
		porque: 'Al bajar {nodo}, sus dos diferencias se reducen en 1: la que era 3 pasa a 2 y la que era 2 pasa a 1. Las dos valen.'
	}, AL_BAJAR),
	...conFinales('baja.dos', {
		t: '{hermano} estaba a diferencia 1, pero sus dos hijos estaban a 2 y también puede bajar. {nodo} baja a rango {rango} y {hermano}, a {rangoHermano}.',
		caso: 'Bajar los dos', pregunta: conDatos(BAJAR, { padre: 'nodo' }),
		porque: 'Si solo bajara {nodo}, empataría con {hermano}. Bajando los dos, los hijos de {hermano} pasan de diferencia 2 a 1.'
	}, AL_BAJAR),

	'baja.caso.recto': {
		t: '{hijo} no puede bajar: su hijo {nieto} está a diferencia 1. Toca girar. {hijo} es hijo {lado} y {nieto}, también: basta un giro.',
		caso: 'Un giro', pregunta: conDatos(BAJAR, { hijo: 'falta', hermano: 'hijo' }),
		porque: 'Si {padre} bajara solo, empataría con {hijo}; si bajaran los dos, {hijo} empataría con {nieto}. Girando, el lado alto cede un nodo al lado bajo.'
	},
	'baja.caso.codo': {
		t: '{hijo} no puede bajar: su hijo {nieto} está a diferencia 1. Toca girar. {hijo} es hijo {lado}, pero {nieto} es hijo {ladoNieto}: harán falta dos giros.',
		caso: 'Dos giros', pregunta: conDatos(BAJAR, { hijo: 'falta', hermano: 'hijo' }), porque: PORQUE_CODO
	},
	'baja.rangos.recto': {
		t: '{arriba} sube a rango {rangoArriba} y {baja} baja a {rango}. Todas las diferencias vuelven a ser 1 o 2 y se termina.',
		caso: 'Un giro', porque: PORQUE_FIN
	},
	'baja.rangos.hoja': {
		t: '{arriba} sube a rango {rangoArriba}. {baja} se ha quedado sin hijos y baja hasta 1. {arriba} tiene ahora diferencia 2 a los dos lados: se permite y se termina.',
		caso: 'Un giro',
		porque: 'En un árbol recién hecho a base de insertar, todo nodo tiene al menos una diferencia 1. Tener 2 a los dos lados solo ocurre tras eliminar, y deja margen para borrados futuros.'
	},
	'baja.rangos.codo': {
		t: '{arriba} sube a rango {rangoArriba}; {padre} y {hijo} bajan a rango {rangoPadre}. Todas las diferencias vuelven a ser 1 o 2 y se termina.',
		caso: 'Dos giros', porque: PORQUE_FIN_TRES
	}
};
