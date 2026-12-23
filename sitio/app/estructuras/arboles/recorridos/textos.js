const TAREAS = ['Visitarlo', 'Bajar por su izquierda', 'Bajar por su derecha', 'Volver a su padre'];
const EN_NODO = { t: 'Estamos en {nodo}. ¿Qué toca ahora?', opciones: TAREAS };
const EN_PADRE = { t: 'Estamos en {padre}. ¿Qué toca ahora?', opciones: TAREAS };
const PILA = { t: '¿Qué toca ahora con la pila?', opciones: ['Apilar otro nodo', 'Sacar el de arriba y visitarlo'] };
const LISTA = { t: 'El trazo sigue pegado al árbol y el próximo nodo que toca es {nodo}. ¿En qué lista sale ahora?', opciones: ['En preorden', 'En inorden', 'En postorden'] };
const COLA = { t: 'Hay varios nodos en la cola. ¿Cuál sale ahora?' };

export default {
	'vacio': {
		t: 'No hay árbol, así que no hay nada que visitar. El recorrido termina nada más empezar.',
		porque: 'Es el caso más sencillo, y todos los recorridos acaban en él: por debajo de una hoja ya no hay árbol.'
	},

	// ---- Retocar el árbol ---------------------------------------------------------
	'noEsta': { t: 'En el árbol no hay ningún nodo {nombre}.' },
	'colgar.raiz': { t: 'El árbol estaba vacío: {nodo} es su raíz.' },
	'colgar.fin': { t: '{nodo} cuelga ahora de {padre}, por la {lado}.' },
	'colgar.repetido': { t: 'Ya hay un nodo {nodo}. Elige otro nombre para no confundirlos en la salida.' },
	'colgar.ocupado': { t: '{padre} ya tiene un hijo a la {lado}: {hijo}. Elige otro sitio.' },
	'colgar.lleno': { t: 'Con {maximo} nodos el dibujo ya está lleno. Quita alguno para seguir.' },
	'colgar.hondo': { t: 'Por ahí el árbol ya tiene {maximo} niveles y no cabe otro más abajo. Elige otro sitio.' },
	'quitar.hoja': { t: 'Se quita {nodo}. No tiene hijos, así que nadie más se va con él.' },
	'quitar.rama': { t: 'Se quita {nodo} y, con él, todo lo que cuelga: {resto}.' },
	'quitar.fin': { t: '{quedan|Queda|Quedan} {quedan} {quedan|nodo|nodos} en el árbol.' },
	'quitar.vacio': { t: 'Era todo lo que había: el árbol queda vacío.' },

	// ---- En profundidad, con la pila de llamadas ----------------------------------
	'raiz': {
		t: 'Empezamos por la raíz: {nodo} entra en la pila de llamadas. Hemos llegado a él, pero todavía no se ha visitado.',
		porque: 'Visitar un nodo es usar su valor; aquí, escribirlo en la salida. La pila recuerda por dónde íbamos en cada nodo: arriba está el actual y debajo, los que esperan.'
	},
	'volver.sinDer': { t: '{nodo} no tiene nada a la derecha: ha terminado. Sale de la pila y volvemos a {padre}.', pregunta: EN_NODO },
	'volver.todo': { t: 'Con {nodo} ya está todo hecho. Sale de la pila y volvemos a {padre}.' },
	'volver.hoja': { t: '{nodo} no tiene hijos: ha terminado. Sale de la pila y volvemos a {padre}.', pregunta: EN_NODO },

	'pre.visita': {
		t: '{nodo} se visita nada más llegar, antes de mirar qué cuelga de él.', pregunta: EN_NODO,
		porque: '«Pre» quiere decir antes: cada nodo sale antes que todo lo que tiene debajo.'
	},
	'pre.izq': { t: '{padre} ya ha salido. Ahora toda su izquierda: bajamos a {nodo} y {padre} se queda esperando.', pregunta: EN_PADRE },
	'pre.der': { t: 'La izquierda de {padre} está completa. Queda su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'pre.soloDer': { t: '{padre} ya ha salido y no tiene nada a la izquierda. Pasamos a su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'pre.fin': {
		t: '{raiz} termina y la pila queda vacía. El preorden es {salida}.',
		porque: 'Primero la raíz, después su izquierda entera y al final su derecha entera. Lo más que llegó a haber en la pila: {maximo}, uno por cada nivel del árbol.'
	},

	'in.visita': {
		t: 'Todo lo que había a la izquierda de {nodo} ya ha salido. Ahora le toca a {nodo}.', pregunta: EN_NODO,
		porque: '«In» quiere decir en medio: cada nodo sale después de su izquierda y antes de su derecha.'
	},
	'in.visita.sinIzq': { t: 'A la izquierda de {nodo} no hay nadie a quien esperar: {nodo} se visita ya.', pregunta: EN_NODO },
	'in.izq': { t: 'Antes que {padre} va todo lo de su izquierda: bajamos a {nodo} y {padre} se queda esperando.', pregunta: EN_PADRE },
	'in.der': { t: '{padre} ya ha salido. Ahora todo lo de su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'in.soloDer': { t: '{padre} ya ha salido. Le queda lo de su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'in.fin': {
		t: '{raiz} termina y la pila queda vacía. El inorden es {salida}.',
		porque: 'Es el árbol leído de izquierda a derecha, como si todos los nodos cayesen al suelo. Lo más que llegó a haber en la pila: {maximo}, uno por cada nivel.'
	},

	'post.visita': {
		t: 'Todo lo que cuelga de {nodo} ya ha salido. Ahora sí, le toca a {nodo}.', pregunta: EN_NODO,
		porque: '«Post» quiere decir después: cada nodo sale el último de los suyos. Por eso la raíz cierra la lista.'
	},
	'post.visita.hoja': { t: '{nodo} no tiene hijos a los que esperar: se visita ya.', pregunta: EN_NODO },
	'post.izq': { t: '{padre} sale después que todo lo que cuelga de él. Empezamos por su izquierda: bajamos a {nodo}.', pregunta: EN_PADRE },
	'post.der': { t: 'La izquierda de {padre} está completa, pero aún falta su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'post.soloDer': { t: '{padre} no tiene nada a la izquierda, pero aún falta su derecha: bajamos a {nodo}.', pregunta: EN_PADRE },
	'post.fin': {
		t: '{raiz} termina y la pila queda vacía. El postorden es {salida}.',
		porque: 'Primero toda la izquierda, después toda la derecha y la raíz al final. Lo más que llegó a haber en la pila: {maximo}, uno por cada nivel del árbol.'
	},

	// ---- En profundidad, con una pila propia --------------------------------------
	'pila.fin': {
		t: 'La pila está vacía: no queda nadie pendiente. Sale lo mismo que con las llamadas: {salida}.',
		porque: 'Con la recursión también hay una pila, pero se lleva sola. Aquí apilamos y sacamos nosotros. Lo más que llegó a tener: {maximo}.'
	},

	'pre.pila.raiz': { t: 'Esta vez la pila la llevamos nosotros: guarda los nodos ya descubiertos que esperan su visita. Entra la raíz, {nodo}.' },
	'pre.pila.sale': { t: 'Sale el de arriba, {nodo}, y se visita en el momento.' },
	'pre.pila.hoja': { t: 'Sale el de arriba, {nodo}, y se visita. No tiene hijos que apilar.' },
	'pre.pila.der': {
		t: 'De los dos hijos de {nodo}, se apila primero el derecho: {hijo}.',
		porque: 'De una pila sale antes lo último que entró. Para que la izquierda salga primero, tiene que entrar la segunda.',
		pregunta: { t: '{nodo} tiene dos hijos y hay que apilarlos. ¿Cuál entra primero?', opciones: ['El derecho', 'El izquierdo'] }
	},
	'pre.pila.izq': { t: 'Encima se apila el izquierdo, {hijo}. Al quedar arriba, será el próximo en salir.' },
	'pre.pila.unico': { t: '{nodo} tiene un solo hijo, {hijo}, que entra en la pila.' },

	'in.pila.raiz': { t: 'Esta vez la pila la llevamos nosotros: guarda los nodos que esperan a que salga su izquierda. Entra la raíz, {nodo}.' },
	'in.pila.baja': { t: '{padre} no puede salir antes que su izquierda. Bajamos a {nodo} y se apila encima.', pregunta: PILA },
	'in.pila.sale': { t: '{nodo} no tiene nada a la izquierda: sale de la pila y se visita.', pregunta: PILA },
	'in.pila.sinDer': {
		t: '{anterior} no tiene nada a la derecha. Sale el siguiente de la pila, {nodo}, y se visita.', pregunta: PILA,
		porque: '{nodo} estaba esperando a que saliera toda su izquierda, y {anterior} era lo último de ella.'
	},
	'in.pila.der': { t: '{padre} ya ha salido y tiene algo a la derecha: {nodo} entra en la pila.', pregunta: PILA },

	'post.pila.raiz': { t: 'Esta vez la pila la llevamos nosotros: guarda los nodos que esperan a que salga lo que cuelga de ellos. Entra la raíz, {nodo}.' },
	'post.pila.baja': { t: '{padre} no puede salir antes que su izquierda. Bajamos a {nodo} y se apila encima.', pregunta: PILA },
	'post.pila.der': {
		t: 'Arriba de la pila está {padre}, pero no puede salir: aún falta su derecha. Se apila {nodo} encima.', pregunta: PILA,
		porque: 'Se mira el de arriba sin sacarlo. Solo sale si no tiene derecha o si acabamos de volver de ella.'
	},
	'post.pila.hoja': { t: '{nodo} no tiene hijos a los que esperar: sale de la pila y se visita.', pregunta: PILA },
	'post.pila.sinDer': { t: 'Arriba de la pila está {nodo}. Su izquierda ya ha salido y a la derecha no tiene nada: sale y se visita.', pregunta: PILA },
	'post.pila.sale': {
		t: 'Arriba de la pila está {nodo}. Lo último que ha salido es {ultimo}, su hijo derecho: ya no espera a nadie. Sale y se visita.', pregunta: PILA,
		porque: 'Hay que recordar cuál fue el último en salir. Sin ese dato bajaríamos por la derecha una y otra vez, sin terminar nunca.'
	},

	// ---- Por niveles --------------------------------------------------------------
	'niv.raiz': {
		t: 'La raíz, {nodo}, entra en la cola. Los que lleguen se pondrán detrás, a la derecha.',
		porque: 'Aquí no sirve una pila: hay que atender a los nodos en el mismo orden en que se descubren, y eso es una cola.'
	},
	'niv.sale': { t: 'Sale de la cola el primero, {nodo}, y se visita.', pregunta: COLA },
	'niv.sale.hoja': { t: 'Sale de la cola el primero, {nodo}, y se visita. No tiene hijos que añadir.', pregunta: COLA },
	'niv.izq': { t: '{hijo}, el hijo izquierdo de {nodo}, se pone al final de la cola.' },
	'niv.der': { t: '{hijo}, el hijo derecho de {nodo}, se pone al final de la cola.' },
	'niv.hojas': { t: 'Ninguno de los que quedan en la cola tiene hijos. Salen uno tras otro, en el mismo orden: {hojas}.' },
	'niv.nivel': {
		t: 'Ya ha salido un nivel entero: {nivel}. En la cola está justo el siguiente, completo y en orden: {cola}.',
		porque: 'Cada nodo pone a sus hijos en la cola al salir. Cuando sale el último de un nivel, ya han entrado todos los del siguiente, y nadie más.'
	},
	'niv.fin': {
		t: 'La cola está vacía: no queda nadie. Por niveles salen {salida}.',
		porque: 'Se lee como un texto: de arriba abajo y, en cada nivel, de izquierda a derecha. Lo más que llegó a haber en la cola: {maximo}.'
	},

	// ---- Los tres a la vez --------------------------------------------------------
	'vuelta.inicio': { t: 'Un trazo va a rodear el árbol pegado a las ramas. Empieza a la izquierda de {raiz} y tocará cada nodo tres veces.' },
	'vuelta.izq': {
		t: 'El trazo llega a {nodo} por la izquierda, antes de rodear lo que cuelga de él: {nodo} sale en preorden.', pregunta: LISTA
	},
	'vuelta.abajo': {
		t: 'El trazo pasa por debajo de {nodo}, entre su izquierda y su derecha: {nodo} sale en inorden.', pregunta: LISTA
	},
	'vuelta.der': {
		t: 'El trazo sube por la derecha de {nodo}, con todo lo suyo ya rodeado: {nodo} sale en postorden.', pregunta: LISTA
	},
	'vuelta.fin': {
		t: 'Con una sola vuelta han salido los tres recorridos.',
		porque: 'El camino es siempre el mismo. Lo único que cambia de un recorrido a otro es en cuál de los tres toques se visita el nodo.'
	}
};
