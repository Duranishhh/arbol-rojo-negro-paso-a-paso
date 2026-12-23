export default {
	idea: 'En cada casilla de la tabla caben varias claves. Cuando una casilla se llena, las que sobran van a un sitio aparte: el desbordamiento.',
	analogia: 'Como un aparcamiento con varias plazas por vivienda. Si llegan más coches de los que caben, los demás van al solar de al lado, y para encontrarlos hay que mirar en los dos sitios.',
	partes: [
		['Cubeta', 'Una casilla de la tabla con varias plazas. Le tocan las claves que dan el mismo resto.'],
		['Plaza', 'Sitio para una sola clave. Dentro de una cubeta da igual cuál se ocupe, así que se usa la primera libre.'],
		['Desbordamiento', 'Donde van las claves que no caben en su cubeta. Puede ser una zona común para todas o páginas propias de cada una.'],
		['Página', 'Un bloque que el disco lee de una vez. En esa variante cada cubeta empieza siendo una página, y las de desbordamiento cuelgan de ella por enlaces.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Casi siempre basta con una cubeta. Si hay muchas claves desbordadas, hay que recorrerlas.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Primero hay que comprobar que la clave no esté ya.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n', porque: 'Además de encontrarla, puede haber que traer otra clave del desbordamiento.' }
	],
	memoria: 'todas las plazas de las cubetas, aunque estén vacías, y además el desbordamiento.',
	usos: [
		'Índices de bases de datos: cada cubeta es una página del disco, y una sola lectura trae todas sus claves.',
		'Punto de partida de las tablas que crecen poco a poco, como el hash extensible y el lineal.',
		'Tablas en memoria con cubetas pequeñas, donde las claves vecinas se leen juntas.'
	],
	evitar: [
		'Si la cantidad de claves crece mucho: el número de cubetas es fijo y el desbordamiento no para de crecer.',
		'Si muchas claves caen en la misma cubeta: más plazas lo alivian, pero no lo arreglan.'
	],
	errores: [
		'Parar la búsqueda al terminar una cubeta llena: la clave puede estar en el desbordamiento.',
		'Eliminar en una cubeta llena y dejar la plaza libre sin más: las claves suyas que sigan en la zona dejan de encontrarse.',
		'Guardar en otra cubeta la clave que no cabe. Nadie la buscaría ahí.',
		'Confundir estas cubetas, que tienen un número fijo de plazas, con las del encadenamiento, que son listas y crecen sin límite.'
	]
};
