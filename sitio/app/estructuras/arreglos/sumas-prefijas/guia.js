export default {
	idea: 'Se apunta por adelantado cuánto va sumado hasta cada punto. Después, la suma de cualquier tramo sale con una resta.',
	analogia: 'Como el cuentakilómetros del coche: para saber cuánto mide un viaje no se cuentan los metros, se resta lo que marcaba al salir de lo que marca al llegar.',
	partes: [
		['Suma prefija', 'La suma de todos los valores que hay desde el principio hasta un punto.'],
		['La casilla de más', 'Las sumas son una más que los valores. La primera vale 0 y sirve para los tramos que empiezan en el principio.'],
		['Diferencia', 'Lo que hay que subir o bajar para pasar de un valor al siguiente. Sumando las diferencias se recuperan los valores: una cosa deshace la otra.'],
		['Esquina', 'En dos dimensiones, el trozo que está a la vez por encima y a la izquierda. Se cuenta dos veces y hay que corregirlo.']
	],
	costes: [
		{ operacion: 'Construir las sumas', medio: 'n', peor: 'n', porque: 'Una suma por valor, y una sola vez.' },
		{ operacion: 'Sumar un tramo', medio: '1', peor: '1', porque: 'Una resta, mida lo que mida el tramo.' },
		{ operacion: 'Cambiar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que rehacer todas las sumas que van detrás.' }
	],
	memoria: 'otra fila del mismo tamaño que los valores, más una casilla.',
	usos: [
		'Ventas, visitas o lluvia entre dos fechas cualesquiera, con datos que ya no cambian.',
		'Encontrar caras en una foto, sumando recuadros de la imagen a toda velocidad.',
		'Reservas y horarios: cuántas personas hay en cada hora, apuntando solo cuándo entra y cuándo sale cada grupo.'
	],
	evitar: [
		'Si los valores cambian a menudo: para eso están el árbol de Fenwick y el árbol de segmentos.',
		'Para el mínimo o el máximo de un tramo: no se pueden restar. Eso lo hace una tabla dispersa.'
	],
	errores: [
		'Equivocarse por uno al elegir la casilla del final. La que incluye la posición 5 es la 6, porque suma los seis primeros valores.',
		'Olvidar la casilla del 0 y tener que tratar aparte los tramos que empiezan en el principio.',
		'Cambiar un valor y seguir usando las sumas de antes.',
		'Con diferencias, olvidar deshacer el cambio al salir del tramo: todos los de detrás quedarían cambiados.',
		'En dos dimensiones, no devolver la esquina que se ha quitado dos veces.'
	]
};
