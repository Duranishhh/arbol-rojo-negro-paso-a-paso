export default {
	idea: 'Todas las claves viven en la propia tabla, una por casilla. Si la suya está ocupada, se prueba en otra siguiendo siempre la misma regla.',
	analogia: 'Como aparcar en una calle: si tu plaza de siempre está ocupada, sigues adelante hasta la primera libre. Quien te busque hará el mismo recorrido.',
	partes: [
		['Casilla natural', 'La que da la primera cuenta: el resto de dividir la clave entre el número de casillas.'],
		['Sondeo', 'La regla para elegir la siguiente casilla cuando una no sirve. Cada casilla que se mira es un intento.'],
		['Casilla vacía', 'No se ha usado nunca. Al buscar, significa que se puede parar.'],
		['Lápida', 'Hubo una clave y se borró. Al buscar hay que seguir; al insertar se puede aprovechar.'],
		['Factor de carga', 'La parte de la tabla que está usada, contando las lápidas. Cuanto más se acerca a 1, más intentos hacen falta.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Con la tabla medio llena bastan unos pocos intentos. Si está casi llena, o todas las claves coinciden, puede haber que mirarlo todo.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Primero hay que buscar la clave, por si ya estaba.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n' }
	],
	memoria: 'solo el arreglo, sin ningún enlace. A cambio hay que dejar casillas libres.',
	usos: [
		'Los diccionarios de Python y los de Rust: son tablas de este tipo.',
		'Cuando la rapidez importa mucho: las casillas vecinas se leen juntas de la memoria, y no hay enlaces que seguir.',
		'Tablas pequeñas o de tamaño conocido.'
	],
	evitar: [
		'Si no se puede dejar sitio de sobra: por encima de tres cuartos de la tabla se vuelve lenta.',
		'Si se borra mucho y no se limpian las lápidas: las búsquedas pasan por ellas una y otra vez.'
	],
	errores: [
		'Vaciar la casilla al borrar: las claves que pasaron por ella dejan de encontrarse.',
		'Meter una clave en la primera lápida sin comprobar que no esté más adelante: queda repetida.',
		'Contar solo las claves para saber si la tabla está llena. Las lápidas también alargan las búsquedas.',
		'Creer que el sondeo cuadrático siempre encuentra sitio. Con saltos de 1, 4, 9… solo es seguro si el tamaño es primo y queda libre media tabla.',
		'En el doble hash, usar un salto que pueda valer 0: se probaría siempre la misma casilla.'
	]
};
