export default {
	idea: 'Ninguna clave vive lejos de su casilla natural: o está en ella o en una de las siguientes, muy pocas. Si el hueco libre queda lejos, se acerca a saltos.',
	analogia: 'Como en una fila de butacas: tu amigo llega tarde y el único asiento libre está en la otra punta. Alguien de en medio se corre hasta allí, otro ocupa el suyo, y el hueco acaba a tu lado.',
	partes: [
		['Casilla natural', 'La que le toca a cada clave: el resto de dividirla entre el número de casillas.'],
		['Vecindario', 'La casilla natural y las que la siguen, hasta un número fijo. Aquí son 3 o 4 en total; en las tablas de verdad suelen ser 32. Después de la última casilla se sigue por la primera.'],
		['Mapa', 'Una fila de marcas por casilla, que se guardan como unos y ceros. Dice en qué sitios del vecindario viven sus claves. También se le llama mapa de bits.'],
		['Hueco', 'La primera casilla vacía a partir de la natural. Si queda fuera del vecindario, otras claves saltan a ella y el hueco va retrocediendo, como en una rayuela.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: '1', porque: 'Nunca se miran más casillas que las del vecindario, y ese número es fijo. Da igual lo llena que esté la tabla.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'n', porque: 'Lo normal es encontrar un hueco cerca. En el peor caso hay que recorrer la tabla para encontrarlo, o mudarse a otra más grande.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: '1', porque: 'Se busca, se vacía la casilla y se quita una marca.' }
	],
	memoria: 'el arreglo y un mapa pequeño por casilla. No hay enlaces.',
	usos: [
		'Tablas que usan muchos programas a la vez: se pensó para eso, porque casi siempre basta con tocar unas pocas casillas vecinas.',
		'Cuando se busca mucho más de lo que se inserta, y la tabla está bastante llena.',
		'Algunas bibliotecas de tablas rápidas la traen ya hecha.'
	],
	evitar: [
		'Si las casillas naturales salen mal repartidas: en cuanto se juntan más claves de las que caben en un vecindario, hay que agrandar la tabla aunque esté casi vacía.',
		'Si lo que importa es insertar siempre igual de rápido: acercar un hueco puede costar varios saltos.'
	],
	errores: [
		'Mover una clave al hueco sin comprobar que siga dentro de su propio vecindario. Lo que cuenta es la distancia a su casilla natural, no a la casilla de la que sale.',
		'Mover la clave y olvidarse de cambiar la marca: la clave está, pero nadie la encuentra.',
		'Poner la marca en el mapa de la casilla donde ha acabado la clave, en vez de en el de su casilla natural.',
		'Creer que solo hay que agrandar la tabla cuando se llena.',
		'Confundirlo con la tabla Robin Hood. Allí se procura que nadie quede muy lejos; aquí hay un límite que no se pasa nunca.'
	]
};
