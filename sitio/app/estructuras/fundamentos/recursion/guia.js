export default {
	idea: 'Para resolver algo grande, se pide a la misma tarea que resuelva una versión más pequeña, hasta llegar a una que se sabe de memoria.',
	analogia: 'Como en un cine a oscuras: para saber en qué fila estás, preguntas al de delante, que pregunta al suyo. El de la primera fila contesta sin preguntar a nadie, y la respuesta vuelve de fila en fila, sumando uno cada vez. Mientras tanto, todos esperan.',
	partes: [
		['Llamada', 'Pedir que se haga una tarea. En una recursión, la tarea se llama a sí misma con un problema más pequeño.'],
		['Caso base', 'El problema tan pequeño que se responde sin llamar a nadie. Es lo que hace que todo termine.'],
		['Marco', 'La ficha de una llamada: sus datos, lo que lleva hecho y por dónde tiene que seguir.'],
		['Pila de llamadas', 'Donde se guardan los marcos. El de la cima es el que trabaja; los de debajo están en pausa.'],
		['Volver', 'Cuando una llamada termina, su marco se quita y su resultado pasa a la de debajo, que sigue por donde se quedó.'],
		['Árbol de llamadas', 'El dibujo de quién llamó a quién. La pila es el camino desde la primera llamada hasta la que está en marcha.']
	],
	usos: [
		'Recorrer lo que está hecho de partes iguales al todo: las carpetas dentro de carpetas, los árboles, los laberintos.',
		'Ordenar partiendo por la mitad: cada mitad se ordena igual que el arreglo entero.',
		'Cualquier programa, aunque no sea recursivo: cada vez que una tarea llama a otra, el ordenador apila un marco.'
	],
	evitar: [
		'Cuentas largas que un bucle hace igual de bien: la recursión ocupa un marco por llamada y la pila tiene un límite.',
		'Repartos que repiten el mismo cálculo muchas veces, si no se guardan los resultados.'
	],
	errores: [
		'Olvidar el caso base, o escribir uno al que nunca se llega: las llamadas se apilan hasta desbordar la pila.',
		'Pedir un problema igual de grande que el que se tiene. Si no se hace más pequeño, no se acaba.',
		'Creer que al volver se empieza otra vez. Cada llamada sigue por donde se quedó, con lo que guardaba su marco.',
		'Creer que todas las llamadas comparten sus datos. Cada marco tiene los suyos.',
		'Confundir la pila de llamadas con una pila programada por alguien. Esta la lleva el ordenador por su cuenta.',
		'Intentar seguir todas las llamadas de cabeza. Basta con comprobar el caso base y un paso, suponiendo que la llamada pequeña hace bien su trabajo.',
		'Contar un movimiento de más en las torres de Hanói: con 3 discos son 7, no 8.'
	]
};
