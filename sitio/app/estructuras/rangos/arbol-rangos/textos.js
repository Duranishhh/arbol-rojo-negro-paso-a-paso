const HACIA_DONDE = {
	t: 'Los bordes son {x1} y {x2}, y el nodo separa en {x}. ¿Por dónde sigue cada uno?',
	opciones: ['Los dos por la izquierda', 'Los dos por la derecha', 'Cada uno por un lado']
};
// Se pregunta por lo que se sabe en el nodo: el alumno ve las hojas, el algoritmo todavía no.
const QUE_HACER = ['Tomarla entera', 'Bajar por ella', 'Descartarla'];
const MITAD_DERECHA = { t: 'El borde izquierdo es {borde} y el nodo separa en {x}. Solo con esos dos números, ¿qué hacemos con su mitad derecha?', opciones: QUE_HACER };
const MITAD_IZQUIERDA = { t: 'El borde derecho es {borde} y el nodo separa en {x}. Solo con esos dos números, ¿qué hacemos con su mitad izquierda?', opciones: QUE_HACER };
const CUANTOS = { t: 'La lista de {lista} está ordenada por y. Se pide la y de {y1} a {y2}. ¿Cuántos salen?' };

export default {
	// ---- Construir
	'construir.unico': { t: 'Con un solo punto, {punto}, el árbol es una sola hoja.' },
	'construir.ordenar': {
		t: 'Ordenamos los puntos por su x, de {primero} a {ultimo}. Cada uno será una hoja: encima lleva su x; debajo, su y.',
		porque: 'Si dos puntos tienen la misma x, va antes el de menor y. Así siempre se sabe cuál va primero.'
	},
	'construir.partir': {
		t: 'Encima se monta un árbol que parte los puntos por la mitad. Cada nodo anota en qué x separa: la del último de su mitad izquierda. En la raíz, {x}.',
		porque: 'Con eso basta para bajar: lo que esté más a la izquierda de esa x cuelga de un lado, y lo que esté más a la derecha, del otro.'
	},
	'construir.juntar': {
		t: 'Faltan las listas. {izq} y {der} se juntan en una sola, ordenada por y: {lista}.',
		porque: 'La x ya está resuelta con la forma del árbol. La lista servirá para la otra mitad de la pregunta, la y.'
	},
	'construir.resto': { t: 'Lo mismo en el resto de ese nivel.' },
	'construir.sube': {
		t: 'Un nivel más arriba. Las dos listas de abajo ya vienen ordenadas, así que se mezclan tomando cada vez el punto con menor y.',
		porque: 'Mezclar dos listas ordenadas cuesta tanto como leerlas. Volver a ordenar desde cero costaría más.'
	},
	'construir.raiz': {
		t: 'La raíz los tiene a todos, por orden de y. Cada punto está apuntado una vez por nivel, hasta su hoja. Puntos: {puntos}. Apuntes: {apuntes}.',
		porque: 'Ese es el precio de este árbol: con un millón de puntos hay unos veinte niveles, y por tanto unos veinte millones de apuntes.'
	},

	// ---- Bajar con la x
	'consultar.pide': { t: '¿Qué puntos hay en este rectángulo? La x va de {x1} a {x2}; la y, de {y1} a {y2}. Primero, solo la x, como si el rectángulo ocupara todo el alto del plano: esa es la franja.' },
	'juntos.izq': { t: 'En el nodo {x}, los dos bordes quedan a la izquierda: {x2} no llega a {x}. Lo de la derecha sobra entero: {sobra}.', pregunta: HACIA_DONDE },
	'juntos.der': { t: 'En el nodo {x}, los dos bordes quedan a la derecha: {x1} ya pasa de {x}. Lo de la izquierda sobra entero: {sobra}.', pregunta: HACIA_DONDE },
	'juntos.separan': {
		t: 'En el nodo {x} se separan los caminos: {x} cae en la franja, que va de {x1} a {x2}, así que cada borde sigue por un lado.',
		caso: 'Se separan',
		porque: 'Desde aquí, todo lo que quede entre los dos caminos está dentro de la franja. No hará falta mirarlo punto a punto.',
		pregunta: HACIA_DONDE
	},
	'izq.toma': {
		t: 'Borde izquierdo, {borde}. En el nodo {x}, lo de la derecha está en {x} o más allá: el trozo {dentro} entra entero. Lo tomamos y seguimos por la izquierda.',
		caso: 'Entra entero',
		porque: 'Tampoco puede pasarse del borde derecho: ese camino se fue antes por el otro lado, y ahí ninguna x es menor que las de aquí.',
		pregunta: MITAD_DERECHA
	},
	'izq.salta': { t: 'Borde izquierdo, {borde}. En el nodo {x}, lo de la izquierda no pasa de {x}. Se queda fuera: {fuera}. Seguimos por la derecha.', caso: 'Queda fuera', pregunta: MITAD_DERECHA },
	'der.toma': {
		t: 'Borde derecho, {borde}. En el nodo {x}, lo de la izquierda no pasa de {x}: el trozo {dentro} entra entero. Lo tomamos y seguimos por la derecha.',
		caso: 'Entra entero',
		pregunta: MITAD_IZQUIERDA
	},
	'der.salta': { t: 'Borde derecho, {borde}. En el nodo {x}, lo de la derecha está en {x} o más allá. Se queda fuera: {fuera}. Seguimos por la izquierda.', caso: 'Queda fuera', pregunta: MITAD_IZQUIERDA },
	'hoja.dentro': { t: 'El camino acaba en la hoja de {punto}, con una x de {x}. Está dentro de la franja: lo tomamos como un trozo de un solo punto.', caso: 'Final del camino' },
	'hoja.fuera': { t: 'El camino acaba en la hoja de {punto}, con una x de {x}. Queda fuera de la franja, que va de {x1} a {x2}: descartado.', caso: 'Final del camino' },

	// ---- Leer las listas con la y
	'franja.vacia': { t: 'Ningún punto cae en la franja, que va de {x1} a {x2}. La respuesta está vacía sin haber mirado ni una y.' },
	'franja.lista': {
		t: 'La x está resuelta: los puntos de la franja son los de los trozos de color, y ninguno más. Trozos: {cuantos}. Falta la y.',
		porque: 'Son pocos trozos porque en cada nivel se toman como mucho dos, uno por cada borde.'
	},
	'punto.dentro': { t: 'En la hoja de {punto} solo está él. Su y es {y} y se pide de {y1} a {y2}: sale.' },
	'punto.fuera': { t: 'En la hoja de {punto} solo está él. Su y es {y} y se pide de {y1} a {y2}: no sale.' },
	'lista.salen': {
		t: 'Lista de {lista}: el primero con una y de {y1} o más es {primero}. Desde él se lee hasta pasar de {y2} o acabar la lista. {cuantos|Sale|Salen}: {salen}.',
		porque: 'Como la lista está ordenada por y, una búsqueda binaria, que descarta media lista cada vez, encuentra el primero sin leer todos los de antes. Y al pasarse se para: como mucho se lee uno de más.',
		pregunta: CUANTOS
	},
	'lista.pasa': { t: 'Lista de {lista}: el primero con una y de {y1} o más es {primero}, pero la suya es {y} y ya pasa de {y2}. No sale ninguno.', pregunta: CUANTOS },
	'lista.ninguno': { t: 'Lista de {lista}: ninguno tiene una y de {y1} o más. Lo dice una búsqueda binaria, que descarta media lista cada vez, sin leerla entera.', pregunta: CUANTOS },
	'fin.salen': {
		t: 'Dentro del rectángulo: {salen}. Trozos en los que ha bastado buscar: {trozos}.',
		porque: 'Con tan pocos puntos ({puntos}) se podrían mirar todos y ya está. Con un millón, esto son unos cientos de comparaciones, más una por cada punto que sale.'
	},
	'fin.nada': { t: 'En el rectángulo no hay ningún punto. Trozos en los que ha bastado buscar: {trozos}.' }
};
