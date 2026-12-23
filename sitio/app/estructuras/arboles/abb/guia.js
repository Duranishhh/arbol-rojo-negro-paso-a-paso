export default {
	idea: 'Un árbol en el que, en cada nodo, los menores cuelgan a la izquierda y los mayores a la derecha.',
	analogia: 'Como adivinar un número con pistas de «más» o «menos»: cada respuesta quita de en medio todo lo que hay al otro lado, sin tener que mirarlo.',
	partes: [
		['Raíz', 'El nodo de arriba. Todas las búsquedas empiezan por él.'],
		['Rama izquierda', 'Todo lo que cuelga de un nodo por la izquierda: solo valores menores que él. Todos, no solo su hijo.'],
		['Rama derecha', 'Lo mismo por el otro lado: solo valores mayores.'],
		['Hoja', 'Un nodo sin hijos. Los valores nuevos siempre entran como hojas.'],
		['Altura', 'Cuántos niveles tiene. Es el máximo de comparaciones que puede costar una búsqueda.'],
		['Predecesor y sucesor', 'El valor que va justo antes y el que va justo después. Son los dos únicos que pueden ocupar el sitio de un nodo sin desordenar nada.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Una comparación por nivel. Si los datos llegan mezclados, hay pocos niveles; si llegan en orden, hay tantos como valores.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Es una búsqueda que termina en un hueco. Colgar el nodo solo cambia un enlace.' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Bajar hasta el nodo y, si tiene dos hijos, seguir bajando hasta el valor que lo sustituirá.' },
		{ operacion: 'Mínimo, máximo o siguiente', mejor: '1', medio: 'log n', peor: 'n', porque: 'También es un único camino hacia abajo.' },
		{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n', porque: 'Pasa por todos, pero no hace ninguna comparación.' }
	],
	memoria: 'dos enlaces por nodo, además del valor.',
	usos: [
		'Es la base de casi todos los árboles de búsqueda: el AVL y el rojo-negro son este mismo árbol con una regla más para no alargarse.',
		'Cuando hace falta buscar, insertar y, además, tener los datos en orden o preguntar por el siguiente.'
	],
	evitar: [
		'Si los datos pueden llegar ordenados: se convierte en una lista. Un AVL o un rojo-negro lo impiden.',
		'Si se inserta y se elimina durante mucho tiempo sustituyendo siempre por el mismo lado: el árbol se va torciendo poco a poco.',
		'Si no importa el orden: una tabla hash suele encontrar antes.'
	],
	errores: [
		'Comprobar solo que cada hijo está en el lado correcto de su padre. La regla es para la rama entera: un 60 no puede colgar a la izquierda de un 50, ni siquiera cuatro niveles más abajo.',
		'Creer que siempre es rápido. Con los mismos datos puede tener 3 niveles o 7; depende del orden en que entren.',
		'Al eliminar un nodo con dos hijos, subir a uno de los hijos sin más. Casi siempre desordena el árbol o deja una rama sin sitio.',
		'Olvidar que la raíz también se puede eliminar, y que entonces la raíz del árbol pasa a ser otra.',
		'Pensar que el mínimo es la hoja más profunda. Es el último de la rama izquierda, y puede tener un hijo a su derecha.'
	]
};
