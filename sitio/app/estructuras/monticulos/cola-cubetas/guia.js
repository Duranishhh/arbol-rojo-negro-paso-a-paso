export default {
	idea: 'Si las prioridades son números enteros pequeños, el número dice directamente dónde guardar cada tarea: sale siempre la menor sin haberlas ordenado.',
	analogia: 'Como los casilleros de una oficina de correos: cada carta va al hueco de su número, sin compararla con las demás, y luego se recogen en orden.',
	partes: [
		['Tarea', 'Lo que espera. La letra es su nombre y el disco, su prioridad. Aquí, cuanto menor es el número, antes sale.'],
		['Cubeta', 'Un montón de tareas. En la primera versión hay una para cada número; en el montículo radix, cada una guarda un tramo de números seguidos.'],
		['Cursor', 'Solo en la primera versión. En las cubetas anteriores a él no hay nada, así que la búsqueda empieza ahí.'],
		['Suelo', 'Solo en el montículo radix. Es el último número que salió: nada menor puede entrar ya. Al principio es 0.'],
		['Tramo', 'Los números que guarda una cubeta del montículo radix. Cerca del suelo son estrechos y lejos, anchos. Una raya indica que ahora no guarda ninguno.']
	],
	usos: [
		'Caminos más cortos cuando los pesos son enteros pequeños. Con cubetas, Dijkstra se llama algoritmo de Dial.',
		'Decidir qué programa usa antes el procesador, si hay unos cuantos niveles de prioridad fijos.',
		'Simulaciones: lo que va a pasar se guarda por su hora, y las horas solo avanzan. Una variante, la cola de calendario, usa cubetas como si fueran días.'
	],
	evitar: [
		'Si las prioridades tienen decimales o no se sabe hasta dónde llegan: no habría una cubeta para cada una. Mejor un montículo.',
		'Una cubeta por número, si los números son enormes y hay pocas tareas: casi todo serían cubetas vacías.',
		'El montículo radix, si puede llegar algo más urgente que lo último que salió, como en unas urgencias.'
	],
	errores: [
		'No hacer retroceder el cursor cuando entra un número menor: esa tarea se queda atrás y no sale cuando le toca.',
		'Volver a buscar desde la cubeta 0 en cada extracción. El cursor existe para no repetir ese camino.',
		'Creer que el cursor señala siempre a la menor. Puede estar antes, y hay que avanzar hasta encontrarla.',
		'En el montículo radix, sacar cualquier tarea de la primera cubeta ocupada. Si su tramo es ancho, primero hay que buscar la menor y repartir.',
		'Reservar una cubeta por cada distancia posible en el algoritmo de Dial. Bastan tantas como el peso mayor, más una, si al llegar a la última se vuelve a la primera.'
	]
};
