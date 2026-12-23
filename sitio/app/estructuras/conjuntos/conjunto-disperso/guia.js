export default {
	idea: 'Dos arreglos que se vigilan entre sí. Como cada respuesta se comprueba, nunca hace falta borrar nada, y vaciarlo es poner un número a 0.',
	analogia: 'Como un hotel con un libro de huéspedes. El libro dice «Ana, habitación 2»; se sube a la 2 y se mira si es Ana. Si no es ella, esa línea del libro es vieja, y no hizo falta que nadie la tachara.',
	partes: [
		['Denso', 'Los números que están, uno detrás de otro desde la posición 0. Por él se recorre el conjunto.'],
		['Disperso', 'Una casilla por cada número posible. La del 7 dice en qué posición del denso está el 7.'],
		['Cuántos hay', 'Un solo número con dos usos: dice hasta qué posición vale el denso y cuál es la primera libre.'],
		['Basura', 'Lo que quedó escrito de antes. No se borra: se detecta al comprobar.'],
		['Las dos comprobaciones', 'La posición que dice la casilla tiene que ser de las que valen, y en esa posición tiene que estar el número por el que se pregunta.']
	],
	costes: [
		{ operacion: 'Consultar', medio: '1', peor: '1', porque: 'Una casilla del disperso y, como mucho, otra del denso.' },
		{ operacion: 'Añadir', medio: '1', peor: '1' },
		{ operacion: 'Quitar', medio: '1', peor: '1', porque: 'Solo se mueve el último, estén los que estén.' },
		{ operacion: 'Vaciar', medio: '1', peor: '1', porque: 'Solo cambia cuántos hay. Por lo mismo, tampoco hay que limpiar la memoria antes de empezar.' },
		{ operacion: 'Elegir uno al azar', medio: '1', peor: '1' },
		{ operacion: 'Recorrer', medio: 'n', peor: 'n', porque: 'Aquí n es cuántos hay dentro, no cuántos números son posibles.' }
	],
	memoria: 'dos casillas por cada número posible, esté dentro o no.',
	usos: [
		'Los buscadores de patrones en textos: por cada letra que leen necesitan un conjunto vacío, y borrarlo de verdad costaría más que usarlo.',
		'Los compiladores, para apuntar qué variables están en uso en cada punto de un programa.',
		'Los videojuegos, para recorrer deprisa solo los personajes que tienen cierta propiedad, sin mirar a los demás.'
	],
	evitar: [
		'Si los números posibles son muchísimos: hay que reservar dos casillas para cada uno. Una tabla hash solo gasta en los que están.',
		'Si solo se pregunta quién está y casi nunca se vacía ni se recorre: un arreglo con un sí o un no por cada número ocupa mucho menos.',
		'Si importa el orden de llegada: puede perderse en cuanto se quita uno que no es el último.'
	],
	errores: [
		'Hacer solo la primera comprobación. Una casilla con basura puede señalar una posición que vale.',
		'Al quitar, mover el último y olvidarse de cambiar también su casilla del disperso.',
		'Creer que una casilla con un 0 está sin usar. El 0 es una posición como las demás.',
		'Pensar que, al recorrerlo, los números salen de menor a mayor.'
	]
};
