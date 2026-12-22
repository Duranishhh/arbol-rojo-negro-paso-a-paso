export default {
	// ---- Comunes a varias colas ----
	'consultar': {
		t: '{valor} está en el frente: será el siguiente en salir. Mirarlo no lo saca de la cola.',
		porque: 'Solo se atiende al que está en el frente. Para llegar a los demás hay que esperar a que salgan los que llegaron antes.'
	},
	'encolar.entra': { t: '{valor} se guarda en la posición {posicion}: es el último de la cola.' },
	'encolar.unico': { t: '{valor} se guarda en la posición {posicion}. Está solo, así que es el primero y también el último.' },
	'desencolar.sale': {
		t: 'Sale {valor}, el que está en el frente. Es quien más tiempo lleva esperando.',
		porque: 'En una cola se respeta el turno: el primero en llegar es el primero en salir. Por eso se entra por un lado y se sale por el otro.',
		pregunta: { t: 'Hay que sacar a uno de la cola. ¿Quién sale?', opciones: ['{ultimo}', '{valor}'] }
	},

	// ---- Lineal ----
	'lineal.vacia': { t: 'La cola está vacía: el final ha quedado a la izquierda del frente y entre los dos no hay nadie.' },
	'lineal.vaciar': {
		t: 'Frente y final quedan como al empezar, y todas las casillas, libres de golpe.',
		porque: 'No hace falta borrar los datos uno a uno. Lo que queda fuera de los dos punteros no cuenta, y se escribirá encima.'
	},
	'lineal.encolar.llega': { t: 'Llega {valor}. Se entra siempre por el final, así que el final tiene que avanzar una casilla.' },
	'lineal.encolar.avanza': {
		t: 'El final avanza a la posición {posicion}, que está libre.',
		porque: 'El final solo sabe ir hacia la derecha. Así cada dato queda justo detrás del que llegó antes y se conserva el orden.',
		pregunta: { t: 'La posición 0 está libre. ¿Dónde entra {valor}?', opciones: ['En la posición 0', 'En la posición {posicion}', 'No cabe'] }
	},
	'lineal.encolar.llena': { t: 'El final ya está en la última casilla y todas están ocupadas: {valor} se queda fuera.', caso: 'Llena' },
	'lineal.encolar.falsa': {
		t: 'El final ya está en la última casilla y no puede avanzar. {valor} se queda fuera, aunque hay casillas libres a la izquierda.',
		caso: 'Falso desbordamiento',
		porque: 'Parece llena y no lo está. Las casillas rayadas se perdieron al avanzar el frente. Se recuperan corriendo todos los datos al principio, o haciendo que tras la última casilla venga la primera, como en la cola circular.',
		pregunta: { t: 'El final está en la última casilla y la posición 0 está libre. ¿Dónde entra {valor}?', opciones: ['En la posición 0', 'No cabe'] }
	},
	'lineal.desencolar.avanza': {
		t: 'El frente avanza hasta {nuevo}. La casilla {gastada} queda gastada: el final solo va hacia la derecha y no volverá a pasar por ella.',
		porque: 'Mover solo el frente es muy barato: los demás datos no se tocan. El precio es que cada dato que sale deja atrás una casilla sin uso.'
	},
	'lineal.desencolar.ultimo': {
		t: 'El frente avanza y adelanta al final. Entre los dos ya no queda nadie: la cola está vacía.',
		caso: 'Sale el último',
		porque: 'Es buen momento para devolver los dos punteros al principio, porque no hay nada que mover, y muchos programas lo hacen. Aquí no ocurre solo, para que veas qué pasa si se olvida: hay que pulsar «Compactar» o «Vaciar».'
	},
	'lineal.compactar.nada': { t: 'El frente está en la posición 0: no hay casillas gastadas que recuperar.' },
	'lineal.compactar.vacia': { t: 'No hay datos que mover: frente y final vuelven al principio y se recuperan todas las casillas.', caso: 'Vacía' },
	'lineal.compactar.inicio': { t: 'Casillas gastadas: {gastadas}. Para recuperar ese sitio hay que correr todos los datos hacia el principio.' },
	'lineal.compactar.primero': { t: 'Se empieza por el del frente: {valor} pasa a la posición 0.' },
	'lineal.compactar.resto': {
		t: 'El resto va detrás, de izquierda a derecha y sin cambiar de orden.',
		porque: 'Al ir de izquierda a derecha, cada uno cae en una casilla que ya quedó libre. Al revés, unos podrían escribirse encima de otros.'
	},
	'lineal.compactar.fin': {
		t: 'Frente y final señalan los nuevos sitios y las casillas gastadas vuelven a servir. Datos movidos: {movimientos}.',
		porque: 'Hay que mover todos los datos que haya dentro. Con cinco apenas se nota; con un millón, sí, y dentro de un rato habrá que repetirlo.'
	},

	// ---- Circular ----
	'circular.vacia': {
		t: 'El contador marca 0: la cola está vacía y en el frente no hay nadie.',
		porque: 'Los punteros no bastan para saberlo. El final está en la casilla anterior al frente, y con la cola llena estaría igual.'
	},
	'circular.vaciar': {
		t: 'El contador queda a 0 y los punteros, como al empezar. Todas las casillas están libres.',
		porque: 'El final espera en la casilla anterior al frente. Así, cuando llegue el primero, avanzará una y los dos coincidirán.'
	},
	'circular.encolar.llega': { t: 'Llega {valor}. Para saber si cabe se mira el contador. Casillas ocupadas: {contador} de {capacidad}.' },
	'circular.encolar.vacia': {
		t: 'La cola está vacía. El final avanza a la posición {posicion}, la misma en la que espera el frente.', caso: 'Cola vacía',
		porque: 'Cuando no hay nadie, el final está en la casilla anterior al frente. Al avanzar una, los dos coinciden: el que entra será el primero y el último.'
	},
	'circular.encolar.avanza': { t: 'Hay sitio, así que el final avanza a la posición {posicion}.' },
	'circular.encolar.vuelta': {
		t: 'Hay sitio. El final estaba en la última casilla, la {ultima}, y la siguiente es la 0: el final da la vuelta.', caso: 'Da la vuelta',
		porque: 'Así se aprovechan las casillas que dejaron los que ya salieron. Es como un reloj: después de las 12 viene la 1. La cuenta es sumar 1 a la posición y quedarse con el resto de dividir entre {capacidad}; aquí, {capacidad} entre {capacidad} da resto 0.',
		pregunta: { t: 'El final está en la última casilla y el contador dice que hay sitio. ¿Dónde entra {valor}?', opciones: ['En la posición 0', 'En la posición {capacidad}', 'No cabe'] }
	},
	'circular.encolar.llena': {
		t: 'El contador ya marca {capacidad}: no queda sitio. Si entrara, {valor} se escribiría encima de {primero}, así que se queda fuera.', caso: 'Llena',
		porque: 'El final queda en la casilla anterior al frente tanto si la cola está llena como si está vacía. Son dos situaciones opuestas con el mismo dibujo de punteros, y solo el contador las distingue.',
		pregunta: { t: 'Después de la casilla del final viene la {siguiente}. ¿Qué pasa con {valor}?', opciones: ['Entra en la posición {siguiente}', 'Se queda fuera'] }
	},
	'circular.encolar.cuenta': { t: 'El contador sube a {contador}. Casillas ocupadas: {contador} de {capacidad}.' },
	'circular.encolar.completa': {
		t: 'El contador sube a {contador}: la cola está llena. El final ha quedado justo en la casilla anterior al frente.',
		porque: 'Recuerda esa postura de los punteros, porque con la cola vacía es la misma. Por eso se lleva un contador aparte.'
	},
	'circular.desencolar.avanza': {
		t: 'El frente avanza a la posición {posicion}, donde espera {nuevo}. La {libre} queda libre para otro.',
		porque: 'Aquí ninguna casilla se pierde: cuando el final dé la vuelta, volverá a pasar por la {libre}.'
	},
	'circular.desencolar.vuelta': {
		t: 'El frente estaba en la última casilla, la {ultima}. La siguiente es la 0: el frente da la vuelta.', caso: 'Da la vuelta',
		porque: 'Frente y final siguen la misma regla: después de la última casilla viene la primera. Los datos no giran; solo se mueven los punteros.',
		pregunta: { t: 'El frente está en la posición {ultima}, la última. ¿Adónde pasa ahora?', opciones: ['A la posición 0', 'A la posición {capacidad}', 'A ningún sitio: se acabó el arreglo'] }
	},
	'circular.desencolar.sinNadie': { t: 'El frente avanza a la posición {posicion}, aunque ahí todavía no hay nadie.' },
	'circular.desencolar.cuenta': { t: 'El contador baja a {contador}. Casillas ocupadas: {contador} de {capacidad}.' },
	'circular.desencolar.vacia': {
		t: 'El contador baja a 0: la cola está vacía. El final ha quedado en la casilla anterior al frente.', caso: 'Sale el último',
		porque: 'Con la cola llena, los punteros quedan en esa misma postura. Lo único que cambia de un caso al otro es el contador.'
	},

	// ---- Dinámica ----
	'dinamica.vacia': { t: 'El frente es nulo, es decir, no señala a nadie: la cola está vacía.' },
	'dinamica.vaciar': {
		t: 'Frente y final quedan en nulo. Sin ellos no hay forma de llegar a ningún nodo: la cola está vacía.',
		porque: 'En algunos lenguajes hay que liberar los nodos uno a uno antes de soltarlos. En otros, la memoria que nadie señala se recupera sola.'
	},
	'dinamica.encolar.tope': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más: esta cola no tiene un tamaño fijado de antemano.' },
	'dinamica.encolar.nuevo': { t: 'Se crea un nodo para {valor}. Su enlace es nulo, porque detrás de él no hay nadie.' },
	'dinamica.encolar.enlaza': {
		t: 'El puntero final lleva directo a {ultimo}, que era el último. Su enlace pasa a señalar a {valor}.',
		porque: 'Primero el enlace y después el puntero. Si el final se moviera antes, para volver a {ultimo} habría que recorrer la cola desde el frente.',
		pregunta: { t: '{valor} va detrás de {ultimo}. ¿Qué conviene cambiar primero?', opciones: ['El enlace de {ultimo}', 'El puntero final'] }
	},
	'dinamica.encolar.final': { t: 'El final pasa a señalar a {valor}, que ahora es el último.' },
	'dinamica.encolar.frente': {
		t: 'La cola estaba vacía y no hay un último al que enlazarlo. Se empieza por el frente, que pasa a señalar a {valor}.', caso: 'Cola vacía',
		porque: 'Un nodo que está solo es a la vez el primero y el último. Tienen que señalarlo los dos punteros: primero se cambia uno y luego el otro.',
		pregunta: { t: 'La cola está vacía y llega {valor}. ¿Qué punteros tienen que señalarlo?', opciones: ['Solo el frente', 'Solo el final', 'Los dos'] }
	},
	'dinamica.encolar.finalUnico': { t: 'El final también pasa a señalar a {valor}: está solo, así que es el primero y el último.', caso: 'Cola vacía' },
	'dinamica.desencolar.avanza': {
		t: 'El frente pasa al siguiente de {valor}: ahora el primero es {nuevo}.',
		porque: 'Los demás no se mueven: solo cambia un puntero. Cuesta lo mismo con tres nodos que con un millón.'
	},
	'dinamica.desencolar.frenteNulo': { t: 'Detrás de {valor} no hay nadie: su enlace es nulo, y el frente pasa a ser nulo.', caso: 'Sale el último' },
	'dinamica.desencolar.finalNulo': {
		t: 'El final seguía señalando a {valor}, que se va. También tiene que pasar a ser nulo.', caso: 'Sale el último',
		porque: 'Si se olvida, el final señala a un nodo que ya no existe. El próximo en llegar se engancharía a él y se perdería.',
		pregunta: { t: 'El frente ya es nulo. ¿Qué se hace con el final?', opciones: ['Nada: con el frente basta', 'Ponerlo también a nulo'] }
	},
	'dinamica.desencolar.libera': { t: 'Se libera la memoria del nodo de {valor}, que ya no forma parte de la cola.' },
	'dinamica.desencolar.queda': { t: 'Se libera la memoria del nodo de {valor}. La cola queda vacía, con los dos punteros en nulo.' }
};
