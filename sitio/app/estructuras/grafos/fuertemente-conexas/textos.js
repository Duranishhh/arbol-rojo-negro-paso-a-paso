import { textosGrafo } from '../../_comun/grafo.js';

const QUIEN_EMPIEZA = { t: 'Toca formar otro grupo. ¿Por quién se empieza?' };
const A_QUIEN_LLEGA = { t: 'Toca {v}. Con las flechas como están ahora, ¿a quién se llega que pueda ir en su grupo?' };
const BAJA_EL_ALCANCE = { t: '{v} tiene una flecha hacia {w}, que ya tiene el número {numero}. El alcance de {v} es {antes}. ¿Qué pasa con él?', opciones: ['Baja a {numero}', 'Se queda en {antes}'] };
const QUE_TOCA = { t: 'A {v} no le quedan flechas. Su número es {numero} y su alcance, {alcance}. ¿Qué toca?', opciones: ['Cerrar un grupo', 'Dejarlo en la pila'] };

const COMPONENTES = 'A estos grupos se les llama componentes fuertemente conexas. «Fuertemente» quiere decir eso: no basta con poder ir, hay que poder volver.';

export default {
	...textosGrafo,

	// ---- Lo que comparten

	'fin.uno': {
		t: 'Ha salido un solo grupo: desde cualquier vértice se puede ir a cualquier otro y volver.',
		porque: 'Cuando pasa esto se dice que el grafo es fuertemente conexo.'
	},
	'fin.unico': { t: 'Solo está {v}, así que hay un único grupo: el suyo.' },
	'fin.colores': {
		t: 'Cada color es un grupo: dentro de él se va de cualquiera a cualquiera y se vuelve. Grupos: {n}.',
		porque: COMPONENTES
	},
	'fin.varios': {
		t: 'Cada color es un grupo: dentro de él se va de cualquiera a cualquiera y se vuelve. Los que no tienen color van solos. Grupos: {n}.',
		porque: COMPONENTES
	},
	'fin.solos': {
		t: 'Nadie comparte grupo: de ningún vértice se puede salir y volver. En este grafo no hay ciclos.',
		porque: 'Dos vértices van juntos si hay ida y vuelta, y una ida y una vuelta forman un ciclo.'
	},
	'resumen.derecha': {
		t: 'Juntamos cada grupo en un solo punto y {n|queda esta flecha. Va|quedan estas flechas. Todas van} hacia la derecha, de un grupo a otro que salió después.',
		porque: 'El resumen nunca tiene ciclos: si entre dos grupos se pudiera ir y volver, serían el mismo. Y Kosaraju los saca ya ordenados, cada uno antes que aquellos a los que lleva. A eso se le llama orden topológico.'
	},
	'resumen.izquierda': {
		t: 'Juntamos cada grupo en un solo punto y {n|queda esta flecha. Va|quedan estas flechas. Todas van} hacia la izquierda, de un grupo a otro que se cerró antes.',
		porque: 'El resumen nunca tiene ciclos: si entre dos grupos se pudiera ir y volver, serían el mismo. Y Tarjan cierra un grupo cuando ya están cerrados todos aquellos a los que lleva. Es un orden topológico, pero al revés.'
	},
	'resumen.nada': { t: 'De un grupo a otro no hay ninguna flecha: son partes sueltas del grafo.' },

	'pareja.misma': { t: '{de} siempre está en su propio grupo: para ir a sí mismo no hace falta moverse.' },
	'pareja.ida': { t: 'De {de} a {a} se puede ir: {camino}. Para que estén en el mismo grupo falta poder volver.' },
	'pareja.vuelta': {
		t: 'También se puede volver: {camino}. {de} y {a} están en el mismo grupo.',
		caso: 'Ida y vuelta',
		pregunta: { t: 'De {de} se llega a {a}. ¿Y de {a} a {de}, siguiendo las flechas?', opciones: ['Sí, hay camino', 'No, no hay camino'] }
	},
	'pareja.sinVuelta': {
		t: 'De {a} no se puede volver a {de}. Con un solo sentido no basta: están en grupos distintos.',
		caso: 'Solo ida',
		pregunta: { t: 'De {de} se llega a {a}. ¿Y de {a} a {de}, siguiendo las flechas?', opciones: ['Sí, hay camino', 'No, no hay camino'] }
	},
	'pareja.sinIda': { t: 'De {de} no se llega a {a}. Ya no hace falta mirar la vuelta: están en grupos distintos.' },

	// ---- Kosaraju

	'inicio': {
		t: 'Primera parte: un recorrido en profundidad desde {v}. A cada vértice lo apilaremos cuando ya no le quede nadie nuevo a quien ir.',
		porque: 'No interesa el orden en que se llega, sino en el que se termina. Quien termina el último queda arriba, y desde él se puede llegar a todos los de su grupo.'
	},
	'otro': { t: 'Queda algún vértice sin visitar. Empezamos otra vez, ahora desde {v}.' },
	'baja': {
		t: 'Desde {desde} avanzamos hasta que no hay nadie nuevo delante: {nuevos}. Todo el camino queda a medias.',
		porque: 'Es el recorrido en profundidad de siempre: del último al que se llega se sigue al siguiente, y no se vuelve atrás hasta que no hay a dónde ir. Si hay varios para elegir, vamos por orden alfabético.'
	},
	'termina': {
		t: '{v} no tiene vecinos nuevos: hemos terminado con él y pasa a la pila. Volvemos a {vuelve}.',
		pregunta: { t: 'No quedan vértices nuevos hacia delante. ¿Quién se termina, y se apila, ahora?' }
	},
	'termina.ultimo': { t: '{v} no tiene vecinos nuevos: hemos terminado con él y pasa a la pila. Ya no queda nadie a medias.' },
	'gira': {
		t: 'Segunda parte: damos la vuelta a todas las flechas. Por donde se iba de un vértice a otro, ahora se vuelve.',
		porque: 'Los grupos no cambian: si había ida y vuelta, sigue habiéndola. Lo que cambia es por dónde se sale de cada uno. En el grupo de {cima} no entra ninguna flecha de otro grupo, porque {cima} ha sido el último en terminar. Al revés, ninguna sale: el recorrido no podrá escaparse.'
	},
	'gira.nada': { t: 'Segunda parte: tocaría dar la vuelta a las flechas, pero en este grafo no hay ninguna.' },
	'lee': { t: 'Tercera parte: leemos la pila desde arriba, empezando por {cima}. Todos a los que se llegue desde él, con las flechas al revés, irán en su grupo.' },
	'grupo.salta': {
		t: 'Lo de arriba ya tiene grupo: {saltados}. Se quita sin más, y ahora toca {v}.',
		pregunta: QUIEN_EMPIEZA
	},
	'grupo.forma': {
		t: 'Sacamos a {v}. Con las flechas al revés, desde él se llega a {otros}: todos juntos forman un grupo.',
		porque: 'Llegar con las flechas al revés quiere decir que ellos llegan a {v} con las de verdad. Y {v} llega a ellos, porque terminó después que todos. Hay ida y vuelta.'
	},
	'grupo.forma.frena': {
		t: 'Sacamos a {v} y desde él se llega a {otros}: otro grupo. {n|La flecha|Las flechas} hacia {frenan} no {n|cuenta|cuentan}, porque ahí ya hay grupo.',
		pregunta: A_QUIEN_LLEGA,
		porque: 'Los que ya tienen grupo hacen de muro. Llegar a ellos con las flechas al revés solo dice que desde allí se puede venir, no que se pueda volver.'
	},
	'grupo.solo': { t: 'Sacamos a {v}. Con las flechas al revés, desde él no se llega a nadie: es un grupo él solo.' },
	'grupo.solo.frena': {
		t: 'Sacamos a {v}. De él solo {n|sale una flecha|salen flechas} hacia {frenan}, y ahí ya hay grupo: se queda en uno él solo.',
		pregunta: A_QUIEN_LLEGA
	},
	'pila.vacia': { t: 'Lo que queda en la pila ya tiene grupo: {saltados}. Se quita y hemos terminado.' },
	'devuelve': { t: 'Todos tienen grupo. Devolvemos las flechas a su sentido: los grupos valen igual, porque la ida y la vuelta siguen ahí.' },

	// ---- Sin dar la vuelta

	'error.apilada': { t: 'La primera parte es la de siempre: un recorrido en profundidad que apila a cada uno al terminar con él. Arriba ha quedado {cima}.' },
	'error.sinGirar': {
		t: 'Aquí está el error: tocaba dar la vuelta a las flechas y no se hace. Leemos la pila con el grafo tal cual.',
		porque: 'Parece un detalle, porque los grupos son los mismos con las flechas en un sentido o en el otro. Pero del grupo de {cima} pueden salir flechas hacia otros, y el recorrido se escapará por ellas.'
	},
	'error.forma': { t: 'Sacamos a {v}. Desde él se llega a {otros}: este método los da a todos por un mismo grupo, sin comprobar si pueden volver.' },
	'error.solo': { t: 'Sacamos a {v}. Desde él no se llega a nadie que esté sin grupo: se queda en uno él solo.' },
	'error.mezcla': {
		t: 'Está mal: {v} y {u} han acabado en el mismo grupo, pero de {v} no se puede ir a {u}. Hay un sentido, y falta el otro.',
		caso: 'Grupos mezclados',
		porque: 'Un recorrido solo dice a quién se puede ir. Dar la vuelta a las flechas es lo que comprueba que también se puede volver.'
	},
	'error.suerte': {
		t: 'Esta vez los grupos son correctos, pero por suerte: ninguna flecha dejaba escapar el recorrido hacia un grupo sin sacar.',
		porque: 'Sin dar la vuelta, el resultado depende de por dónde se empiece y de cómo esté hecho el grafo. No hay forma de saber si es bueno.'
	},

	// ---- Tarjan

	'tarjan.inicio': {
		t: 'Entramos en {v}, el número {numero}, y va a la pila. Su alcance, el número más bajo al que se ha visto que sabe volver, es de momento el suyo.',
		porque: 'Junto a cada vértice se lee su número y, tras la barra, su alcance. La pila guarda a los visitados que aún no tienen grupo. Si un vértice sabe volver a otro anterior de la pila, los dos van en el mismo grupo. Eso es lo que mide el alcance.'
	},
	'tarjan.otro': { t: 'Queda algún vértice sin visitar. Empezamos otra vez desde {v}, el número {numero}.' },
	'tarjan.entra': { t: 'De {de} pasamos a {v}, que es nuevo: número {numero}. A la pila, y con alcance {numero} mientras no se sepa más.', porque: 'Las flechas de cada vértice se miran por orden alfabético. Al dar con alguien nuevo se pasa a él, y las demás esperan.' },
	'tarjan.vuelve': {
		t: '{v} tiene una flecha hacia {w}, que sigue en la pila: sabe volver a él. Su alcance baja de {antes} a {numero}.',
		caso: 'En la pila', pregunta: BAJA_EL_ALCANCE,
		porque: 'De {w} se bajó hasta {v}, y con esta flecha se vuelve: hay un ciclo, así que van en el mismo grupo.'
	},
	'tarjan.vuelve.terminado': {
		t: 'Con {w} ya se terminó, pero sigue en la pila: aún no tiene grupo, así que cuenta. El alcance de {v} baja de {antes} a {numero}.',
		caso: 'En la pila', pregunta: BAJA_EL_ALCANCE,
		porque: 'Si {w} sigue en la pila es porque sabe volver a alguien anterior que está a medias. Desde ahí se bajó hasta {v}: otra vez hay ida y vuelta.'
	},
	'tarjan.igual': { t: '{v} tiene una flecha hacia {w}, que sigue en la pila. Pero su alcance ya era {antes}: no mejora.', caso: 'En la pila' },
	'tarjan.cerrada': {
		t: '{v} tiene una flecha hacia {w}, pero {w} ya tiene grupo: no está en la pila y no cuenta. El alcance sigue en {antes}.',
		caso: 'Grupo cerrado', pregunta: BAJA_EL_ALCANCE,
		porque: 'Un grupo se cierra cuando desde él no se puede volver a los que siguen en la pila. Ir a {w} no ayuda a {v} a volver a ningún sitio.'
	},
	'tarjan.hereda': {
		t: 'De vuelta en {v}: lo que alcanza {hijo} también lo alcanza {v}, pasando por él. Su alcance baja de {antes} a {alcance}.',
		porque: 'De {v} se fue a {hijo}, y {hijo} sabe volver hasta el número {alcance}. Luego {v} también.'
	},
	'tarjan.queda': {
		t: '{v} termina con alcance {alcance}, menor que su número, {numero}: sabe volver a alguien anterior. No cierra grupo y se queda en la pila.',
		pregunta: QUE_TOCA,
		porque: 'Terminar no es salir de la pila. Su grupo lo cerrará alguien que llegó antes que él.'
	},
	'tarjan.primero': {
		t: '{v} termina y su alcance es su propio número, {numero}: no sabe volver a nadie anterior. Es el primero de su grupo, y lo cierra.',
		pregunta: QUE_TOCA,
		porque: 'Los que tiene encima en la pila llegaron después que él, y todos saben volver más atrás de donde están. Tirando de ese hilo, todos acaban en {v}.'
	},
	'tarjan.saca': { t: 'Salen de la pila todos los que hay hasta {v}, él incluido: {miembros}. Ese es el grupo.' },
	'tarjan.solo': {
		t: '{v} termina y su alcance es su propio número, {numero}. Encima no tiene a nadie: sale de la pila y es un grupo él solo.',
		pregunta: QUE_TOCA
	}
};
