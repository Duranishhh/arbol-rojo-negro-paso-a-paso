const CURSOR = {
	t: '{valor} ha entrado en la cubeta {suya} y el cursor está en la {antes}. ¿Qué hace el cursor?',
	opciones: ['Retrocede hasta la cubeta de {valor}', 'Se queda donde está']
};

const QUE_CUBETA = '{valor} tiene un {suya}. ¿En qué cubeta cae?';

export default {
	// ---- Comunes ----
	'vacia': { t: 'No espera ninguna tarea: no hay nada que extraer.' },
	'tope': { t: 'El dibujo admite {maximo} tareas: {valor} se queda fuera. En la memoria cabrían más.' },
	'insertar.llega': { t: 'Llega la tarea {valor} con un {suya}. Ese número es su prioridad y dice a qué cubeta tiene que ir.' },
	'adelantar.nadie': { t: 'Esa tarea no está esperando: no hay número que bajar.' },
	'adelantar.no': {
		t: '{valor} tiene un {suya}, y {nueva} no es menor. Adelantar es bajar el número, así que todo sigue igual.'
	},
	'adelantar.sale': {
		t: 'El número de {valor} baja de {antes} a {suya}. La cubeta {cubeta} ya no es la suya: sale de ella para cambiarse.',
		porque: 'Con un número menor, la tarea saldrá antes. En los libros se llama «disminuir la clave», y el algoritmo de Dijkstra lo usa cada vez que encuentra un camino más corto.'
	},

	// ---- Una por número ----
	'cubetas.entra': {
		t: '{valor} va directa a la cubeta {cubeta}, que estaba vacía. No se ha comparado con ninguna otra tarea.',
		porque: 'El propio número dice el sitio. Cuesta lo mismo con diez tareas que con un millón.'
	},
	'cubetas.entra.detras': {
		t: '{valor} va directa a la cubeta {cubeta} y se pone detrás de {delante}, que ya estaba.',
		porque: 'En una cubeta todas tienen el mismo número. Para que salgan por orden de llegada, basta con entrar por el final.'
	},
	'cubetas.sinCubeta': {
		t: '{valor} trae un {suya}, pero solo hay cubetas de la 0 a la {ultima}. No tiene sitio y se queda fuera.', caso: 'No hay cubeta',
		porque: 'Hace falta una cubeta por cada número posible. Por eso solo sirve si los números son enteros, pequeños y se conocen de antemano.'
	},
	'cubetas.cursor.retrocede': {
		t: 'El cursor retrocede de la cubeta {antes} a la {suya}, donde acaba de entrar {valor}. Si no, se la saltaría.',
		porque: 'El cursor promete que en las cubetas anteriores no hay nada. Si algo entra ahí, la promesa se arregla llevándolo hasta esa cubeta.',
		pregunta: CURSOR
	},
	'cubetas.cursor.quieto': {
		t: '{valor} no ha entrado en ninguna cubeta anterior a la {antes}. Esas siguen vacías, así que el cursor no se mueve.',
		porque: 'El cursor no señala siempre a la menor. Solo asegura que antes de él no hay nada, y con eso basta para saber desde dónde buscar.',
		pregunta: CURSOR
	},
	'cubetas.avanza': { t: 'La cubeta {vacia} está vacía: el cursor avanza a la {cubeta}.' },
	'cubetas.avanza.varias': {
		t: 'También están vacías las cubetas {vacias}. El cursor las recorre una a una y llega a la {cubeta}.',
		porque: 'Este recorrido es todo el coste de extraer. Con muchas cubetas y pocas tareas, casi todo el tiempo se va en mirar cubetas vacías.'
	},
	'cubetas.sale': {
		t: 'La cubeta {cubeta} es la primera con tareas: aquí está el número menor. Sale {valor}, que va por delante de {siguiente}.',
		porque: 'Ninguna tarea se ha comparado con otra. El orden de las cubetas ya es el orden de los números.',
		pregunta: { t: 'El cursor está en la cubeta {cubeta}, que tiene tareas. ¿Cuál sale?' }
	},
	'cubetas.sale.unica': {
		t: 'La cubeta {cubeta} es la primera con tareas: aquí está el número menor. Sale {valor}, la única que había en ella.',
		porque: 'El cursor se queda en esta cubeta. La próxima vez se buscará desde aquí, porque antes no hay nada.'
	},

	// ---- Montículo radix ----
	'radix.entra': {
		t: '{valor} tiene un {suya} y va a la cubeta {cubeta}, que guarda {tramo}. Dentro no hace falta ningún orden.',
		porque: 'Ordenarlas ahora sería adelantar trabajo. Solo hay que separarlas si a la cubeta le llega el turno y guarda más de un número.',
		pregunta: { t: QUE_CUBETA }
	},
	'radix.baja': {
		t: 'Llega {valor} con un {suya}, pero ya ha salido una tarea con un {suelo}. No puede entrar: ninguna cubeta guarda números por debajo del suelo.', caso: 'Por debajo del suelo',
		porque: 'Es el precio de este montículo: lo que entra nunca puede ser menor que lo último que salió. En el algoritmo de Dijkstra, que busca caminos cortos, se cumple solo: alargar un camino no lo hace más corto.'
	},
	'radix.grande': { t: '{valor} trae un {suya}, y la última cubeta llega hasta el {mayor}. No tiene sitio y se queda fuera.', caso: 'No hay cubeta' },
	'radix.adelantar.baja': {
		t: '{valor} no puede bajar a {nueva}: ya ha salido una tarea con un {suelo}, y nada puede quedar por debajo del suelo.', caso: 'Por debajo del suelo'
	},
	'radix.adelantar.misma': { t: 'El número de {valor} baja de {antes} a {suya}. La cubeta {cubeta} guarda {tramo}, así que no tiene que moverse.', caso: 'Misma cubeta' },
	'radix.busca': {
		t: 'La primera cubeta con tareas es la {cubeta}, que guarda {tramo}. Tiene varias, y todavía no se sabe cuál es la menor.'
	},
	'radix.busca.una': { t: 'La primera cubeta con tareas es la {cubeta}, y solo tiene a {valor}. Con un {suya}, es la menor de todas.' },
	'radix.busca.iguales': { t: 'La primera cubeta con tareas es la {cubeta}, que guarda solo el {suya}. Todas las suyas son iguales: no hay nada que comparar.' },
	'radix.menor.solas': { t: 'Se comparan las {cuantas} tareas de la cubeta {cubeta}, y el número menor es el {suya}. En las demás cubetas no hay ninguna.' },
	'radix.menor': {
		t: 'Se comparan las {cuantas} tareas de la cubeta {cubeta}, y el número menor es el {suya}. Las cubetas siguientes no se miran.',
		porque: 'Los tramos van seguidos y en orden: cualquier número de una cubeta siguiente es mayor que todos los de esta.',
		pregunta: { t: 'Hay varias tareas en la cubeta {cubeta} y también en alguna de después. ¿Dónde puede estar el número menor?', opciones: ['Solo en la {cubeta}', 'También en las de después'] }
	},
	'radix.tramos': {
		t: 'El suelo sube a {suya}: nada menor podrá entrar. Las cubetas anteriores a la {cubeta} se reparten lo que queda de su tramo, del {suya} al {fin}.',
		porque: 'Las dos primeras guardan un solo número y las demás, cada una hasta el doble que la anterior. Cerca del suelo se distingue bien; lejos, basta con amontonar.'
	},
	'radix.tramos.una': { t: 'El suelo sube a {suya}: nada menor podrá entrar. Era el último número de la cubeta {cubeta}: ahora lo guarda la 0, y la {cubeta} se queda sin tramo.' },
	'radix.reparte': {
		t: '{valor} tiene un {suya}: pasa a la cubeta {cubeta}, que ahora guarda {tramo}.',
		porque: 'Al repartir, una tarea siempre va a una cubeta de número más bajo. Como hay pocas cubetas, cada tarea se mueve pocas veces antes de salir.',
		pregunta: { t: QUE_CUBETA }
	},
	'radix.reparte.suelo': { t: '{valor} tiene un {suya}, igual que el suelo: pasa a la cubeta 0.' },
	'radix.sale': { t: 'La cubeta 0 solo guarda el {suya}, que es el número menor. Sale {valor}.' },
	'radix.sale.directa': {
		t: 'Hay tareas en la cubeta 0, que solo guarda el {suya}: nada puede ser menor. Sale {valor}, sin comparar ni repartir.', caso: 'Sin reparto'
	},
	'radix.vaciar': { t: 'Se quitan todas las tareas y el suelo vuelve a 0. Las cubetas recuperan sus tramos del principio.' }
};
