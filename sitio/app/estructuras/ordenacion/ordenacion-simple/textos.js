const MIRA_VECINO = { t: 'En alto está {valor} y, a la izquierda del hueco, {vecino}. ¿Qué toca?', opciones: ['{vecino} se corre a la derecha', '{valor} baja al hueco'] };
const VECINOS = { t: 'Los vecinos son {a} y {b}. ¿Qué toca?', opciones: ['Cambian de sitio', 'Se quedan como están'] };
const OTRA_PASADA = { t: 'Se acaba la pasada. ¿Hace falta otra?', opciones: ['Sí: en esta ha habido algún cambio', 'No: en esta no ha cambiado nada'] };
const COLOCAR_MENOR = {
	t: 'Ya los hemos mirado todos y el menor es {menor}. ¿Cómo queda lista la posición {posicion}?',
	opciones: ['Cambia de sitio con el que está ahí', 'Los demás se corren y le hacen hueco', 'No hay que mover nada']
};

/** Los pasos de preparar los datos, iguales en todas las ordenaciones con barras. */
export const deDatos = {
	'cargar': { t: 'Estos son los valores: {valores}. Cuanto más vale uno, más alta es su barra.' },
	'generar.azar': { t: 'Valores al azar: {valores}. Cuanto más vale uno, más alta es su barra.' },
	'generar.casi': { t: 'Casi ordenados: {valores}. Cada uno está en su sitio o muy cerca.' },
	'generar.reves': { t: 'Justo al revés, de mayor a menor: {valores}. Mires la pareja que mires, está al revés.' },
	'generar.ordenados': { t: 'Ordenados desde el principio: {valores}. Veamos cuánto trabajo cuesta de todos modos.' },
	'generar.repetidos': { t: 'Solo hay tres valores distintos, repetidos: {valores}.' },
	'repetidos.letras': {
		t: 'Los repetidos llevan una letra según van llegando, para no confundirlos: {primero} está antes que {segundo}.',
		porque: 'Valen lo mismo, así que las dos formas de ponerlos están bien ordenadas. Pero a veces importa quién iba antes: si unas fichas ya estaban por fecha y las ordenas por precio, querrás que las del mismo precio sigan por fecha.'
	},
	'trivial': { t: 'Solo está {valor}. Un valor solo ya está ordenado, así que no hay nada que hacer.' },
	'terminado': { t: 'Ya está todo ordenado. Prueba con otros datos.' }
};

