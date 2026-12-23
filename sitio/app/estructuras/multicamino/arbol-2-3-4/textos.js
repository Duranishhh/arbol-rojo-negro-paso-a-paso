import { textosArreglar, textosBajar } from '../arbol-2-3/textos.js';

const MITAD = {
	t: '{mediana} separa ahora los nodos {izquierda} y {derecha}. ¿En cuál se entra para colocar {valor}?',
	opciones: ['En {izquierda}', 'En {derecha}']
};
const LLENO = { t: 'El nodo {nodo} está lleno y hay que partirlo antes de seguir. ¿Qué clave sube?' };
const REFUERZO = {
	t: 'El nodo {nodo} tiene una sola clave y necesita otra antes de que entremos. Se mira primero al hermano izquierdo y luego al derecho. ¿Qué toca?',
	opciones: ['Presta el hermano izquierdo', 'Presta el hermano derecho', 'Ninguno puede prestar: dos nodos se unen']
};
const RELEVO = {
	t: '{clave} separa {izquierda} y {derecha}. Su sitio lo ocupa una clave de un hijo que tenga más de una; se prueba primero el izquierdo. ¿Qué toca?',
	opciones: ['Buscar en la rama izquierda', 'Buscar en la rama derecha', 'Unir los dos hijos']
};
const CON_HIJOS = 'Clave con hijos';

const arreglar = textosArreglar({
	caben: 'tres', sobran: 'cuatro', tras: 'más de una clave',
	division: {
		t: 'Con cuatro claves hay dos en el medio. Subirá {mediana}, que ya estaba en el medio antes de llegar {nueva}.',
		porque: 'También valdría subir la otra del medio, y hay libros que lo hacen. Con esta, el árbol cambia igual que un rojo-negro.'
	}
});

