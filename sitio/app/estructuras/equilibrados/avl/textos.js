import { textosArbol } from '../../_comun/arbol.js';

const NIVELES = 'Niveles bajo {nodo}: {izq} a la izquierda y {der} a la derecha.';
const FACTOR = 'El factor de equilibrio son los niveles de la derecha menos los de la izquierda. Con signo menos, el nodo se inclina a la izquierda; con signo más, a la derecha.';

const comoQueda = cambio => ({
	t: `La rama {lado} de {nodo} ha ${cambio} un nivel, y su factor era {antes}. ¿Cómo queda?`,
	opciones: ['Equilibrado: factor 0', 'Un poco inclinado: factor +1 o −1', 'Fuera de la regla: factor +2 o −2']
});
const CRECE = comoQueda('ganado');
const MENGUA = comoQueda('perdido');

const CASO = {
	t: 'Hay que arreglar {nodo}. Bajando desde él, ¿por dónde va la rama larga?',
	opciones: ['Izquierda y otra vez izquierda: un giro', 'Derecha y otra vez derecha: un giro', 'Izquierda y luego derecha: dos giros', 'Derecha y luego izquierda: dos giros']
};
const EMPATE = {
	t: 'La rama larga de {nodo} empieza en {hijo}, y las dos ramas de {hijo} miden lo mismo. ¿Cuántos giros hacen falta?',
	opciones: ['Uno: sube {hijo}', 'Dos: antes hay que enderezar {hijo}']
};
const SEGUIR = {
	t: '{nodo} ha quedado arriba y aquí ya se cumple la regla. ¿Hay que seguir subiendo?',
	opciones: ['Sí: esta rama mide un nivel menos', 'No: esta rama mide lo mismo que antes']
};

/** La rama larga baja recta: hijo y nieto están del mismo lado. */
const enLinea = (caso, lado) => ({
	t: `{nodo} se inclina a la ${lado}, y su hijo {hijo}, también. La rama larga baja recta: basta con un giro.`,
	caso, pregunta: CASO,
	porque: 'Al girar, {hijo} sube un nivel y se lleva hacia arriba toda la rama larga. {nodo} baja por el otro lado, que era el que andaba corto.'
});

/** Solo al eliminar: las dos ramas del hijo miden lo mismo. */
const conEmpate = (caso, lado) => ({
	t: `{nodo} se inclina a la ${lado}, y su hijo {hijo} tiene factor 0. Se trata como si la rama bajase recta: un solo giro.`,
	caso, pregunta: EMPATE,
	porque: 'Con dos giros, {hijo} conservaría entera su rama de fuera y solo un trozo de la de dentro: podría ser él quien se saliera del límite. Con uno, todos quedan dentro.'
});

/** La rama larga hace un codo: hijo y nieto están en lados distintos. */
const conCodo = (caso, lado, otro) => ({
	t: `{nodo} se inclina a la ${lado}, pero su hijo {hijo}, a la ${otro}. La rama larga tuerce hacia {nieto} y hace un codo: harán falta dos giros.`,
	caso, pregunta: CASO,
	porque: 'Un solo giro cambiaría de padre a {nieto}, pero lo dejaría igual de abajo: el desequilibrio pasaría al otro lado.'
});

const PORQUE_GIRO = 'Girar cambia quién cuelga de quién, pero leídos de izquierda a derecha los valores siguen en el mismo orden. El signo «?» marca los factores que hay que volver a calcular.';
const PORQUE_MEDIO = 'Todo lo que hay en la rama de {medio} va, en orden, entre {sube} y {baja}. Por eso cabe justo en el hueco que le queda a {baja}.';
const giro = frase => ({ t: `${frase}.`, porque: PORQUE_GIRO });
const giroConMedio = frase => ({ t: `${frase}. {medio} cambia de padre: ahora cuelga de {baja}.`, porque: PORQUE_MEDIO });

const UNICO = 'Un giro hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}';
const PRIMERO = 'Primer giro, hacia la {lado}: {sube} sube sobre {baja}, y la rama larga queda recta';
const SEGUNDO = 'Segundo giro, hacia la {lado}: {sube} ocupa el sitio de {baja}, y {baja} baja a su {lado}';

