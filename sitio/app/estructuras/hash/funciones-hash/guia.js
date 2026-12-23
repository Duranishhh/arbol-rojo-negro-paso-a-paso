export default {
	idea: 'Una cuenta que convierte cualquier clave en un número de casilla. Así se va directo a donde está, sin buscar.',
	analogia: 'Como el ropero de un teatro que cuelga cada abrigo según las dos últimas cifras de la entrada: no hay que recordar nada, basta con volver a mirar la entrada.',
	partes: [
		['Clave', 'Lo que identifica cada cosa: un número, una palabra, una matrícula.'],
		['Función hash', 'La cuenta. Para la misma clave da siempre el mismo resultado.'],
		['Casilla', 'El resultado: un número entre 0 y el total de casillas menos uno.'],
		['Colisión', 'Cuando dos claves distintas dan la misma casilla. Es normal y hay que contar con ello.']
	],
	costes: [
		{ operacion: 'Calcular la casilla de una clave', mejor: '1', medio: '1', peor: '1', porque: 'Unas pocas cuentas, haya las claves que haya en la tabla.' }
	],
	memoria: 'ninguna: la función no guarda nada, solo calcula.',
	usos: [
		'Por dentro de los diccionarios y conjuntos de casi todos los lenguajes.',
		'Repartir trabajo entre varios servidores: la clave dice a cuál le toca.',
		'Encontrar archivos repetidos sin compararlos todos entre sí.'
	],
	evitar: [
		'Si hace falta recorrer las claves en orden: la cuenta las desordena a propósito.',
		'Para guardar contraseñas o firmar documentos. Hacen falta otras funciones, llamadas criptográficas, mucho más difíciles de engañar.'
	],
	errores: [
		'Creer que una buena función evita las colisiones. Solo consigue que sean pocas y estén repartidas.',
		'Dividir entre un tamaño que comparte divisores con las claves: con 10 casillas solo cuenta la última cifra.',
		'Sumar las letras sin más: roma, amor y mora acaban en el mismo sitio.',
		'Olvidar que con claves negativas muchos lenguajes dan un resto negativo, y esa casilla no existe.',
		'Cambiar el tamaño de la tabla y dejar las claves donde estaban.'
	]
};
