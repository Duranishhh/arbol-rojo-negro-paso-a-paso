export default {
	idea: 'Una tabla que crece de cubeta en cubeta. Cuando toca crecer se divide una sola, y no la que se ha llenado, sino la que tiene el turno.',
	analogia: 'Como una mudanza hecha una habitación por día, siempre en el mismo orden. Aunque hoy moleste más el desorden de la cocina, si toca el salón, se hace el salón. Al final de la semana está todo hecho y nunca se ha parado la casa.',
	partes: [
		['Cubeta', 'Una página de disco con sitio para unas pocas claves. Su número sale del resto de una división.'],
		['Turno', 'La próxima cubeta que se dividirá. En los libros se llama puntero de división, o «siguiente».'],
		['Ronda', 'Lo que tarda el turno en pasar por todas las cubetas que había al empezar. Al terminar hay el doble.'],
		['Las dos cuentas', 'El resto entre las cubetas del principio de la ronda. Si esa cubeta ya se ha dividido, el resto entre el doble.'],
		['Página de desbordamiento', 'Una página extra que cuelga de una cubeta llena mientras espera su turno.'],
		['Ocupación', 'Las claves guardadas comparadas con las que caben sin desbordar.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Casi siempre se lee una sola página. Si muchas claves caen juntas, su cubeta se llena de páginas colgadas y hay que leerlas todas.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Como mucho se divide una cubeta por inserción, así que nunca hay una pausa larga para agrandar la tabla.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n' }
	],
	memoria: 'las cubetas, las páginas colgadas y dos números: cuántas cubetas había al empezar la ronda y por dónde va el turno. No hace falta directorio.',
	usos: [
		'Los índices hash de la base de datos PostgreSQL.',
		'Las tablas hash de Berkeley DB, una biblioteca para guardar datos en disco.',
		'Tablas en memoria que no pueden permitirse parar para crecer, como las del lenguaje Erlang.'
	],
	evitar: [
		'Si muchas claves dan el mismo resto: su cubeta acumula páginas colgadas hasta que le llega el turno, y a veces ni dividirla la alivia. El hash extensible divide justo la que está llena.',
		'Si hacen falta las claves en orden o todas las que hay entre dos valores. Mejor un árbol B+.'
	],
	errores: [
		'Dividir la cubeta que se ha desbordado. Se divide siempre la del turno, que muchas veces es otra.',
		'Buscar siempre con la primera cuenta. En las cubetas ya divididas hay que repetirla entre el doble.',
		'Al dividir, repartir solo las claves de la cubeta y olvidarse de las que cuelgan de ella.',
		'Confundirlo con el sondeo lineal. Se parecen en el nombre y en nada más: aquel busca la siguiente casilla libre y este va agrandando la tabla.',
		'Creer que después de una división ya no queda desbordamiento. La cubeta llena puede seguir igual hasta que le toque.'
	]
};
