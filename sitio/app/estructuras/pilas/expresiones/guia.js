export default {
	idea: 'Para calcular 3 + 4 × 2 hay que dejar la suma esperando mientras se hace la multiplicación. Una pila es un buen sitio para esperar: lo último que llega es lo primero que sale.',
	analogia: 'Como dejar un libro abierto boca abajo para consultar otro. El último que apartaste es el primero que retomas.',
	partes: [
		['Infija', 'La forma de siempre: el signo entre los dos números. Necesita paréntesis y reglas sobre qué va antes.'],
		['Postfija', 'El signo va detrás de sus dos números: 3 4 + es 3 + 4. No necesita ninguna regla. También se llama notación polaca inversa.'],
		['Prioridad', '× y ÷ van antes que + y −. Si empatan, va antes el que está más a la izquierda.'],
		['Pila de números', 'Guarda los números que aún no se han usado y los resultados a medias. En los libros, los números se llaman operandos.'],
		['Pila de signos', 'Guarda los signos que esperan su turno, que en los libros se llaman operadores. Un paréntesis abierto hace de tope.']
	],
	costes: [
		{ operacion: 'Evaluar una postfija', medio: 'n', peor: 'n', porque: 'Cada símbolo se lee una vez. Cada signo quita dos números y pone uno.' },
		{ operacion: 'Pasar de infija a postfija', medio: 'n', peor: 'n', porque: 'Un signo puede hacer salir a varios, pero cada uno entra y sale una sola vez.' },
		{ operacion: 'Calcular con dos pilas', medio: 'n', peor: 'n' }
	],
	memoria: 'las pilas, que como mucho guardan todos los símbolos a la vez.',
	usos: [
		'Las calculadoras y las hojas de cálculo, cada vez que escribes una fórmula.',
		'Los compiladores, que traducen las expresiones de un programa a una forma parecida a la postfija.',
		'Algunas calculadoras científicas, en las que se teclean los dos números y después el signo.'
	],
	evitar: ['Si la misma expresión se va a calcular muchas veces: conviene convertirla una vez y guardar la postfija, o su árbol.'],
	errores: [
		'Cambiar el orden al restar o dividir. El primer número que sale de la pila es el de la derecha.',
		'Apilar un signo encima de otro con la misma prioridad: 9 − 4 − 2 daría 7 en vez de 3.',
		'Llevar los paréntesis a la salida. Una postfija no los tiene.',
		'Olvidar los signos que quedan en la pila cuando se acaba la lectura.',
		'Tratar la potencia como los demás signos. Se agrupa de derecha a izquierda, así que, cuando empata, el de la pila espera.'
	]
};
