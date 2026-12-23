export default {
	idea: 'Un grafo son cosas y las relaciones entre ellas. El dibujo es para nosotros; el ordenador necesita guardarlo de otra forma.',
	analogia: 'Como un mapa de metro: puedes tener el plano, una tabla con todas las parejas de estaciones o, en cada estación, un cartel con las siguientes. Es la misma red contada de tres maneras.',
	partes: [
		['Vértice', 'Cada una de las cosas: una ciudad, una persona, una tarea. También se le llama nodo.'],
		['Arista', 'Una relación entre dos vértices.'],
		['Vecinos', 'Los vértices a los que se llega por una sola arista. En un grafo dirigido solo cuentan las flechas que salen.'],
		['Grado', 'Cuántas aristas tocan a un vértice. Sumando todos los grados sale el doble de aristas, porque cada una toca a dos vértices.'],
		['Dirigido', 'Las aristas son flechas: ir de A a B no quiere decir que se pueda volver.'],
		['Representación', 'La forma de guardarlo en memoria. El grafo es el mismo; lo que cambia es qué preguntas salen baratas.'],
		['Con pesos', 'Si cada arista tiene un valor, como los kilómetros, se guarda en lugar del 1, en el nodo de la lista o en una columna más.']
	],
	usos: ['Mapas y rutas: cruces y calles.', 'Redes sociales: personas y amistades.', 'Tareas que dependen de otras.', 'Páginas y los enlaces entre ellas.'],
	evitar: ['Una matriz cuando hay muchos vértices y pocas aristas: casi toda la memoria se gasta en guardar ceros.', 'Unas listas cuando casi todos están unidos con todos y solo se pregunta si hay arista: ahí gana la matriz.'],
	errores: [
		'En un grafo no dirigido, apuntar o borrar la arista en un solo sentido.',
		'Quitar un vértice y dejar que otros lo sigan nombrando.',
		'Creer que en un grafo dirigido, si se va de A a B, también se vuelve.',
		'Pensar que el dibujo importa: mover los vértices de sitio no cambia el grafo.'
	]
};
