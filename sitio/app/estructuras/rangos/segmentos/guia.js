export default {
	idea: 'Un árbol en el que cada nodo resume un tramo del arreglo y sus dos hijos, las dos mitades. Cualquier tramo se junta con unos pocos nodos.',
	analogia: 'Como el recuento de unas elecciones: hay un total por mesa, por barrio, por ciudad y por país. Para saber cuánto suman dos barrios no se vuelven a contar las papeletas.',
	partes: [
		['Hoja', 'Un nodo sin hijos. Cubre una sola posición y guarda su valor.'],
		['Los demás nodos', 'Guardan el resumen de su tramo: la suma, el menor… Se calcula con sus dos hijos.'],
		['Raíz', 'El nodo de arriba. Resume el arreglo entero.'],
		['Dentro, fuera o a medias', 'Los tres casos al preguntar. Dentro, se toma; fuera, se descarta; a medias, se miran las dos mitades.'],
		['Etiqueta', 'Solo en el árbol perezoso: lo que un nodo ya ha sumado, pero todavía les debe a sus hijos.']
	],
	costes: [
		{ operacion: 'Preguntar por un tramo', mejor: '1', medio: 'log n', peor: 'log n', porque: 'En cada nivel solo se baja por los dos bordes del tramo.' },
		{ operacion: 'Cambiar un valor', medio: 'log n', peor: 'log n', porque: 'Se rehace un nodo por nivel.' },
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Una cuenta por nodo, y hay casi el doble de nodos que de valores.' }
	],
	memoria: 'casi el doble de nodos que de valores. Guardado en un arreglo como el del montículo puede dejar huecos, y se reservan hasta cuatro casillas por valor.',
	usos: [
		'El mínimo, el máximo o la suma de cualquier periodo, con datos que cambian todo el rato: precios, temperaturas, ventas.',
		'Agendas y reservas: sumar una plaza a todos los días de una estancia y saber cuál va más lleno.',
		'Calcular el área que cubren muchos rectángulos que se pisan.'
	],
	evitar: [
		'Si los datos no cambian: las sumas prefijas responden con una resta, y la tabla de potencias de dos hace lo mismo con el mínimo.',
		'Si solo hacen falta sumas y cambiar valores sueltos: el árbol de Fenwick ocupa la mitad y es más corto de escribir.'
	],
	errores: [
		'Devolver un 0 desde los nodos que caen fuera cuando se busca el mínimo. Tiene que ser infinito, para que nunca gane.',
		'Cambiar una hoja y olvidar rehacer los nodos de encima.',
		'En el árbol perezoso, bajar por un nodo sin entregar antes su etiqueta.',
		'Sumar el cambio una sola vez a un nodo que cubre muchas posiciones: hay que contarlo por cada una.',
		'Reservar solo el doble de casillas al guardarlo en un arreglo. Si el número de valores no es 2, 4, 8, 16…, puede no bastar.',
		'Confundirlo con otro árbol del mismo nombre que se usa en geometría y guarda intervalos.'
	]
};
