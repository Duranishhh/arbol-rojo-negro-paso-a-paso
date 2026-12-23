import { textosArbol } from '../../_comun/arbol.js';

const { vacio, vaciar } = textosArbol;

const FASE_1 = 'Primera fase: la columna';
const FASE_2 = 'Segunda fase: comprimir';

const LADO = { t: '¿Por dónde sigue la búsqueda de {valor}?', opciones: ['Por la izquierda', 'Por la derecha'] };

// ---- Primera fase -----------------------------------------------------------------

const TOCA = ['Girarlo hacia la derecha', 'Bajar a su hijo derecho', 'Girarlo hacia la izquierda'];
const enderezar = resto => ({
	t: `{nodo} tenía un hijo izquierdo, {hijo}: giramos {nodo} hacia la derecha. {hijo} ocupa su sitio${resto}`, caso: FASE_1,
	pregunta: { t: 'Buscamos una columna sin hijos izquierdos y estamos en {nodo}. ¿Qué toca?', opciones: TOCA }
});

// ---- Segunda fase -----------------------------------------------------------------

const CABEN = 'En cada nivel cabe el doble que en el anterior: 1, 2, 4, 8… Sumando desde arriba, los niveles llenos reúnen 1, 3, 7 o 15 nodos.';
const SOBRAN = { t: 'Los niveles llenos reúnen 1, 3, 7 o 15 nodos. Hay {total}: si se llenan todos los niveles que se pueda, ¿cuántos sobran?' };
const TURNO = { t: 'Acaba de subir {previo}. ¿Qué nodo gira ahora?' };
const PORQUE_HOJAS = 'Cada giro quita un nodo de la columna. Al terminar, en ella quedan justo los que llenan los demás niveles.';
const PORQUE_MITAD = 'Cada giro quita un nodo de la columna, y el último se queda abajo, con su rama terminada. Así, cada pasada deja la columna en menos de la mitad.';
const UN_GIRO = 'Con un giro basta, el del primero, {primero}: el del medio subirá a la raíz.';
const TERMINADA = 'La rama de {fin} ya está terminada. Por encima, en la columna, quedan {quedan} nodos.';
const PORQUE_SALTAR = 'Si girara el que acaba de subir, todo lo ya colocado se hundiría un nivel. Saltando uno, el peso se reparte.';
const PORQUE_RAMA = 'Todo lo de esa rama va, en orden, entre {nodo} y {hijo}. A la derecha de {nodo} ha quedado un hueco, y es justo su sitio.';

const comprimir = (resto, porque) => ({
	t: `Giramos {nodo} hacia la izquierda: su hijo derecho, {hijo}, ocupa su sitio y {nodo} cuelga a su izquierda. ${resto}`.trim(), caso: FASE_2, porque, pregunta: TURNO
});

