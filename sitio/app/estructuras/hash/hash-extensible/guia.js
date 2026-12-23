export default {
	idea: 'Un directorio dice en qué cubeta está cada clave mirando sus últimos bits. Cuando una cubeta se llena se divide solo esa, y las demás ni se enteran.',
	analogia: 'Como las guías de teléfonos de papel. Cuando un tomo ya no cabe en la mano se parte en dos, se cambia el cartel del estante y los demás tomos se quedan como estaban.',
	partes: [
		['Bit', 'Cada cifra de un número escrito en binario: 0 o 1. Las claves se reparten según sus últimos bits.'],
		['Directorio', 'Una fila de entradas, una por cada final posible. No guarda claves: cada entrada señala a una cubeta.'],
		['Cubeta', 'Una página de disco con sitio para unas pocas claves. Es lo que se lee cada vez que se busca.'],
		['Profundidad global', 'Los bits que mira el directorio. Con cada bit más, el doble de entradas.'],
		['Profundidad local', 'Los bits del final que comparten todas las claves de una cubeta. Si es menor que la global, a esa cubeta la señalan varias entradas.'],
		['Pareja', 'La cubeta de la que se separó otra en su última división. Solo se diferencian en un bit, y son las únicas dos que se pueden juntar.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: '1', porque: 'Una mirada al directorio y una sola cubeta, tenga la tabla el tamaño que tenga.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Casi siempre basta con una cubeta. De vez en cuando hay que copiar el directorio entero, que crece con las claves; pero son solo enlaces.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Al juntar cubetas hay que comprobar si el directorio se puede reducir.' }
	],
	memoria: 'las cubetas, que suelen quedar llenas a unos dos tercios, y un enlace por cada entrada del directorio.',
	usos: [
		'Datos en disco que crecen sin avisar: nunca hay que parar para reorganizarlo todo. Así funciona GDBM, una base de datos pequeña y muy usada en Linux.',
		'Los directorios con muchísimos ficheros del sistema de archivos ZFS.',
		'Los diccionarios del lenguaje Go, desde 2025: así, al crecer, ninguna inserción se vuelve muy lenta.'
	],
	evitar: [
		'Si hacen falta las claves en orden o todas las que hay entre dos valores: las vecinas acaban en cubetas distintas. Mejor un árbol B+.',
		'Si muchas claves acaban igual y no se mezclan antes: el directorio se duplica una y otra vez para separar unas pocas.'
	],
	errores: [
		'Duplicar el directorio cada vez que se llena una cubeta. Solo hace falta cuando a esa cubeta la señala una única entrada.',
		'Creer que duplicar mueve claves. Solo se copian enlaces, y las claves que se reparten son las de la cubeta que se divide.',
		'Dividir una cubeta y olvidarse de alguna de las entradas que ahora tienen que señalar a la nueva.',
		'Dar por hecho que una división basta. Si todas las claves caen en el mismo lado, hay que repetir.',
		'Usar la clave tal cual, como aquí. En la práctica pasa antes por una función hash que mezcla sus bits: si no, unas claves parecidas estropean el reparto.'
	]
};
