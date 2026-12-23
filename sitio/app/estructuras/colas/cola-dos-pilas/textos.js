export default {
	// ---- Comunes ----
	'tope': { t: 'El dibujo admite {maximo} datos. Para que entre otro, antes tiene que salir alguno.' },
	'vaciar': { t: 'No queda ningún dato y la cuenta de movimientos vuelve a empezar.' },

	// ---- Cola con dos pilas ----
	'cola.vacia': {
		t: 'Las dos pilas están vacías: no hay nadie en la cola.',
		porque: 'Hay que mirar las dos. Con una sola vacía todavía puede haber datos esperando en la otra.'
	},
	'cola.encolar': {
		t: 'Encolar es apilar en la entrada: {valor} queda en la cima. Basta un movimiento.',
		porque: 'Quien llega va siempre a la entrada. Si cayera en la salida habiendo alguien dentro, quedaría encima de quien lleva más tiempo esperando y saldría antes.',
		pregunta: { t: 'Llega {valor} y hay datos en la salida. ¿En qué pila entra?', opciones: ['En la entrada', 'En la salida'] }
	},
	'trasvase.inicio': {
		t: 'La salida está vacía. Para llegar a quien lleva más tiempo esperando hay que pasar todos los datos de la entrada a la salida.', caso: 'Trasvase',
		porque: 'De una pila solo se saca por la cima, y en la entrada el más antiguo está en la base. Al pasarlos uno a uno, el orden se da la vuelta y queda arriba.',
		pregunta: { t: 'La salida está vacía y hace falta el que llegó primero. ¿Qué se hace?', opciones: ['Sacar {cima}, la cima de la entrada', 'Pasar todos los datos a la salida', 'Sacarlo directamente de la base de la entrada'] }
	},
	'trasvase.inicio.unico': {
		t: 'La salida está vacía y en la entrada solo está {valor}. También se pasa, porque siempre se saca por la salida.', caso: 'Trasvase',
		porque: 'Con un solo dato no hay ningún orden al que dar la vuelta. Se podría sacar directamente de la entrada, pero así el procedimiento es siempre el mismo.'
	},
	'trasvase.primero': { t: 'Se empieza por la cima de la entrada: {valor} se desapila y se apila en la salida. Son dos movimientos.' },
	'trasvase.sigue': { t: 'Le toca a {valor}, que queda encima de {debajo}. En la entrada estaba debajo: el orden se da la vuelta.' },
	'trasvase.ultimo': { t: '{valor}, que estaba en la base de la entrada, pasa el último. Ahora es la cima de la salida.' },
	'trasvase.unico': { t: '{valor} se desapila de la entrada y se apila en la salida. Son dos movimientos.' },
	'cola.sale': {
		t: 'Sale {valor}, la cima de la salida: es quien llegó antes. Esta operación ha gastado {gasto} movimientos.',
		porque: 'Parece caro, pero el trabajo queda hecho: los que queden en la salida ya están en orden y cada uno saldrá con un solo movimiento.'
	},
	'cola.sale.directa': {
		t: 'No hace falta trasvase: la cima de la salida es quien lleva más tiempo esperando. Sale {valor} con un solo movimiento.',
		porque: 'Mientras quede alguien en la salida no se pasa a nadie. Los de la entrada llegaron después: si cayeran encima, saldrían antes de que les toque.',
		pregunta: { t: 'Hay datos en las dos pilas y toca desencolar. ¿Qué se hace?', opciones: ['Sacar la cima de la salida', 'Pasar antes a los de la entrada'] }
	},
	'cola.mirar': {
		t: 'En la cima de la salida está {valor}: es el frente de la cola. Mirarlo no lo saca.',
		porque: 'Si la salida está vacía, mirar obliga a pasar los datos. Ese trabajo no se pierde: ya no habrá que hacerlo al desencolar.'
	},

	// ---- Ida y vuelta ----
	'vuelta.sale': { t: 'Sale {valor}, la cima de la salida: es quien llegó antes.' },
	'vuelta.mirar': { t: 'En la cima de la salida está {valor}: es el frente de la cola. Mirarlo no lo saca.' },
	'vuelta.devuelve': {
		t: 'Lo que queda en la salida vuelve a la entrada, dato a dato. Esta operación ha gastado {gasto} movimientos.', caso: 'De vuelta',
		porque: 'El orden sigue siendo correcto, pero el trabajo se tira: la próxima vez habrá que pasarlos todos otra vez. Si se quedaran en la salida, cada uno saldría con un movimiento.'
	},

	// ---- Pila con dos colas ----
	'pila.vacia': { t: 'Las dos colas están vacías: no hay nadie en la pila.' },
	'pila.apilar': { t: 'Apilar es ponerse en la cola en uso, la {cola}: {valor} entra por el final. Basta un movimiento.' },
	'pila.inicio': {
		t: 'La cima de la pila es el último que llegó, {ultimo}. Pero está al final de la cola {cola}, y de una cola solo se saca al del frente.',
		porque: 'Hay que quitarle de delante a todos los demás sin perderlos ni desordenarlos. Para eso está la otra cola.',
		pregunta: { t: 'Hay que llegar a {ultimo}, que está al final de la cola {cola}. ¿Cómo?', opciones: ['Sacándolo directamente', 'Pasando a los demás a la otra cola', 'Pasándolo a él el primero a la otra cola'] }
	},
	'pila.pasa': { t: '{valor} sale por el frente de la cola {cola} y entra por el final de la {otra}. Son dos movimientos.' },
	'pila.pasa.sigue': {
		t: '{valor} hace lo mismo y queda detrás de {anterior}, igual que estaba.',
		porque: 'Pasar datos de una pila a otra les da la vuelta. De una cola a otra, no: el primero en salir es también el primero en entrar.'
	},
	'pila.sale': {
		t: 'En la cola {cola} solo quedaba {valor}, ya en el frente: sale. La operación ha gastado {gasto} movimientos.',
		porque: 'Este trabajo no se aprovecha. Si quedan varios, el próximo en salir vuelve a estar al final de su cola y habrá que apartar otra vez a todos los demás.'
	},
	'pila.sale.unico': { t: 'En la cola {cola} solo estaba {valor}, así que ya era el del frente. Sale con un solo movimiento.', caso: 'Uno solo' },
	'pila.cambio': {
		t: 'La cola {otra} se ha quedado vacía y se cambian los papeles: ahora la cola en uso es la {cola}.',
		porque: 'Nadie se mueve. Solo cambia cuál de las dos recibe a los que lleguen; la vacía espera a la próxima vez.'
	},
	'pila.mirar': {
		t: 'En el frente de la cola {cola} está {valor}: es la cima de la pila. Mirarlo no lo saca.',
		porque: 'Es mucho trabajo solo para mirar. Muchas versiones apuntan aparte quién fue el último en llegar y se lo ahorran.'
	},
	'pila.mirar.unico': { t: 'En la cola {cola} solo está {valor}, así que ya está en el frente: es la cima de la pila. Mirarlo no cuesta ningún movimiento.', caso: 'Uno solo' },
	'pila.mirar.pasa': { t: 'Como no sale, {valor} también pasa a la cola {otra}. Entra detrás de todos: sigue siendo el último que llegó.' }
};
