export default {
	idea: 'Un árbol que solo promete una cosa: el más importante está siempre arriba.',
	analogia: 'Como la sala de urgencias: no hace falta tener a todos en fila, solo saber quién es el siguiente.',
	partes: [
		['Raíz', 'La posición 0. Ahí está el mínimo o el máximo.'],
		['Padre e hijos', 'Se calculan, no se guardan: el padre de la posición i está en la mitad de i − 1, y los hijos en 2i + 1 y 2i + 2.'],
		['Árbol completo', 'Todos los niveles llenos salvo quizá el último, que se llena por la izquierda.']
	],
	costes: [
		{ operacion: 'Consultar la raíz', medio: '1', peor: '1' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'log n', porque: 'Como mucho sube de nivel en nivel hasta la raíz, pero la mayoría de las veces para muy pronto.' },
		{ operacion: 'Sacar la raíz', medio: 'log n', peor: 'log n', porque: 'El que ocupa la raíz viene de abajo del todo y suele tener que volver.' },
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Casi todos los nodos están abajo y bajan muy poco.' },
		{ operacion: 'Ordenar', medio: 'n log n', peor: 'n log n' }
	],
	memoria: 'solo el arreglo, sin un enlace de más.',
	usos: ['Colas de prioridad: quién va antes en un sistema de turnos.', 'El camino más corto de Dijkstra, para elegir el siguiente vértice.', 'Quedarse con los diez mejores de una lista enorme.'],
	evitar: ['Buscar un valor cualquiera: hay que mirarlos todos.', 'Recorrerlos en orden: solo se sabe cuál es el primero.'],
	errores: [
		'Creer que está ordenado. Entre hermanos no hay ningún orden.',
		'Al bajar, cambiarlo por cualquier hijo en vez de por el que gana.',
		'Confundirlo con un árbol de búsqueda: allí importa la izquierda y la derecha; aquí, arriba y abajo.'
	]
};