/** Lo propio de arreglar el árbol mientras se baja. */
const alBajar = {
	'abajo.raizLlena': {
		t: 'La raíz, {nodo}, está llena: tiene tres claves. Se parte antes de seguir, y subirá la del medio, {mediana}.', caso: 'Nodo lleno', pregunta: LLENO,
		porque: 'Si la raíz es también la hoja, hay que hacer sitio. Si tiene hijos, quizá no haga falta, pero así cabrá seguro cualquier clave que suba de más abajo.'
	},
	'abajo.lleno': {
		t: 'Toca entrar en {nodo}, pero está lleno: tiene tres claves. Se parte antes de entrar, y subirá la del medio, {mediana}.', caso: 'Nodo lleno', pregunta: LLENO,
		porque: 'Partiendo los llenos al pasar, siempre hay sitio encima. Por eso nunca hay que volver a subir para arreglar nada.'
	},
	'abajo.sube': {
		t: '{mediana} sube al padre, {padre}, y separa las dos mitades: {izquierda} y {derecha}.', caso: 'Nodo lleno',
		porque: 'En el padre siempre cabe: ya hemos pasado por él y, si hubiera estado lleno, estaría partido.'
	},
	'abajo.mitadIzq': { t: '{valor} es menor que {mediana}: seguimos por la mitad izquierda, {izquierda}.', pregunta: MITAD },
	'abajo.mitadDer': { t: '{valor} es mayor que {mediana}: seguimos por la mitad derecha, {derecha}.', pregunta: MITAD },
	'abajo.entra': {
		t: 'La hoja {hoja} tiene sitio: {clave} entra y hemos terminado, sin volver a subir.',
		porque: 'A una hoja nunca se llega estando llena: se habría partido justo antes.'
	},
	'abajo.repetida': {
		t: '{clave} ya estaba en el árbol, así que no se añade. Lo que se ha partido por el camino se queda partido.',
		porque: 'Al bajar todavía no se sabía que estaba. El árbol sigue siendo correcto, solo que con otra forma.'
	},

	'refuerzo.izquierda': { t: 'Toca entrar en {nodo}, que tiene una sola clave. Su hermano izquierdo, {hermano}, puede prestar la última, {presta}.', caso: 'Préstamo', pregunta: REFUERZO },
	'refuerzo.derecha': { t: 'Toca entrar en {nodo}, que tiene una sola clave. Su hermano derecho, {hermano}, puede prestar la primera, {presta}.', caso: 'Préstamo', pregunta: REFUERZO },
	'refuerzo.gira': {
		t: '{separa}, que separaba a los dos hermanos, baja al nodo, y {presta} sube a sustituirla. Con dos claves ya se puede entrar.', caso: 'Préstamo',
		porque: 'Entrando siempre en nodos con dos claves o más, quitar una nunca deja un nodo vacío.'
	},
	'refuerzo.giraConHijo': {
		t: '{separa} baja al nodo y {presta} sube a sustituirla. El hijo {hijo}, que quedaba entre las dos, cambia de padre. Ya se puede entrar.', caso: 'Préstamo',
		porque: 'El hermano da una clave y le sobra un hijo; el nodo recibe una clave y le falta otro. Las claves de {hijo} van entre {presta} y {separa}.'
	},
	'refuerzo.ver': {
		t: 'Toca entrar en {nodo}, que tiene una sola clave, y ningún hermano tiene de sobra. Se unirá con {hermano}.', caso: 'Unión', pregunta: REFUERZO,
		porque: 'Si se quitara una clave de un nodo que solo tiene una, quedaría vacío y habría que volver atrás. Se evita antes de entrar.'
	},
	'refuerzo.une': {
		t: 'Baja {separa}, que los separaba, y los dos nodos pasan a ser uno: {unido}. Ya se puede entrar.', caso: 'Unión',
		porque: 'Una clave de cada nodo y la que baja suman tres: caben justas. Y el padre puede darla, porque aún le queda al menos otra.'
	},
	'refuerzo.uneRaiz': {
		t: 'Baja {separa}, la única clave de la raíz, y todo queda en un solo nodo: {unido}. Es la nueva raíz, y el árbol pierde un nivel.', caso: 'Un nivel menos',
		porque: 'La raíz es la única que puede llegar aquí con una sola clave: no tiene hermanos con los que reforzarse.'
	},

	'anterior.ver': {
		t: '{clave} separa dos ramas y otra clave tiene que ocupar su sitio. El hijo izquierdo, {izquierda}, tiene de sobra: servirá la que va justo antes.', caso: CON_HIJOS, pregunta: RELEVO,
		porque: 'Solo la que va justo antes y la que va justo después pueden ponerse ahí sin desordenar nada. Las dos están siempre en hojas.'
	},
	'siguiente.ver': {
		t: 'El hijo izquierdo de {clave} tiene una sola clave, pero el derecho, {derecha}, tiene más. De ahí saldrá la que va justo después, para ocupar su sitio.', caso: CON_HIJOS, pregunta: RELEVO
	},
	'anterior.baja': { t: 'La que va justo antes es la mayor de esta rama: desde {nodo} bajamos por el último hijo.', caso: CON_HIJOS },
	'siguiente.baja': { t: 'La que va justo después es la menor de esta rama: desde {nodo} bajamos por el primer hijo.', caso: CON_HIJOS },
	'anterior.hoja': { t: 'En la hoja, la última clave es {relevo}: la que va justo antes de {clave}.', caso: CON_HIJOS },
	'siguiente.hoja': { t: 'En la hoja, la primera clave es {relevo}: la que va justo después de {clave}.', caso: CON_HIJOS },
	'abajo.releva': { t: '{relevo} ocupa el sitio de {clave}, que desaparece. En la hoja queda {queda}: hemos terminado.', caso: CON_HIJOS },
	'juntar.ver': {
		t: '{clave} separa {izquierda} y {derecha}, que tienen una sola clave cada uno: ninguno puede dar la suya. Se unirán.', caso: 'Unión', pregunta: RELEVO
	},
	'juntar.une': {
		t: '{separa} baja entre los dos y forman un solo nodo: {unido}. Seguimos en él para quitarla.', caso: 'Unión',
		porque: 'Al bajar ella misma, deja de separar ramas en el padre. Y su nodo tiene ahora tres claves: puede perder una.'
	},
	'juntar.uneRaiz': {
		t: '{separa}, la única clave de la raíz, baja entre los dos y forman un solo nodo: {unido}. Es la nueva raíz, y el árbol pierde un nivel.', caso: 'Un nivel menos'
	},
	'abajo.quita': {
		t: 'Quitada. En la hoja queda {queda}: no está vacía, así que hemos terminado sin volver a subir.',
		porque: 'Antes de entrar ya nos aseguramos de que tuviera al menos dos claves.'
	},
	'abajo.noEsta': { t: '{valor} no está en el árbol: no se quita nada. Lo que se ha movido por el camino se queda así, y el árbol sigue siendo correcto.' }
};

export default {
	...textosBajar,
	...arreglar,
	'dividir.hoja': {
		...arreglar['dividir.hoja'],
		pregunta: { t: 'Hay que partir el nodo {nodo}. Sube la clave que estaba en el medio antes de llegar {nueva}. ¿Cuál es?' }
	},
	'dividir.conHijos': {
		...arreglar['dividir.conHijos'],
		t: 'De este nodo subirá {mediana}, que ya estaba en el medio antes de llegar {nueva}. Los hijos de su izquierda irán a un nodo; los de su derecha, a otro.'
	},
	...alBajar
};
