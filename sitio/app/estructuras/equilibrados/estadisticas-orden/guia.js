export default {
	idea: 'Un árbol de búsqueda en el que cada nodo sabe cuántos hay en su rama. Con ese número responde quién ocupa un puesto y qué puesto ocupa alguien.',
	analogia: 'Como la cola de un cine repartida en salas, con un cartel en cada puerta que dice cuánta gente hay dentro. Para encontrar a la persona número 70 no se cuenta de una en una: se leen los carteles y se pasa de largo por salas enteras.',
	partes: [
		['Rama', 'Un nodo y todo lo que cuelga de él.'],
		['Tamaño', 'Cuántos nodos hay en su rama, contándose a sí mismo. Es el número pequeño junto a cada nodo, y el de la raíz dice cuántos hay en total.'],
		['Puesto', 'El lugar de un valor cuando se ponen todos de menor a mayor. El menor ocupa el puesto 1. No se guarda: se calcula al bajar.'],
		['Van por delante', 'Los que son menores. En el dibujo quedan sombreados, y los que van detrás, con el borde a trazos.'],
		['Árbol de debajo', 'Aquí es un AVL, que gira cuando una rama le saca dos niveles a la otra. Con un rojo-negro funcionaría igual.']
	],
	costes: [
		{ operacion: 'Elegir por puesto', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una sola bajada. En cada nodo se mira un número y se descarta una rama entera.' },
		{ operacion: 'Puesto de un valor', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Es una búsqueda normal que, de paso, va sumando.' },
		{ operacion: 'Contar entre dos valores', medio: 'log n', peor: 'log n', porque: 'Dos bajadas, haya los que haya en medio.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Se suma 1 a los tamaños del camino, y en cada giro se rehacen dos.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Lo mismo, restando 1 desde donde se ha quitado el nodo.' }
	],
	memoria: 'un número por nodo: el tamaño de su rama.',
	usos: [
		'Clasificaciones que cambian a cada momento: en qué puesto va alguien y quién va el décimo.',
		'La mediana o el valor que deja por debajo al 90 % mientras siguen llegando datos.',
		'Listas larguísimas en las que se inserta por en medio y se pide el elemento de una posición. Ahí el puesto hace de clave.',
		'Juegos de corro, como el problema de Josefo: se va uno de cada tres y hay que saber quién toca.'
	],
	evitar: [
		'Si los datos no cambian: un arreglo ordenado da el puesto directamente.',
		'Si solo se quiere el menor o el mayor: basta un montículo.',
		'Si solo se pregunta una vez: hay formas de encontrar un puesto sin ordenar ni construir nada.'
	],
	errores: [
		'Ir a la derecha con el mismo puesto. Allí se empieza a contar desde uno, así que hay que descontar los que quedan atrás.',
		'Descontar la rama izquierda y olvidarse del propio nodo, que también va por delante.',
		'Girar y no rehacer los tamaños. El árbol sigue ordenado y nada parece roto, pero los puestos salen mal.',
		'Al eliminar un nodo con dos hijos, restar solo desde la copia. Hay que empezar más abajo, donde se ha quitado un nodo de verdad.',
		'No decidir desde dónde se cuenta. Aquí el primero es el puesto 1; muchos programas lo llaman 0.',
		'Admitir repetidos sin pensarlo. Si hay tres iguales, «el puesto de 40» puede ser cualquiera de los tres.'
	]
};
