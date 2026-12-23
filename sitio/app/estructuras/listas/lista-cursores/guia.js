export default {
	idea: 'Una lista enlazada que vive dentro de un arreglo. Cada casilla guarda un dato y el número de la casilla que va después.',
	analogia: 'Como unas taquillas numeradas en las que cada una guarda, junto a tus cosas, un papel con el número de la taquilla siguiente.',
	partes: [
		['Casilla', 'Tiene un número fijo y dos partes: el dato y el siguiente.'],
		['Siguiente', 'El número de la casilla que va después en la lista. Vale −1 si no va ninguna.'],
		['Cabeza', 'El número de la casilla donde empieza la lista.'],
		['Libre', 'El número de la primera casilla sin usar. Las demás libres van encadenadas detrás, también por su siguiente.']
	],
	costes: [
		{ operacion: 'Insertar al inicio', medio: '1', peor: '1' },
		{ operacion: 'Insertar al final', medio: 'n', peor: 'n', porque: 'Hay que llegar al último saltando por todos.' },
		{ operacion: 'Insertar detrás de un dato', mejor: '1', medio: 'n', peor: 'n', porque: 'Lo caro es encontrarlo. Después son siempre los mismos cambios.' },
		{ operacion: 'Buscar', mejor: '1', medio: 'n', peor: 'n' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'n', peor: 'n', porque: 'Primero hay que encontrarlo.' },
		{ operacion: 'Tomar o devolver una casilla', medio: '1', peor: '1', porque: 'Siempre se hace por el principio de las libres.' },
		{ operacion: 'Recorrer', medio: 'n', peor: 'n' },
		{ operacion: 'Vaciar', mejor: '1', medio: 'n', peor: 'n', porque: 'Solo por llegar al último dato. Si no queda ninguna casilla libre, ni eso hace falta.' }
	],
	memoria: 'un número por cada casilla, se use o no. Todo el sitio se reserva al principio.',
	usos: [
		'Lenguajes y aparatos pequeños donde no se puede pedir memoria sobre la marcha.',
		'Programas que crean y destruyen muchos objetos iguales, como las balas de un juego: reservan un bloque y van reciclando casillas.',
		'Los archivos de muchas memorias USB: una tabla dice, para cada trozo del archivo, el número del trozo siguiente.',
		'Guardar una lista en un archivo: el número de una casilla sigue valiendo al volver a cargarla; una dirección de memoria, no.'
	],
	evitar: [
		'Si no se sabe cuántos datos habrá: o sobra sitio o falta.',
		'Si el lenguaje ya reserva nodos sueltos sin problema: la lista enlazada simple es más fácil de leer.'
	],
	errores: [
		'Confundir el número de casilla con el puesto en la lista. El primero de la lista puede estar en la casilla 5.',
		'Usar el 0 para decir «no hay más»: la casilla 0 existe y puede tener un dato. Por eso se usa −1.',
		'Quitar un dato y no devolver su casilla: queda perdida para siempre.',
		'Devolver dos veces la misma casilla: las libres acaban dando vueltas en círculo, y dos datos se guardarían en el mismo sitio.',
		'Creer que no puede llenarse por ser enlazada: cuando no quedan casillas libres, no cabe nada más.'
	]
};
