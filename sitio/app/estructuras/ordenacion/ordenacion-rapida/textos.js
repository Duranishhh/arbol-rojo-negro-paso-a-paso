const MIRA = { t: 'Toca mirar {dato}, y el pivote es {pivote}. ¿Qué pasa con {dato}?', opciones: ['Se va a la izquierda, con los menores', 'Se queda donde está'] };
const DONDE_IZQUIERDO = { t: 'El puntero izquierdo avanza hacia la derecha, y el pivote es {pivote}. ¿Dónde se para?' };
const DONDE_DERECHO = { t: 'El puntero derecho avanza hacia la izquierda, y el pivote es {pivote}. ¿Dónde se para?' };
const PARADOS = { t: 'El puntero izquierdo se ha parado en {a} y el derecho en {b}. ¿Qué toca?', opciones: ['Cambiarlos de sitio y seguir', 'Dejar de mirar y cortar aquí'] };
const JUNTOS = { t: 'Los dos punteros se han parado en {a}. ¿Qué toca?', opciones: PARADOS.opciones };
const DESIGUAL = 'Es el peor reparto posible: los hemos mirado todos y casi no hemos avanzado. Si pasa una y otra vez, el trabajo se dispara.';
const POR_QUE_AL_FINAL = 'Si se quedara en medio, los demás tropezarían con él al irse separando. Al final del tramo espera sin molestar.';

