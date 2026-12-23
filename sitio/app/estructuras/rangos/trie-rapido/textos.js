const QUE_NIVELES = {
	t: '{quedan}: ahí puede estar el prefijo más largo. Toca preguntar por {prefijo} en la tabla del nivel {n}. ¿Con qué nos quedaremos?',
	opciones: ['{con}', '{sin}']
};
const quien = cual => ({ t: `El atajo lleva a {hoja}. ¿Quién es el ${cual} de {valor}?`, opciones: ['El propio {hoja}', 'El que va detrás de {hoja}', 'El que va delante de {hoja}'] });
const SIGUIENTE = quien('siguiente');
const ANTERIOR = quien('anterior');
const EN_LA_LISTA = { t: 'El atajo lleva a {hoja}. ¿Dónde va {valor} en la lista?', opciones: ['Justo delante de {hoja}', 'Justo detrás de {hoja}'] };
const VECINO_JUSTO = 'Dos números que empiezan igual y se separan en una cifra quedan a un lado y a otro: el que sigue con 0 es menor y el que sigue con 1, mayor. Por eso el hueco dice de qué lado cae cada uno.';

export default {
	'vacio': { t: 'No hay ningún número guardado, así que aquí no hay vecinos que buscar.' },
	'vaciar': { t: 'Se borran todos los números y todos sus prefijos. Solo queda la raíz.' },
	'lleno': { t: 'El dibujo admite {maximo} números y ya están todos. Elimina alguno antes de insertar otro.' },

	// ---- El prefijo más largo ----
	'buscar.inicio': {
		t: 'En binario, {valor} es {bits}. Un prefijo es un trozo de su principio: ¿cuál es el más largo que ya está en el árbol?',
		porque: 'Cada nivel del árbol es también una tabla hash con los prefijos de ese tamaño. A una tabla se le puede preguntar directamente, sin bajar desde la raíz.'
	},
	'buscar.esta': {
		t: 'Preguntamos a mitad de camino, en el nivel {n}: {prefijo} está en su tabla. El más largo es este o está más abajo.',
		caso: 'Está', pregunta: QUE_NIVELES,
		porque: 'Con cada número se guardan todos sus prefijos. Si está {prefijo}, seguro que también están los más cortos, y no hace falta mirarlos.'
	},
	'buscar.falta': {
		t: 'Preguntamos a mitad de camino, en el nivel {n}: {prefijo} no está en su tabla. Los más largos tampoco pueden estar: seguimos por encima.',
		caso: 'No está', pregunta: QUE_NIVELES,
		porque: 'Un prefijo más largo solo puede estar si están todos los anteriores.'
	},
	'buscar.estaFin': {
		t: 'Preguntamos en el nivel {n}: {prefijo} está en su tabla, y por debajo no queda nada que mirar. Es el más largo.',
		caso: 'Está', pregunta: QUE_NIVELES
	},
	'buscar.faltaFin': {
		t: 'Preguntamos en el nivel {n}: {prefijo} no está en su tabla. Justo encima queda {mejor}, que seguro que está: ese es el más largo.',
		caso: 'No está', pregunta: QUE_NIVELES,
		porque: 'Con números de 4 cifras casi no se nota la ventaja. Con números de 32 bastan 6 preguntas, en vez de bajar 32 niveles.'
	},
	'atajo.nodo': {
		t: 'Después de {p} tocaría un {cifra}, pero ese hijo no existe. En el hueco hay un atajo, la flecha discontinua, que lleva a {hoja}.',
		porque: 'Si falta el hijo 1, el atajo lleva al mayor de los números que hay debajo; si falta el 0, al menor. Son los vecinos de cualquiera que quisiera bajar por ahí.'
	},
	'atajo.raiz': {
		t: 'No está ni la primera cifra: nos quedamos en la raíz. Le falta el hijo {cifra}, y en ese hueco hay un atajo, la flecha discontinua, que lleva a {hoja}.'
	},

	// ---- Siguiente ----
	'sig.guardado': { t: '{valor} está entero en la última tabla: es uno de los guardados. Su siguiente es el que tiene detrás en la lista, {r}.', caso: 'Está guardado' },
	'sig.guardadoNadie': { t: '{valor} está entero en la última tabla: es uno de los guardados. Detrás no tiene a nadie, así que no hay siguiente.', caso: 'Está guardado' },
	'sig.justo': {
		t: 'Todo lo que cuelga de {p} es mayor que {valor}, y lo más pequeño que hay ahí es {hoja}. Es justo el siguiente.',
		pregunta: SIGUIENTE, porque: VECINO_JUSTO
	},
	'sig.enLista': {
		t: 'Todo lo que cuelga de {p} es menor que {valor}, y lo más grande que hay ahí es {hoja}. El siguiente es el que va detrás en la lista: {r}.',
		pregunta: SIGUIENTE, porque: VECINO_JUSTO
	},
	'sig.enListaNadie': { t: 'Todo lo que cuelga de {p} es menor que {valor}, y lo más grande que hay ahí es {hoja}. Detrás no hay nadie en la lista: {valor} no tiene siguiente.' },

	// ---- Anterior ----
	'ant.guardado': { t: '{valor} está entero en la última tabla: es uno de los guardados. Su anterior es el que tiene delante en la lista, {r}.', caso: 'Está guardado' },
	'ant.guardadoNadie': { t: '{valor} está entero en la última tabla: es uno de los guardados. Delante no tiene a nadie, así que no hay anterior.', caso: 'Está guardado' },
	'ant.justo': {
		t: 'Todo lo que cuelga de {p} es menor que {valor}, y lo más grande que hay ahí es {hoja}. Es justo el anterior.',
		pregunta: ANTERIOR, porque: VECINO_JUSTO
	},
	'ant.enLista': {
		t: 'Todo lo que cuelga de {p} es mayor que {valor}, y lo más pequeño que hay ahí es {hoja}. El anterior es el que va delante en la lista: {r}.',
		pregunta: ANTERIOR, porque: VECINO_JUSTO
	},
	'ant.enListaNadie': { t: 'Todo lo que cuelga de {p} es mayor que {valor}, y lo más pequeño que hay ahí es {hoja}. Delante no hay nadie en la lista: {valor} no tiene anterior.' },

	// ---- Consultar ----
	'consultar.si': {
		t: 'En binario, {valor} es {bits}. Se pregunta por el número entero en la última tabla: está.', caso: 'Está',
		porque: 'Para esto bastaría con una tabla hash corriente. El resto de la estructura sirve para lo que una tabla hash no sabe hacer: encontrar a los vecinos de un número.'
	},
	'consultar.no': { t: 'En binario, {valor} es {bits}. Se pregunta por el número entero en la última tabla: no está.', caso: 'No está' },

	// ---- Insertar ----
	'insertar.repetido': { t: '{valor} ya está en la última tabla. No se guarda dos veces, así que todo queda igual.', caso: 'Ya estaba' },
	'insertar.sola': { t: 'El árbol estaba vacío. {valor} entra en la última tabla y es el único de la lista.', caso: 'El primero' },
	'insertar.entre': { t: 'Ya sabemos su sitio: {valor} va entre {a} y {b}. Entra señalando a los dos, pero ellos todavía se señalan entre sí.', pregunta: EN_LA_LISTA },
	'insertar.alFinal': { t: 'Ya sabemos su sitio: {valor} va al final de la lista. Entra señalando a {a}, el que tiene delante.', pregunta: EN_LA_LISTA },
	'insertar.alPrincipio': { t: 'Ya sabemos su sitio: {valor} va al principio de la lista. Entra señalando a {b}, el que tiene detrás.', pregunta: EN_LA_LISTA },
	'insertar.enlazaDos': { t: 'Ahora {a} y {b} cambian su enlace y señalan a {valor}. La lista vuelve a estar completa.' },
	'insertar.enlazaUno': { t: 'Ahora {a} también señala a {valor}. La lista vuelve a estar completa.' },
	'insertar.camino': {
		t: 'Falta el camino desde {p} hasta {valor}. {n|Se crea en su tabla el prefijo que no estaba|Se crean, cada uno en su tabla, los prefijos que no estaban}: {lista}.',
		porque: 'Sin ellos, la búsqueda por niveles fallaría: al preguntar por un prefijo que falta, creería que más abajo no hay nada. Es el precio de este árbol, un nodo por cada cifra nueva.'
	},
	'insertar.cuelga': { t: 'Todos los prefijos de {valor} estaban ya en sus tablas. Se cuelga directamente de {p}.' },
	'insertar.sinHueco': { t: 'Ya no falta ningún hijo en {p}. Sin hueco no hace falta atajo, así que el suyo desaparece.' },
	'insertar.atajosNuevos': { t: '{n|Al nodo nuevo|A cada nodo del camino nuevo} le falta un hijo. {n|Su atajo lleva|Sus atajos llevan} a {valor}, que es lo único que hay debajo.' },
	'insertar.atajoMejora': {
		t: 'El atajo de {p} llevaba a {antes}. Ahora el {cual} de los que cuelgan de ahí es {valor}, y el atajo pasa a él.',
		porque: 'Solo puede pasar en los nodos que están por encima del número nuevo, uno por nivel. Los demás no tienen {valor} debajo.'
	},
	'insertar.fin': { t: '{valor} ya está en la lista, en las tablas y en los atajos.' },

	// ---- Eliminar ----
	'eliminar.noEsta': { t: 'Se pregunta por {valor} en la última tabla. No está, así que no hay nada que quitar.' },
	'eliminar.esta': { t: 'La última tabla lleva directo a {valor}. Hay que sacarlo de la lista, de los atajos y de las tablas.' },
	'eliminar.enlazaDos': { t: '{a} y {b} se señalan el uno al otro. {valor} queda fuera de la lista.' },
	'eliminar.enlazaUno': { t: '{valor} estaba en una punta de la lista. Sale de ella, y ahora el {cual} es {a}.' },
	'eliminar.atajoCambia': { t: 'El atajo de {p} llevaba a {valor}. Pasa a {hoja}, el {cual} que va a quedar debajo.' },
	'eliminar.poda': {
		t: '{n|Sobra un prefijo que solo servía|Sobran los prefijos que solo servían} para llegar a {valor}: {lista}. Se {n|borra|borran} junto con él. De {p} todavía cuelga algún número.',
		porque: 'Un prefijo que no lleva a ningún número engañaría a la búsqueda por niveles, que lo daría por bueno.'
	},
	'eliminar.hoja': { t: '{valor} se borra de la última tabla. Su padre, {p}, se queda porque tiene otro hijo.' },
	'eliminar.atajoNuevo': { t: 'Ahora falta un hijo, el {cifra} de {p}. En ese hueco se pone un atajo al {cual} que queda debajo: {hoja}.' },
	'eliminar.vacio': { t: '{valor} era el único número. Se borra con todos sus prefijos y solo queda la raíz.' },
	'eliminar.fin': { t: '{valor} ya no está en la lista, ni en las tablas, ni en los atajos.' }
};
