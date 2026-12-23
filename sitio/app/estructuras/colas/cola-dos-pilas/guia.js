export default {
	idea: 'Una cola se puede construir usando solo pilas: una recibe a los que llegan y la otra los entrega en el orden correcto.',
	analogia: 'Como una bandeja de papeles que se llena por arriba. Para atender primero al más antiguo se vuelca de golpe en otra bandeja: el de abajo queda arriba.',
	partes: [
		['Entrada', 'La pila donde caen los que llegan. El más reciente está en la cima.'],
		['Salida', 'La pila de la que se saca. El que lleva más tiempo esperando está en la cima.'],
		['Trasvase', 'Pasar todos los datos de la entrada a la salida. Les da la vuelta, y solo se hace cuando la salida está vacía.'],
		['Coste amortizado', 'Lo que cuesta cada operación de media, repartiendo el gasto entre todas. Cada dato hace como mucho cuatro movimientos en toda su vida: entrar, cambiar de pila, que son dos, y salir. Una operación puede salir cara, pero solo porque muchas anteriores salieron baratas.'],
		['La pila con dos colas', 'La idea contraria. Pasar datos de una cola a otra no les da la vuelta, así que sacar uno obliga a mover a todos los demás. También se puede hacer ese trabajo al apilar: entonces sacar es barato y lo caro es meter.']
	],
	usos: [
		'Lenguajes en los que los datos no se modifican. Ahí lo natural es una lista que crece y mengua por un solo lado, o sea, una pila, y con dos se consigue una cola.',
		'Una cola que responda siempre cuál es su valor más pequeño: basta con que las dos pilas lleven apuntado su mínimo.',
		'Entender el coste amortizado: es el ejemplo más pequeño de una operación cara que no importa, porque ocurre pocas veces.'
	],
	evitar: [
		'Si se puede usar un arreglo circular o una lista: hacen lo mismo sin mover los datos.',
		'Si cada operación tiene que tardar siempre poco, como al frenar un coche: de vez en cuando toca un trasvase largo.',
		'La pila con dos colas no se usa en la práctica: es un ejercicio para ver qué cuesta fingir un orden con el contrario.'
	],
	errores: [
		'Pasar datos cuando la salida todavía tiene alguno: los nuevos caen encima de los antiguos y salen antes que ellos.',
		'Devolver los datos a la entrada después de cada salida. Funciona, pero cada salida vuelve a mover todos los datos.',
		'Mirar una sola pila para saber si la cola está vacía.',
		'Decir que desencolar cuesta siempre lo mismo. Es constante amortizado, o sea, de media: una vez concreta puede mover todos los datos.',
		'En la pila con dos colas, olvidarse de cambiar los papeles y seguir apilando en la cola vacía.'
	]
};
