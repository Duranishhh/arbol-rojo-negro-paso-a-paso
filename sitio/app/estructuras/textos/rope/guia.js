export default {
	idea: 'Un texto muy largo repartido en trozos cortos, que cuelgan de un árbol. Cambiar algo en medio solo toca los trozos de alrededor.',
	analogia: 'Como un tren: para meter un vagón en medio se desengancha por un punto y se vuelve a enganchar. Los demás vagones no se vacían ni se llenan.',
	partes: [
		['Hoja', 'Un trozo corto de texto. Solo las hojas guardan letras.'],
		['Nodo', 'Une dos partes: la de su izquierda se lee antes que la de su derecha.'],
		['Peso', 'El número que lleva cada nodo: cuántas letras hay en su lado izquierdo. Con él se sabe por dónde bajar.'],
		['Altura', 'Los saltos que hay de la raíz a la hoja más lejana. Cuanto menor, más rápido va todo.']
	],
	costes: [
		{ operacion: 'Leer una posición', mejor: '1', medio: 'log n', peor: 'n', porque: 'Un salto por cada nivel. Si el árbol se ha vuelto una escalera, hay que bajar casi todos.' },
		{ operacion: 'Unir dos cuerdas', medio: '1', peor: 'n', porque: 'Un nodo nuevo. Lo único que cuesta es saber cuánto mide la izquierda, y si se tiene apuntado es inmediato.' },
		{ operacion: 'Partir en dos', mejor: '1', medio: 'log n', peor: 'n', porque: 'Se quitan los nodos que atraviesa el corte y se hacen otros tantos, como mucho.' },
		{ operacion: 'Insertar o borrar en medio', medio: 'log n', peor: 'n', porque: 'Son uno o dos cortes y una o dos uniones.' },
		{ operacion: 'Leer el texto entero', medio: 'n', peor: 'n', porque: 'Hay que pasar por todas las hojas.' },
		{ operacion: 'Reequilibrar', medio: 'n', peor: 'n', porque: 'Se rehace el árbol a partir de todas las hojas. Por eso solo se hace de vez en cuando.' }
	],
	memoria: 'las letras, más un nodo por cada hoja menos uno. Con hojas de cientos de letras, los nodos casi no se notan.',
	usos: [
		'Editores pensados para archivos enormes, como Zed.',
		'Programas que montan textos muy largos uniendo muchos trozos: páginas web, informes.',
		'Guardar versiones de un texto: dos versiones pueden compartir todas las hojas que no han cambiado.'
	],
	evitar: [
		'Si el texto es corto: una cadena normal ocupa menos, y mover unas pocas letras es inmediato.',
		'Si casi solo se leen posiciones sueltas: un arreglo va directo y aquí hay que bajar por el árbol.'
	],
	errores: [
		'Creer que el peso cuenta todas las letras que cuelgan del nodo. Son solo las de su lado izquierdo.',
		'Bajar a la derecha sin restar el peso, y acabar leyendo otra letra o saliéndose del texto.',
		'Bajar a la izquierda cuando la posición es igual al peso. Contando desde 0, esa letra ya es la primera de la derecha.',
		'Creer que unir dos cuerdas copia sus letras.',
		'Añadir siempre al final y no reequilibrar nunca: el árbol se vuelve una escalera y cada lectura la recorre entera.',
		'Hacer hojas de una sola letra. Funciona, pero hay casi tantos nodos como letras.'
	]
};
