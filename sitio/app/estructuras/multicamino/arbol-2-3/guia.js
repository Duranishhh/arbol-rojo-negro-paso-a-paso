export default {
	idea: 'Un árbol de búsqueda con sitio para una o dos claves en cada nodo. Cuando a un nodo le llega una tercera clave, no crece hacia abajo: se parte y empuja una hacia arriba.',
	analogia: 'Una torre que gana pisos por la azotea: cada vez que hace falta otro, se pone encima. Desde lo alto hasta el suelo hay los mismos pisos por cualquier escalera.',
	partes: [
		['Clave', 'Cada uno de los valores guardados. Aquí un nodo puede tener una o dos.'],
		['2-nodo', 'Un nodo con una clave. Si no es una hoja, tiene dos hijos: a la izquierda lo menor y a la derecha lo mayor.'],
		['3-nodo', 'Un nodo con dos claves. Si no es una hoja, tiene tres hijos, y el del medio guarda lo que va entre las dos claves.'],
		['Hoja', 'Un nodo sin hijos. Todas las hojas están al mismo nivel, siempre.'],
		['Nodo desbordado', 'Tres claves en el mismo nodo. Solo dura un momento: enseguida se parte en dos.'],
		['Hueco', 'Un nodo que se ha quedado sin claves al eliminar. También dura un momento.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Se visita un nodo por nivel. Con un millón de claves hay entre 13 y 19 niveles.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta la hoja y, en el peor caso, partir un nodo por nivel al volver.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Igual, pero uniendo nodos. En cuanto un hermano presta, se acaba.' },
		{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n' }
	],
	memoria: 'si se reserva sitio para dos claves y tres hijos en todos los nodos, parte queda sin usar. Es una de las razones para guardarlo como árbol rojo-negro.',
	usos: [
		'Entender el árbol 2-3-4, el árbol B y el rojo-negro: los tres repiten estas mismas ideas.',
		'El rojo-negro inclinado y el árbol AA son árboles 2-3 escritos con nodos de una sola clave.',
		'Las secuencias de la biblioteca estándar de Haskell usan por dentro nodos de dos y de tres hijos.'
	],
	evitar: [
		'Para programarlo tal cual: hay que manejar dos clases de nodo. Un rojo-negro hace lo mismo con una sola.',
		'En disco, un árbol B aprovecha mejor cada lectura.',
		'Si no importa el orden, una tabla hash suele bastar.'
	],
	errores: [
		'Creer que crece por las hojas. Las claves entran por abajo, pero los niveles nuevos aparecen siempre arriba.',
		'Pasar una clave directamente de un hermano a otro. Tiene que dar la vuelta por el padre.',
		'Mover claves entre nodos con hijos y olvidarse de mover también el hijo.',
		'Dejar un nodo con tres claves al terminar. Solo es válido a mitad de una inserción.',
		'Mezclar definiciones: en algunos libros los datos están solo en las hojas y los demás nodos solo guían.'
	]
};
