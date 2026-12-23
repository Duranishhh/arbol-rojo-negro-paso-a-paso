export default {
	idea: 'La inserción de siempre, pero empezando con saltos largos. Cuando llega el último salto, de casilla en casilla, ya queda poco por mover.',
	analogia: 'Como ordenar una estantería: primero llevas cada libro más o menos a su balda y después terminas de colocarlos uno junto a otro.',
	partes: [
		['Salto', 'A cuántas casillas están los dos valores que se comparan. Cada vez es más corto, y el último siempre es de 1.'],
		['Grupo', 'Los valores separados por ese salto. Comparten color y letra, y se ordenan entre ellos sin mirar a los demás.'],
		['Serie de saltos', 'Qué saltos se dan. Con mitades, la mitad cada vez. Con la de Knuth, 1, 4, 13, 40…, empezando por el final. Están a la derecha del dibujo: los hechos, en verde, y el de ahora, resaltado.'],
		['Letra junto al número', 'Distingue a los repetidos por orden de llegada: 4a llegó antes que 4b.']
	],
	costes: [
		{
			operacion: 'Con mitades', mejor: 'n log n', medio: 'n√n', peor: 'n²',
			porque: 'Lo mejor es que lleguen ya ordenados: cada salto los mira una vez y no mueve nada. Lo peor, que se alternen valores pequeños y grandes: los saltos largos no arreglan nada y el último hace todo el trabajo.'
		},
		{
			operacion: 'Con la serie de Knuth', mejor: 'n log n', peor: 'n√n',
			porque: 'Ni en el peor caso pasa de ahí. Lo habitual nadie lo ha calculado con exactitud; en las pruebas sale algo por debajo.'
		}
	],
	memoria: 'solo el propio arreglo y un valor aparte.',
	usos: [
		'Arreglos medianos, de cientos o unos pocos miles de valores, cuando se quiere algo corto y sin memoria extra.',
		'Aparatos con muy poca memoria, donde el programa tiene que ser corto.',
		'Entender por qué conviene mover lejos lo que está lejos: es la idea que hay detrás de otras ordenaciones más rápidas.'
	],
	evitar: [
		'Con muchísimos valores: la ordenación rápida o la de mezcla ganan con claridad.',
		'Si los iguales tienen que quedar en el orden en que llegaron: aquí pueden adelantarse.'
	],
	errores: [
		'Quitar el último salto, el de 1. Sin él, cada grupo queda ordenado, pero el arreglo entero no tiene por qué.',
		'Creer que los grupos son trozos seguidos del arreglo. Sus valores están repartidos, siempre a la misma distancia.',
		'Pensar que al ordenar con un salto se estropea lo que hizo el anterior. No se pierde: los grupos de antes siguen ordenados.'
	]
};