const VOLVER = 'Ahora volvemos hacia la raíz recalculando el factor de cada nodo.';
const SIN_HIJOS = `no tenía hijos y se quita sin más. ${VOLVER}`;
const PORQUE_ENCIMA = 'Solo pueden haber cambiado los nodos que quedan por encima del que se ha quitado.';
const PORQUE_UNICO = 'En un AVL, un hijo único nunca tiene hijos: si los tuviera, su padre ya se inclinaría dos niveles hacia ese lado.';

export default {
	...textosArbol,

	'insertar.raiz': {
		t: 'El árbol estaba vacío: {valor} es la raíz. Sin hijos, no se inclina hacia ningún lado y su factor es 0.',
		porque: FACTOR
	},
	'insertar.hoja': {
		t: '{valor} se cuelga de {padre}. Ahora volvemos hacia la raíz recalculando el factor de cada nodo: niveles a la derecha menos niveles a la izquierda.',
		porque: 'Solo pueden haber cambiado los nodos por los que hemos bajado. Los demás tienen debajo exactamente lo mismo que antes.'
	},

	'crece.para': {
		t: `${NIVELES} Factor 0: ha crecido la rama corta. Su altura no cambia, así que se termina.`,
		pregunta: CRECE,
		porque: 'La altura de {nodo} la marcaba la otra rama. Como esa no ha cambiado, los nodos de más arriba no notan nada.'
	},
	'crece.sigue': {
		t: `${NIVELES} Su factor pasa a {factor}. Se permite, pero su altura ha aumentado y hay que seguir subiendo.`,
		pregunta: CRECE,
		porque: 'Sus dos ramas empataban, y la que ha crecido le saca ahora un nivel a la otra. Con signo menos, el nodo se inclina a la izquierda; con signo más, a la derecha.'
	},
	'crece.raiz': {
		t: `${NIVELES} Su factor pasa a {factor}, que se permite. {nodo} es la raíz: no queda nadie por revisar.`,
		pregunta: CRECE,
		porque: 'Sus dos ramas empataban y una ha crecido: el árbol entero gana un nivel. Un AVL solo se hace más alto así, cuando el cambio llega a la raíz sin que haya que arreglar nada.'
	},
	'crece.rompe': {
		t: `${NIVELES} Su factor llega a {factor}, y el límite es 1 para cada lado: hay que arreglarlo aquí.`,
		pregunta: CRECE, porque: '{nodo} ya se inclinaba hacia la {lado}, y es justo esa rama la que ha crecido.'
	},
	'crece.arreglado.para': {
		t: 'Con {nodo} arriba, {donde} vuelve a medir {niveles} niveles, los mismos que antes de insertar. No hay nada más que revisar.',
		porque: 'Insertar alarga la rama un nivel y el arreglo se lo quita. Por eso al insertar nunca hace falta más de un arreglo, sea de un giro o de dos.'
	},

	'caso.II': enLinea('Izquierda-izquierda', 'izquierda'),
	'caso.DD': enLinea('Derecha-derecha', 'derecha'),
	'caso.II.empate': conEmpate('Izquierda-izquierda', 'izquierda'),
	'caso.DD.empate': conEmpate('Derecha-derecha', 'derecha'),
	'caso.ID': conCodo('Izquierda-derecha', 'izquierda', 'derecha'),
	'caso.DI': conCodo('Derecha-izquierda', 'derecha', 'izquierda'),

	'giro.unico': giro(UNICO),
	'giro.unico.medio': giroConMedio(UNICO),
	'giro.primero': giro(PRIMERO),
	'giro.primero.medio': giroConMedio(PRIMERO),
	'giro.segundo': giro(SEGUNDO),
	'giro.segundo.medio': giroConMedio(SEGUNDO),
	'factores.dos': {
		t: 'Se recalculan, de abajo arriba, los factores de los que han girado: el de {baja} es {factorBaja} y el de {sube} es {factorSube}.',
		porque: 'La altura del de arriba depende de la del de abajo. Las ramas que cuelgan de ellos se han movido enteras y no hay que tocarlas.'
	},
	'factores.tres': {
		t: 'Se recalculan, de abajo arriba, los factores de los que han girado: el de {izq} es {factorIzq}, el de {der} es {factorDer} y el de {arriba} es {factorArriba}.',
		porque: 'La altura del de arriba depende de la de los de abajo. Las ramas que cuelgan de ellos se han movido enteras y no hay que tocarlas.'
	},

	'eliminar.elegido': { t: 'Encontrado: {nodo}. Como no tiene dos hijos, se puede quitar directamente.' },
	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el mayor de los menores.', caso: 'Dos hijos',
		porque: 'El mayor de los menores, su predecesor, puede ocupar ese sitio sin desordenar el árbol. Y nunca tiene dos hijos, así que quitarlo de abajo es fácil.'
	},
	'eliminar.menores': { t: 'Los menores están a su izquierda: un paso hacia ese lado, hasta {nodo}…', caso: 'Dos hijos' },
	'eliminar.predecesor': { t: '…y a la derecha mientras se pueda: {nodo}.', caso: 'Dos hijos' },
	'eliminar.copia': { t: '{valor} se copia en el sitio de {viejo}. Ahora sobra el {valor} de abajo, y ese es el nodo que se quita.', caso: 'Dos hijos' },
	'eliminar.hoja': { t: `{nodo} ${SIN_HIJOS}`, porque: PORQUE_ENCIMA },
	'eliminar.hoja.abajo': { t: `El {nodo} de abajo ${SIN_HIJOS}`, caso: 'Dos hijos', porque: PORQUE_ENCIMA },
	'eliminar.unHijo': { t: `{hijo}, su único hijo, ocupa el sitio de {nodo}. ${VOLVER}`, porque: PORQUE_UNICO },
	'eliminar.unHijo.abajo': { t: `{hijo}, su único hijo, ocupa el sitio del {nodo} de abajo. ${VOLVER}`, caso: 'Dos hijos', porque: PORQUE_UNICO },
	'eliminar.raizUnHijo': { t: '{hijo}, su único hijo, ocupa el sitio de {nodo} y es la nueva raíz. No hay nadie por encima que revisar.' },
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },

	'mengua.para': {
		t: `${NIVELES} Su factor pasa a {factor}, que se permite. La otra rama mantiene la altura, así que se termina.`,
		pregunta: MENGUA, porque: 'Antes las dos ramas empataban. Aunque una se acorte, la otra sigue llegando igual de abajo, y los nodos de más arriba no notan nada.'
	},
	'mengua.sigue': {
		t: `${NIVELES} Factor 0, pero se ha acortado la rama larga: su altura baja un nivel y hay que seguir subiendo.`,
		pregunta: MENGUA, porque: 'Es al revés que al insertar: allí un factor 0 permitía parar. Aquí significa que la rama más larga ya no lo es.'
	},
	'mengua.raiz': {
		t: `${NIVELES} Factor 0. {nodo} es la raíz: el árbol entero ha perdido un nivel y se termina.`,
		pregunta: MENGUA, porque: 'Una rama le sacaba un nivel a la otra, y es la larga la que se ha acortado: ahora empatan.'
	},
	'mengua.rompe': {
		t: `${NIVELES} Su factor llega a {factor}, y el límite es 1 para cada lado: hay que arreglarlo aquí.`,
		pregunta: MENGUA, porque: '{nodo} ya se inclinaba hacia el otro lado, y es justo la rama corta la que se ha acortado.'
	},
	'mengua.arreglado.para': {
		t: 'Con {nodo} arriba, {donde} mide {niveles} niveles, los mismos que antes de eliminar. No hay nada más que revisar.',
		pregunta: SEGUIR, porque: '{nodo} tenía factor 0 antes de subir: una de sus dos ramas ha subido con él, pero la otra sigue igual de abajo.'
	},
	'mengua.arreglado.sigue': {
		t: 'Con {nodo} arriba, esta rama mide {niveles} niveles, uno menos que antes de eliminar. Hay que seguir por su padre, {padre}.',
		pregunta: SEGUIR, porque: 'Por eso un borrado puede necesitar varios arreglos, uno por nivel, hasta llegar a la raíz.'
	},
	'mengua.arreglado.raiz': {
		t: 'Con {nodo} como raíz, el árbol mide {niveles} niveles, uno menos que antes de eliminar. No queda nadie por revisar.'
	}
};
