export default {
	idea: 'Un árbol de búsqueda que nunca se modifica: cada cambio crea otra versión copiando solo el camino que va de la raíz al cambio.',
	analogia: 'Como corregir una página de un libro sin tirar el viejo: se imprime esa página y un índice nuevo que lleva a ella. Los demás capítulos son los mismos en las dos ediciones.',
	partes: [
		['Nodo', 'Un valor y dos enlaces, a los menores y a los mayores. Se crea con todo puesto y ya no cambia nunca.'],
		['Versión', 'Un nombre que señala a una raíz: v0, v1, v2… Bajando desde ahí se ve un árbol completo, tal como era cuando se creó.'],
		['Camino', 'Los nodos por los que se pasa desde la raíz hasta el cambio. Son los únicos que se copian.'],
		['Ramas compartidas', 'Todo lo que cuelga fuera del camino. Las copias señalan a los mismos nodos que los originales.'],
		['Color', 'En el dibujo, cada nodo lleva el color de la versión que lo creó. Si en un árbol ves otro color, esa parte es prestada.'],
		['Basura', 'Los nodos a los que ya no lleva ninguna versión.']
	],
	costes: [
		{ operacion: 'Buscar en cualquier versión', mejor: '1', medio: 'log n', peor: 'n', porque: 'Igual que en un árbol normal. Da lo mismo lo antigua que sea la versión y cuántas haya.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Se copia un nodo por nivel. Si el árbol está torcido, son casi todos.' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'log n', peor: 'n', porque: 'También es un solo camino, aunque haya que bajar a buscar un sustituto.' },
		{ operacion: 'Volver a una versión antigua', medio: '1', peor: '1', porque: 'Nunca se fue: solo hay que partir de su raíz.' }
	],
	memoria: 'cada versión nueva ocupa, como mucho, un nodo por nivel. Con un millón de valores y un árbol equilibrado, unos veinte nodos en vez de un millón.',
	usos: [
		'Los mapas y conjuntos que no cambian de Clojure, Scala y Haskell: son árboles de esta familia, con más hijos por nodo o con equilibrio.',
		'Bases de datos en las que cada consulta ve los datos como estaban cuando empezó, aunque otros los estén cambiando.',
		'Sistemas de ficheros que guardan fotos del disco: lo que no ha cambiado se comparte entre una foto y la siguiente.',
		'Git: cada «commit» es un árbol nuevo que aprovecha las carpetas que no se han tocado.'
	],
	evitar: [
		'Si nunca se va a mirar atrás: un árbol normal hace lo mismo sin crear nodos.',
		'Si los nodos tienen que conocer a su padre: un nodo compartido tendría varios. Habría que copiarlo todo.',
		'Si los datos llegan ordenados, hay que equilibrarlo. Se puede: los giros se hacen sobre las copias, que aún no ha visto nadie.'
	],
	errores: [
		'Creer que cada versión copia el árbol entero. Solo se copia un camino.',
		'Cambiar un nodo compartido «porque es solo un enlace»: cambiarían de golpe todas las versiones que pasan por él.',
		'Copiar solo el nodo de abajo. Su padre seguiría señalando al viejo, y desde la raíz nadie llegaría al nuevo.',
		'Confundirlo con guardar en disco. Aquí «persistente» quiere decir que las versiones antiguas persisten.',
		'Pensar que es la única manera. También se puede tener un solo árbol en el que cada nodo apunta qué valía en cada versión: ocupa menos, pero leer una versión antigua cuesta más.'
	]
};
