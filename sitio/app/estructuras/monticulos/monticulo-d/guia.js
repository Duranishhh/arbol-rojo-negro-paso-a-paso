export default {
	idea: 'Un montículo en el que cada nodo puede tener más de dos hijos: el árbol queda más bajo, pero hay más hijos entre los que elegir.',
	analogia: 'Como una empresa con pocos jefes y equipos grandes: un aviso llega enseguida arriba, pero elegir a un sustituto obliga a entrevistar a todo el equipo.',
	partes: [
		['La d', 'Cuántos hijos puede tener cada nodo. Con 2 es el montículo binario de siempre.'],
		['Raíz', 'La posición 0. Ahí está siempre el menor.'],
		['Hijos', 'Van seguidos en el arreglo. Los de la posición i empiezan en d × i + 1.'],
		['Padre', 'El de la posición i se calcula quitando 1 a i y dividiendo entre d, sin decimales.'],
		['Último padre', 'El único nodo con hijos que puede tener menos de d. Al bajar hay que mirar solo los que existan.']
	],
	costes: [
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'log n', porque: 'Una comparación por nivel. El logaritmo es en base d: con más hijos hay menos niveles.' },
		{ operacion: 'Sacar el menor', medio: 'log n', peor: 'log n', porque: 'Hasta d comparaciones por nivel: d − 1 para hallar el menor de los hijos y una más con el que baja.' },
		{ operacion: 'Rebajar un valor', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Solo sube, igual que al insertar. Se supone que ya se sabe en qué posición está.' },
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Casi todos los nodos están abajo y bajan muy poco.' }
	],
	memoria: 'solo el arreglo, sin un enlace de más.',
	usos: [
		'Dijkstra y Prim en grafos con muchas aristas: se rebajan distancias muchas más veces de las que se saca el menor.',
		'Temporizadores de programas con miles de esperas a la vez, a menudo con cuatro hijos por nodo.',
		'Montículos muy grandes: los hijos están juntos en la memoria y se leen casi de una vez.'
	],
	evitar: [
		'Si se saca tanto como se inserta, una d grande no compensa: cada bajada mira demasiados hijos.',
		'Buscar un valor cualquiera: hay que mirarlos todos.'
	],
	errores: [
		'Creer que cuantos más hijos, mejor. Con d enorme el árbol tiene dos niveles y sacar el menor obliga a mirarlos casi todos.',
		'Mirar siempre d hijos, sin comprobar que el último padre puede tener menos.',
		'Mezclar cuentas: si las posiciones empiezan en 1 en vez de en 0, las del padre y los hijos son otras.',
		'Subir el primer hijo menor que se encuentre, en vez del menor de todos.'
	]
};