export default {
	// ---- Los datos ----------------------------------------------------------------

	'cargar': { t: 'Estos son los valores: {valores}. Cuanto más vale uno, más alta es su barra.' },
	'generar.azar': { t: 'Valores al azar: {valores}. Cuanto más vale uno, más alta es su barra.' },
	'generar.casi': { t: 'Casi ordenados: {valores}. Cada uno está en su sitio o justo al lado.' },
	'generar.reves': { t: 'Justo al revés, de mayor a menor: {valores}.' },
	'generar.ordenados': { t: 'Ordenados desde el principio: {valores}. Parece fácil, pero depende de qué pivote se elija.' },
	'generar.repetidos': { t: 'Solo hay tres valores distintos, repetidos: {valores}.' },
	'repetidos.letras': {
		t: 'Los repetidos llevan una letra según van llegando, para no confundirlos: {primero} está antes que {segundo}.',
		porque: 'Valen lo mismo, así que las dos formas de ponerlos están bien ordenadas. Pero a veces importa quién iba antes: si unas fichas ya estaban por fecha y las ordenas por precio, querrás que las del mismo precio sigan por fecha.'
	},
	'trivial': { t: 'Solo está {valor}. Un valor suelto ya está ordenado, así que no hay nada que hacer.' },
	'terminado': { t: 'Ya está todo ordenado. Prueba con otros datos o con otro pivote.' },

	// ---- La idea y el pivote ----------------------------------------------------------

	'idea.lomuto': {
		t: 'La idea: elegir un valor, el pivote, y poner a su izquierda todos los menores. Así él ya queda en su sitio. En la pila de pendientes espera el arreglo entero.',
		porque: 'Repartir no ordena los demás valores, solo los separa. Pero a partir de ahí cada lado se ordena por su cuenta, sin volver a mirar el otro.'
	},
	'idea.hoare': {
		t: 'La idea: elegir un valor, el pivote, y dejar los pequeños a la izquierda y los grandes a la derecha. En la pila de pendientes espera el arreglo entero.',
		porque: 'Repartir no ordena nada, solo separa. Pero a partir de ahí cada lado se ordena por su cuenta, sin volver a mirar el otro.'
	},
	'tramo.ultimo': { t: 'Sale de la pila el tramo que va de la posición {desde} a la {hasta}. De pivote elegimos el último, {pivote}.' },
	'tramo.primero': { t: 'Sale de la pila el tramo que va de la posición {desde} a la {hasta}. De pivote elegimos el primero, {pivote}.' },
	'tramo.mediana': {
		t: 'Sale de la pila el tramo que va de la posición {desde} a la {hasta}. Para elegir pivote miramos tres: el primero, el de en medio y el último.',
		porque: 'El mejor pivote dejaría la mitad a cada lado, pero para encontrarlo habría que ordenar primero. Mirar tres es barato y evita los peores.'
	},
	'pivote.mediana': {
		t: 'Si ordenáramos {a}, {b} y {c}, en medio quedaría {pivote}. Ese es el pivote.',
		pregunta: { t: 'Nos quedamos con el que quedaría en medio al ordenar los tres. ¿Cuál es?', opciones: ['{a}', '{b}', '{c}'] }
	},
	'pivote.ultimo': { t: '{pivote} cambia de sitio con {otro}. Así el pivote espera al final mientras repartimos los demás.', porque: POR_QUE_AL_FINAL },
	'pivote.primero': {
		t: '{pivote} cambia de sitio con {otro}. Este reparto necesita que el pivote empiece el primero.',
		porque: 'Si se quedara el último y fuera el mayor de todos, los demás irían a un lado y él con ellos. Saldría el mismo tramo otra vez, y no acabaríamos nunca.'
	},
	'pareja.queda': {
		t: 'Sale de la pila el tramo de la posición {desde} a la {hasta}. Son solo dos, así que basta compararlos: {a} no es mayor que {b}, y ya están en su sitio.', caso: 'Solo dos',
		porque: 'También se podrían repartir con un pivote y saldría lo mismo. Pero con dos valores es dar un rodeo.'
	},
	'pareja.cambia': {
		t: 'Sale de la pila el tramo de la posición {desde} a la {hasta}. Son solo dos, así que basta compararlos: {a} es mayor que {b}, y se cambian.', caso: 'Solo dos',
		porque: 'También se podrían repartir con un pivote y saldría lo mismo. Pero con dos valores es dar un rodeo.'
	},

	// ---- Reparto de Lomuto --------------------------------------------------------------

	'lomuto.menor': { t: '{dato} es menor que {pivote} y ya está en el lado izquierdo. No hace falta moverlo.' },
	'lomuto.menores': { t: '{valores} son menores que {pivote} y ya están en el lado izquierdo. No hace falta moverlos.' },
	'lomuto.grande': {
		t: '{dato} no es menor que {pivote}: se queda donde está.',
		porque: 'De momento forma parte del segundo grupo. Si más adelante aparece un menor, puede que tenga que cederle el sitio.',
		pregunta: MIRA
	},
	'lomuto.grandes': { t: '{valores} no son menores que {pivote}: se quedan donde están.', pregunta: MIRA },
	'lomuto.cambia': {
		t: '{dato} es menor que {pivote}: cambia de sitio con {otro}, el primero de los que no son menores.',
		porque: 'Así los menores siguen todos juntos a la izquierda, y {otro} sigue en el segundo grupo: solo pasa del principio al final.',
		pregunta: MIRA
	},
	'lomuto.pivote': {
		t: 'Ya los hemos mirado todos. {pivote} cambia con {otro}, el primero de los que no son menores, y queda en la posición {posicion}: su sitio definitivo.',
		porque: 'A su izquierda solo hay menores, y a su derecha, ninguno. Ordenemos como ordenemos cada lado, él no tendrá que volver a moverse.',
		pregunta: { t: 'Ya los hemos mirado todos. ¿Con quién cambia de sitio {pivote} para quedar entre los dos grupos?', opciones: ['Con {menor}, el último de los menores', 'Con {otro}, el primero de los demás'] }
	},
	'lomuto.pivotePrimero': {
		t: 'Ya los hemos mirado todos, y ninguno es menor que {pivote}. Cambia con {otro} y queda en la posición {posicion}, su sitio definitivo.', caso: 'Ninguno menor'
	},

	// ---- Reparto de Hoare ----------------------------------------------------------------

	'hoare.sale': {
		t: 'El puntero izquierdo busca a alguien que no sea menor que {pivote}. Se para nada más empezar, en el propio pivote.',
		porque: 'El derecho buscará lo contrario: alguien que no sea mayor. Cuando los dos se paren, sus valores se cambian de sitio, salvo que ya se hayan encontrado o cruzado.'
	},
	'hoare.izqPara': { t: 'El izquierdo avanza a {parado}. No es menor que {pivote}, así que se para ahí.', pregunta: DONDE_IZQUIERDO },
	'hoare.izqPasaUno': { t: 'El izquierdo deja atrás {pasados}, que es menor que {pivote}, y se para en {parado}, que no lo es.', pregunta: DONDE_IZQUIERDO },
	'hoare.izqPasa': { t: 'El izquierdo deja atrás {pasados}, menores que {pivote}, y se para en {parado}, que no lo es.', pregunta: DONDE_IZQUIERDO },
	'hoare.derPara': { t: 'El derecho avanza a {parado}. No es mayor que {pivote}, así que se para ahí.', pregunta: DONDE_DERECHO },
	'hoare.derPasaUno': { t: 'El derecho deja atrás {pasados}, que es mayor que {pivote}, y se para en {parado}, que no lo es.', pregunta: DONDE_DERECHO },
	'hoare.derPasa': { t: 'El derecho deja atrás {pasados}, mayores que {pivote}, y se para en {parado}, que no lo es.', pregunta: DONDE_DERECHO },
	'hoare.cambia': {
		t: '{a} no es menor que {pivote} y está a la izquierda; {b} no es mayor y está a la derecha. Se cambian, y los dos quedan en su lado.',
		porque: 'Un solo cambio coloca a dos valores a la vez. Con muchos valores, este reparto hace bastantes menos cambios que el que va mirando de uno en uno.',
		pregunta: PARADOS
	},
	'hoare.cambiaPivote': {
		t: '{b} pasa a la izquierda, que es su lado, y el pivote, {a}, se va a la derecha. A él le sirve cualquiera de los dos lados.',
		porque: 'Aquí el pivote solo sirve para comparar. No tiene por qué quedar en su sitio definitivo: se ordenará con los de su lado.',
		pregunta: PARADOS
	},
	'hoare.iguales': {
		t: '{a} y {b} valen lo mismo que el pivote. Se cambian igualmente.', caso: 'Iguales al pivote',
		porque: 'Parece un trabajo inútil, pero así los dos punteros avanzan a la vez y se encuentran en medio. Si no se pararan en los iguales, con muchos repetidos el corte saldría en una punta.',
		pregunta: PARADOS
	},
	'hoare.cruzan': {
		t: 'Los punteros se han cruzado: no queda nadie en el lado equivocado. Se corta entre la posición {corte} y la {siguiente}.',
		porque: 'Todo lo que ha dejado atrás el izquierdo vale {pivote} o menos, y todo lo que ha dejado atrás el derecho, {pivote} o más.',
		pregunta: PARADOS
	},
	'hoare.juntan': {
		t: 'Los dos punteros se han parado en {a}: ya no queda nadie más por mirar. Se corta entre la posición {corte} y la {siguiente}.',
		pregunta: JUNTOS
	},

	// ---- Lo que queda -------------------------------------------------------------------

	'quedan.dos': {
		t: 'Quedan dos tramos más pequeños, uno a cada lado. Los apuntamos en la pila, con el de la izquierda en la cima: será el siguiente.',
		porque: 'Se podrían ordenar en cualquier orden, porque ya no dependen uno del otro. La pila solo sirve para no olvidar ninguno. Con recursión haría lo mismo la pila de llamadas.'
	},
	'quedan.tramoYSuelto': { t: 'A un lado solo queda {suelto}, que ya está en su sitio. El otro lado, con {cuantos} valores, se apunta en la pila.' },
	'quedan.casiTodos': {
		t: 'A un lado solo queda {suelto}, que ya está en su sitio. El otro se lleva casi todo: {cuantos} valores, que van juntos a la pila.', caso: 'Reparto desigual',
		porque: 'Cuanto más desigual sale un reparto, menos se avanza: los hemos mirado todos y casi todos siguen juntos. Si pasa una y otra vez, el trabajo se dispara.'
	},
	'quedan.nadie': {
		t: 'A un lado del pivote no queda nadie. Todos los demás, {cuantos} valores, van juntos a la pila.', caso: 'Reparto desigual',
		porque: DESIGUAL
	},
	'quedan.todosMenores': {
		t: 'Todos eran menores que {pivote}: ya está en su sitio, y a su derecha no queda nadie. Los demás, {cuantos} valores, van juntos a la pila.', caso: 'Reparto desigual',
		porque: DESIGUAL
	},
	'quedan.sueltos': {
		t: 'A cada lado queda un solo valor, {a} y {b}. Ya están en su sitio, así que no hay nada que apuntar.',
		porque: 'Todo lo que tienen a la izquierda es menor o igual, y todo lo que tienen a la derecha, mayor o igual.'
	},

	// ---- El final -------------------------------------------------------------------------

	'fin.lomuto': {
		t: 'La pila está vacía y todo está ordenado. Comparaciones: {comparaciones}. Intercambios: {intercambios}.',
		porque: 'Lo peor sería que cada reparto dejara a todos en el mismo lado: habría que comparar cada valor con todos los demás. Cuanto más parejos salen los lados, menos comparaciones hacen falta.'
	},
	'fin.hoare': {
		t: 'La pila está vacía y todo está ordenado. Comparaciones: {comparaciones}. Intercambios: {intercambios}.',
		porque: 'Lo peor sería que cada reparto dejara a casi todos en el mismo lado. Cuanto más parejos salen los lados, menos comparaciones hacen falta.'
	},
	'repetidos.cambian': {
		t: 'Fíjate en los repetidos: {delante} ha acabado delante de {detras}, que había llegado antes.',
		porque: 'Al repartir, un cambio puede mandar un valor lejos sin mirar si salta por encima de un igual. Por eso se dice que esta ordenación no es estable.'
	},
	'repetidos.suerte': {
		t: 'Los repetidos han quedado como llegaron: {repetidos}. Esta vez ha sido suerte.',
		porque: 'Al repartir, un cambio puede mandar un valor lejos sin mirar si salta por encima de un igual. Por eso se dice que esta ordenación no es estable.'
	}
};
