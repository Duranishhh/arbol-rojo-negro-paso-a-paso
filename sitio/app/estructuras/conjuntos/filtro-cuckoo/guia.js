export default {
	idea: 'Recuerda qué palabras has añadido guardando de cada una solo un número corto, su huella. Sus «no» son seguros, sus «sí» son un «puede» y, además, deja quitar.',
	analogia: 'Como un guardarropa que no apunta nombres, solo un número sacado de cada abrigo, y que tiene dos percheros posibles para cada uno. Si los dos están llenos, cambia de perchero algún abrigo para hacer sitio.',
	partes: [
		['Huella', 'Un número corto que sale de las letras de la palabra. Es lo único que se guarda.'],
		['Cubeta', 'Un grupo de pocos sitios. Cada huella puede estar en dos cubetas y en ninguna más.'],
		['La otra cubeta', 'Se saca de la cubeta en la que está y de la huella, cambiando algunas cifras binarias. La cuenta vale en los dos sentidos.'],
		['Expulsión', 'Cuando las dos cubetas están llenas, la huella nueva ocupa el sitio de otra, que se va a su otra cubeta.'],
		['Máximo de expulsiones', 'Si se alcanza, se deja de intentar: el filtro está demasiado lleno.'],
		['Falso positivo', 'Una palabra que nunca se añadió, pero con la misma huella y las mismas cubetas que otra.']
	],
	costes: [
		{ operacion: 'Consultar', medio: '1', peor: '1', porque: 'Se miran dos cubetas, haya las palabras que haya.' },
		{ operacion: 'Quitar', medio: '1', peor: '1', porque: 'También son dos cubetas como mucho.' },
		{ operacion: 'Añadir', mejor: '1', medio: '1 amortizado', peor: '1', porque: 'Casi siempre hay sitio o bastan pocas expulsiones. Cuando está casi lleno son muchas más, pero nunca pasan del máximo.' },
		{ operacion: 'Prepararlo vacío', medio: 'n', peor: 'n', porque: 'Aquí n es el número de sitios, que hay que dejar vacíos.' }
	],
	memoria: 'un sitio por palabra, más los que queden libres. Con cubetas de cuatro sitios se puede llenar cerca del 95 %. Ocupa menos que un filtro de Bloom cuando se piden muy pocos falsos positivos: menos de unos 3 de cada 1000, o de 3 de cada 100 si las huellas de cada cubeta se guardan ordenadas y comprimidas.',
	usos: [
		'Los mismos que un filtro de Bloom, cuando además hay que quitar: qué está guardado ahora mismo en una memoria rápida, por ejemplo.',
		'Los equipos de red, para saber si una dirección está en una lista que cambia a menudo.',
		'Redis, una base de datos que trabaja en memoria, lo ofrece junto al filtro de Bloom.'
	],
	evitar: [
		'Si no se sabe cuántas cosas se van a añadir: cuando se llena, deja de admitir.',
		'Si alguien puede pedir que se quite algo sin saber si se añadió.',
		'Si la misma palabra se añade muchas veces: sus huellas iguales solo caben en dos cubetas.'
	],
	errores: [
		'Quitar una palabra que nunca se añadió. Si su huella coincide con la de otra, el filtro olvida a la otra.',
		'Calcular la otra cubeta a partir de la palabra. Al mudar una huella ya no se tiene la palabra.',
		'Cambiar las cifras de la cubeta con la huella tal cual, sin pasarla antes por una función hash. Como la huella es corta, la otra cubeta quedaría siempre cerca y las huellas se amontonarían.',
		'Borrar todas las huellas iguales en vez de una sola.',
		'Elegir un número de cubetas que no sea potencia de 2. Al cambiar cifras binarias podría salir una cubeta que no existe.',
		'Creer que siempre cabe otra. Añadir puede fallar, y hay que tenerlo previsto.'
	]
};
