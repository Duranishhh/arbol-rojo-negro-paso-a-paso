export default {
	idea: 'Un árbol de búsqueda por pisos: cada nodo sabe en qué nivel está, y dos arreglos muy cortos mantienen el orden de los pisos.',
	analogia: 'Como las cajas de un almacén. En cada balda caben dos cajas juntas; si llega una tercera, la del centro sube a la balda de encima.',
	partes: [
		['Nivel', 'Un número por nodo. Abajo del todo es 1 y un hueco cuenta como 0. Se parece a la altura, pero dos nodos unidos pueden compartirlo.'],
		['Enlace horizontal', 'El que une dos nodos del mismo nivel. Solo puede ir hacia la derecha, y nunca hay dos seguidos.'],
		['Torcer', 'Si un enlace horizontal va hacia la izquierda, un giro le da la vuelta. En inglés, skew.'],
		['Partir', 'Si hay dos enlaces horizontales seguidos, un giro sube de nivel al nodo del centro. En inglés, split.'],
		['Bajar de nivel', 'Solo al eliminar: un nodo que se queda dos niveles por encima de un hijo baja uno.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'En cada nivel se pasa por dos nodos como mucho, así que ningún camino mide más del doble que otro.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y volver: en cada nodo, torcer y después partir.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'En cada nodo de la vuelta hay cinco comprobaciones como mucho: tres de torcer y dos de partir.' }
	],
	memoria: 'un nivel por nodo: un número pequeño, algo más que el color de un rojo-negro.',
	usos: [
		'Para aprender a eliminar en un árbol equilibrado sin perderse entre casos.',
		'Bibliotecas pequeñas en las que importa que el código sea corto y fácil de revisar.'
	],
	evitar: [
		'Si la velocidad es lo primero: un rojo-negro clásico hace menos giros.',
		'Si casi solo se busca: un AVL queda algo más bajo.',
		'Si no importa el orden: una tabla hash suele ser más rápida.'
	],
	errores: [
		'Partir antes de torcer. Con un enlace hacia la izquierda en medio, la fila no se ve entera.',
		'Al eliminar, torcer y partir una sola vez. La fila puede tener hasta seis nodos: hacen falta tres intentos de torcer y dos de partir.',
		'Olvidar que, cuando un nodo baja, su hijo derecho puede tener que bajar con él.',
		'Confundir el nivel con la profundidad: el nivel se cuenta desde abajo.',
		'Verlo como algo distinto del rojo-negro inclinado. Es la misma idea en espejo: su enlace horizontal hacia la derecha es allí un rojo a la izquierda.'
	]
};
