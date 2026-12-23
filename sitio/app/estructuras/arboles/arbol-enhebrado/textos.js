const LADO = { t: 'Tenemos {valor} y estamos en {actual}. ¿Por dónde seguimos?', opciones: ['Por la izquierda', 'Por la derecha'] };
const SITIO_DEL_HILO = '{nodo} es hijo derecho de {padre} y se va. ¿Qué queda en su hueco?';

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo por el que pasar.' },
	'vaciar': { t: 'Se quitan todos los nodos y, con ellos, sus enlaces.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. Para seguir, vacía el árbol.' },
	'bajar.izq': { t: '{valor} es menor que {actual}: seguimos por su izquierda.', pregunta: LADO },
	'bajar.der': { t: '{valor} no es menor que {actual}: seguimos por su derecha.', pregunta: LADO },

	// ---- Insertar en un árbol enhebrado -------------------------------------------
	'insertar.raiz': {
		t: 'El árbol estaba vacío: {valor} es la raíz. Detrás no va nadie, así que su enlace derecho es un hilo nulo.',
		porque: 'Un hilo es un enlace derecho que, en vez de llevar a un hijo, lleva al siguiente en orden. Se dibuja a trazos.'
	},
	'insertar.hiloAlPadre': {
		t: '{padre} no tiene hijo izquierdo: ahí va {valor}. El siguiente de {valor} será su propio padre, así que nace con un hilo hacia {padre}.', caso: 'A la izquierda',
		porque: 'Todo lo de la izquierda de {padre} sale antes que él, y {valor} será lo último de esa izquierda.'
	},
	'insertar.cuelgaIzq': { t: 'Ahora {padre} señala a {valor} como hijo izquierdo. Ningún otro enlace cambia.', caso: 'A la izquierda' },
	'insertar.hereda': {
		t: 'El enlace derecho de {padre} es un hilo, no un hijo: ahí hay sitio. {valor} nace con ese mismo hilo, hacia {destino}.', caso: 'A la derecha',
		porque: 'El hilo se copia antes de tocar {padre}. Si {padre} señalara ya a {valor}, nadie recordaría que después va {destino}.',
		pregunta: { t: '{valor} va a la derecha de {padre}, donde hay un hilo hacia {destino}. ¿Qué toca?', opciones: ['Ir a {destino} y seguir comparando', 'Parar: {valor} cuelga aquí'] }
	},
	'insertar.heredaFin': {
		t: '{padre} era el último en orden y su hilo es nulo: a su derecha hay sitio. {valor} hereda ese hilo nulo, porque ahora el último será él.', caso: 'A la derecha'
	},
	'insertar.cuelgaDer': {
		t: 'Y el enlace derecho de {padre} deja de ser un hilo: ahora lleva a un hijo de verdad, {valor}.', caso: 'A la derecha',
		porque: 'Cada enlace derecho guarda una marca que dice si es hijo o hilo. Sin ella serían iguales, y al bajar por un hilo se daría vueltas para siempre.'
	},

	// ---- El siguiente de un nodo --------------------------------------------------
	'siguiente.hilo': { t: 'El enlace derecho de {nodo} es un hilo: lleva directamente a su siguiente, {sig}. Un solo salto.' },
	'siguiente.ninguno': { t: 'El hilo de {nodo} es nulo: es el último y detrás no va nadie.' },
	'siguiente.hijoSolo': { t: 'El enlace derecho de {nodo} es un hijo, {hijo}, que no tiene nada a la izquierda. En esa rama nadie va antes que él: es el siguiente.' },
	'siguiente.hijo': {
		t: 'El enlace derecho de {nodo} es un hijo de verdad, {hijo}. El siguiente está en esa rama, pero {hijo} tiene menores a su izquierda.',
		porque: 'Los que van justo detrás de {nodo} están todos en esa rama. El primero de ellos es el menor.'
	},
	'siguiente.abajo': {
		t: 'Bajamos por la izquierda hasta donde se pueda: {sig} es el menor de esa rama y, por tanto, el siguiente de {nodo}.',
		pregunta: { t: 'Hemos bajado a {hijo}. ¿Quién es el siguiente de {nodo}?', opciones: ['{sig}', '{hijo}'] }
	},

	// ---- Recorrer con los hilos ---------------------------------------------------
	'recorrer.primero': { t: 'El primero en orden es el que está más a la izquierda. Bajamos desde {raiz} hasta donde se pueda y sale {nodo}.' },
	'recorrer.raiz': { t: 'La raíz, {nodo}, no tiene nada a la izquierda: es la primera en salir.' },
	'recorrer.hilo': {
		t: 'El enlace derecho de {nodo} es un hilo, un atajo al siguiente en orden. Lo seguimos y sale {sig}.',
		porque: 'Sin el hilo, para volver a {sig} haría falta haberlo apuntado antes en una pila.'
	},
	'recorrer.hijo': {
		t: 'El enlace derecho de {nodo} es un hijo, {hijo}. Bajamos a él y después todo a la izquierda: sale {sig}.',
		porque: 'Los de esa rama van todos detrás de {nodo}, y el primero de ellos es el más pequeño.',
		pregunta: { t: '{nodo} acaba de salir y a su derecha tiene un hijo, {hijo}. ¿Quién sale ahora?', opciones: ['{hijo}', '{sig}'] }
	},
	'recorrer.hijoSolo': { t: 'El enlace derecho de {nodo} es un hijo, {hijo}, sin nada a su izquierda. Bajamos y sale {hijo}.' },
	'recorrer.fin': {
		t: 'El hilo de {nodo} es nulo: no queda nadie. {total|Ha salido el único que había|Han salido todos en orden}, sin apuntar nada por el camino.',
		porque: 'Un recorrido normal guarda en una pila los nodos a los que tiene que volver. Aquí la vuelta está escrita en el propio árbol.'
	},

	// ---- Eliminar -----------------------------------------------------------------
	'eliminar.noEsta': { t: 'Por ese lado, {ultimo} ya no tiene ningún hijo: {valor} no está en el árbol.' },
	'eliminar.elegido': { t: 'Aquí está {nodo}. Antes de quitarlo hay que mirar si cuelga alguien de él y si le llega algún hilo.' },
	'eliminar.unico': { t: '{nodo} era el único nodo: el árbol queda vacío.', caso: 'Sin hijos' },
	'eliminar.hojaIzq': { t: '{nodo} no tiene hijos: {padre} se queda sin hijo izquierdo y ya está. El hilo de {nodo} se va con él.', caso: 'Sin hijos' },
	'eliminar.hojaDer': {
		t: '{padre} se queda sin hijo derecho y recupera el hilo que tenía {nodo}. Ahora su siguiente es {destino}.', caso: 'Sin hijos',
		porque: 'Es justo lo contrario de insertar a la derecha. Si el hueco quedara vacío, el recorrido terminaría aquí antes de tiempo.',
		pregunta: { t: SITIO_DEL_HILO, opciones: ['Un hilo hacia {destino}', 'Nada, un enlace vacío'] }
	},
	'eliminar.hojaDerFin': { t: '{nodo} era el último. {padre} se queda con su hilo nulo, porque ahora el último es él.', caso: 'Sin hijos' },
	'eliminar.subeDer': {
		t: '{nodo} solo tenía un hijo. {hijo} ocupa su sitio con todo lo que cuelga de él y no hay que tocar ningún hilo.', caso: 'Un hijo, a la derecha',
		porque: 'A {nodo} solo podría llegar el hilo de alguien de su izquierda, y no tenía a nadie en ese lado.'
	},
	'eliminar.redirige': {
		t: 'El hilo de {previo} llevaba a {nodo}, que se va. Ahora tiene que llevar a {destino}, el siguiente de {nodo}.', caso: 'Un hijo, a la izquierda',
		porque: '{previo} es el último de la izquierda de {nodo}: el único que llegaba hasta él con un hilo.'
	},
	'eliminar.redirigeFin': { t: 'El hilo de {previo} llevaba a {nodo}, que se va. Como {nodo} era el último, el de {previo} pasa a ser nulo.', caso: 'Un hijo, a la izquierda' },
	'eliminar.subeIzq': { t: 'Ahora {hijo}, que era el único hijo de {nodo}, ocupa su sitio con todo lo que cuelga de él.', caso: 'Un hijo, a la izquierda' },
	'eliminar.dos': {
		t: '{nodo} tiene dos hijos. Su sitio será para el siguiente en orden: {sig}, el menor de su derecha.', caso: 'Dos hijos',
		porque: 'Es mayor que todo lo de la izquierda y no es mayor que nadie de la derecha: en ese sitio no desordena nada. Y nunca tiene hijo izquierdo, así que es fácil sacarlo.',
		pregunta: { t: '{nodo} tiene dos hijos y su sitio será para el siguiente en orden. ¿Quién es?', opciones: ['{sig}', '{der}'] }
	},
	'eliminar.dosCerca': { t: '{nodo} tiene dos hijos. Su sitio será para el siguiente en orden: {sig}, su hijo derecho, que no tiene nada a la izquierda.', caso: 'Dos hijos' },
	'eliminar.redirigeDos': {
		t: 'El hilo de {previo} llevaba a {nodo}, que se va. A partir de ahora lleva a {sig}.', caso: 'Dos hijos',
		porque: 'Es el paso que se olvida: el árbol tendría buena forma, pero al recorrerlo acabaríamos en un nodo que ya no existe.'
	},
	'eliminar.deja': { t: '{sig} sale de donde estaba: {padre} se queda sin hijo izquierdo.', caso: 'Dos hijos' },
	'eliminar.dejaHijo': { t: '{sig} sale de donde estaba y su hijo, {hijo}, ocupa ese hueco: ahora cuelga de {padre}.', caso: 'Dos hijos' },
	'eliminar.ocupa': { t: '{sig} ocupa el sitio de {nodo} y se queda con sus dos hijos, {izq} y {der}.', caso: 'Dos hijos' },
	'eliminar.ocupaCerca': { t: '{sig} sube al sitio de {nodo}. Conserva lo que tenía a la derecha y toma a {izq} como hijo izquierdo.', caso: 'Dos hijos' },

	// ---- Poner los hilos ----------------------------------------------------------
	'enhebrar.sin': { t: 'Así sería el mismo árbol sin hilos. De sus {nodos} enlaces derechos, {libres} {libres|es nulo: ocupa memoria y no lleva|son nulos: ocupan memoria y no llevan} a nadie.' },
	'enhebrar.sinUno': { t: 'Así sería el mismo árbol sin hilos. Solo hay un nodo, y su enlace derecho es nulo.' },
	'enhebrar.primero': {
		t: 'Lo recorremos en orden, recordando siempre a quién acabamos de pasar. El primero es {nodo}.',
		porque: 'Esta vez aún no hay hilos, así que el recorrido necesita una pila. Es la última: después ya no hará falta.'
	},
	'enhebrar.hilo': {
		t: 'Llegamos a {nodo}. El anterior, {anterior}, tiene libre su enlace derecho: ahí ponemos un hilo hacia {nodo}.',
		pregunta: { t: 'De {anterior} pasamos a {nodo}. ¿Hace falta un hilo entre los dos?', opciones: ['Sí', 'No'] }
	},
	'enhebrar.hijo': {
		t: 'Llegamos a {nodo}. El anterior, {anterior}, tiene un hijo derecho: no hay hueco para un hilo, y tampoco hace falta.',
		porque: 'Si tiene hijo derecho, el siguiente está ahí mismo, en esa rama: se llega bajando.',
		pregunta: { t: 'De {anterior} pasamos a {nodo}. ¿Hace falta un hilo entre los dos?', opciones: ['Sí', 'No'] }
	},
	'enhebrar.fin': { t: '{ultimo} es el último y no tiene a quién llevar: su hilo se queda en nulo. Cada enlace derecho es ya un hijo o un hilo.' },

	// ---- Morris: hilos de usar y quitar -------------------------------------------
	'morris.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz.' },
	'morris.cuelga': { t: 'Ahí no hay nadie: {valor} cuelga de {padre}, por la {lado}. Es un árbol normal, sin hilos.' },
	'morris.sale': { t: '{llegada} {nodo}. No tiene nada a la izquierda, así que no hay que esperar a nadie: sale ya.' },
	'morris.busca': {
		t: '{llegada} {nodo}. Antes que él va toda su izquierda. El último de ella será {previo}: un paso a la izquierda y siempre a la derecha.',
		porque: 'Cuando salga {previo} tocará volver a {nodo}. Hay que preparar esa vuelta ahora, porque no llevamos ninguna pila.',
		pregunta: { t: 'Antes que {nodo} va toda su izquierda. ¿Quién será el último en salir de ella?', opciones: ['{izq}', '{previo}'] }
	},
	'morris.buscaCerca': {
		t: '{llegada} {nodo}. Antes que él va toda su izquierda. El último de ella será {previo}, que no tiene nada a la derecha.',
		porque: 'Cuando salga {previo} tocará volver a {nodo}. Hay que preparar esa vuelta ahora, porque no llevamos ninguna pila.'
	},
	'morris.pone': { t: 'El enlace derecho de {previo} está libre: ahí dejamos un hilo hacia {nodo}. Ya podemos bajar sin perder el camino de vuelta.' },
	'morris.vuelve': { t: '{anterior} ya ha salido. Seguimos por su derecha, que es el hilo que dejamos: volvemos a {nodo}.' },
	'morris.quita': {
		t: 'Buscamos otra vez al último de la izquierda de {nodo}. Es {previo} y ya tenía un hilo hasta aquí: esa rama está hecha y quitamos el hilo.',
		porque: 'El hilo hace dos trabajos: trae de vuelta y avisa de que la izquierda ha terminado. Al quitarlo, {previo} queda como estaba al principio.',
		pregunta: { t: 'Estamos otra vez en {nodo}, que tiene izquierda. ¿Qué toca?', opciones: ['Bajar de nuevo por su izquierda', 'Quitar el hilo que nos ha traído'] }
	},
	'morris.saleTrasVolver': { t: 'Toda la izquierda de {nodo} ha salido ya, así que ahora sale {nodo}.' },
	'morris.fin': {
		t: 'A la derecha de {nodo} no hay nadie: hemos terminado. El árbol está igual que al principio, sin un solo hilo.',
		porque: 'Se ha recorrido entero sin pila y sin memoria aparte. Hilos puestos a la vez, como mucho: {maximo}.'
	}
};
