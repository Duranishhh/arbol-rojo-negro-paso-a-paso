const QUE_HACER = { t: 'Toca el nodo {nodo}. ¿Qué hacemos con él?', opciones: ['Tomar su valor sin bajar más', 'Mirar sus dos mitades', 'Descartarlo entero'] };
const QUE_SUMAR = { t: 'Toca el nodo {nodo}. ¿Qué hacemos con él?', opciones: ['Sumarlo aquí sin bajar más', 'Bajar a sus dos mitades', 'No tocarlo'] };
const CUANTO_VALE = { t: 'Los hijos del nodo {nodo} valen {izq} y {der}. ¿Cuánto vale él?' };

const POR_CADA_UNA = 'El cambio le llega a cada posición del tramo, así que en la suma cuenta tantas veces como posiciones hay. Sumarlo una sola vez es el error más común.';

export default {
	// ---- Preguntar por un tramo
	'consultar.suma': { t: 'Queremos la suma {tramo}. Empezamos por el nodo de arriba, que cubre todo el arreglo. Debajo de cada nodo se lee qué posiciones cubre.' },
	'consultar.minimo': { t: 'Queremos el menor valor {tramo}. Empezamos por el nodo de arriba, que cubre todo el arreglo. Debajo de cada nodo se lee qué posiciones cubre.' },
	'mirar.parte': {
		t: 'El nodo {nodo} tiene una parte dentro de lo que pedimos y otra fuera. Su {valor} las mezcla, así que hay que mirar sus dos mitades.',
		caso: 'A medias',
		pregunta: QUE_HACER
	},
	'mirar.dentro': {
		t: 'El nodo {nodo} cae entero dentro de lo que pedimos. Tomamos su {valor} y no bajamos más.',
		caso: 'Dentro',
		porque: 'Su valor ya resume todas sus posiciones, sean dos o dos millones. Aquí está el ahorro: lo que hay debajo ni se mira.',
		pregunta: QUE_HACER
	},
	'mirar.fuera': {
		t: 'El nodo {nodo} cae entero fuera: no aporta nada, y por ahí no se sigue.',
		caso: 'Fuera',
		porque: 'Al programarlo hay que devolver algo que no estropee la cuenta: un 0 si se está sumando, infinito si se busca el menor. Con un 0, el mínimo saldría mal.',
		pregunta: QUE_HACER
	},
	'respuesta.suma': {
		t: 'La suma es {respuesta}. Hemos tomado {tomados} {tomados|nodo|nodos} para cubrir {posiciones} {posiciones|posición|posiciones}.',
		porque: 'Los nodos tomados encajan justo en lo que pedíamos, sin huecos y sin pisarse. En cada nivel se toman como mucho dos: uno por cada borde del tramo.'
	},
	'respuesta.minimo': {
		t: 'El menor es {respuesta}. Hemos tomado {tomados} {tomados|nodo|nodos} para cubrir {posiciones} {posiciones|posición|posiciones}.',
		porque: 'Esto no se puede hacer restando, como con las sumas prefijas: saber el mínimo de un trozo largo no dice nada de lo que queda al quitarle una parte.'
	},

	// ---- Cambiar un valor
	'cambiar.igual': { t: 'En la posición {posicion} ya había un {valor}: no hay nada que rehacer.' },
	'cambiar.hoja': {
		t: 'En la posición {posicion} ponemos {valor} en lugar de {viejo}. Por encima, {cuantos|falta|faltan} por rehacer {cuantos} {cuantos|nodo|nodos}: solo los que cubren esa posición.',
		porque: 'Hay uno por nivel. Los demás nodos no contienen esa posición, así que su resumen sigue valiendo.'
	},
	'cambiar.unico': { t: 'En la posición {posicion} ponemos {valor} en lugar de {viejo}. El árbol es ese único nodo, así que no hay nada más que rehacer.' },
	'rehacer.suma': { t: 'El nodo {nodo} se vuelve a calcular con sus dos hijos: {izq} + {der} = {valor}.' },
	'rehacer.minimo': {
		t: 'Los hijos del nodo {nodo} valen ahora {izq} y {der}. Él guarda el menor: {valor}.',
		porque: 'Basta con mirar a los dos hijos, porque cada uno ya sabe cuál es el menor de los suyos.',
		pregunta: CUANTO_VALE
	},
	'cambiar.fin': { t: 'Todo vuelve a estar al día. De los {nodos} nodos del árbol, solo hemos tocado {cambiados}.' },

	// ---- Construir
	'construir.unico': { t: 'Con un solo valor, {valor}, el árbol es un único nodo.' },
	'construir.parte': {
		t: 'El nodo de arriba cubre de la posición 0 a la {ultima}. Cada nodo reparte su tramo entre dos hijos, hasta llegar a los que cubren una sola posición: son las hojas, y guardan los valores.',
		porque: 'Si el tramo tiene un número impar de posiciones, una de las mitades se queda con una más. Por eso algunas hojas pueden quedar más arriba que otras.'
	},
	'juntar.suma': { t: 'Ahora se rellena de abajo arriba. El nodo {nodo} suma lo que tienen sus dos hijos: {izq} + {der} = {valor}.' },
	'juntar.minimo': { t: 'Ahora se rellena de abajo arriba. Los hijos del nodo {nodo} valen {izq} y {der}: él guarda el menor, {valor}.' },
	'construir.resto': { t: 'Lo mismo en el resto de ese nivel: cada nodo, con sus dos hijos.' },
	'construir.sube': { t: 'Subimos un nivel. Los hijos ya están calculados, así que basta con juntarlos otra vez de dos en dos.' },
	'construir.suma': {
		t: 'Arriba del todo, en la raíz, queda {valor}: la suma de todos los valores. Son {nodos} nodos para {valores} valores.',
		porque: 'Siempre hay casi el doble de nodos que de valores: los valores son las hojas, y por encima hay uno menos que hojas.'
	},
	'construir.minimo': {
		t: 'Arriba del todo, en la raíz, queda {valor}: el menor de todos. Son {nodos} nodos para {valores} valores.',
		porque: 'Siempre hay casi el doble de nodos que de valores: los valores son las hojas, y por encima hay uno menos que hojas.'
	},

	// ---- El primero que no pasa de un tope
	'buscar.no': { t: 'El menor de todos es {minimo}, y ya pasa de {tope}. No hay ninguno, y lo sabemos sin bajar.' },
	'buscar.hay': { t: 'Buscamos el primer valor que no pase de {tope}. El menor de todos es {minimo}, así que alguno hay: bajamos a por él.' },
	'buscar.izq': {
		t: 'En la mitad izquierda, {izq}, el menor es {minimo}: no pasa de {tope}. Seguimos por ahí, porque sus posiciones van antes.',
		pregunta: { t: 'Buscamos el primero que no pase de {tope}. ¿Por qué mitad seguimos?', opciones: ['Por la izquierda, {izq}', 'Por la derecha, {der}'] }
	},
	'buscar.der': {
		t: 'En la mitad izquierda, {izq}, el menor es {minimo}: ya pasa de {tope}, así que ahí no hay ninguno. Tiene que estar en la derecha, {der}.',
		pregunta: { t: 'Buscamos el primero que no pase de {tope}. ¿Por qué mitad seguimos?', opciones: ['Por la izquierda, {izq}', 'Por la derecha, {der}'] }
	},
	'buscar.hoja': {
		t: 'Es la posición {posicion}, que vale {valor}: la primera que no pasa de {tope}.',
		porque: 'En cada nivel se descarta una de las dos mitades. Por eso basta con bajar una vez, sin mirar los valores uno a uno.'
	},

	// ---- Sumar a un tramo
	'tramo.cero': { t: 'Sumar 0 no cambia nada: no hay nada que apuntar.' },
	'tramo.pide': { t: 'Queremos aplicar {cambio} {tramo}. No iremos hoja por hoja: en cuanto un nodo caiga entero dentro, nos paramos en él.' },
	'tramo.fuera': { t: 'El nodo {nodo} cae entero fuera del tramo: no se toca nada por ahí.', caso: 'Fuera', pregunta: QUE_SUMAR },
	'tramo.parte': { t: 'El nodo {nodo} tiene una parte dentro del tramo y otra fuera. Hay que bajar a sus dos mitades.', caso: 'A medias', pregunta: QUE_SUMAR },
	'tramo.dentro': {
		t: 'El nodo {nodo} cae entero dentro. Su suma cambia en {total}: {cambio} por cada una de sus {largo} posiciones. Sus hijos aún no se enteran: lo que les debe queda apuntado en la etiqueta, {etiqueta}.',
		caso: 'Dentro',
		porque: POR_CADA_UNA,
		pregunta: QUE_SUMAR
	},
	'tramo.acumula': {
		t: 'El nodo {nodo} cae entero dentro: su suma cambia en {total}. Ya debía {antes} a sus hijos, así que la etiqueta pasa a ser {etiqueta}.',
		caso: 'Dentro, con etiqueta',
		porque: 'Dos sumas pendientes se juntan en una sola. No hace falta entregar la primera para apuntar la segunda.',
		pregunta: QUE_SUMAR
	},
	'tramo.anula': {
		t: 'El nodo {nodo} cae entero dentro: su suma cambia en {total}. Debía {antes} a sus hijos y ahora {cambio}: se anulan y no les debe nada.',
		caso: 'Dentro, con etiqueta',
		pregunta: QUE_SUMAR
	},
	'tramo.hoja': { t: 'El nodo {nodo} es una hoja y cae dentro: pasa a valer {ahora}. No tiene hijos, así que no hay nada que apuntar.', caso: 'Dentro', pregunta: QUE_SUMAR },
	'entregar': {
		t: 'Antes de bajar, el nodo {nodo} entrega su etiqueta: {cambio} por posición para los nodos {izq} y {der}. Cada uno lo suma y, si tiene hijos, lo añade a lo que les debe.',
		caso: 'Entregar la etiqueta',
		porque: 'Si bajáramos sin entregarla, leeríamos a los hijos atrasados. Se hace justo ahora porque es la primera vez que hacen falta.',
		pregunta: { t: 'El nodo {nodo} tiene una etiqueta, {cambio}, y hay que bajar por él. ¿Qué pasa con ella?', opciones: ['Se queda donde está', 'Pasa a sus dos hijos', 'Se borra, porque ya no sirve'] }
	},
	'tramo.fin': {
		t: 'Ya está aplicado a todo el tramo. Para cambiar {posiciones} {posiciones|posición|posiciones} ha hecho falta sumar en {tocados} {tocados|nodo|nodos}.',
		porque: 'Lo que quede sin repartir espera en las etiquetas hasta que haga falta bajar por ahí. Si nunca hace falta, ese trabajo se ahorra. De ahí el nombre de perezoso.'
	}
};
