const SE_PUEDE = { t: 'Seguimos con {v}. ¿Se le puede dar puesto ya?', opciones: ['Sí: todas las que van detrás ya lo tienen', 'No: falta alguna de las que van detrás'] };
const QUE_PASA = { t: '{v} ya tiene puesto y de ella sale una flecha hacia {w}. ¿Qué pasa con {w}?', opciones: ['Pasa a disponibles', 'Sigue esperando'] };

export default {
	// ---- Cambiar las tareas y las flechas

	'grafo.lleno': { t: 'Con {maximo} tareas el dibujo ya está lleno.' },
	'grafo.vertice': { t: 'Se añade la tarea {vertice}. De momento no espera a nadie, y nadie la espera.' },
	'grafo.noEsta': { t: 'No hay ninguna tarea que se llame {vertice}.' },
	'grafo.quitar': { t: 'Vamos a quitar {vertice}. Flechas que desaparecen con ella: {cuantas}.' },
	'grafo.quitado': { t: '{vertice} ya no está. Tareas que quedan: {vertices}. Flechas: {aristas}.' },
	'grafo.arista': { t: 'Una flecha nueva va de {de} a {a}: primero hay que hacer {de}, y después {a}.' },
	'grafo.yaUnidos': { t: 'Ya había una flecha de {de} a {a}: no se añade otra.' },
	'grafo.bucle': { t: 'Una tarea no puede ir antes que ella misma. Elige dos distintas.' },
	'grafo.cortar': { t: 'Se quita la flecha que obligaba a hacer {de} antes que {a}.' },
	'grafo.cortada': { t: 'Las tareas siguen en su sitio. Flechas que quedan: {aristas}.' },
	'grafo.noUnidos': { t: 'No hay ninguna flecha de {de} a {a} que quitar.' },

	'vacio': { t: 'No hay tareas que ordenar.' },

	// ---- Contando esperas

	'cuenta': {
		t: 'Cada flecha va de una tarea a otra que tiene que esperarla. Buscamos un orden que las respete todas. El número dice a cuántas espera cada una.',
		porque: 'El número sale de contar las flechas que le llegan. Una tarea se puede hacer cuando ese número baja a 0, así que basta con vigilarlo.'
	},
	'disponibles': { t: 'Las que tienen un 0 no esperan a nadie: ya se pueden hacer. Pasan a disponibles, por orden alfabético: {libres}.' },
	'disponibles.una': { t: 'Solo {v} tiene un 0. No espera a nadie, así que ya se puede hacer: pasa a disponibles.' },
	'coloca': {
		t: 'De las disponibles tomamos {v}, {criterio}. Le damos el puesto {puesto}.',
		porque: 'Valdría cualquiera de las disponibles, porque ninguna espera a nadie. Según cómo se elija sale un orden u otro, y todos son correctos.'
	},
	'coloca.sola': { t: 'Solo hay una disponible: {v}. Le damos el puesto {puesto}.' },
	'baja.cero': {
		t: '{w} esperaba a {v}, que ya tiene puesto. Su número baja a 0: no le falta nadie y pasa a disponibles.',
		caso: 'Queda libre', pregunta: QUE_PASA
	},
	'baja.sigue': {
		t: '{w} esperaba a {v}, que ya tiene puesto. Su número baja a {quedan}, así que sigue esperando. {quedan|Le falta|Le faltan}: {otras}.',
		caso: 'Aún espera', pregunta: QUE_PASA
	},
	'atasco': {
		t: 'No queda ninguna disponible y hay tareas sin puesto: {faltan}. Cada una espera a otra que tampoco lo tiene.',
		caso: 'Atasco',
		pregunta: { t: 'No queda ninguna disponible y hay tareas sin puesto: {faltan}. ¿Qué significa?', opciones: ['Que esas pueden ir en cualquier orden', 'Que no hay ningún orden posible'] },
		porque: 'Por eso al terminar hay que mirar si todas tienen puesto. Las que van detrás de un ciclo también se quedan esperando, aunque no formen parte de él.'
	},
	'atasco.inicio': { t: 'No hay ningún 0: todas las tareas esperan a alguna otra, y no se puede empezar por ninguna.', caso: 'Atasco' },

	// ---- En profundidad

	'plan': {
		t: 'Cada flecha va de una tarea a otra que tiene que esperarla. Buscamos un orden que las respete todas, y daremos los puestos del último al primero.',
		porque: 'Así, cuando a una tarea le toque su puesto, todas las que la necesitan ya estarán más atrás.'
	},
	'empieza': { t: 'Empezamos por {v}, que se queda a medias: antes de darle puesto hay que dárselo a las que vayan detrás, las que señalen sus flechas.' },
	'otra': {
		t: 'No queda ninguna a medias, pero {faltan|falta una tarea|faltan tareas} por mirar. Seguimos por {v}, que ahora se queda a medias.',
		porque: 'Da igual por dónde se siga. Las que faltan no van detrás de ninguna que ya tenga puesto, así que pueden ocupar los puestos de delante.'
	},
	'baja': {
		t: '{w} va detrás de {v} y aún no tiene puesto: primero hay que ocuparse de {w}. {v} sigue a medias.',
		pregunta: SE_PUEDE
	},
	'yaTiene': { t: '{w} va detrás de {v}, pero ya tiene puesto. {v} quedará delante de ella, así que no hay nada que hacer.' },
	'puesto.nadie': {
		t: 'Detrás de {v} no va ninguna tarea. Se queda con el último puesto libre, el {puesto}.',
		porque: 'Nadie la necesita, así que puede ir después de todas las que aún no tienen puesto.'
	},
	'puesto.listo': {
		t: '{cuantas|La única que va|Todas las que van} detrás de {v} ya {cuantas|tiene|tienen} puesto. {v} se queda con el último que hay libre, el {puesto}.',
		pregunta: SE_PUEDE,
		porque: 'Los puestos libres son siempre los de delante. Así {v} queda antes que todas las que la necesitan, que es justo lo que piden sus flechas.'
	},
	'topa': {
		t: 'Desde {w} hemos llegado hasta {v}, así que {w} va antes. Pero la flecha de {v} a {w} pide lo contrario.',
		caso: 'Se contradicen',
		pregunta: { t: 'De {v} sale una flecha hacia {w}, que está a medias. ¿Qué significa?', opciones: ['Que hay que volver a empezar por {w}', 'Que no hay ningún orden posible', 'Que {w} ya tiene puesto'] },
		porque: '{w} no recibe puesto hasta que lo tenga {v}, y {v} no lo recibe hasta que lo tenga {w}. Ninguna de las dos lo conseguiría nunca.'
	},

	// ---- El final

	'ciclo': {
		t: 'Las flechas dan la vuelta: {ciclo}. Según ellas, {v} tendría que ir antes que ella misma. No hay ningún orden posible.',
		caso: 'Hay un ciclo',
		porque: 'Un camino de flechas que vuelve al punto de partida se llama ciclo. En una lista de tareas de verdad es un error: alguna de esas flechas sobra.'
	},
	'fila': {
		t: 'Todas tienen puesto. Las ponemos en fila y ninguna flecha va hacia atrás: eso es un orden topológico.',
		porque: 'Ninguna tarea aparece antes que las que necesita. Para hacer el trabajo basta con seguir la fila de principio a fin.'
	},
	'fin.varios': { t: 'Entre {a} y {b} no hay ninguna flecha: podrían cambiarse el sitio. Este orden es correcto, pero no es el único.' },
	'fin.unico': {
		t: 'De cada tarea sale una flecha a la siguiente, así que ninguna puede cambiar de sitio. Es el único orden posible.',
		caso: 'Orden único'
	},
	'fin.una': { t: 'Solo hay una tarea, y ya tiene puesto: no hay nada más que ordenar.' }
};
