export default {
	idea: 'Se parte el arreglo en bloques y se apunta un resumen de cada uno. Un tramo se responde con los resúmenes de los bloques enteros y unos pocos valores sueltos en los bordes.',
	analogia: 'Como contar las páginas leídas en unas vacaciones: de las semanas completas se mira el total de la semana, y solo se cuentan día a día los sueltos del principio y del final.',
	partes: [
		['Bloque', 'Un grupo de casillas seguidas. Todos miden lo mismo, salvo el último, que puede quedarse corto.'],
		['Resumen', 'Un solo número que responde por todo el bloque: su suma o su mínimo.'],
		['Tamaño del bloque', 'La raíz cuadrada del número de valores, redondeada hacia arriba. Así hay más o menos tantos bloques como valores en cada uno.'],
		['Valores sueltos', 'Los de los bordes del tramo, cuando este corta un bloque por la mitad. Se miran de uno en uno.']
	],
	memoria: 'un resumen por bloque, además de los valores: con un millón de valores, solo mil números más.',
	usos: [
		'Sumas o mínimos de un tramo cuando los datos también cambian, con algo mucho más sencillo que un árbol.',
		'Resúmenes difíciles de combinar en un árbol, como cuántos valores de un tramo pasan de una cifra: basta con guardar una copia ordenada de cada bloque.',
		'Editores y bases de datos, que guardan los datos en trozos con un pequeño resumen para saltarse los que no interesan.'
	],
	evitar: [
		'Si los datos no cambian y solo se piden sumas: las sumas prefijas responden con una resta.',
		'Con muchísimos valores y muchísimas consultas: el árbol de segmentos crece mucho más despacio.'
	],
	errores: [
		'Usar el resumen de un bloque que el tramo solo cubre en parte. Contaría valores de fuera.',
		'Olvidar el tramo que empieza y acaba en el mismo bloque: si se tratan los dos bordes por separado, se cuentan valores dos veces.',
		'Dar por hecho que el último bloque está completo y salirse del arreglo.',
		'Con el mínimo, no repasar el bloque cuando se cambia justo el valor que era el menor.'
	]
};
