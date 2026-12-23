export default {
	idea: 'Unas tareas tienen que hacerse antes que otras. Se trata de ponerlas todas en una fila que respete eso.',
	analogia: 'Como cocinar: hay que hervir el agua antes de cocer la pasta, pero picar la cebolla se puede hacer en cualquier momento, con tal de que sea antes de freírla.',
	partes: [
		['Tarea', 'Un vértice del grafo.'],
		['Flecha', 'Va de la tarea que se hace antes a la que se hace después.'],
		['Orden topológico', 'Una fila con todas las tareas en la que las flechas van siempre hacia delante. Casi siempre hay varias posibles.'],
		['Disponible', 'Una tarea que ya no espera a nadie: todas las que van antes tienen puesto.'],
		['A medias', 'En profundidad, una tarea que espera a que se coloquen las que van detrás de ella.'],
		['Ciclo', 'Un camino de flechas que vuelve al punto de partida. Si hay alguno, no existe ningún orden. A los grafos con flechas y sin ciclos se les llama DAG, por sus siglas en inglés.']
	],
	costes: [
		{ operacion: 'Ordenar todas las tareas', medio: 'V + A', peor: 'V + A', porque: 'Cada tarea recibe puesto una vez y cada flecha se mira una o dos veces, con cualquiera de los dos métodos.' },
		{ operacion: 'Descubrir que hay un ciclo', medio: 'V + A', peor: 'V + A', porque: 'Sale de la misma pasada: o alguna tarea se queda sin puesto, o se topa con una que estaba a medias.' }
	],
	usos: [
		'Decidir en qué orden se instalan unos programas cuando unos necesitan a otros.',
		'Recalcular una hoja de cálculo: cada celda, después de aquellas de las que depende.',
		'Planificar una carrera con asignaturas que exigen haber aprobado otras.',
		'Preparar otros algoritmos: con el grafo en fila, los caminos más cortos salen en una sola pasada.'
	],
	evitar: [
		'Si las relaciones valen igual en los dos sentidos, como «es amigo de»: sin un antes y un después no hay nada que ordenar.',
		'Si puede haber ciclos y no son un error. Entonces lo que interesa es agrupar las que se esperan entre sí: las componentes fuertemente conexas.'
	],
	errores: [
		'Creer que solo hay un orden bueno. Lo normal es que haya varios, y cada método da el suyo.',
		'No mirar al final si todas tienen puesto: el ciclo pasaría sin que nadie se enterara.',
		'En profundidad, dar puesto a una tarea al entrar en ella. Hay que hacerlo al terminar con las que van detrás, y empezando por el final.',
		'Pensar que en profundidad hay que empezar por una tarea que no espere a nadie. Sirve cualquiera.',
		'Contar dos veces una flecha repetida y descontarla solo una: el número nunca llegaría a 0 y parecería que hay un ciclo.'
	]
};
