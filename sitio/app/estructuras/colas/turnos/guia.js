export default {
	idea: 'Varios comparten un solo procesador: cada uno lo usa un rato y, si no ha terminado, vuelve al final de la cola.',
	analogia: 'Como un columpio con varios niños: cada uno se balancea un poco, se baja y se pone otra vez a la cola. Nadie se queda sin montar.',
	partes: [
		['Proceso', 'Un programa en marcha. Lleva debajo un cuadrito por cada instante de procesador que todavía necesita.'],
		['Procesador', 'Lo que se reparte. Solo puede atender a un proceso cada vez.'],
		['Turno', 'El máximo que se puede usar seguido. Si a un proceso le basta con menos, deja libre el procesador antes. En los libros, el turno se llama «quantum», y este reparto, «round robin».'],
		['Cola de espera', 'Una cola normal: entra el que está al frente, y el que no ha terminado vuelve al final.'],
		['Línea de tiempo', 'Una fila por proceso. Los cuadros son los instantes en que usó el procesador; la raya, los que pasó esperando.']
	],
	costes: [
		{ operacion: 'Añadir un proceso', medio: '1', peor: '1' },
		{ operacion: 'Cambiar de proceso', medio: '1', peor: '1', porque: 'Uno vuelve al final de la cola y entra el del frente. A los demás no se los toca, haya los que haya.' },
		{ operacion: 'Esperar al siguiente turno', medio: 'n', peor: 'n', porque: 'Como mucho, un turno de cada uno de los que hay delante.' }
	],
	memoria: 'una cola con los procesos que esperan.',
	usos: [
		'Que en un ordenador parezca que todo va a la vez: el procesador salta de un programa a otro muchas veces por segundo.',
		'Repartir peticiones entre varios servidores, una para cada uno y vuelta a empezar.',
		'Que varias descargas avancen a la vez, en vez de una detrás de otra.'
	],
	evitar: [
		'Si hay trabajos urgentes: aquí todos valen lo mismo. Para eso está la cola de prioridad.',
		'Si todos duran parecido y da igual cuándo empiecen: terminan antes, de media, si se atienden de uno en uno hasta el final.'
	],
	errores: [
		'Creer que así se termina antes. El trabajo total es el mismo; lo que cambia es quién espera y cuánto.',
		'Elegir un turno muy corto: se va el tiempo en cambiar de proceso.',
		'Elegir un turno muy largo: todos acaban en su primer turno y se convierte en una cola normal.',
		'Guardar el resto del turno de quien termina antes para el siguiente. Cada uno empieza siempre con un turno completo.',
		'Contar como espera el rato en que se está usando el procesador.'
	]
};
