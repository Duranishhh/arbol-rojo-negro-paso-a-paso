export default {
	// ---- Comunes a las dos pilas ----
	'consultar': {
		t: '{valor} está en la cima. Lo miramos sin sacarlo: la pila queda igual.',
		porque: 'La cima es lo único que se ve de una pila. Para llegar a los de debajo hay que sacar antes los de encima.'
	},
	'desapilar.sale': {
		t: 'Sale {valor}, el de la cima. De los que hay dentro, fue el último en entrar.',
		porque: 'En una pila, el último en entrar es el primero en salir. A los de debajo no se llega sin quitar antes los de encima.',
		pregunta: { t: 'Hay que sacar un valor de la pila. ¿Cuál sale?' }
	},
	'desapilar.unico': { t: 'Sale {valor}, el de la cima. Es el único que queda.' },
	'vaciar.nada': { t: 'La pila ya estaba vacía: no hay nada que quitar.' },

	// ---- Estática ----
	'estatica.apilar.llega': { t: 'Llega {valor}. En una pila se entra siempre por arriba, así que primero miramos si encima de la cima queda sitio.' },
	'estatica.apilar.primera': {
		t: 'La pila estaba vacía y la cima marcaba −1, fuera del arreglo. Ahora sube a la posición 0, la base. Todavía falta guardar {valor}.', caso: 'Pila vacía',
		porque: 'La cima guarda la posición del valor de más arriba. Sin ningún valor dentro no hay posición que guardar, y −1 es la manera de decirlo.'
	},
	'estatica.apilar.sube': {
		t: 'Queda sitio, así que la cima sube a la posición {posicion}. Todavía falta guardar {valor}.',
		porque: 'Primero se sube y después se guarda. Al revés, {valor} se escribiría encima de {deArriba}, que se perdería.',
		pregunta: { t: 'Queda sitio para {valor}, y la cima señala la casilla de {deArriba}. ¿Qué se hace primero?', opciones: ['Guardar {valor} donde señala la cima', 'Subir la cima una casilla'] }
	},
	'estatica.apilar.entra': { t: '{valor} se guarda en la posición {posicion}. Ahora es el de la cima.' },
	'estatica.apilar.pisa': {
		t: '{valor} se guarda en la posición {posicion}. Ahí seguía escrito {resto}, que ya no contaba, y ahora sí desaparece.', caso: 'Casilla ya escrita',
		porque: 'Por eso no hacía falta borrar nada al desapilar: cuando se necesita la casilla, se escribe encima.'
	},
	'estatica.apilar.llena': {
		t: 'La cima ya está en la última casilla, la {ultima}. No queda sitio y {valor} se queda fuera.', caso: 'Desbordamiento',
		porque: 'Querer meter algo en una pila llena se llama desbordamiento. Hay que mirarlo siempre antes de subir la cima. Si no, se escribiría fuera del arreglo, donde puede haber datos de otros.',
		pregunta: { t: 'La cima está en la última casilla del arreglo. ¿Qué pasa con {valor}?', opciones: ['Ocupa el sitio de {deArriba}', 'Se queda fuera', 'Entra, y se pierde {base}'] }
	},
	'estatica.desapilar.baja': {
		t: 'La cima baja a la posición {posicion}, donde está {nuevo}. Arriba sigue escrito {valor}, pero ya no forma parte de la pila.',
		porque: 'Borrarlo sería trabajo de más. De la pila solo cuenta lo que va de la base a la cima; lo que queda por encima son restos.'
	},
	'estatica.desapilar.queda': { t: 'La cima baja a −1, fuera del arreglo: la pila queda vacía. {valor} sigue escrito, pero ya no cuenta.', caso: 'Queda vacía' },
	'estatica.desapilar.vacia': {
		t: 'La cima marca −1: la pila está vacía y no hay nada que sacar.', caso: 'Subdesbordamiento',
		porque: 'Querer sacar algo de una pila vacía se llama subdesbordamiento. Hay que mirarlo siempre antes. Si no, se leería una casilla que no existe.'
	},
	'estatica.desapilar.vaciaConRestos': {
		t: 'La cima marca −1: la pila está vacía y no hay nada que sacar. Que {resto} siga escrito no significa que esté dentro.', caso: 'Subdesbordamiento',
		porque: 'Lo que manda es la cima, no lo que haya escrito. Querer sacar algo de una pila vacía se llama subdesbordamiento, y hay que mirarlo siempre antes.',
		pregunta: { t: 'Se pide sacar otro valor. La cima marca −1 y en la base sigue escrito {resto}. ¿Qué sale?', opciones: ['Otra vez {resto}', 'Nada'] }
	},
	'estatica.consultar.vacia': { t: 'La cima marca −1: la pila está vacía y no hay nada que mirar.' },
	'estatica.vaciar': {
		t: 'La cima baja a −1 y la pila queda vacía de golpe. Lo que había escrito sigue ahí, pero ya no cuenta.',
		porque: 'Solo cambia un número, el que guarda la cima. Cuesta lo mismo con tres valores que con un millón.'
	},

	// ---- Dinámica ----
	'dinamica.apilar.tope': { t: 'El dibujo solo admite {maximo} nodos, así que {valor} no entra. En memoria cabrían más: esta pila no tiene un tamaño fijado de antemano.' },
	'dinamica.apilar.nuevo': { t: 'Se crea un nodo para {valor}. Todavía está fuera de la pila: nadie lo señala y su enlace es nulo.' },
	'dinamica.apilar.primero': {
		t: 'La cima era nula y pasa a señalar a {valor}. Debajo no hay nadie, así que su enlace se queda en nulo.', caso: 'Pila vacía',
		porque: 'En el fondo no es un caso aparte. El enlace del nodo nuevo siempre copia lo que guarda la cima; con la pila vacía, copia un nulo.'
	},
	'dinamica.apilar.enlaza': {
		t: 'El enlace de {valor} pasa a señalar a {deArriba}, el que está ahora en la cima. Será el de debajo.',
		porque: 'Primero el enlace y después la cima. Si la cima se moviera antes, nadie señalaría ya a {deArriba}: se perdería, y con él todos los de debajo.',
		pregunta: { t: '{valor} tiene que quedar encima de {deArriba}. ¿Qué conviene cambiar primero?', opciones: ['El enlace de {valor}', 'El puntero cima'] }
	},
	'dinamica.apilar.sube': {
		t: 'La cima pasa a señalar a {valor}, que ya está dentro.',
		porque: 'A los demás nodos no los ha tocado nadie. Apilar cuesta lo mismo con tres nodos que con un millón.'
	},
	'dinamica.desapilar.baja': {
		t: 'La cima sigue el enlace de {valor} y pasa a señalar a {nuevo}, que estaba debajo.',
		porque: 'El enlace de {valor} es lo único que dice quién va debajo. Si el nodo se borrara antes, ya no habría forma de llegar a {nuevo}.',
		pregunta: { t: 'Ya tenemos el valor. Falta borrar el nodo de {valor} y bajar la cima. ¿Qué va primero?', opciones: ['Borrar el nodo de {valor}', 'Bajar la cima a {nuevo}'] }
	},
	'dinamica.desapilar.queda': { t: 'Debajo de {valor} no hay nadie: su enlace es nulo. La cima pasa a ser nula y la pila queda vacía.', caso: 'Queda vacía' },
	'dinamica.desapilar.libera': {
		t: 'El nodo de {valor} ya no hace falta y se libera su memoria.',
		porque: 'Un nodo que nadie señala ya no se puede usar, pero seguiría ocupando sitio. En algunos lenguajes hay que liberarlo a mano; en otros se hace solo.'
	},
	'dinamica.desapilar.vacia': {
		t: 'La cima es nula, no señala a nadie: la pila está vacía y no hay nada que sacar.', caso: 'Subdesbordamiento',
		porque: 'Querer sacar algo de una pila vacía se llama subdesbordamiento. Hay que mirarlo siempre antes. Si no, se intentaría leer un nodo que no existe.'
	},
	'dinamica.consultar.vacia': { t: 'La cima es nula, no señala a nadie: la pila está vacía y no hay nada que mirar.' },
	'dinamica.vaciar.primero': { t: 'Hay que liberar los nodos uno a uno, empezando por arriba. La cima baja a {nuevo} y el nodo de {valor} ya se puede liberar.' },
	'dinamica.vaciar.unico': { t: 'Solo hay un nodo, el de {valor}. La cima pasa a ser nula y la pila queda vacía.' },
	'dinamica.vaciar.fin': {
		t: 'Se repite lo mismo hasta que la cima es nula: ya no queda ningún nodo. Liberados en total: {cuantos}.',
		porque: 'La pila sobre un arreglo se vacía cambiando un solo número. Aquí hay que pasar por todos los nodos, salvo en los lenguajes que recuperan la memoria solos.'
	}
};
