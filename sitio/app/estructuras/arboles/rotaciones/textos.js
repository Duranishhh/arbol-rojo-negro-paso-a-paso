import { textosArbol } from '../../_comun/arbol.js';

const { vacio, vaciar } = textosArbol;

const SIMPLE = 'Giro simple';
const DOBLE = 'Giro doble';

// ---- Cómo queda el árbol después de girar ----------------------------------------

const MOVIDOS = '{hijo} ha subido un nivel y {nodo} ha bajado uno.';
const MOVIDOS_DOBLE = '{nieto} ha subido dos niveles, {nodo} ha bajado uno y {hijo} sigue en el mismo.';
const MEJOR = 'El árbol pasa de {antes} niveles a {ahora}.';
const IGUAL = 'El árbol sigue teniendo {ahora} niveles.';
const PEOR = 'El árbol pasa de {antes} niveles a {ahora}: girar no siempre lo hace más bajo.';
const PORQUE_MEDIO = 'Las ramas de fuera se mueven con ellos. La de en medio cambia de padre pero no de nivel: si es ella la más larga, un giro simple no acorta nada.';
const PORQUE_REPARTO = 'Lo que colgaba de {nieto} se ha repartido: lo de su izquierda es ahora de {izq} y lo de su derecha, de {der}.';

// ---- Los dos giros del giro doble ---------------------------------------------------

const PRIMERO = {
	t: 'Primer giro: {hijo} hacia la {lado}. {nieto} sube por encima de él', caso: DOBLE,
	porque: 'Primero se gira el de abajo. Con los tres en línea, el segundo giro ya puede subir a {nieto} del todo.',
	pregunta: { t: 'Hacen falta dos giros para que {nieto} llegue al sitio de {nodo}. ¿Cuál va primero?', opciones: ['Girar {nodo} hacia la {sentido}', 'Girar {hijo} hacia la {lado}'] }
};
const SEGUNDO = { t: 'Segundo giro: {nodo} hacia la {sentido}. {nieto} sube también por encima de él', caso: DOBLE };

// ---- Subir ------------------------------------------------------------------------

const ARRIBA = '{nodo} ya es la raíz, y los valores siguen en el mismo orden.';
const PORQUE_SUBIR = 'Subir un valor no equilibra el árbol, solo lo deja más a mano. Sirve si se va a volver a buscar pronto; de esa idea nace el árbol biselado.';
const subir = (lado, sentido) => ({
	t: `{nodo} era el hijo ${lado} de {padre}: al girar {padre} hacia la ${sentido}, {nodo} sube un nivel.`,
	pregunta: { t: 'Queremos que {nodo} suba al sitio de {padre}. ¿Hacia dónde hay que girar {padre}?', opciones: ['Hacia la izquierda', 'Hacia la derecha'] }
});

