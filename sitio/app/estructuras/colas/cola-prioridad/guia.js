export default {
	idea: 'Cada dato trae una prioridad, y sale siempre el más urgente, no el que lleva más tiempo esperando.',
	analogia: 'Como en urgencias: quien llega con algo grave pasa antes que quien vino por un resfriado. Entre dos igual de graves, el que llegó primero.',
	partes: [
		['Prioridad', 'El número del disco. Aquí el 1 es lo más urgente. Es un acuerdo: hay programas en los que gana el mayor.'],
		['Empate', 'Dos con la misma prioridad salen por orden de llegada. Los nombres ayudan a verlo: según llegan, van por orden alfabético, de Ana a Zoe.'],
		['Va ganando', 'Solo en la versión sin orden. Señala a la persona más urgente de las que se han mirado hasta ahora.'],
		['Siguiente', 'Solo en la ordenada. Señala la última casilla ocupada, que es por donde se sale.'],
		['Colas por nivel', 'Solo en la tercera versión. Una cola normal para cada prioridad, y se atienden de la 1 en adelante.']
	],
	usos: [
		'Decidir qué programa usa antes el procesador cuando hay unos más importantes que otros.',
		'Simulaciones: de todo lo que va a ocurrir, siempre toca lo que ocurre antes.',
		'Listas cortas. Con unas decenas de datos, estas versiones sencillas van tan bien como cualquier otra.'
	],
	evitar: [
		'Con muchos datos y prioridades muy variadas: o entrar o salir obliga a mirar a casi todos. El montículo reparte mejor ese trabajo.',
		'Si todos tienen la misma prioridad: entonces una cola normal hace lo mismo con menos.',
		'Si nadie puede quedarse esperando sin fin: los urgentes se cuelan siempre. A veces se va subiendo la prioridad de quien lleva mucho rato.'
	],
	errores: [
		'Creer que cola de prioridad y montículo son lo mismo. La cola de prioridad dice qué se puede hacer: meter uno y sacar el más urgente. El montículo es una de las formas de conseguirlo.',
		'Creer que respeta el orden de llegada. Solo lo hace en los empates, y solo si se programa con cuidado.',
		'No aclarar si gana el número menor o el mayor.',
		'En la versión sin orden, tapar el hueco con el último: es más rápido, pero desordena los empates.',
		'En la ordenada, poner al recién llegado delante de sus iguales. Tiene que ir detrás.'
	]
};
