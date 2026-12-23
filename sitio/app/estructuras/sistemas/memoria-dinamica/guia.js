export default {
	idea: 'Los programas piden trozos de memoria y los devuelven cuando quieren. Hay que decidir dónde poner cada uno para que no quede todo lleno de huecos inútiles.',
	analogia: 'Como aparcar en una calle sin rayas: puede haber muchos metros libres y aun así no caber un coche, porque están repartidos entre los demás.',
	partes: [
		['Bloque', 'Casillas seguidas que alguien ha pedido. Son suyas hasta que las devuelve.'],
		['Hueco', 'Casillas seguidas que no usa nadie.'],
		['Lista de huecos', 'En el primer y el mejor ajuste, los une por orden de posición. Así no hay que mirar también los bloques.'],
		['Fragmentación', 'Sitio que hay, pero no sirve. Es externa si está repartido en huecos sueltos, e interna si sobra dentro de los bloques.'],
		['Compañeros', 'Las dos mitades que salen al partir un mismo trozo.']
	],
	usos: [
		'Es lo que pasa por debajo cada vez que un programa crea un nodo, un objeto o un arreglo.',
		'El sistema Linux reparte las grandes zonas de memoria del ordenador con el método de los compañeros.',
		'Repartir cualquier cosa que tenga que ir seguida: sitio en un disco o en la memoria de una tarjeta gráfica.'
	],
	evitar: [
		'Si todas las piezas son del mismo tamaño: basta con una lista de sitios libres, porque cualquiera sirve.',
		'Si todo se libera a la vez, al acabar: es más rápido ir poniendo cada bloque detrás del anterior y vaciarlo de golpe.'
	],
	errores: [
		'No juntar los huecos vecinos: la memoria se llena de huecos pequeños que se tocan y no sirven.',
		'Mirar solo cuántas casillas libres hay en total. Lo que importa es si van seguidas.',
		'Creer que el mejor ajuste siempre es mejor: suele dejar restos tan pequeños que no le valen a nadie.',
		'Juntar dos huecos iguales que se tocan sin comprobar que son compañeros.',
		'Seguir usando un bloque después de devolverlo: puede ser ya de otro.'
	]
};
