export default {
	idea: 'Un rojo-negro con una norma más: los rojos, siempre a la izquierda. Así, tres arreglos sencillos bastan para insertar.',
	analogia: 'Si en casa todos dejan las llaves en el mismo gancho, solo hay que mirar en un sitio. Aquí el gancho es el lado izquierdo: hay menos posturas posibles y, con ellas, menos casos que aprender.',
	partes: [
		['Enlace rojo', 'El color de un nodo es el del enlace que le llega de su padre. Rojo quiere decir que los dos van juntos.'],
		['Árbol 2-3', 'Un árbol de búsqueda en el que cada nodo guarda uno o dos valores y todas las hojas están a la misma altura. Un negro con su hijo rojo es uno de esos nodos de dos valores.'],
		['Los tres arreglos', 'Al volver hacia la raíz, en cada nodo y en este orden: un rojo solo a la derecha, giro a la izquierda; dos rojos seguidos, giro a la derecha; dos hijos rojos, invertir los colores.'],
		['Invertir colores', 'Un nodo y sus dos hijos cambian de color a la vez. Al volver hacia la raíz, sirve para partir un nodo que se ha quedado con tres valores; al bajar para eliminar, para juntar tres nodos en uno.'],
		['Llevar un rojo', 'Al eliminar se baja procurando que siempre haya un rojo a mano, para que lo que desaparezca al final sea un rojo.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Igual que en cualquier rojo-negro: los rojos nunca van seguidos, así que un camino no puede medir más del doble que otro.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y volver aplicando los tres arreglos.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Arregla al bajar y otra vez al subir. El número de giros crece con la altura, no se queda en tres como en el rojo-negro clásico.' }
	],
	memoria: 'un color por nodo, que cabe en un solo bit.',
	usos: [
		'Para aprender: es el rojo-negro del libro de Algoritmos de Sedgewick y Wayne, y el que mejor enseña de dónde salen los colores.',
		'Programas pequeños en los que importa más un código corto que el último punto de velocidad.'
	],
	evitar: [
		'Si se elimina mucho: hace bastantes más giros que el rojo-negro clásico.',
		'Si la biblioteca del lenguaje ya trae un mapa ordenado: casi siempre es un rojo-negro clásico muy probado.',
		'Si no importa el orden: una tabla hash suele ser más rápida.'
	],
	errores: [
		'Cambiar el orden de los tres arreglos. Cada uno cuenta con que el anterior ya está hecho.',
		'Olvidar dejar la raíz en negro al terminar.',
		'Mezclar sus casos con los del rojo-negro clásico. Aquí no se mira al tío ni hay doble negro.',
		'Creer que insertar y eliminar cuestan lo mismo de entender. Insertar cabe en tres arreglos; eliminar es mucho más enredado.',
		'Confundirlo con la versión 2-3-4, que admite un rojo a cada lado y arregla los colores al bajar en vez de al subir.'
	]
};
