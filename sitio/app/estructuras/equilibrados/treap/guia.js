export default {
	idea: 'Un árbol de búsqueda en el que a cada nodo le toca un número por sorteo, y ese número decide quién va más arriba.',
	analogia: 'Como una familia que se coloca para una foto: de izquierda a derecha, por edad; de arriba abajo, según el número que cada uno saca de una bolsa. Con la edad y el número, cada persona tiene un solo sitio posible.',
	partes: [
		['Valor', 'El número grande del nodo. De izquierda a derecha, los valores van en orden: es un árbol de búsqueda.'],
		['Prioridad', 'El número pequeño de debajo. Ningún hijo tiene más prioridad que su padre: es la regla de un montículo de máximos.'],
		['El nombre', 'Treap junta dos palabras inglesas: tree, árbol, y heap, montículo.'],
		['Con giros', 'El nodo nuevo se cuelga abajo y sube girando. El que se elimina baja girando hasta quedarse sin hijos.'],
		['Partir', 'Separar el árbol en dos por un valor. Se baja por un solo camino, repartiendo ramas enteras.'],
		['Unir', 'Juntar dos árboles cuando todo lo del primero va antes que lo del segundo. Sube siempre la raíz con más prioridad.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Las prioridades no intervienen. Con un millón de valores, lo normal es bajar unos 25 niveles.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'n', porque: 'Se baja hasta su sitio. Arreglar las prioridades cuesta, de media, menos de dos giros.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n', porque: 'Se busca el nodo y se juntan sus dos ramas, bajando por una parte del árbol.' },
		{ operacion: 'Partir o unir', medio: 'log n', peor: 'n', porque: 'Se baja un nivel en cada paso. El peor caso existe, pero haría falta muchísima mala suerte en el sorteo.' }
	],
	memoria: 'un número más por nodo: su prioridad.',
	usos: [
		'Partir y unir colecciones ordenadas enteras, que en otros árboles es bastante más complicado.',
		'El lenguaje Go guarda en un treap las tareas que esperan su turno para usar algo compartido.',
		'Concursos de programación: partir y unir se escriben en pocas líneas y resuelven muchos problemas de secuencias.'
	],
	evitar: [
		'Si no se admite ni un caso lento, por raro que sea: un AVL o un rojo-negro lo garantizan siempre.',
		'Si otros pueden adivinar las prioridades: podrían elegir valores que lo alarguen a propósito.'
	],
	errores: [
		'Usar el propio valor como prioridad. El mayor sería siempre la raíz, y el árbol acabaría siendo una lista, lleguen en el orden que lleguen.',
		'Al eliminar con giros, subir al hijo de menos prioridad: queda por encima de su hermano y rompe la regla.',
		'Unir dos árboles que se mezclan. Todos los valores del primero tienen que ir antes que los del segundo.',
		'Confundir máximos y mínimos. Aquí la prioridad más alta va arriba; en algunos libros va arriba la más baja.',
		'Creer que el sorteo lo deja perfecto. Queda bajo casi siempre, pero no todo lo bajo posible.'
	]
};