export default {
	vacio, vaciar,
	'noEsta': { t: 'Ese nodo no está en el árbol.' },

	// ---- Insertar -----------------------------------------------------------------
	'insertar.lleno': { t: 'El dibujo admite {maximo} nodos. Vacía el árbol para empezar otro.' },
	'insertar.repetido': { t: '{valor} ya está en el árbol, y aquí cada valor aparece una sola vez.' },
	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz.' },
	'insertar.hoja': {
		t: 'Comparando desde la raíz, {valor} acaba colgando a la {lado} de {padre}. Arriba ocupa su sitio en el orden.',
		porque: 'Cada valor tiene su propia columna. Por eso el árbol, leído de izquierda a derecha, siempre coincide con la tira de arriba.'
	},

	// ---- Giro simple, enlace a enlace -----------------------------------------------
	'girar.no': {
		t: '{nodo} no puede girar hacia la {sentido}: no tiene hijo {enlaceSube} que suba a su sitio.', caso: SIMPLE,
		porque: 'Al girar, un hijo ocupa el sitio de su padre. Hacia la derecha sube el hijo izquierdo; hacia la izquierda, el derecho.'
	},
	'girar.ver': {
		t: 'Giramos {nodo} hacia la {sentido}: bajará por ese lado, y su hijo {enlaceSube}, {hijo}, ocupará su sitio.', caso: SIMPLE,
		porque: 'Bastan tres enlaces. Las letras marcan las ramas que se mueven enteras: por dentro no cambian, solo hay que decidir de quién cuelga cada una.',
		pregunta: { t: 'Giramos {nodo} hacia la {sentido}. ¿Quién ocupará su sitio?', opciones: ['Su hijo izquierdo', 'Su hijo derecho', 'Su padre'] }
	},
	'girar.medio': {
		t: 'Primer enlace: el {enlaceSube} de {nodo} suelta a {hijo} y toma la rama B, la de en medio.', caso: SIMPLE,
		porque: 'Todo lo de la rama B va, en orden, entre {hijo} y {nodo}. El hueco que {hijo} deja al subir, a la {lado} de {nodo}, es justo su sitio.',
		pregunta: {
			t: '{hijo} necesita libre su lado {enlaceBaja} para que {nodo} cuelgue de ahí, pero lo ocupa la rama B. ¿Qué se hace con ella?',
			opciones: ['Pasa a colgar a la izquierda de {nodo}', 'Pasa a colgar a la derecha de {nodo}', 'Pasa a colgar a la {lado} de {hijo}']
		}
	},
	'girar.medioVacio': { t: '{hijo} no tiene nada a la {sentido}: no hay rama en medio. Primer enlace: el {enlaceSube} de {nodo} suelta a {hijo} y queda nulo.', caso: SIMPLE },
	'girar.baja': {
		t: 'Segundo enlace: el {enlaceBaja} de {hijo} señala ahora a {nodo}. El que era su padre pasa a ser su hijo.', caso: SIMPLE,
		porque: 'El orden lo permite: si {hijo} estaba a la {lado} de {nodo}, entonces {nodo} puede estar a la {sentido} de {hijo}.'
	},
	'girar.arriba': {
		t: 'Tercer enlace: {padre} todavía señalaba a {nodo}. Su enlace {enlace} pasa a {hijo}.', caso: SIMPLE,
		porque: 'Es el que más se olvida. Sin él, {hijo} y todo lo que no cuelga de {nodo} se quedan fuera del árbol: nadie llega hasta ellos.'
	},
	'girar.raiz': {
		t: 'Tercer enlace: {nodo} era la raíz, así que ahora la raíz pasa a ser {hijo}.', caso: SIMPLE,
		porque: 'Si se olvida, el árbol seguiría empezando en {nodo}, y no habría forma de llegar a {hijo}.'
	},
	'girar.masBajo': { t: `${MOVIDOS} ${MEJOR}`, caso: SIMPLE, porque: PORQUE_MEDIO },
	'girar.igual': { t: `${MOVIDOS} ${IGUAL}`, caso: SIMPLE, porque: PORQUE_MEDIO },
	'girar.masAlto': { t: `${MOVIDOS} ${PEOR}`, caso: SIMPLE, porque: PORQUE_MEDIO },

	// ---- Giro doble -------------------------------------------------------------------
	'doble.no': {
		t: 'No hay codo que deshacer: {nodo} necesita un hijo {enlaceSube} que tenga, a su vez, un hijo {enlaceBaja}.', caso: DOBLE
	},
	'doble.ver': {
		t: 'De {nodo} se baja a la {lado}, a {hijo}, y luego a la {sentido}, a {nieto}: es un codo. Queremos que {nieto} acabe arriba.', caso: DOBLE,
		porque: 'Un giro simple de {nodo} solo cambiaría el codo de lado: {nieto} cuelga por dentro, y esa rama no cambia de nivel.'
	},
	'doble.primero': { ...PRIMERO, t: `${PRIMERO.t}.` },
	'doble.primero.rama': { ...PRIMERO, t: `${PRIMERO.t} y le deja la rama {rama}.` },
	'doble.segundo': { ...SEGUNDO, t: `${SEGUNDO.t}.` },
	'doble.segundo.rama': { ...SEGUNDO, t: `${SEGUNDO.t} y le deja la rama {rama}.` },
	'doble.masBajo': { t: `${MOVIDOS_DOBLE} ${MEJOR}`, caso: DOBLE, porque: PORQUE_REPARTO },
	'doble.igual': { t: `${MOVIDOS_DOBLE} ${IGUAL}`, caso: DOBLE, porque: PORQUE_REPARTO },
	'doble.masAlto': { t: `${MOVIDOS_DOBLE} ${PEOR}`, caso: DOBLE, porque: PORQUE_REPARTO },

	// ---- Subir a la raíz ----------------------------------------------------------------
	'subir.yaEsta': { t: '{nodo} ya es la raíz: no hay nada que girar.' },
	'subir.derecha': subir('izquierdo', 'derecha'),
	'subir.izquierda': subir('derecho', 'izquierda'),
	'subir.masBajo': { t: `${ARRIBA} ${MEJOR}`, porque: PORQUE_SUBIR },
	'subir.igual': { t: `${ARRIBA} ${IGUAL}`, porque: PORQUE_SUBIR },
	'subir.masAlto': { t: `${ARRIBA} ${PEOR}`, porque: PORQUE_SUBIR }
};
