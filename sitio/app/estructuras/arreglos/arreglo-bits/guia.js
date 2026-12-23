export default {
	idea: 'Para saber si un número está en un conjunto basta con un sí o un no. Eso es un bit, y en un byte caben ocho.',
	analogia: 'Como la pared de interruptores de un edificio: cada piso tiene el suyo, siempre en el mismo lugar. Para saber si hay luz en el piso 13 no se pregunta a nadie: se mira el interruptor 13.',
	partes: [
		['Bit', 'La cantidad más pequeña que se puede guardar: un 0 o un 1. Aquí, no está o está.'],
		['Byte', 'Ocho bits juntos. Es lo mínimo que un ordenador lee o escribe de una vez.'],
		['El sitio de cada número', 'Se divide entre 8. El resultado es el byte y lo que sobra es el bit.'],
		['Máscara', 'Un byte preparado para elegir qué bits se tocan y cuáles se dejan en paz.'],
		['«O» e «Y»', 'Dos maneras de juntar bytes, bit con bit. «O» da 1 si alguno de los dos es 1; «Y», solo si lo son los dos.']
	],
	costes: [
		{ operacion: 'Añadir, quitar o consultar', mejor: '1', medio: '1', peor: '1', porque: 'Una división y un byte, haya los números que haya.' },
		{ operacion: 'Unir, intersecar o contar', mejor: 'n', medio: 'n', peor: 'n', porque: 'Aquí n son los números posibles, no los que hay dentro. Eso sí, se avanza de ocho en ocho, y en un ordenador de verdad de 64 en 64.' },
		{ operacion: 'Encontrar el primer hueco', mejor: '1', medio: 'n', peor: 'n', porque: 'Los bytes llenos se saltan enteros.' }
	],
	memoria: 'un bit por cada número posible, esté o no. Para los números del 0 al 31, solo 4 bytes; los 32 guardados como enteros normales, de 4 bytes cada uno, ocuparían 128.',
	usos: [
		'Los discos: un bit por bloque dice cuáles están libres.',
		'Las bases de datos, para cruzar condiciones: clientes de Lima y, a la vez, mayores de 30 años.',
		'Los programas de ajedrez: el tablero tiene 64 casillas y cabe en un solo número de 64 bits.',
		'Dentro del filtro de Bloom, que es un arreglo de bits con funciones hash.'
	],
	evitar: [
		'Con números muy grandes y pocos: para guardar solo el 3 y el 1 000 000 harían falta más de 125 000 bytes, casi todos a cero. Ahí conviene una tabla hash.',
		'Si hay que guardar algo más que un sí o un no de cada elemento.'
	],
	errores: [
		'Escribir el byte sin leerlo antes: se borran los otros siete números.',
		'Pedir un byte de menos. Para 10 números hacen falta 2, aunque 10 entre 8 dé 1 y pico.',
		'Olvidar los bits que sobran al final. Si el conjunto llega hasta el 9, el último byte tiene 6 bits de más: tienen que quedarse a 0 o se contarán como números.',
		'Liarse con el orden de los bits. Aquí el bit 0 está a la izquierda, para leer los números seguidos; al escribir un byte en binario se pone a la derecha.'
	]
};
