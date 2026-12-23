export default {
	idea: 'Se da un color a cada vértice de modo que dos vecinos nunca coincidan, intentando gastar pocos colores.',
	analogia: 'Como poner horario a los exámenes: si dos asignaturas comparten alumnos, no pueden caer a la misma hora. Cada color es una hora.',
	partes: [
		['Color', 'Un número: 1, 2, 3… Importa quién comparte color con quién, no cuál es.'],
		['Prohibido', 'El color que ya lleva algún vecino.'],
		['Grado', 'Cuántos vecinos tiene un vértice.'],
		['Saturación', 'Cuántos colores distintos hay ya entre los vecinos de un vértice.'],
		['Número cromático', 'El menor número de colores con el que se puede pintar un grafo.']
	],
	memoria: 'un color por vértice, más la fila o la tabla que decide los turnos.',
	usos: [
		'Repartir exámenes, turnos o reuniones que no pueden coincidir.',
		'Asignar frecuencias a antenas cercanas para que no se estorben.',
		'Repartir los pocos registros de un procesador entre los datos de un programa.',
		'Pintar un mapa sin que dos regiones que se tocan lleven el mismo color.'
	],
	evitar: ['Si hace falta el mínimo garantizado: estos métodos son rápidos, pero pueden pasarse. El mínimo exacto obliga a probar muchísimos repartos.', 'Si solo se quiere saber si bastan dos colores: para eso hay un método exacto y rápido, el de los grafos bipartitos.'],
	errores: [
		'Creer que el resultado es siempre el mínimo. Depende del orden en que se atienda a los vértices.',
		'Confundir el tope con el mínimo. Nunca se gastan más colores que el grado más alto más uno, pero a menudo bastan menos.',
		'Confundirlo con pintar las aristas: ese es otro problema, con sus propios métodos.',
		'Mirar solo el color del último vecino: hay que evitar los de todos.',
		'Medir la saturación contando vecinos pintados. Se cuentan colores distintos: tres vecinos con el mismo color suman uno.'
	]
};
