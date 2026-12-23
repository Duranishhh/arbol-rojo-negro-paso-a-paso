export default {
	// ---- Comunes ----
	'vacia': { t: 'La bicola está vacía: no hay nadie en ninguno de los dos extremos.' },
	'mirar': {
		t: 'En el frente está {primero} y en el final, {ultimo}. Mirarlos no los saca.',
		porque: 'Una bicola solo enseña sus dos extremos. Si hay alguien más en medio, no se ve hasta que salgan los que tiene a un lado.'
	},
	'mirar.unico': { t: '{valor} está solo: es a la vez el primero y el último.' },
	'sale.frente': { t: 'Se quita por el frente. Sale {valor}, el primero.' },
	'sale.final': {
		t: 'Se quita por el final. Sale {valor}, el último.',
		porque: 'Una cola normal no deja hacer esto: de ella solo se sale por el frente. Una bicola deja entrar y salir por los dos lados.'
	},

	// ---- Arreglo: insertar ----
	'arreglo.llega': { t: 'Llega {valor} para entrar por el {extremo}. Antes de nada se mira el contador. Casillas ocupadas: {contador} de {capacidad}.' },
	'arreglo.llena': {
		t: 'El contador ya marca {capacidad}: no queda ninguna casilla libre y {valor} se queda fuera.', caso: 'Llena',
		porque: 'Da igual por qué lado llegue: los dos extremos comparten las mismas casillas. Cuando se acaban para uno, se acaban para el otro.'
	},
	'arreglo.entrar.vacia': {
		t: 'La bicola está vacía. El {extremo} {verbo} a la posición {posicion}, la misma en la que espera el {otro}.', caso: 'Bicola vacía',
		porque: 'Cuando no hay nadie, el final está en la casilla anterior al frente. Al moverse uno de los dos, coinciden: el que entra será el primero y el último.'
	},
	'arreglo.entrar.final': { t: 'Para entrar por el final hace falta la casilla que va detrás del último. El final avanza a la posición {posicion}.' },
	'arreglo.entrar.final.vuelta': {
		t: 'El final estaba en la última casilla y detrás no hay más. Da la vuelta y pasa a la posición 0.', caso: 'Da la vuelta',
		porque: 'El arreglo se usa como si fuera un anillo: después de la última casilla viene la primera. Así se aprovechan las que quedan libres al principio.',
		pregunta: {
			t: 'El final está en la última casilla, la {antes}. ¿Dónde se guarda {valor}, que entra por el final?',
			opciones: ['En ningún sitio: detrás ya no hay casillas', 'En la posición 0', 'En la posición {antes}, y los demás se corren una casilla']
		}
	},
	'arreglo.entrar.frente': {
		t: 'Para entrar por el frente hace falta la casilla que va delante del primero. El frente retrocede a la posición {posicion}.',
		porque: 'En una cola el frente solo avanza. Aquí también puede ir hacia atrás, y así nadie tiene que correrse para dejar sitio.',
		pregunta: {
			t: 'El frente está en la posición {antes}. ¿Dónde se guarda {valor}, que entra por el frente?',
			opciones: ['En la posición {trasElFinal}', 'En la posición {antes}, y los demás se corren una casilla', 'En la posición {posicion}']
		}
	},
	'arreglo.entrar.frente.vuelta': {
		t: 'El frente estaba en la posición 0 y delante no hay más casillas. Da la vuelta hacia atrás y pasa a la última, la {posicion}.', caso: 'Da la vuelta',
		porque: 'La cuenta es 0 menos 1, que da −1, y esa posición no existe. Por eso se suma la capacidad: −1 más {capacidad} da {posicion}, la última casilla.',
		pregunta: {
			t: 'El frente está en la posición 0. ¿Dónde se guarda {valor}, que entra por el frente?',
			opciones: ['En la posición 0, y los demás se corren una casilla', 'En la posición {posicion}', 'En ningún sitio: delante no hay casillas']
		}
	},
	'arreglo.guarda.frente': { t: '{valor} se guarda en la posición {posicion}: ahora es el primero. Los demás no se han movido.' },
	'arreglo.guarda.final': { t: '{valor} se guarda en la posición {posicion}: ahora es el último.' },
	'arreglo.guarda.unico': { t: '{valor} se guarda en la posición {posicion}. Está solo, así que es el primero y también el último.' },
	'arreglo.cuenta.sube': { t: 'El contador sube a {contador}. Casillas ocupadas: {contador} de {capacidad}.' },
	'arreglo.cuenta.llena': {
		t: 'El contador sube a {contador}: la bicola está llena.',
		porque: 'El final ha quedado justo en la casilla anterior al frente. Con la bicola vacía los punteros quedan igual, y por eso hace falta el contador.'
	},

	// ---- Arreglo: quitar ----
	'arreglo.salir.frente': { t: 'El frente avanza a la posición {posicion}: ahora el primero es {nuevo}. La casilla {antes} queda libre.' },
	'arreglo.salir.final': {
		t: 'El final retrocede a la posición {posicion}: ahora el último es {nuevo}. La casilla {antes} queda libre.',
		porque: 'Para entrar, un puntero se aleja de los demás; para salir, se acerca. El final avanza al entrar y retrocede al salir. El frente, al revés.'
	},
	'arreglo.salir.frente.vuelta': {
		t: 'El frente estaba en la última casilla, la {antes}. La siguiente es la 0: da la vuelta.', caso: 'Da la vuelta',
		pregunta: { t: 'El frente está en la posición {antes}, la última, y tiene que avanzar. ¿Adónde pasa?', opciones: ['A la posición {capacidad}', 'A la posición 0', 'A ningún sitio: se acabó el arreglo'] }
	},
	'arreglo.salir.final.vuelta': {
		t: 'El final estaba en la posición 0 y tiene que retroceder. Da la vuelta hacia atrás y pasa a la última casilla, la {posicion}.', caso: 'Da la vuelta',
		porque: 'Es la misma cuenta que hace el frente cuando entra alguien: 0 menos 1, más {capacidad}, da {posicion}.',
		pregunta: { t: 'El final está en la posición 0 y tiene que retroceder. ¿Adónde pasa?', opciones: ['A la posición 1', 'Se queda en la 0', 'A la posición {posicion}'] }
	},
	'arreglo.salir.sinNadie': { t: 'El {extremo} se mueve igual, a la posición {posicion}, aunque ahí ya no hay nadie.' },
	'arreglo.cuenta.baja': { t: 'El contador baja a {contador}. Casillas ocupadas: {contador} de {capacidad}.' },
	'arreglo.cuenta.vacia': {
		t: 'El contador baja a 0: la bicola está vacía.', caso: 'Sale el último',
		porque: 'El final ha quedado en la casilla anterior al frente, igual que cuando está llena. El contador es lo único que distingue un caso del otro.'
	},
	'arreglo.vaciar': { t: 'El contador vuelve a 0 y los punteros, a sus sitios de partida. Todas las casillas quedan libres.' },

	// ---- Lista: insertar ----
	'lista.tope': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más: esta bicola no tiene un tamaño fijado de antemano.' },
	'lista.nuevo': {
		t: 'Se reserva un nodo para {valor}. Sus dos enlaces, al anterior y al siguiente, empiezan siendo nulos.',
		porque: 'Se empieza siempre por el nodo nuevo. Todavía no lo señala nadie, así que tocarlo no puede estropear la bicola.'
	},
	'lista.entrar.unico': { t: 'La bicola estaba vacía y no hay a quién engancharlo. El {extremo} pasa a señalar a {valor}.', caso: 'Bicola vacía' },
	'lista.entrar.unico.otro': { t: 'El {otro} también pasa a señalar a {valor}: está solo, así que es a la vez el primero y el último.', caso: 'Bicola vacía' },
	'lista.entrar.frente.suyo': { t: 'Entra por el frente, así que el siguiente de {valor} es {vecino}, que hasta ahora era el primero.' },
	'lista.entrar.frente.vecino': { t: '{vecino} ya no es el primero: su anterior, que era nulo, pasa a ser {valor}.' },
	'lista.entrar.frente.puntero': { t: 'El frente pasa a señalar a {valor}, que ya es el primero.' },
	'lista.entrar.final.suyo': { t: 'Entra por el final, así que el anterior de {valor} es {vecino}, que hasta ahora era el último.' },
	'lista.entrar.final.vecino': { t: '{vecino} ya no es el último: su siguiente, que era nulo, pasa a ser {valor}.' },
	'lista.entrar.final.puntero': {
		t: 'El final pasa a señalar a {valor}, que ya es el último.',
		porque: 'El puntero final se cambia al terminar. Hasta ese momento hace falta: es la forma de llegar al que era el último sin recorrer la lista.'
	},

	// ---- Lista: quitar ----
	'lista.salir.frente.puntero': { t: 'El frente pasa a {vecino}, el siguiente de {valor}.' },
	'lista.salir.frente.suelta': { t: 'Delante de {vecino} ya no hay nadie: su enlace anterior pasa a ser nulo.' },
	'lista.salir.final.puntero': {
		t: 'El final pasa a {vecino}. Se llega a él por el enlace anterior de {valor}, sin recorrer nada.',
		porque: 'Este es el motivo de usar una lista doble. En una simple, el último no sabe quién va antes, y habría que buscarlo desde el frente, nodo a nodo.',
		pregunta: { t: 'Se va {valor}, el último. ¿Cuál es el camino más corto hasta el que va antes?', opciones: ['Desde el frente, de nodo en nodo', 'Por su enlace anterior'] }
	},
	'lista.salir.final.suelta': { t: 'Detrás de {vecino} ya no hay nadie: su enlace siguiente pasa a ser nulo.' },
	'lista.salir.unico': { t: '{valor} era el único y no queda nadie que ocupe su puesto. El {extremo} pasa a ser nulo.', caso: 'Queda vacía' },
	'lista.salir.unico.otro': {
		t: 'El {otro} seguía señalando a {valor}, que se va. También pasa a ser nulo.', caso: 'Queda vacía',
		porque: 'Si se olvida, el {otro} se queda señalando a un nodo que ya no existe, y el siguiente en entrar por ahí se engancharía a él.'
	},
	'lista.salir.libera': { t: 'Ya nadie señala al nodo de {valor}, así que se libera su memoria.' },
	'lista.vaciar': { t: 'El frente y el final pasan a ser nulos. Sin ellos no hay forma de llegar a ningún nodo: la bicola está vacía.' },

	// ---- Restringidas: comunes ----
	'restringida.tope': { t: 'El dibujo admite {maximo} datos a la vez. Para que entre otro, antes tiene que salir alguno.' },
	'restringida.vaciar': { t: 'Se empieza de cero: no queda nadie dentro y se olvida quién había salido.' },
	'restringida.entrar.unico': { t: '{valor} entra por el {extremo}. No había nadie, así que es el primero y también el último.' },
	'restringida.entrar.final': { t: '{valor} entra por el final y se coloca detrás de {vecino}.' },
	'restringida.entrar.frente': {
		t: '{valor} entra por el frente y se coloca delante de {vecino}: saldrá antes que él, aunque haya llegado después.', caso: 'Se cuela',
		porque: 'Así se trata a los urgentes, o a quien ya había salido y hay que devolver a su sitio.',
		pregunta: { t: 'Llega {valor} y entra por el frente, que es la única salida. ¿Quién saldrá antes?', opciones: ['{vecino}', '{valor}'] }
	},
	'restringida.sale.unico': { t: 'Sale {valor}, el único que había.' },
	'restringida.queda.frente': { t: 'Ahora el primero es {nuevo}.' },
	'restringida.queda.final': { t: 'Ahora el último es {nuevo}.' },
	'restringida.queda.vacia': { t: 'La bicola se queda vacía.' },

	// ---- Entrada restringida ----
	'restringida.cerrada.entrada': {
		t: 'Por el frente no se puede entrar: esa puerta está cerrada. {valor} se queda fuera y dentro no cambia nada.', caso: 'Entrada restringida',
		porque: 'El nombre dice qué se limita. Aquí es la entrada: solo se entra por el final. La salida sigue abierta por los dos lados.'
	},
	'entrada.sale.frente': {
		t: 'Sale {valor} por el frente. De los que había dentro, era quien más tiempo llevaba.', caso: 'Como en una cola',
		porque: 'Todos entraron por el final, así que están en orden de llegada: en el frente, el que más tiempo lleva; en el final, el que acaba de llegar.',
		pregunta: { t: 'Todos entraron por el final. ¿Quién saldrá por el frente?', opciones: ['El que lleva más tiempo dentro', 'El que lleva menos tiempo dentro'] }
	},
	'entrada.sale.final': {
		t: 'Sale {valor} por el final. De los que había dentro, era quien menos tiempo llevaba.', caso: 'Como en una pila',
		porque: 'Entra y sale por el mismo lado, igual que en una pila. La misma bicola hace de cola o de pila según la puerta que se use para salir.',
		pregunta: { t: 'Todos entraron por el final. ¿Quién saldrá por ese mismo lado?', opciones: ['El que lleva más tiempo dentro', 'El que lleva menos tiempo dentro'] }
	},
	'capicua.inicio': { t: 'Una serie es capicúa si se lee igual al derecho y al revés. Se comprueba quitando por los dos extremos a la vez y comparando.' },
	'capicua.iguales': { t: 'Salen {a} y {b}: son iguales. De momento se lee lo mismo por los dos lados.' },
	'capicua.no': { t: 'Salen {a} y {b}: son distintos. Basta una pareja así para saber que no es capicúa.', caso: 'No coinciden' },
	'capicua.centro': { t: 'Solo queda {valor}, en el centro, sin pareja con la que compararse. Se lee igual al derecho y al revés: es capicúa.' },
	'capicua.parejas': { t: 'No queda nadie y todas las parejas han coincidido. Se lee igual al derecho y al revés: es capicúa.' },

	// ---- Salida restringida ----
	'restringida.cerrada.salida': {
		t: 'Por el final no se puede salir: esa puerta está cerrada. Dentro no cambia nada.', caso: 'Salida restringida',
		porque: 'El nombre dice qué se limita. Aquí es la salida: solo se sale por el frente. La entrada sigue abierta por los dos lados.'
	},
	'salida.sale.cola': {
		t: 'Sale {valor}, que entró por el final y ha esperado su turno hasta llegar al frente.', caso: 'Como en una cola',
		porque: 'Entró por un lado y sale por el otro. Entre los que usan la puerta del final se respeta el orden de llegada.'
	},
	'salida.sale.pila': {
		t: 'Sale {valor}, que entró por este mismo lado. De los que había dentro, fue el último en entrar por él.', caso: 'Como en una pila',
		porque: 'Cada uno que entra por el frente se pone delante de todos. Por eso, entre ellos, el último en llegar es el primero en salir.'
	}
};
