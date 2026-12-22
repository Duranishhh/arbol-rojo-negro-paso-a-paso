export default {
	idea: 'Una cuenta dice en qué cubeta va cada clave, y las que coinciden comparten una lista.',
	analogia: 'Como los buzones de un edificio: no se revisan todos, se va directo al que toca y se miran solo las cartas que hay dentro.',
	partes: [
		['Función hash', 'La cuenta que convierte una clave en un número de cubeta. Aquí es el resto de dividirla entre el número de cubetas.'],
		['Cubeta', 'Cada casilla del arreglo. No guarda claves: guarda un enlace a la primera de su cadena, o nulo si está vacía.'],
		['Cadena', 'La lista enlazada con todas las claves que han caído en la misma cubeta.'],
		['Colisión', 'Lo que ocurre cuando dos claves distintas van a la misma cubeta. Es normal, y aquí se resuelve alargando la cadena.'],
		['Factor de carga', 'Las claves que hay divididas entre las cubetas: lo que mide una cadena, de media. Puede pasar de 1.'],
		['Árbol', 'Solo en la variante «De cadena a árbol»: lo que sustituye a una cadena demasiado larga, para no tener que recorrerla entera.']
	],
	memoria: 'el arreglo de cubetas y un enlace por cada clave.',
	usos: [
		'Diccionarios: encontrar un dato por su nombre. Así funcionan por dentro el de Java y las tablas de Redis.',
		'Contar cuántas veces aparece cada palabra de un texto.',
		'Saber al instante si algo ya se ha visto antes.'
	],
	evitar: [
		'Si hacen falta las claves en orden, o todas las que hay entre dos valores: están repartidas sin ningún orden. Mejor un árbol de búsqueda.',
		'Si hay que garantizar que ninguna búsqueda sea lenta: con mala suerte, muchas claves caen en la misma cubeta.'
	],
	errores: [
		'Añadir la clave sin comprobar antes si ya estaba.',
		'Cambiar los dos enlaces en el orden equivocado y perder el resto de la cadena.',
		'Borrar la primera de una cadena sin actualizar la cubeta.',
		'Decir que buscar cuesta siempre lo mismo. Es verdad de media, con un buen reparto y sin llenar demasiado la tabla; en el peor caso todas las claves caen juntas.',
		'Creer que, como siempre cabe otra clave, nunca hay que agrandar la tabla. Cabe, pero cada vez se busca más despacio.',
		'Confundir los nombres. A esta técnica también se la llama «hash abierto», y «direccionamiento abierto» es justo la otra: buscar otra casilla libre.'
	]
};
