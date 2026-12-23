export default {
	idea: 'En vez de comparar los valores entre sí, se mira qué vale cada uno y se le manda directo a su sitio.',
	analogia: 'Como repartir el correo: el cartero no compara las cartas entre ellas. Mira la dirección de cada una y la deja en su casillero.',
	partes: [
		['Cuenta', 'En el conteo, cuántas veces sale un valor. Hay una por cada valor posible, aunque no salga nunca.'],
		['Próximo sitio', 'En el conteo, la posición de la salida donde irá el siguiente de cada valor. Avanza una casilla cada vez que se coloca uno.'],
		['Cubeta', 'Un montón donde se deja junto todo lo que se parece: los que tienen la misma cifra, o los del mismo tramo. El primero que llega se queda arriba y es el primero en salir.'],
		['Pasada', 'En radix, repartir por una cifra y volver a recoger. Hay tantas como cifras tiene el número más largo.'],
		['Letras', 'Distinguen a los repetidos por orden de llegada: 3a llegó antes que 3b.'],
		['Estable', 'Que respeta el orden de llegada de los iguales. En radix es imprescindible: sin eso, una pasada desharía la anterior.']
	],
	memoria: 'sitio para una copia de los valores y para las cuentas o las cubetas.',
	usos: [
		'Conteo: cuando hay muchos valores y pocos distintos, como notas, edades o las letras de un texto.',
		'Radix: códigos postales, números de teléfono o fechas, que tienen todos las mismas cifras. Las antiguas máquinas de fichas perforadas ordenaban justo así.',
		'Cubetas: medidas con decimales que caen bien repartidas en un intervalo conocido.'
	],
	evitar: [
		'Conteo, si entre los valores hay grandes saltos: tres valores y un máximo de un millón necesitan más de un millón de cuentas.',
		'Cubetas, si los valores se amontonan en una misma zona: acaban todos en la misma cubeta.',
		'Cuando solo se sabe comparar dos cosas y no hay un número ni una cifra que mirar.'
	],
	errores: [
		'Creer que siempre es más rápido que comparar. El tamaño de los valores también cuenta, no solo cuántos hay.',
		'En el conteo, confundir cuántos hay de un valor con la posición donde empieza.',
		'En el conteo, recorrer la entrada al revés sin cambiar nada más: sale ordenado, pero los iguales quedan del revés. Muchos libros la recorren desde el final porque apuntan el último sitio de cada valor en vez del primero.',
		'En radix, empezar por la primera cifra y luego juntarlo todo: la pasada de las unidades desharía el trabajo.',
		'En radix, vaciar una cubeta empezando por el último que entró.'
	]
};
