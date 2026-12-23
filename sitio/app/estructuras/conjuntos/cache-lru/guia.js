export default {
	idea: 'Una memoria pequeña y rápida que, cuando se llena, olvida lo que lleva más tiempo sin usarse.',
	analogia: 'Como una mesa con sitio para cuatro libros: los que se usan se dejan encima del montón, y si hace falta sitio, vuelve a la estantería el de más abajo.',
	partes: [
		['Caché', 'Un sitio pequeño donde se tienen a mano los datos que quizá se vuelvan a pedir. El original sigue en un almacén más grande y más lento.'],
		['Acierto y fallo', 'Es acierto si lo que se consulta está en la caché. Si no está, es un fallo y hay que ir al almacén lento.'],
		['Entrada', 'Una clave con su dato. La clave es por lo que se pregunta; el dato, lo que se quiere saber.'],
		['Tabla', 'Una tabla hash que lleva de cada clave a su entrada sin recorrer nada. Aquí se dibuja sin sus cubetas, solo con las claves que tiene.'],
		['Lista', 'Las entradas, enlazadas en los dos sentidos. Su orden dice a quién le toca irse: siempre a la última.'],
		['Inicio y fin', 'Dos nodos fijos, sin datos, en los extremos de la lista. Evitan tratar aparte la primera entrada y la última.'],
		['LRU', 'Siglas en inglés de «la usada hace más tiempo». Es a quien se olvida cuando no cabe nadie más.'],
		['FIFO', 'Siglas en inglés de «la primera que entra es la primera que sale». Se olvida a la que llegó antes, se use o no.'],
		['Marca y manecilla', 'Solo en el reloj. La marca dice que una entrada se ha usado hace poco; la manecilla da vueltas buscando una sin marca.']
	],
	memoria: 'una entrada por cada sitio de la caché, más la tabla. No crece: ese es el trato.',
	usos: [
		'La memoria de los sistemas operativos y de las bases de datos, que suelen usar variantes del reloj.',
		'Los navegadores y servidores web, para no volver a pedir una página o una imagen reciente.',
		'Guardar resultados de cálculos largos que se piden una y otra vez.'
	],
	evitar: [
		'Si se recorre una y otra vez algo un poco mayor que la caché: LRU olvida cada dato justo antes de que haga falta y falla siempre.',
		'Si importa más cuántas veces se usa algo que cuándo fue la última: para eso está la caché LFU.'
	],
	errores: [
		'Mover la entrada al principio solo al guardar y no también al consultar.',
		'Sacar la entrada de la lista y olvidarse de borrar su clave de la tabla.',
		'No guardar la clave dentro de la entrada: al olvidarla no se sabría qué borrar de la tabla.',
		'Olvidar a alguien antes de comprobar si la clave ya estaba.',
		'Usar una lista simple: para sacar una entrada de en medio habría que recorrerla en busca de la anterior.',
		'Creer que LRU siempre elige lo mejor. Lo ideal sería olvidar lo que más tarde en volver a pedirse, y eso exigiría conocer el futuro.',
		'Creer que con más sitio nunca se falla más. En LRU es verdad; en FIFO, a veces, no.'
	]
};
