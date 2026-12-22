export default {
	idea: 'Cada nodo sabe quién va delante y quién va detrás, así que se puede andar en los dos sentidos.',
	analogia: 'Como una fila de personas cogidas de la mano: cualquiera puede salir si sus dos vecinos se dan la mano entre ellos.',
	partes: [
		['Dato', 'El valor que guarda el nodo.'],
		['Anterior y siguiente', 'Dos enlaces independientes. El primero no tiene anterior y el último no tiene siguiente.'],
		['Cabeza y cola', 'Los dos únicos puntos de entrada. Lo demás se alcanza siguiendo enlaces.']
	],
	costes: [
		{ operacion: 'Insertar en un extremo', medio: '1', peor: '1' },
		{ operacion: 'Eliminar en un extremo', medio: '1', peor: '1', porque: 'También el último: su enlace anterior dice quién será la nueva cola.' },
		{ operacion: 'Llegar a una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Se empieza por el extremo más cercano, así que como mucho se recorre la mitad.' },
		{ operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n' },
		{ operacion: 'Quitar un nodo que ya se tiene', medio: '1', peor: '1' }
	],
	memoria: 'dos enlaces por cada dato.',
	usos: ['El historial de un navegador, con atrás y adelante.', 'La caché que descarta lo menos usado: mover un elemento al frente cuesta siempre lo mismo.', 'Listas de reproducción.'],
	evitar: ['Si solo se recorre hacia delante: el segundo enlace ocupa memoria y hay que mantenerlo.', 'Si hace falta saltar a una posición cualquiera: un arreglo lo hace al instante.'],
	errores: [
		'Cambiar solo dos de los cuatro enlaces: la lista queda bien en un sentido y rota en el otro.',
		'Olvidar que la nueva cabeza no debe tener anterior.',
		'Tratar igual el medio y los extremos: en los extremos falta un vecino y sobra un puntero que actualizar.'
	]
};
