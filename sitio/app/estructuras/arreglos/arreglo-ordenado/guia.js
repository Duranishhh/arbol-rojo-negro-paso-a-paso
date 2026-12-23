export default {
	idea: 'Un arreglo cuyos valores van siempre de menor a mayor. Gracias a ese orden, mirar una casilla dice algo de todas las demás, y se puede buscar sin mirarlas todas.',
	analogia: 'Como adivinar un número del 1 al 100 cuando te contestan «más alto» o «más bajo»: si dices siempre el de en medio, lo aciertas en 7 intentos como mucho.',
	partes: [
		['Zona que queda', 'Las casillas donde el valor todavía puede estar. Buscar es hacerla cada vez más pequeña. Lo descartado sale atenuado.'],
		['Izquierda y derecha (izq y der)', 'La primera y la última posición de esa zona. Si se cruzan, la zona está vacía y el valor no está.'],
		['Medio o actual', 'La casilla que se está mirando. Se llama medio al buscar por mitades, porque es la de en medio de la zona.'],
		['Comparación', 'Mirar una casilla y ver si su valor es menor, igual o mayor. Es lo que se cuenta para saber qué manera de buscar trabaja menos.']
	],
	memoria: 'solo las casillas del arreglo. Para buscar, de cualquiera de las cinco maneras, basta con recordar dos o tres posiciones.',
	usos: [
		'Buscar en listas que cambian poco y se consultan mucho: un diccionario, unas tarifas, los códigos postales.',
		'Encontrar qué cambio estropeó un programa: se prueba la versión de en medio, y según funcione o no, se descarta una mitad.',
		'La exponencial, cuando no se sabe cuántos datos hay o lo que se busca suele estar cerca del principio.'
	],
	evitar: [
		'Si se inserta y se elimina a menudo: encontrar el sitio es rápido, pero hay que mover a todos los que van detrás. Un árbol de búsqueda lo hace mejor.',
		'Si solo se va a buscar una vez: ordenar cuesta más que mirarlos todos.'
	],
	errores: [
		'Buscar por mitades en un arreglo sin ordenar. No avisa: simplemente contesta mal.',
		'Dejar la casilla de en medio dentro de la zona después de mirarla. Cuando quedan dos, la búsqueda da vueltas sin acabar nunca.',
		'Creer que insertar es tan rápido como buscar. Hay que hacer sitio, y eso mueve a muchos.',
		'Dar por hecho que, con repetidos, se encuentra el primero. Se encuentra uno cualquiera.',
		'Sumar las dos posiciones y luego dividir entre 2. En arreglos enormes esa suma no cabe en el espacio que el programa reserva para un número. Es más seguro sumarle a la izquierda la mitad de lo que hay hasta la derecha. Ese fallo pasó años sin descubrirse en programas muy usados.'
	]
};