export default {
	...deDatos,

	'repetidos.conservan': {
		t: 'Los repetidos siguen en el orden en que llegaron: {repetidos}. Nadie ha adelantado a un igual.',
		porque: 'Aquí solo se cambian de orden dos valores si uno es estrictamente mayor que el otro. A una ordenación que respeta a los iguales se la llama estable.'
	},
	'repetidos.cambian': {
		t: 'Fíjate en los repetidos: {delante} ha acabado delante de {detras}, que había llegado antes.',
		porque: 'El intercambio manda lejos al que ocupaba la casilla, sin mirar si salta por encima de un igual. A una ordenación que puede desordenar a los iguales se la llama inestable.'
	},
	'repetidos.suerte': {
		t: 'Los repetidos han quedado como llegaron: {repetidos}. Esta vez ha sido suerte.',
		porque: 'Un intercambio puede mandar a uno al otro lado de su igual, y con otros datos pasaría. A una ordenación que no garantiza el orden de los iguales se la llama inestable.'
	},

	'insercion.empieza': { t: 'Un valor solo ya está ordenado. El tramo ordenado empieza siendo {primero}, y lo haremos crecer de uno en uno.' },
	'insercion.saca': {
		t: 'Toca {valor}, el primero que queda sin ordenar. Lo levantamos y su casilla queda libre.',
		porque: 'El hueco es lo que deja sitio a los demás para correrse sin pisar a nadie.'
	},
	'insercion.corre': {
		t: '{vecino} es mayor que {valor}: se corre una casilla a la derecha y el hueco queda a su izquierda.',
		porque: 'En el tramo ordenado, {valor} tiene que ir delante de todos los que son mayores que él.',
		pregunta: MIRA_VECINO
	},
	'insercion.coloca': {
		t: '{vecino} no es mayor que {valor}, así que el hueco ya está donde toca y {valor} baja.',
		porque: 'No hace falta seguir mirando. El tramo está ordenado: los que hay antes de {vecino} tampoco son mayores que {valor}.',
		pregunta: MIRA_VECINO
	},
	'insercion.quieto': {
		t: '{valor} supera a {vecino}, que es el mayor del tramo ordenado. Vuelve a su casilla y nadie se mueve.', caso: 'Ya estaba bien',
		porque: 'Con una sola comparación basta. Por eso esta forma de ordenar es muy rápida cuando los datos llegan casi ordenados.',
		pregunta: MIRA_VECINO
	},
	'insercion.igual': {
		t: '{vecino} y {valor} valen lo mismo, y {vecino} iba antes. No hay que adelantarlo: {valor} baja justo detrás.', caso: 'Iguales',
		pregunta: MIRA_VECINO
	},
	'insercion.primero': { t: 'A la izquierda ya no queda nadie: {valor} es el menor hasta ahora y baja a la primera casilla.', caso: 'El menor hasta ahora' },
	'insercion.fin': {
		t: 'No queda nadie por insertar: todo está ordenado. Comparaciones: {comparaciones}, de {maximo} como mucho. Movimientos: {movimientos}.',
		porque: 'Lo peor es comparar cada valor con todos los del tramo: una vez el segundo, dos el tercero y así hasta el último. Con {n} valores suman {maximo}. Es lo que pasa, por ejemplo, si llegan justo al revés.'
	},

	'seleccion.empieza': { t: '¿Qué valor va en la posición {posicion}? El menor de los que quedan. Empezamos por {primero}, que de momento es el menor visto.' },
	'seleccion.menor': { t: '{actual} es menor que {menor}: ahora el menor visto es {actual}.' },
	'seleccion.sigue': {
		t: '{actual} no es menor que {menor}: el menor visto sigue siendo {menor}.',
		porque: 'Por pequeño que parezca {menor}, hay que llegar hasta la última casilla. Hasta entonces no se sabe si es el menor de los que quedan.'
	},
	'seleccion.cambia': {
		t: 'Ya los hemos mirado todos. {menor} cambia de sitio con {otro} y queda en la posición {posicion}, la suya definitiva.',
		porque: 'Ninguno de los que quedan es menor que {menor}, así que nadie tendrá que ponerse delante. Ha bastado con un intercambio.',
		pregunta: COLOCAR_MENOR
	},
	'seleccion.quieto': {
		t: 'Ya los hemos mirado todos: el menor es {menor} y ya estaba en la posición {posicion}. No hay que mover nada.', caso: 'Ya estaba bien',
		porque: 'Pero para saberlo ha habido que mirarlos todos igualmente. Que los datos lleguen ordenados no ahorra ni una comparación.',
		pregunta: COLOCAR_MENOR
	},
	'seleccion.ultimo': { t: 'Solo queda {valor}. Los demás ya están en su sitio, así que él también.' },
	'seleccion.fin': {
		t: 'Todo está ordenado. Comparaciones: {comparaciones}, las mismas que con cualquier otro orden de llegada. Intercambios: {intercambios}.',
		porque: 'La primera vuelta compara una vez menos que valores hay, y cada una de las siguientes, una vez menos que la anterior. Con {n} valores siempre suman {maximo}.'
	},

	'burbuja.empieza': {
		t: 'Damos una pasada: cada valor se compara con su vecino de la derecha. Si el de la izquierda es mayor, están al revés y se cambian.',
		porque: 'Un arreglo está ordenado si no hay ninguna pareja de vecinos al revés. Se trata de ir arreglando parejas hasta que no quede ninguna.'
	},
	'burbuja.cambia': {
		t: '{a} es mayor que {b}: están al revés, así que cambian de sitio.',
		porque: 'El mayor de la pareja sigue adelante y se comparará con el próximo vecino. Así los valores grandes van subiendo hacia el final, como burbujas.',
		pregunta: VECINOS
	},
	'burbuja.queda': { t: '{a} no es mayor que {b}: esta pareja está bien y no se toca.', pregunta: VECINOS },
	'burbuja.igual': { t: '{a} y {b} valen lo mismo: no se tocan, y así {a} sigue delante.', caso: 'Iguales', pregunta: VECINOS },
	'burbuja.vuelta': {
		t: 'Fin de la pasada: {valor}, el mayor de los que quedaban, ha llegado a su sitio. Como ha habido cambios, hace falta otra.',
		porque: '{valor} gana todas las comparaciones, así que llega seguro hasta el final. Los demás solo se han movido un poco, y puede quedar alguna pareja al revés.',
		pregunta: OTRA_PASADA
	},
	'burbuja.sinCambios': {
		t: 'Una pasada entera sin ningún cambio: no queda ninguna pareja de vecinos al revés. Está todo ordenado y paramos aquí.', caso: 'Sin cambios',
		porque: 'Si nadie es mayor que el que tiene detrás, los valores van siempre subiendo. Más pasadas no cambiarían nada.',
		pregunta: OTRA_PASADA
	},
	'burbuja.ultima': { t: 'Fin de la pasada: {valor} está en su sitio. Solo queda {primero}, que ya no puede ir a otro lado.' },
	'burbuja.fin': {
		t: 'Todo está ordenado. Comparaciones: {comparaciones}, de {maximo} como mucho. Intercambios: {intercambios}.',
		porque: 'La primera pasada compara una vez menos que valores hay, y cada una de las siguientes, una vez menos que la anterior. Si hicieran falta todas, con {n} valores serían {maximo}.'
	}
};
