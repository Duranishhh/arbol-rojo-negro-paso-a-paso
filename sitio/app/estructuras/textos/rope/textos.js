const POR_DONDE = {
	t: 'Buscamos la posición {quedan} y llegamos a un nodo de peso {peso}. ¿Por dónde se baja?',
	opciones: ['Por la izquierda, buscando la {quedan}', 'Por la derecha, buscando la {quedan}', 'Por la derecha, descontando antes el peso']
};
const QUE_LADO = {
	t: 'En el trozo que hay que cortar, el corte deja {dentro} {dentro|letra|letras} antes. El peso de su raíz es {peso}. ¿Qué lado queda entero?',
	opciones: ['El izquierdo', 'El derecho', 'Los dos']
};
const QUE_PESO = { t: 'Unimos {izq} con {der} mediante un nodo nuevo. ¿Qué peso lleva?' };

export default {
	'nueva': {
		t: 'Repartimos {texto} en hojas cortas. Letras: {letras}. Hojas: {hojas}. Los nodos de encima dirán por dónde bajar.',
		porque: 'Aquí las hojas son cortísimas para que quepan en el dibujo. En un programa de verdad, cada una guarda cientos de letras.'
	},
	'nueva.hoja': { t: 'El texto {texto} cabe en una sola hoja, así que no hace falta ningún nodo encima.' },
	'tope': { t: 'No se puede: en este dibujo caben como mucho {letras} letras y {hojas} hojas. Borra una palabra entera o empieza con otro texto.' },
	'fuera': { t: 'La posición {posicion} se sale del texto: ahora mide {largo} y las posiciones se cuentan desde 0.' },

	// ---- Leer -------------------------------------------------------------------------------
	'leer.izquierda': {
		t: 'Buscamos la posición {quedan} y el peso es {peso}. Es menor, así que está entre las letras de la izquierda. Bajamos por ahí.', caso: 'A la izquierda',
		porque: 'El peso dice cuántas letras hay a la izquierda del nodo. Como se empieza a contar en 0, son las posiciones menores que el peso.',
		pregunta: POR_DONDE
	},
	'leer.derecha': {
		t: 'Buscamos la posición {quedan} y el peso es {peso}. No es menor, así que está a la derecha. Bajamos por ahí y descontamos las letras de la izquierda: {quedan} − {peso} = {resto}.', caso: 'A la derecha',
		porque: 'Cada trozo cuenta sus letras desde 0. Al pasar a la derecha dejamos atrás todas las de la izquierda, así que hay que restarlas.',
		pregunta: POR_DONDE
	},
	'leer.hoja': {
		t: 'Llegamos a una hoja, {hoja}. Su posición {quedan} es {letra}. Nodos por los que hemos pasado: {veces}.',
		porque: 'No se ha leído ninguna otra letra. Si el árbol es bajo, en un texto de un millón de letras bastan unos pocos saltos.'
	},

	// ---- Cortar -----------------------------------------------------------------------------
	'partir.vacia': { t: 'La cuerda está vacía: no hay nada que partir.' },
	'partir.borde': { t: 'En la posición {posicion} no hay nada que cortar: una de las dos cuerdas quedaría vacía.' },
	'partir.marca': { t: 'Queremos dos cuerdas: una con las letras de antes de la posición {posicion} y otra con el resto. El corte va por la línea.' },
	'corte.izquierda': {
		t: 'El corte deja {dentro} {dentro|letra|letras} antes, menos que el peso, {peso}: pasa por la izquierda. Quitamos el nodo, y su lado derecho, {suelto}, queda suelto y entero.', caso: 'Por la izquierda',
		pregunta: QUE_LADO
	},
	'corte.derecha': {
		t: 'El corte deja {dentro} letras antes, más que el peso, {peso}: pasa por la derecha. Quitamos el nodo, su lado izquierdo, {suelto}, queda suelto, y descontamos sus letras: {dentro} − {peso} = {resto}.', caso: 'Por la derecha',
		porque: 'Las letras del trozo suelto ya han quedado antes del corte. En lo que falta por cortar solo hay que contar el resto.',
		pregunta: QUE_LADO
	},
	'corte.justo': {
		t: 'El corte deja {dentro} {dentro|letra|letras} antes, justo el peso: pasa entre los dos lados. Quitamos el nodo y los dos quedan enteros.', caso: 'Justo en medio',
		porque: 'Es el caso con suerte: el corte cae entre dos hojas y no hay que partir ninguna.',
		pregunta: QUE_LADO
	},
	'corte.hoja': {
		t: 'El corte cae dentro de la hoja {hoja}. La partimos en dos: {primera} y {segunda}.',
		porque: 'Es el único momento en que se copian letras, y solo las de una parte de esa hoja. Todo lo demás son nodos que se quitan y se ponen.'
	},
	'corte.une': {
		t: 'A la {lado} del corte hay trozos sueltos. Unimos {izq} con {der}: el nodo nuevo pesa {peso}, las letras de su lado izquierdo.',
		pregunta: QUE_PESO
	},
	'partir.fin': {
		t: 'Ya hay dos cuerdas: {primera} y {segunda}. Nodos nuevos que han hecho falta: {creados}.',
		porque: 'Los trozos por los que no pasa el corte no cambian por dentro: solo cuelgan de otro sitio.'
	},
	'corte.desmonta': {
		t: 'Cortamos por la posición {posicion}, igual que al partir. Nodos que atraviesa el corte y se quitan: {quitados}. Lo demás queda en trozos enteros.'
	},
	'corte.reune': { t: 'Unimos los trozos sueltos, cada uno en su lado del corte. Nodos nuevos: {cuantos}.' },

	// ---- Unir ---------------------------------------------------------------------------------
	'unir': {
		t: 'Unimos {izq} con {der} mediante un nodo nuevo. Su peso es {peso}, las letras del lado izquierdo. No se copia ninguna.',
		porque: 'Por largos que sean los dos textos, unirlos es crear un solo nodo. En un arreglo habría que copiar al menos uno de los dos.',
		pregunta: QUE_PESO
	},
	'unir.antes': { t: 'Antes volvemos a unir las dos cuerdas, {izq} y {der}. Basta un nodo nuevo de peso {peso}.', pregunta: QUE_PESO },
	'unir.una': { t: 'Solo hay una cuerda: no hay nada que unir. Para tener dos, pártela primero.' },

	// ---- Insertar -----------------------------------------------------------------------------
	'insertar.primera': { t: 'La cuerda estaba vacía. Su primera hoja es {texto}, y no hace falta ningún nodo encima.' },
	'insertar.principio': { t: 'Ponemos {texto} al principio del todo, en una hoja nueva. No hay que cortar nada.', caso: 'Al principio' },
	'insertar.final': { t: 'Ponemos {texto} al final del todo, en una hoja nueva. No hay que cortar nada.', caso: 'Al final' },
	'insertar.marca': { t: 'Queremos poner {texto} en la posición {posicion}. Hay que abrir la cuerda por ahí: un corte y dos uniones.', caso: 'En medio' },
	'insertar.hoja': { t: 'El texto nuevo, {texto}, es una hoja suelta entre las dos cuerdas.' },
	'insertar.une': { t: 'Primera unión: {izq} con {der}. El nodo nuevo pesa {peso}, las letras de su lado izquierdo.', pregunta: QUE_PESO },
	'insertar.fin': {
		t: 'Segunda unión, con el resto. El nodo pesa {peso} y vuelve a haber una sola cuerda. Letras que habría que haber movido en un arreglo normal: {siguen}.',
		pregunta: QUE_PESO
	},

	// ---- Borrar --------------------------------------------------------------------------------
	'borrar.marca': { t: 'Para borrar {texto} hacen falta dos cortes, uno a cada lado. Después se une lo que queda.', caso: 'En medio' },
	'borrar.punta': { t: 'Para borrar {texto}, que está en una punta del texto, basta un corte. Después no habrá nada que unir.', caso: 'En una punta' },
	'borrar.todo': { t: 'Vamos a borrar {texto}, que es todo el texto. No hay que cortar nada.', caso: 'Entero' },
	'borrar.suelta': { t: 'Quitamos {texto}, que había quedado en un trozo aparte. Lo demás no se toca.' },
	'borrar.vacia': { t: 'Quitamos la cuerda entera de una vez y se queda vacía.' },
	'borrar.fin': {
		t: 'Unimos lo que había a los lados. El nodo nuevo pesa {peso}. Letras que habría que haber movido en un arreglo normal: {siguen}.',
		pregunta: QUE_PESO
	},

	// ---- Reequilibrar ---------------------------------------------------------------------------
	'equilibrar.nada': { t: 'Para reequilibrar hacen falta al menos dos hojas. Aquí no hay ningún nodo que recolocar.' },
	'equilibrar.ya': { t: 'La altura es {altura}. Para las hojas que hay, {hojas}, no existe un árbol más bajo, así que se queda como está.' },
	'equilibrar.mira': { t: 'De la raíz a la hoja más lejana hay {antes} saltos. Para {hojas} hojas bastaría con {minima}, así que vale la pena rehacer el árbol.' },
	'equilibrar.recoge': {
		t: 'Tiramos los nodos y dejamos las hojas sueltas, en su orden.',
		porque: 'Los nodos no guardan texto, solo indican el camino. Se pueden tirar y volver a hacer mejor sin perder ni una letra.'
	},
	'equilibrar.parejas': { t: 'Unimos cada trozo con su vecino, de izquierda a derecha. Había {trozos} trozos y quedan {quedan}.' },
	'equilibrar.impar': { t: 'Unimos cada trozo con su vecino, de izquierda a derecha. El último no tiene pareja y espera. Había {trozos} trozos y quedan {quedan}.' },
	'equilibrar.raiz': {
		t: 'Una última unión y vuelve a haber un solo árbol. La altura ha bajado de {antes} a {altura}, y no se ha copiado ninguna letra.',
		porque: 'No se hace tras cada cambio, porque obliga a pasar por todas las hojas. Se espera a que el árbol esté demasiado alto para lo que guarda.'
	}
};
