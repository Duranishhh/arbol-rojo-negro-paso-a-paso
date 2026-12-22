export default {
	idea: 'Se entra por un lado y se sale por el otro: el primero que llega es el primero que sale.',
	analogia: 'Como la fila de una panadería. Quien llega se pone detrás del último, y siempre se atiende al que lleva más tiempo esperando.',
	partes: [
		['Frente', 'Señala al primero, el próximo en salir. Solo se mueve cuando alguien sale.'],
		['Final', 'Señala al último que llegó. Solo se mueve cuando alguien entra.'],
		['Casilla gastada', 'Solo en la lineal. Es la que el frente deja atrás; se dibuja rayada porque está libre, pero el final ya no puede volver a ella.'],
		['Contador', 'Solo en la circular. Dice cuántos hay dentro, porque los punteros quedan igual con la cola llena que con la cola vacía.'],
		['Enlace', 'Solo en la dinámica. Lleva de cada nodo al que llegó justo después; el del último es nulo.']
	],
	usos: [
		'Trabajos que esperan su turno: documentos en la impresora, mensajes por enviar, pedidos por preparar.',
		'La circular sirve de sala de espera cuando los datos llegan a un ritmo y se gastan a otro, como las teclas pulsadas o el sonido de un vídeo.',
		'Recorrer un árbol o un grafo por capas: se atiende a los vértices en el orden en que se descubrieron.'
	],
	evitar: [
		'Si no todos esperan igual: para atender antes a lo urgente está la cola de prioridad.',
		'Si hay que buscar o sacar a alguien de en medio: solo se llega rápido a los extremos.',
		'La lineal, si van a entrar y salir datos todo el tiempo: se queda sin casillas aunque esté casi vacía.'
	],
	errores: [
		'Creer que la cola circular mueve los datos. Cada dato se queda en su casilla; lo que da la vuelta son los punteros.',
		'Distinguir llena de vacía solo con frente y final. Hace falta un contador, o dejar siempre una casilla libre a propósito.',
		'Mezclar dos acuerdos: que el final señale al último, como aquí, o que señale la primera casilla libre. Los dos valen, pero hay que elegir uno.',
		'Copiar una cola circular a un arreglo mayor en el orden de las casillas. Hay que empezar por el frente y dar la vuelta.',
		'Olvidar el final al sacar el último nodo de la dinámica: queda señalando a un nodo que ya no existe.'
	]
};
