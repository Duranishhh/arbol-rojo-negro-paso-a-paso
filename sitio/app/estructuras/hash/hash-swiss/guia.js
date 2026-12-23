export default {
	idea: 'Encima de cada casilla se anota un resumen muy corto de su clave. Se comparan muchos resúmenes de golpe y casi nunca hace falta mirar una clave que no es.',
	analogia: 'Como buscar un libro en una estantería mirando solo el color del lomo: de un vistazo descartas casi todos y solo sacas el que coincide.',
	partes: [
		['Hash', 'El número que sale de mezclar la clave. Se parte en dos: una parte elige el grupo y la otra es la huella.'],
		['Huella', 'Las 7 últimas cifras binarias del hash. Si dos huellas son distintas, las claves también. Si son iguales, hay que comprobarlo.'],
		['Marca', 'Lo que se anota encima de cada casilla: una huella, «vacía» o «lápida». En los libros se llama byte de control.'],
		['Grupo', 'Las casillas cuyas marcas se comparan a la vez. Aquí son 4 u 8; en las tablas de verdad, 8 o 16.'],
		['Lápida', 'Avisa de que hubo una clave y hay que seguir buscando. Solo hace falta si el grupo no tiene ninguna vacía.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: 'n', porque: 'Casi siempre basta con un grupo y una sola clave. En el peor caso, todas las claves van a los mismos grupos y comparten huella.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'De vez en cuando hay que rehacer la tabla entera, pero ese trabajo se reparte entre muchas inserciones.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: 'n' }
	],
	memoria: 'el arreglo de claves y una marca de un byte por casilla. Se puede llenar hasta siete octavos.',
	usos: [
		'Las tablas hash de Rust y las de Go desde la versión 1.24.',
		'Abseil, la biblioteca de C++ de Google, donde nació.',
		'Tablas muy grandes: las marcas ocupan poco y se leen muchas de una vez.'
	],
	evitar: [
		'Si las claves tienen que salir ordenadas: aquí quedan repartidas sin orden.',
		'Si la función hash es mala: muchas claves acabarían en el mismo grupo o con la misma huella.'
	],
	errores: [
		'Dar por encontrada la clave porque coincide la huella. Solo es una candidata.',
		'Dejar siempre una lápida al eliminar. Si en el grupo queda una casilla vacía, no hace falta.',
		'Parar en el primer grupo sin coincidencias. Solo se para si tiene alguna casilla vacía.',
		'Guardar una clave en la primera lápida sin comprobar que no esté más adelante.'
	]
};
