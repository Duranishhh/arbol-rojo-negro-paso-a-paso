const JUNTOS = ['Sí, en el mismo', 'No, en grupos distintos'];

export default {
	'noExiste': { t: '{cual} no está aquí: los elementos van del 0 al {ultimo}.' },
	'elMismo': { t: '{x} siempre está en su propio grupo, así que no hay nada que preguntar ni que unir. Elige dos elementos distintos.' },
	'lleno': { t: 'El dibujo admite {maximo} elementos y ya están todos.' },
	'agregar': {
		t: 'Llega {nuevo} y forma un grupo él solo: en su casilla se escribe su propio número. Grupos que hay: {grupos}.',
		porque: 'Todos empiezan así. Los grupos solo cambian al unirlos, y cada elemento está siempre en uno y solo en uno.'
	},
	'agregar.tamano': {
		t: 'Llega {nuevo} y forma un grupo él solo: se señala a sí mismo, como toda raíz, y su tamaño es 1. Grupos que hay: {grupos}.',
		porque: 'Todos empiezan así. Los grupos solo cambian al unirlos, y cada elemento está siempre en uno y solo en uno.'
	},
	'reiniciar': {
		t: 'Cada elemento vuelve a tener su propio número en la casilla: otra vez están todos solos. Grupos que hay: {grupos}.',
		porque: 'No hay una operación contraria a unir. Al juntar dos grupos no se apunta quién venía de cuál, así que para separarlos solo queda empezar de nuevo.'
	},

	// Búsqueda rápida: en la casilla está el número del grupo.

	'grupo.mira': {
		t: 'En la casilla de {x} pone {grupo}: ese es su grupo. Con mirar una vez basta.',
		porque: 'Buscar aquí no es encontrar un valor, porque ya sabemos dónde está {x}. Es averiguar a qué grupo pertenece.'
	},
	'grupo.miraDos': { t: 'Miramos sus dos casillas: en la de {x} pone {grupo} y en la de {y} pone {otro}.' },
	'grupo.juntos': { t: 'Es el mismo número: {x} y {y} están en el mismo grupo.' },
	'grupo.separados': { t: 'Los números son distintos: {x} y {y} están en grupos distintos.' },
	'grupo.yaJuntos': {
		t: 'Es el mismo número: {x} y {y} ya estaban en el grupo {grupo}. No hay nada que cambiar.',
		pregunta: { t: 'Queremos unir {x} con {y}, y en las dos casillas pone {grupo}. ¿Qué toca?', opciones: ['Nada', 'Cambiar una de las dos casillas'] }
	},
	'grupo.apunta': {
		t: 'Para que sean un solo grupo, donde ponga {viejo} hay que escribir {nuevo}. No sabemos en qué casillas está, así que se repasan todas.',
		porque: 'En ningún sitio hay una lista de quién forma el grupo {viejo}: hay que mirar casilla por casilla. El {viejo} se apunta aparte porque la de {x} también va a cambiar, y a mitad del repaso ya no serviría para recordarlo.',
		pregunta: { t: 'Todo el grupo {viejo} tiene que pasar al {nuevo}. ¿Qué casillas habrá que mirar?', opciones: ['Solo las del grupo {viejo}', 'Todas'] }
	},
	'grupo.cambia': { t: 'En la casilla de {e} ponía {viejo}. Se escribe {nuevo} en su lugar, y {e} se muda al grupo {nuevo}.' },
	'grupo.deja': { t: 'En la casilla de {cuales} no pone {viejo}: se deja como está.' },
	'grupo.dejan': { t: 'En las casillas de {cuales} no pone {viejo}: se dejan como están.' },
	'grupo.fin': {
		t: 'Ya no queda ningún {viejo}: los dos grupos son uno. Casillas repasadas: {repasadas}. Grupos que quedan: {grupos}.',
		porque: 'Preguntar cuesta dos miradas, pero cada unión obliga a repasar el arreglo entero, aunque solo cambie una casilla. Con un millón de elementos, un millón de miradas por unión.'
	},

	// Los demás: en la casilla está el padre, y hay que subir hasta la raíz.

	'subir.primero': {
		t: 'Buscamos la raíz de {actual}. Señala a {padre}, así que subimos hasta {padre}.',
		porque: 'En la casilla de {actual} no está su grupo, solo su padre: el que tiene justo encima. Para saber el grupo hay que subir del todo.'
	},
	'subir.sigue': { t: '{actual} tampoco es la raíz: señala a {padre}. Seguimos subiendo.' },
	'subir.raiz': {
		t: '{raiz} se señala a sí mismo: es la raíz, y representa a todo el grupo de {x}.',
		porque: 'La raíz sirve de nombre del grupo porque, desde cualquiera de sus elementos, subiendo se acaba siempre en ella.'
	},
	'subir.esRaiz': { t: 'Buscamos la raíz de {x}. Se señala a sí mismo, así que la raíz es él.' },

	'raiz.juntos': {
		t: 'Los dos llegan a la misma raíz, {raizX}: {x} y {y} están en el mismo grupo.',
		pregunta: { t: 'Desde {x} se llega a la raíz {raizX} y desde {y}, a la raíz {raizY}. ¿Están en el mismo grupo?', opciones: JUNTOS }
	},
	'raiz.separados': {
		t: 'Las raíces son distintas, {raizX} y {raizY}: {x} y {y} están en grupos distintos.',
		pregunta: { t: 'Desde {x} se llega a la raíz {raizX} y desde {y}, a la raíz {raizY}. ¿Están en el mismo grupo?', opciones: JUNTOS }
	},
	'raiz.yaJuntos': {
		t: 'Los dos llegan a la misma raíz, {raizX}: {x} y {y} ya estaban juntos. No se toca nada.',
		pregunta: { t: 'Queremos unir {x} con {y}. Desde {x} se llega a {raizX} y desde {y}, a {raizY}. ¿Qué toca?' }
	},
	'raiz.cuelga': {
		t: 'La raíz {raizX} pasa a señalar a {raizY}. Con un solo cambio, los dos grupos son uno. Grupos que quedan: {grupos}.',
		porque: 'Se enlazan las raíces, no los dos elementos que pedimos unir. Si se cambiara el padre de uno de en medio, los que están por encima de él se quedarían atrás.',
		pregunta: { t: 'Desde {x} se llega a la raíz {raizX} y desde {y}, a la raíz {raizY}. ¿Cómo se juntan los dos grupos?' }
	},

	// Por tamaño.

	'tamano.compara': {
		t: 'El grupo de {raizX} tiene tamaño {tamanoX} y el de {raizY}, {tamanoY}. Se colgará la raíz del más pequeño: {hija}.',
		porque: 'Los del grupo que se cuelga quedan un salto más lejos de la raíz. Conviene que sean los menos posibles.',
		pregunta: { t: 'El grupo de {raizX} tiene tamaño {tamanoX} y el de {raizY}, {tamanoY}. ¿Qué raíz se cuelga de la otra?', opciones: ['{raizX} se cuelga de {raizY}', '{raizY} se cuelga de {raizX}'] }
	},
	'tamano.empate': { t: 'Los dos grupos tienen el mismo tamaño, {tamanoX}: da igual cuál se cuelgue. Aquí se colgará {hija} de {madre}.', caso: 'Empate' },
	'tamano.cuelga': {
		t: 'La raíz {hija} pasa a señalar a {madre}. Su árbol baja un nivel; el de {madre} se queda como estaba.',
		porque: 'Quien baja un nivel acaba en un grupo que es, como poco, el doble que el suyo. Doblar solo se puede hacer unas pocas veces, y por eso nadie queda lejos de la raíz.'
	},
	'tamano.suma': {
		t: 'El tamaño del grupo de {madre} pasa a ser {suma} + {resto} = {total}. El de {hija} se borra: solo cuentan los de las raíces. Grupos que quedan: {grupos}.',
		porque: 'Es una suma, no un recuento: no hace falta recorrer el árbol. Muchos programas ni borran el de {hija}, porque nadie volverá a mirarlo.'
	},

	// Compresión.

	'comprimir.inicio': {
		t: 'La raíz es {raiz}. Volvemos sobre el camino para que todos la señalen directamente. {ultimo} ya lo hace; falta por cambiar: {cambian}.',
		porque: '{ultimo} está justo debajo de la raíz, así que ya la señala. Los demás gastan un cambio cada uno, y se ahorran la subida todas las veces que vengan después.',
		pregunta: { t: 'El camino ha sido {camino}. Queremos que todos señalen directamente a la raíz. ¿Quién tiene que cambiar?' }
	},
	'comprimir.engancha': {
		t: '{e} deja de señalar a {antes} y señala a la raíz, {raiz}. La próxima vez llegará de un salto.',
		porque: 'Si alguien cuelga de {e}, se viene con él y también queda más cerca. El tamaño del grupo no cambia: son los mismos elementos.'
	}
};
