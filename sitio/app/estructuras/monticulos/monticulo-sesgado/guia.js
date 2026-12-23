export default {
	idea: 'Un montículo que, al fusionarse con otro, cambia los hijos de lado siempre y sin medir nada. Eso basta para que, a la larga, las fusiones salgan baratas.',
	analogia: 'Como quien pone cada camisa recién lavada en un lado del armario y coge del otro: sin contar ninguna, el uso se va repartiendo.',
	partes: [
		['Raíz', 'El menor de todos. Cada padre es menor o igual que sus hijos.'],
		['Camino derecho', 'La raíz, su hijo derecho, el derecho de este, y así hasta el final. En el dibujo, sus enlaces son más gruesos. Una fusión solo baja por ahí.'],
		['Fusión', 'La operación de la que salen las demás. Gana la raíz menor; su hijo derecho sigue fusionándose con el otro montículo.'],
		['Cambio de lado', 'En cada nodo que gana una comparación, el hijo izquierdo pasa a la derecha y lo fusionado se cuelga a la izquierda.'],
		['Forma', 'No se promete ninguna. Puede ser una cadena, y sigue siendo correcto.']
	],
	costes: [
		{ operacion: 'Consultar el menor', medio: '1', peor: '1' },
		{ operacion: 'Fusionar', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Una fusión suelta puede recorrer un camino derecho muy largo. Al hacerlo lo manda a la izquierda, así que no se repite muchas veces: repartido entre todas, sale a log n.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Es una fusión con un montículo de un solo nodo.' },
		{ operacion: 'Sacar el menor', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Es una fusión de los dos subárboles que deja la raíz.' }
	],
	memoria: 'dos enlaces por nodo y ningún dato de más. El izquierdista guarda además un número en cada nodo.',
	usos: [
		'Colas de prioridad que hay que juntar a menudo, como las de dos servidores cuando uno se apaga.',
		'Programas en los que se prefiere algo corto y fácil de escribir bien.',
		'Entender el coste amortizado: alguna operación sale cara, pero el conjunto no.'
	],
	evitar: [
		'Si cada operación tiene que ser rápida sin excepción: aquí una suelta puede tardar mucho.',
		'Si nunca se fusionan montículos: uno binario en un arreglo ocupa menos y suele ir más deprisa.'
	],
	errores: [
		'Cambiar los hijos solo cuando el derecho es más largo. Eso es el izquierdista; aquí se cambian siempre.',
		'Decir que cuesta log n sin añadir «amortizado». Una operación suelta puede recorrer alrededor de la mitad de los nodos.',
		'Seguir cambiando hijos dentro del trozo que se cuelga al final. Ese se queda tal como estaba.',
		'Creer que el camino derecho siempre es corto. Puede alargarse, y la fusión que lo recorra saldrá cara. Lo que se promete es que eso ocurre pocas veces.'
	]
};
