export default {
	idea: 'Un montículo con una libreta al lado: siempre sabe en qué posición está cada uno, y así puede cambiarle la prioridad.',
	analogia: 'Como la sala de espera de urgencias: si alguien empeora, se le busca por su nombre en la lista y se le adelanta, sin preguntar silla por silla.',
	partes: [
		['Nombre', 'Identifica a cada elemento y no cambia nunca, aunque se mueva por el montículo.'],
		['Prioridad', 'El número que decide quién sale antes. Aquí, cuanto más bajo, antes.'],
		['Montículo', 'Un arreglo de nombres. Dice quién ocupa cada posición; la 0 es la raíz.'],
		['Posición', 'La tabla contraria: dice en qué posición está cada nombre. En blanco si no está dentro.']
	],
	costes: [
		{ operacion: 'Consultar al primero', medio: '1', peor: '1' },
		{ operacion: 'Buscar a uno por su nombre', medio: '1', peor: '1', porque: 'Basta con mirar su casilla en la tabla de posiciones.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'log n', porque: 'Como mucho sube de nivel en nivel hasta la raíz.' },
		{ operacion: 'Sacar al primero', medio: 'log n', peor: 'log n' },
		{ operacion: 'Cambiar una prioridad', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Encontrarlo es inmediato; lo que cuesta es subirlo o bajarlo.' },
		{ operacion: 'Quitar a uno cualquiera', mejor: '1', medio: 'log n', peor: 'log n', porque: 'En un montículo corriente habría que buscarlo antes, mirándolos todos.' }
	],
	memoria: 'tres arreglos: las prioridades, el montículo y las posiciones.',
	usos: [
		'El camino más corto de Dijkstra: cuando aparece un camino mejor a un vértice que ya espera, se le baja el número.',
		'El árbol de expansión mínimo de Prim, por el mismo motivo.',
		'Planificadores de tareas que cancelan o adelantan trabajos pendientes.'
	],
	evitar: [
		'Si las prioridades nunca cambian y nadie se va antes de tiempo: un montículo corriente hace lo mismo con menos memoria.',
		'Si los nombres no se pueden numerar seguidos (0, 1, 2…): entonces la tabla de posiciones tiene que ser una tabla hash.'
	],
	errores: [
		'Mover a dos en el montículo y olvidar corregir sus posiciones. No se nota hasta que se busca a uno y aparece otro.',
		'Confundir el nombre con la posición: el nombre es fijo y la posición cambia con cada intercambio.',
		'Al quitar uno del medio, mirar solo hacia abajo. El que tapa el hueco también puede tener que subir.'
	]
};
