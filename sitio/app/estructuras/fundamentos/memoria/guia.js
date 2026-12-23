export default {
	idea: 'La memoria es una fila de casillas numeradas. Un puntero es una casilla que, en vez de un dato, guarda el número de otra.',
	analogia: 'Como una calle: cada casa tiene un número fijo. Un puntero es un papel con una dirección apuntada. Si se pierde el papel, la casa sigue ahí, pero nadie sabe ir. Si derriban la casa, el papel sigue diciendo lo mismo.',
	partes: [
		['Casilla', 'El sitio donde cabe una sola cosa: un dato o una dirección.'],
		['Dirección', 'El número de una casilla. No cambia nunca. Van de 4 en 4 porque se numeran los bytes y cada casilla ocupa 4. En el dibujo, las direcciones guardadas van sobre fondo azul.'],
		['Nodo', 'Unas casillas seguidas que van juntas: un dato y uno o más enlaces.'],
		['Enlace', 'La casilla de un nodo que guarda la dirección de otro. Se dibuja como una flecha.'],
		['Puntero', 'Una casilla con nombre que guarda una dirección. Es la puerta de entrada: sin él no se llega a nada.'],
		['Nulo', 'Lo que se guarda cuando no se lleva a ningún sitio.'],
		['Nodo perdido', 'El que sigue ocupando sitio, pero al que ya no se llega desde ningún puntero.'],
		['Puntero colgante', 'El que guarda la dirección de un nodo ya liberado.'],
		['Bloque', 'Muchas casillas seguidas que se reservan juntas. Basta con saber dónde empieza.']
	],
	usos: [
		'Las listas, los árboles y los grafos son nodos unidos por enlaces: todos se entienden con lo que hay en esta página.',
		'Los arreglos, las matrices y las tablas hash se apoyan en bloques de casillas seguidas.',
		'Compartir un dato grande sin copiarlo: basta con dar su dirección.'
	],
	evitar: [
		'Nodos sueltos, si se sabe cuántos datos habrá y se va a saltar de uno a otro: un bloque es más sencillo y gasta menos.',
		'Un bloque, si no se sabe cuántos datos habrá: o falta sitio o sobra.'
	],
	errores: [
		'Cambiar un puntero antes de guardar en otro lo que señalaba: ese nodo se pierde.',
		'Liberar un nodo y seguir usando un puntero que llevaba a él.',
		'Liberar dos veces el mismo sitio: la segunda vez puede ser ya de otro.',
		'Creer que copiar un puntero copia el nodo. Solo se copia la dirección: los dos llevan al mismo.',
		'Seguir un puntero nulo sin mirar antes si lo era.'
	]
};
