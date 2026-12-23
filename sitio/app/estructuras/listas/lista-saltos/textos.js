const PREGUNTA = { t: 'Buscamos {valor}. Estamos en {actual}, en el nivel {nivel}, y ahí el siguiente es {sig}. ¿Qué haremos?' };

export default {
	'vacia': { t: 'La lista está vacía: solo está la cabecera, y su siguiente es nulo.' },
	'vaciar': { t: 'La cabecera se queda con un solo nivel y sin siguiente. Se libera la memoria de todos los nodos.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que quitar alguno.' },

	// Recorrer: avanzar o bajar
	'ir.empieza': {
		t: 'Buscamos {valor}. Empezamos en la cabecera, por el {nivel|único nivel que hay|nivel más alto, donde los saltos suelen ser más largos}.',
		porque: 'Es como ir en un tren rápido que para poco: se avanza en él todo lo posible y, al acercarse, se cambia a otro con más paradas.'
	},
	'ir.avanza': { t: 'Nivel {nivel}: {sig} es menor que {valor}, así que no nos pasamos. Avanzamos de {actual} a {sig}.', pregunta: PREGUNTA },
	'ir.baja': {
		t: 'Nivel {nivel}: el siguiente es {sig}, mayor que {valor}. Nos pasaríamos, así que bajamos al nivel {abajo} sin movernos de {actual}.', pregunta: PREGUNTA,
		porque: 'Que {valor} no aparezca en este nivel no significa que no esté: aquí pueden faltar nodos. El único en el que están todos es el nivel 1.'
	},
	'ir.bajaIgual': {
		t: 'Nivel {nivel}: el siguiente ya es {sig}. Aun así bajamos al nivel {abajo}, porque solo se avanza hacia valores menores.',
		porque: 'La regla es la misma para buscar, insertar y quitar. Para quitar un nodo hace falta saber quién lo señala en cada nivel. Algunas versiones, si solo buscan, paran aquí.'
	},
	'ir.bajaFin': { t: 'En el nivel {nivel} no hay nadie después de {actual}. Bajamos al nivel {abajo}, por si ahí queda alguno.' },
	'llega.esta': { t: 'Nivel 1: el siguiente de {actual} es {sig}, justo el que buscamos.', pregunta: PREGUNTA },
	'llega.mayor': {
		t: 'Nivel 1: el siguiente es {sig}, mayor que {valor}. Aquí están todos, así que {valor} no está: su sitio sería entre {actual} y {sig}.', pregunta: PREGUNTA
	},
	'llega.fin': { t: 'Nivel 1: después de {actual} no hay nadie. Aquí están todos, así que {valor} no está: su sitio sería el final.' },

	'buscar.si': {
		t: '{valor} está en la lista. Comparaciones hechas: {pasos}. Yendo nodo a nodo por el nivel 1 serían {lineal}.',
		porque: 'Con pocos nodos la diferencia es pequeña, y bajar de nivel también cuesta comparaciones. Con un millón de nodos serían unas decenas frente a cientos de miles.'
	},
	'buscar.no': { t: '{valor} no está en la lista. Comparaciones hechas: {pasos}. Yendo nodo a nodo por el nivel 1 serían {lineal}.' },

	// Insertar
	'insertar.vacia': { t: 'La lista está vacía: no hay nada que recorrer. {valor} irá justo después de la cabecera.' },
	'insertar.repetido': { t: '{valor} ya está en la lista, y aquí no se guardan valores repetidos. No cambia nada.' },
	'moneda.nace': {
		t: 'Se reserva un nodo para {valor}, con un nivel. Una moneda decide si crece: con cara sube otro nivel; con cruz se queda como está.',
		porque: 'Así, más o menos la mitad de los nodos llega al nivel 2, una cuarta parte al 3 y una octava parte al 4. Nadie tiene que organizarlo.'
	},
	'moneda.cara': { t: 'Sale cara: la torre de {valor} sube a {altura} niveles.' },
	'moneda.cruz': {
		t: 'Sale cruz: se acabó. La torre de {valor} se queda con {altura} {altura|nivel|niveles}.',
		porque: 'La altura se sortea una sola vez, al insertar. Después no cambia nunca.'
	},
	'moneda.tope': { t: 'La torre de {valor} ya tiene {tope} niveles, el máximo de esta lista. No se lanza más.' },
	'insertar.elegida': { t: 'Se reserva un nodo para {valor} con la altura que has elegido: {altura} {altura|nivel|niveles}. Todavía no lo señala nadie.' },
	'insertar.crece': {
		t: 'La torre de {valor} es más alta que la lista, así que la cabecera crece de {antes} a {altura} niveles.',
		porque: 'La cabecera tiene que llegar al nivel más alto, porque por ahí empiezan todas las búsquedas.'
	},
	'enganchar.suyo': {
		t: 'Nivel {nivel}: el siguiente de {valor} pasa a ser {b}, que es a quien señala {a}.',
		porque: 'Primero se enlaza el nodo nuevo. Si antes se cambiara el otro enlace, se perdería el camino hasta {b}.'
	},
	'enganchar.previo': { t: 'Nivel {nivel}: el siguiente de {a} pasa a ser {valor}. En este nivel, {valor} ya está entre {a} y {b}.' },
	'enganchar.alFinal': { t: 'Nivel {nivel}: después de {a} no había nadie. Su siguiente pasa a ser {valor}, y el de {valor} se queda nulo.' },
	'insertar.fin': {
		t: '{valor} ya está dentro, con altura {altura}. Enlaces cambiados: {enlaces}. {tamano|Es el único nodo de la lista|Ningún otro nodo ha cambiado de altura}.',
		porque: 'Un árbol equilibrado a veces tiene que recolocar otros nodos al insertar. Aquí la altura de cada torre no depende de las demás, así que no hay nada que recolocar.'
	},

	// Quitar
	'quitar.nivel': { t: 'Nivel {nivel}: el siguiente de {a} deja de ser {nodo} y pasa a ser {b}.' },
	'quitar.libera': { t: 'Ya nadie señala a {nodo}: se libera su memoria, con la torre entera. Nodos que quedan: {tamano}.' },
	'quitar.recorta': { t: 'Arriba ya no queda ningún nodo: la cabecera baja de {antes} niveles a {niveles}. Así no se empieza por un nivel vacío.' },

	// La lista perfecta
	'perfecta.final': {
		t: '{valor} va al final, en el puesto {puesto}. Por ese puesto le {altura|toca|tocan} {altura} {altura|nivel|niveles}. {puesto|No hay nadie más|Los demás no cambian de puesto}.',
		porque: 'En el nivel 2 está uno de cada 2 puestos; en el 3, uno de cada 4; y en el 4, uno de cada 8.'
	},
	'perfecta.dentro': {
		t: '{valor} ya está dentro, con altura {altura}. Enlaces cambiados: {enlaces}. No ha hecho falta rehacer ningún nivel.',
		porque: 'Al entrar por el final, nadie cambia de puesto, y cada torre conserva la altura que le toca. En cualquier otro sitio habría que rehacer los niveles de arriba.'
	},
	'perfecta.nace': { t: 'Se reserva un nodo para {valor}. De momento entra solo en el nivel 1. Los niveles de arriba se montarán después, desde cero.' },
	'perfecta.seCorren': {
		t: '{valor} ocupa el puesto {puesto} y cada nodo de detrás se corre uno. Ninguno de ellos tiene ya la altura que le toca.', caso: 'Se corren los puestos'
	},
	'perfecta.seAdelantan': {
		t: '{nodo} ocupaba el puesto {puesto}: cada nodo de detrás se adelanta uno. Ninguno de ellos tiene ya la altura que le toca.', caso: 'Se corren los puestos'
	},
	'perfecta.desmonta': { t: 'Se quitan los niveles de arriba y se deja solo el nivel 1, que está completo y en orden.' },
	'perfecta.nivel': { t: 'Se monta el nivel {nivel}, donde entra uno de cada {salto}: {elegidos}.' },
	'perfecta.fin': {
		t: 'La lista vuelve a ser perfecta. Enlaces cambiados por un solo valor: {enlaces}.',
		porque: 'Con mil nodos serían cientos de enlaces en cada cambio. Por eso, en la práctica, las alturas se sortean: casi igual de rápido y sin rehacer nada.'
	}
};
