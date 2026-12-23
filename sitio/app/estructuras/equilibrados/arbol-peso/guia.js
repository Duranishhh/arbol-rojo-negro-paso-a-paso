export default {
	idea: 'Un árbol de búsqueda que cuenta nodos en vez de niveles: cuando una rama pesa más del triple que su hermana, gira y se equilibra.',
	analogia: 'Como una balanza de platos con algo de manga ancha: no exige que los dos lados pesen lo mismo, solo que ninguno pase del triple del otro.',
	partes: [
		['Tamaño', 'Cuántos nodos hay en una rama, contando el de arriba. Es el número pequeño junto a cada nodo.'],
		['Peso', 'El tamaño más uno. Una rama vacía tiene tamaño 0 y pesa 1, así que siempre se puede comparar con otra.'],
		['El triple', 'Lo máximo que puede pesar una rama frente a su hermana. Si se pasa, hay que girar.'],
		['El doble', 'Decide cuántos giros. Si la rama de dentro pesa el doble que la de fuera, o más, hacen falta dos; si no, basta con uno.'],
		['Dentro y fuera', 'Las dos ramas del hijo que más pesa. La de dentro es la que cae entre él y su padre; la de fuera, la que queda en el borde.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Al bajar un nivel quedan, como mucho, las tres cuartas partes del peso. Se acaba pronto.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y volver hasta la raíz, con un arreglo como mucho en cada nivel.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Lo mismo: bajar y volver.' },
		{ operacion: 'El del puesto k', medio: 'log n', peor: 'log n', porque: 'Los tamaños dicen por qué lado seguir. En un árbol corriente habría que recorrerlo contando.' }
	],
	memoria: 'un número por nodo: su tamaño. Ocupa más que el factor de un AVL, pero sirve para más cosas.',
	usos: [
		'Los conjuntos y mapas ordenados de Haskell.',
		'Los conjuntos ordenados de otros lenguajes de la misma familia, como Scheme y ML.',
		'Clasificaciones: saber quién va en el puesto 100, o qué puesto ocupa alguien, sin recorrer la lista.'
	],
	evitar: [
		'Si nunca se van a usar los tamaños y se consulta mucho: un AVL queda algo más bajo.',
		'Si se inserta y se elimina sin parar: aquí siempre hay que volver hasta la raíz para poner al día los tamaños.'
	],
	errores: [
		'Comparar tamaños en lugar de pesos, sin sumar uno. El triple de 0 es 0, así que ya con dos nodos habría que girar, y girando no se arregla nada.',
		'Cambiar el triple y el doble por otros números. Varias bibliotecas muy usadas lo hicieron y tenían un fallo: al eliminar, a veces el árbol quedaba desequilibrado.',
		'Parar tras el primer arreglo. Los de encima también han cambiado de tamaño y hay que revisarlos.',
		'Pensar que gira cuando giraría un AVL. Tres nodos en fila se admiten aquí y allí no. Y al revés: dos ramas que se llevan un solo nivel pueden pesar muy distinto.',
		'Confundirlo con el árbol de búsqueda óptimo. Allí el peso de un valor es cuántas veces se busca; aquí solo se cuentan nodos.'
	]
};
