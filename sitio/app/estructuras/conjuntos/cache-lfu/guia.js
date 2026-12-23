export default {
	idea: 'Una memoria pequeña que, cuando se llena, olvida lo que menos veces se ha usado.',
	analogia: 'Como una balda de libros a mano junto a la mesa: cuando no cabe otro, vuelve al almacén el que menos veces se ha consultado.',
	partes: [
		['Caché', 'Un almacén pequeño y rápido con copias de datos que viven en otro más grande y lento.'],
		['LFU', 'Son las siglas en inglés de «usado con menos frecuencia»: el criterio para elegir qué se olvida.'],
		['Ficha', 'Lo que se guarda de cada clave: la letra es la clave y el número, su valor. También sabe en qué grupo está.'],
		['Índice', 'Una tabla hash que lleva de cada clave a su ficha. Para que se lea bien, solo se dibuja el enlace que se está siguiendo.'],
		['Grupo', 'Las claves con el mismo número de usos, enlazadas por orden: arriba la que lleva más tiempo sin usarse. Recuerda cuál es la primera y cuál la última.'],
		['Menos usos', 'El puntero al primer grupo. Ahí está siempre la próxima en salir.'],
		['Acierto y fallo', 'Un acierto es pedir una clave que está en la caché; un fallo, pedir una que no está.']
	],
	costes: [
		{ operacion: 'Obtener', medio: '1', peor: 'n', porque: 'Cambiar de grupo son unos pocos enlaces, tenga la caché las claves que tenga. El peor caso viene del índice: una tabla hash con muy mala suerte.' },
		{ operacion: 'Poner', medio: '1', peor: 'n', porque: 'La que sale es la primera del primer grupo: no se busca. El peor caso viene otra vez del índice.' },
		{ operacion: 'Quién saldría', medio: '1', peor: '1' }
	],
	memoria: 'una ficha y una entrada del índice por clave, y un grupo por cada número de usos distinto.',
	usos: [
		'Redis puede usar una versión aproximada: en vez de grupos, cada clave lleva un contador pequeño que baja con el tiempo.',
		'Guardar lo más popular cuando los gustos cambian poco: las imágenes de una web, los productos más vistos de una tienda.'
	],
	evitar: [
		'Si lo popular cambia deprisa: una clave muy usada hace tiempo ocupa sitio aunque ya nadie la pida. Mejor una caché LRU, que echa la que lleva más tiempo sin usarse, o una LFU que rebaje los usos con el tiempo.',
		'Si se busca lo más sencillo: una caché LRU necesita una sola lista.'
	],
	errores: [
		'Dejar los grupos vacíos en la lista: al ir a echar una clave, el primer grupo no tendría a nadie.',
		'Olvidar que una clave nueva empieza con 1 uso y que, al entrar, el grupo de menos usos vuelve a ser el de 1.',
		'Echar una clave de su grupo y no borrarla del índice.',
		'No contar como uso cambiar el valor de una clave que ya estaba.',
		'No decidir qué pasa cuando hay empate. Aquí sale la que lleva más tiempo sin usarse.',
		'Creer que siempre acierta más que una caché LRU. Depende de lo que se pida: cada una gana en unos casos y pierde en otros.'
	]
};
