export default {
	idea: 'Una tabla de filas y columnas que, por dentro, es una sola fila de casillas. Una cuenta corta dice en qué posición está cada una.',
	analogia: 'Como un libro: las líneas parecen una debajo de otra, pero el texto es una sola tira cortada en trozos iguales.',
	partes: [
		['Fila y columna', 'El par de números que señala una casilla. Primero la fila, después la columna, y las dos se cuentan desde 0.'],
		['Orden por filas', 'Se guarda entera la fila 0, detrás la 1, y así. Es lo que hacen C y Pascal.'],
		['Orden por columnas', 'Lo que va seguido es cada columna. Es lo que hacen Fortran, MATLAB y R.'],
		['Diagonal', 'Las casillas con el mismo número de fila que de columna. Es el espejo al trasponer.'],
		['Arreglo de arreglos', 'Otra manera de hacerlo: cada fila vive por su cuenta y un arreglo principal recuerda dónde está cada una. Es lo habitual en Java, JavaScript y Python.']
	],
	costes: [
		{ operacion: 'Leer o escribir una casilla', mejor: '1', medio: '1', peor: '1', porque: 'Una multiplicación y una suma, sea del tamaño que sea.' },
		{ operacion: 'Recorrerla entera', mejor: 'n', medio: 'n', peor: 'n', porque: 'Aquí n es el número total de casillas. Cuesta lo mismo en los dos órdenes si se cuentan visitas, pero a saltos tarda más.' },
		{ operacion: 'Trasponerla sin otra matriz', mejor: 'n', medio: 'n', peor: 'n', porque: 'n vuelve a ser el total de casillas. Cada una de encima de la diagonal se cambia con otra de debajo.' }
	],
	memoria: 'una casilla por cada par de fila y columna, aunque muchas valgan cero.',
	usos: [
		'Imágenes: cada casilla es un punto y guarda su color.',
		'Tableros de juego, laberintos y mapas divididos en cuadros.',
		'Tablas donde se van apuntando resultados para no repetir cuentas.',
		'Todo el cálculo científico: sistemas de ecuaciones, simulaciones, redes neuronales.'
	],
	evitar: [
		'Si casi todo son ceros: una matriz dispersa guarda solo lo demás.',
		'Si hay que insertar filas en medio a menudo: habría que mover todo lo que va detrás.'
	],
	errores: [
		'Multiplicar por el número de filas cuando toca multiplicar por el de columnas. Con una matriz cuadrada no se nota; con las demás, sale otra casilla.',
		'Pasarse de columna y no enterarse: la cuenta da una posición buena, pero de la fila siguiente.',
		'Recorrerla a saltos sin querer, por visitarla en el orden contrario al que se guardó.',
		'Creer que el orden en que se guarda cambia el resultado. Solo cambia el tiempo.',
		'Al trasponer sin otra matriz, recorrerla entera: cada pareja se cambia dos veces y todo queda como estaba.'
	]
};
