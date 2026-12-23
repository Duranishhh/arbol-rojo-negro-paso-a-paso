export default {
	idea: 'Un mismo nodo puede estar en varias listas a la vez: basta con darle un enlace para cada una.',
	analogia: 'Como una foto en dos álbumes a la vez, el de las vacaciones y el de la familia, sin hacer ninguna copia: cada álbum solo dice cuál es la siguiente.',
	partes: [
		['Nodo', 'Guarda los datos una sola vez y tiene un enlace por cada lista en la que participa.'],
		['Lista', 'El camino que sale de una cabeza siguiendo siempre el mismo enlace. Dos listas pueden pasar por los mismos nodos en distinto orden.'],
		['Cabeza', 'La entrada de una lista. Hay una por cada lista: por nombre y por edad, o una por alumno y otra por asignatura.'],
		['Lista ortogonal', 'La que cruza dos direcciones, como en alumnos y asignaturas: cada nodo está en la lista de su fila y en la de su columna.']
	],
	memoria: 'un nodo por dato y un enlace más por cada lista. Los datos no se copian.',
	usos: [
		'Listados que se piden en varios órdenes: una agenda por nombre y por cumpleaños.',
		'Relaciones entre dos grupos: alumnos y asignaturas, actores y películas, clientes y productos.',
		'Matrices con casi todo ceros, enlazadas por filas y por columnas.'
	],
	evitar: [
		'Si un solo orden basta: cada lista de más ocupa sitio y hay que mantenerla en cada cambio.',
		'Si los datos casi no cambian: suele salir mejor un arreglo ordenado por cada criterio.'
	],
	errores: [
		'Enlazar el nodo en una lista y olvidarse de la otra. No falla nada hasta que alguien recorre la segunda.',
		'Borrar un nodo cuando solo ha salido de una lista: la otra se queda señalando algo que ya no existe.',
		'Confundirla con una lista doblemente enlazada. Allí los dos enlaces son de una misma lista, uno en cada sentido; aquí son de listas distintas.',
		'Creer que el nodo ocupa el mismo puesto en todas las listas. Cada una tiene su orden.'
	]
};
