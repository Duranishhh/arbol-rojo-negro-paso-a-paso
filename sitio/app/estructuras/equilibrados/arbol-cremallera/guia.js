export default {
	idea: 'Un árbol de búsqueda donde una moneda decide la altura de cada nodo, y donde un camino se abre en dos para dejar sitio al que llega.',
	analogia: 'Como la cremallera de una chaqueta. Al insertar, el nodo nuevo es el tirador: baja y separa los dientes, menores a un lado y mayores al otro. Al eliminar, los dos lados se vuelven a encajar, diente a diente.',
	partes: [
		['Rango', 'Las caras que salen antes de la primera cruz. Es el número pequeño junto a cada nodo. Cuanto mayor, más arriba va.'],
		['Desempate', 'Con el mismo rango, el menor va arriba. Por eso un hijo derecho puede tener el rango de su padre, y uno izquierdo no.'],
		['Abrir la cremallera', 'Al insertar, el camino que queda por debajo del nodo nuevo se reparte entre menores y mayores que él.'],
		['Cerrar la cremallera', 'Al eliminar, las dos ramas del nodo se unen de arriba abajo, con el mayor rango primero.'],
		['Forma única', 'Con los mismos valores y los mismos rangos sale siempre el mismo árbol, en cualquier orden de llegada.'],
		['Vista por rangos', 'Cada nodo se dibuja a la altura de su rango. Recuerda a una lista por saltos, y es que en el fondo son lo mismo: el rango hace de altura de la torre.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'n', porque: 'De media, la profundidad de un nodo no pasa de una vez y media la que tendría en un árbol perfecto. El peor caso pide una suerte pésima con la moneda.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'n', porque: 'Casi todo es bajar hasta el sitio. De media, solo cambian unos pocos enlaces, tenga el árbol los nodos que tenga.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n', porque: 'Encontrar el nodo y cerrar la cremallera, que de media también son unos pocos enlaces.' }
	],
	memoria: 'un número muy pequeño por nodo: el rango cabe en unos pocos bits.',
	usos: [
		'Conjuntos ordenados en memoria, como alternativa a la lista por saltos: el mismo reparto con un solo nodo por valor.',
		'Para entender que un árbol y una lista por saltos pueden ser dos dibujos de la misma idea.',
		'Es reciente, de Tarjan, Levy y Timmel, y se ve sobre todo en trabajos de investigación.'
	],
	evitar: ['Si hace falta una garantía firme en cada operación: un AVL o un rojo-negro no dependen de la suerte.', 'Si no importa el orden: una tabla hash suele ser más rápida.'],
	errores: [
		'Tratar los empates igual a los dos lados. A la derecha se permiten; a la izquierda, no.',
		'Creer que se baja siempre hasta el fondo. Se para en el primer nodo que tiene que quedar por debajo del nuevo.',
		'Volver a sortear el rango al mover un nodo. Se sortea una vez, al insertarlo, y ya no cambia.',
		'Repartir los nodos uno a uno, también los de fuera del camino. Cada nodo del camino se lleva consigo la rama que ya tenía en su lado.',
		'Confundirlo con un treap. Allí las prioridades casi nunca se repiten y se colocan con giros; aquí los rangos se repiten mucho y no se gira.'
	]
};