export default {
	vacio, vaciar,
	'uno': { t: '{nodo} es el único nodo: el árbol tiene un nivel y no hay nada que equilibrar.' },

	// ---- Insertar y buscar ----------------------------------------------------------
	'insertar.lleno': { t: 'El dibujo admite {maximo} nodos. Vacía el árbol para empezar otro.' },
	'insertar.repetido': { t: '{valor} ya está en el árbol, y aquí cada valor aparece una sola vez.' },
	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz.' },
	'insertar.hoja': {
		t: 'Comparando desde la raíz, {valor} acaba colgando a la {lado} de {padre}. Nadie más se mueve, aunque el árbol quede torcido.',
		porque: 'Este árbol no se equilibra solo. Se deja torcer y, de vez en cuando, se endereza entero.'
	},
	'bajar.izq': { t: '{valor} es menor que {actual}: seguimos por la izquierda.', pregunta: LADO },
	'bajar.der': { t: '{valor} es mayor que {actual}: seguimos por la derecha.', pregunta: LADO },
	'buscar.si': { t: '{nodo} está en el árbol. Encontrarlo ha costado {veces} {veces|comparación|comparaciones}, una por nivel.' },
	'buscar.no': { t: 'Por ahí ya no hay nadie: {valor} no está en el árbol.' },

	// ---- Primera fase ---------------------------------------------------------------
	'columna.empieza': {
		t: 'Primero se estira el árbol hasta dejarlo en una columna, sin ningún hijo izquierdo. Empezamos por la raíz, {nodo}.', caso: FASE_1,
		porque: 'Un árbol puede torcerse de muchas formas, pero columna solo hay una. Desde ella, los giros que faltan dependen solo de cuántos nodos hay.'
	},
	'columna.gira': {
		...enderezar(' y {nodo} pasa a su derecha.'),
		porque: 'Al girar hacia la derecha, el nodo baja por ese lado y su hijo izquierdo sube. Leídos de izquierda a derecha, los valores siguen en el mismo orden.'
	},
	'columna.gira.rama': {
		...enderezar(' y le deja su rama derecha, la de {medio}.'),
		porque: 'La rama de {medio} va, en orden, entre {hijo} y {nodo}. Por eso puede colgar a la izquierda de {nodo}, en el hueco que deja {hijo}.'
	},
	'columna.baja': {
		t: '{listos} no {cuantos|tiene|tienen} hijo izquierdo: ya {cuantos|está|están} en la columna. Bajamos por la derecha hasta {nodo}, que sí lo tiene.', caso: FASE_1,
		pregunta: { t: 'Buscamos una columna sin hijos izquierdos y estamos en {desde}. ¿Qué toca?', opciones: TOCA }
	},
	'columna.fin': {
		t: 'Ya nadie tiene hijo izquierdo: los {total} nodos forman una columna, de menor a mayor.', caso: FASE_1,
		porque: 'Parece un paso atrás, porque no hay árbol más alto. Pero es un punto de partida conocido, y no ha hecho falta copiar los valores a ningún sitio.'
	},
	'columna.yaEs': { t: 'Ningún nodo tiene hijo izquierdo: los {total} ya forman una columna. No hace falta ningún giro.', caso: FASE_1 },

	// ---- Segunda fase ---------------------------------------------------------------
	'comprimir.no': {
		t: 'Esto todavía no es una columna: {nodo} tiene un hijo izquierdo, {hijo}. Antes hay que hacer la columna.', caso: FASE_2,
		porque: 'La segunda fase no mira la forma del árbol: gira a ciegas, contando. Solo acierta si parte de una columna.'
	},
	'cuenta.sobran': {
		t: 'Hay {total} nodos. Con {llenan} se {niveles|llena|llenan} {niveles} {niveles|nivel|niveles}. {sobran|Sobra|Sobran} {sobran}, y para {sobran|ese|esos} hace falta otro nivel.', caso: FASE_2,
		porque: CABEN, pregunta: SOBRAN
	},
	'cuenta.justa': {
		t: 'Hay {total} nodos, los justos para llenar {niveles} niveles. No sobra ninguno.', caso: FASE_2,
		porque: CABEN, pregunta: SOBRAN
	},
	'hojas.empieza': {
		t: 'Pasada previa: un giro por cada nodo que sobra, {giros} en total. Bajamos por la columna girando uno sí y otro no.', caso: FASE_2, porque: PORQUE_HOJAS
	},
	'hojas.empieza.una': { t: 'Pasada previa: sobra un solo nodo, así que basta un giro, el de la raíz, {primero}.', caso: FASE_2, porque: PORQUE_HOJAS },
	'hojas.gira': comprimir('Acabará en el último nivel, sin hijos.', PORQUE_SALTAR),
	'mitad.empieza': {
		t: 'En la columna hay {quedan} nodos. En esta pasada giran uno sí y otro no, menos el último: {giros} giros.', caso: FASE_2, porque: PORQUE_MITAD
	},
	'mitad.empieza.una': { t: `En la columna hay {quedan} nodos. ${UN_GIRO}`, caso: FASE_2, porque: PORQUE_MITAD },
	'mitad.sigue': { t: `${TERMINADA} Otra vez uno sí y otro no, menos el último: {giros} giros.`, caso: FASE_2, porque: PORQUE_MITAD },
	'mitad.sigue.una': { t: `${TERMINADA} ${UN_GIRO}`, caso: FASE_2, porque: PORQUE_MITAD },
	'mitad.gira': comprimir('', PORQUE_SALTAR),
	'mitad.gira.rama': comprimir('La rama de {medio} cambia de padre: pasa de {hijo} a {nodo}.', PORQUE_RAMA),

	// ---- Cómo queda -------------------------------------------------------------------
	'fin.masBajo': {
		t: 'Equilibrado: de {antes} niveles a {ahora}, con {giros} {giros|giro|giros}. Con {total} nodos no se puede en menos.',
		porque: 'Todos los niveles están llenos, salvo quizá el último, que se llena de izquierda a derecha.'
	},
	'fin.igual': {
		t: 'Quedan {ahora} niveles, los mismos que al empezar: ya no se podía en menos. {giros|Se ha gastado|Se han gastado} {giros} {giros|giro|giros} para nada.',
		porque: 'El método no mira si hace falta: siempre pasa por la columna. Conviene comprobar antes la altura.'
	}
};
