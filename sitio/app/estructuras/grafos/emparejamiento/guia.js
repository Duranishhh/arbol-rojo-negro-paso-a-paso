export default {
	idea: 'Se trata de formar tantas parejas como se pueda. Para dar sitio a uno más, se busca un cambio en cadena: este coge la tarea de aquel, aquel pasa a otra, y así hasta dar con una libre.',
	analogia: 'Como buscar asiento en un tren con reservas flexibles. Tu único asiento posible está ocupado, pero quien lo ocupa puede sentarse también en otro vagón. Si se mueve, cabéis los dos.',
	partes: [
		['Emparejamiento', 'Un grupo de aristas en el que nadie aparece dos veces. En el dibujo, las verdes.'],
		['Libre', 'Quien todavía no tiene pareja. En el dibujo, en blanco.'],
		['Camino que alterna', 'Una arista suelta, una que es pareja, una suelta… Sin repetir a nadie.'],
		['Camino aumentante', 'Un camino que alterna y tiene libres los dos extremos. Al darle la vuelta sale una pareja más.'],
		['Como un flujo', 'Con una fuente unida a cada persona, un sumidero unido a cada tarea y capacidad 1 en todas las aristas, el flujo máximo da este mismo reparto.'],
		['Máximo', 'Ya no queda ningún camino aumentante. No basta con que no quepa otra pareja sin mover a nadie.']
	],
	memoria: 'la pareja de cada vértice y las marcas de la búsqueda.',
	usos: [
		'Repartir turnos, tareas o plazas entre quienes pueden ocuparlas.',
		'Asignar pedidos a repartidores o trabajos a máquinas compatibles.',
		'Saber si un reparto completo es posible y, si no lo es, entre quiénes está el problema.'
	],
	evitar: [
		'Si cada pareja tiene un coste o una preferencia. Para eso están el método húngaro y el emparejamiento estable.',
		'Si no hay dos grupos separados, como al formar parejas de baile entre cualquiera. Los ciclos de longitud impar piden otro algoritmo, el de Edmonds.'
	],
	errores: [
		'Quedarse con lo que sale sin recolocar a nadie. Que no quepa otra pareja no quiere decir que sea el máximo.',
		'No borrar las marcas entre una búsqueda y la siguiente: una tarea que no sirvió para uno puede servir para otro.',
		'Soltar las parejas del camino antes de haber llegado a una tarea libre. Si la búsqueda falla, nadie debe cambiar.',
		'Pensar que alguien pierde su sitio. Al dar la vuelta a un camino, quien tenía tarea sigue teniendo una, aunque sea otra.'
	]
};
