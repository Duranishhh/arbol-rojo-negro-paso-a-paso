export default {
	idea: 'Un conjunto de números que se parte en grupos, y cada grupo en grupos más pequeños. Para encontrar el siguiente de uno basta con entrar en un bloque por nivel.',
	analogia: 'Como buscar la próxima parada con gente en una línea larga. En vez de ir parada por parada, miras un cartel que dice en qué zonas hay alguien, vas a esa zona y miras otro cartel más pequeño.',
	partes: [
		['Bloque', 'La pieza que se repite. El bloque entero lleva los 16 números; cada grupo y el resumen son bloques de cuatro, hechos igual.'],
		['Grupo y posición', 'Las dos mitades de un número escrito en binario. La primera dice a qué grupo va y la segunda, en qué lugar.'],
		['Resumen', 'Otro bloque, que guarda qué grupos tienen a alguien. Sirve para saltarse los vacíos. En los bloques de cuatro lo hacen los dos avisos.'],
		['Mínimo', 'El menor de cada bloque, en amarillo. Solo está ahí: no se repite en ningún grupo.'],
		['Máximo', 'El mayor de cada bloque. Es un apunte, para saber de un vistazo si en el bloque queda alguien más allá.'],
		['Los números de abajo', 'No son parte de la estructura. Están para ver de un vistazo cuáles hay guardados, en verde, cada uno debajo de su casilla.']
	],
	costes: [
		{ operacion: 'Mínimo y máximo', mejor: '1', medio: '1', peor: '1', porque: 'Están apuntados en el bloque entero.' },
		{ operacion: 'Siguiente y anterior', mejor: '1', medio: 'log log n', peor: 'log log n', porque: 'Aquí n es cuántos números podría haber, no cuántos hay. En cada nivel el número se queda en la mitad de cifras: 32, 16, 8, 4, 2, 1.' },
		{ operacion: 'Insertar y eliminar', mejor: '1', medio: 'log log n', peor: 'log log n', porque: 'A veces se tocan el grupo y el resumen, pero entonces en el grupo solo hay que hacer un par de apuntes.' },
		{ operacion: 'Consultar', mejor: '1', medio: 'log log n', peor: 'log log n' }
	],
	memoria: 'un sitio para cada número posible, esté o no. Si los números son grandes y hay pocos, los grupos vacíos no se crean y los demás se guardan en una tabla hash.',
	usos: [
		'Sirve para buscar deprisa el siguiente en conjuntos enormes de números enteros, aunque se estudia más de lo que se usa.',
		'Colas de prioridad cuando las prioridades son enteros con un tope conocido.',
		'Su idea de los resúmenes se usa mucho más que el árbol completo: un bit por grupo para saltarse lo vacío.'
	],
	evitar: [
		'Con pocos números muy separados: se va casi todo en bloques vacíos.',
		'Si los datos no son enteros, o no hay un tope.',
		'Con conjuntos pequeños: un árbol equilibrado es más simple y suele ir igual de rápido.'
	],
	errores: [
		'Guardar el mínimo también en su grupo. Entonces, al insertar, hay que trabajar en el grupo y en el resumen, y se pierde toda la ventaja.',
		'Olvidarse del mínimo al buscar el anterior: no está en ningún grupo, así que el resumen no lo conoce.',
		'Dejar en el resumen un grupo que se ha quedado vacío: la búsqueda saltaría a un grupo sin nadie.',
		'Creer que el tiempo depende de cuántos números hay. Depende de lo grande que puede ser un número.',
		'Suponer que el número siempre se parte por la mitad exacta. Con 3 cifras, por ejemplo, una parte lleva 2 y la otra 1.'
	]
};
