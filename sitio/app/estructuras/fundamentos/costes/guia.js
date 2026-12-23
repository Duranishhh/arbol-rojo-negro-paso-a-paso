export default {
	idea: 'Lo que importa de un método no es cuánto tarda hoy, sino cuánto más tardará cuando haya más datos.',
	analogia: 'Como buscar a alguien en un hotel. Si sabes el número de su habitación, vas directo. Si tienes que llamar puerta por puerta, un hotel el doble de grande cuesta el doble. Y si cada huésped tiene que saludar a todos los demás, el doble de huéspedes son unas cuatro veces más saludos.',
	partes: [
		['Mirada', 'Nuestra unidad de trabajo: consultar una casilla. Se cuentan miradas y no segundos porque los segundos dependen del ordenador.'],
		['Peor caso', 'Lo máximo que puede costar. Es lo que se compara, porque nunca se pasa de ahí.'],
		['La letra n', 'En las tablas de este sitio, n es cuántos datos hay. Lo que acompaña a la n dice cómo crece el trabajo.'],
		['1, constante', 'Al doblar los datos, el trabajo es el mismo.'],
		['log n, logarítmico', 'Al doblar los datos, una mirada más.'],
		['n, lineal', 'Al doblar los datos, el doble de trabajo.'],
		['n², cuadrático', 'Al doblar los datos, cuatro veces más trabajo.']
	],
	costes: [
		{ operacion: 'Leer una posición', mejor: '1', medio: '1', peor: '1' },
		{ operacion: 'Buscar por mitades', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Solo si los datos están ordenados.' },
		{ operacion: 'Buscar uno a uno', mejor: '1', medio: 'n', peor: 'n' },
		{ operacion: 'Comparar todos con todos', mejor: 'n²', medio: 'n²', peor: 'n²', porque: 'No hay suerte que valga: siempre se hacen todas las pasadas.' }
	],
	usos: [
		'Elegir una estructura: casi todas las páginas de este sitio acaban en una tabla como la de aquí.',
		'Prever qué pasará cuando un programa que va bien con cien datos tenga que trabajar con cien mil.',
		'Encontrar por qué algo se ha vuelto lento: suele ser una pasada dentro de otra pasada.'
	],
	evitar: [
		'Con muy pocos datos: ahí lo más sencillo suele ser también lo más rápido.',
		'Entre dos métodos que crecen igual: entonces sí hay que medir los segundos.'
	],
	errores: [
		'Creer que constante quiere decir rápido. Quiere decir que no crece.',
		'Probar con diez datos y darlo por bueno: con diez, todos van bien.',
		'Buscar por mitades en datos desordenados: descarta sitios donde el dato podía estar.',
		'Fijarse en el mejor caso. Encontrarlo a la primera es suerte, no mérito del método.'
	]
};
