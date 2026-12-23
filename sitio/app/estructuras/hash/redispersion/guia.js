export default {
	idea: 'Cuando una tabla hash se llena demasiado, sus claves se mudan a otra mayor, y cada una recalcula su sitio.',
	analogia: 'Como una biblioteca que se queda pequeña: en el local nuevo hay más estantes, y a cada libro hay que volver a buscarle el suyo. Se puede cerrar un día y moverlo todo, o llevar unos pocos cada tarde sin cerrar.',
	partes: [
		['Factor de carga', 'Las claves que hay divididas entre las cubetas: cuántas tocan por cubeta, de media.'],
		['Umbral', 'El factor de carga que no se quiere pasar. Al superarlo, la tabla crece al doble.'],
		['Umbral para encoger', 'Otro mucho más bajo; aquí, la cuarta parte. Por debajo, la tabla se queda en la mitad.'],
		['Redispersión', 'Volver a repartir todas las claves con el nuevo número de cubetas. En inglés, «rehash».'],
		['Tabla vieja y tabla nueva', 'Las dos que hay mientras dura una mudanza. Cada clave está en una sola de ellas.'],
		['Toca', 'Solo en «Poco a poco»: el puntero a la próxima cubeta de la vieja que hay que vaciar. Las anteriores ya están vacías.']
	],
	usos: [
		'Los diccionarios de casi todos los lenguajes. El de Java duplica la tabla al pasar de 0,75.',
		'Redis, una base de datos en memoria, muda sus tablas poco a poco para no hacer esperar a nadie.',
		'Cualquier tabla en la que no se sepa de antemano cuántas claves habrá.'
	],
	evitar: [
		'Si ya se sabe cuántas claves van a entrar: mejor crear la tabla con ese tamaño y ahorrarse las mudanzas.',
		'Mudar de golpe, si ninguna operación puede tardar: una sola alta puede mover todas las claves.'
	],
	errores: [
		'Copiar cada cubeta a la del mismo número sin repetir la cuenta. Muchas claves dejarían de encontrarse.',
		'Decir que insertar cuesta siempre lo mismo. Es así de media; la operación que provoca la mudanza cuesta mucho más.',
		'Usar el mismo umbral para crecer y para encoger: alternar un alta y una baja provocaría mudanzas sin parar.',
		'Crecer sumando unas pocas cubetas en vez de duplicar: habría mudanzas continuas y el trabajo total se dispararía.',
		'Creer que 0,75 es una ley. Es la elección de Java; otras tablas usan otros umbrales.',
		'A mitad de una mudanza poco a poco, buscar en una sola tabla o guardar claves nuevas en la vieja.'
	]
};
