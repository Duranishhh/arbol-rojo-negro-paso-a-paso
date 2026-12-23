const CASCADA = { t: '{nodo} acaba de perder un hijo. ¿Qué le pasa?', opciones: ['Se queda en su sitio, marcado', 'Se corta también', 'Nada: es una raíz'] };
const GRADO = { t: 'Toca mirar la raíz {raiz}, de grado {grado}. ¿Qué se hace?', opciones: ['Se apunta en la casilla {grado}', 'Se une con la que ya está apuntada ahí'] };
const CORTE = { t: '{nodo} tiene encima a {padre}. ¿Qué toca?', opciones: ['Cortarlo y llevarlo a la lista de raíces', 'Dejarlo donde está', 'Cambiarlo de sitio con {padre}'] };

export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún valor que mirar ni que sacar.' },
	'vaciar': { t: 'El montículo queda vacío: ni un árbol, y ningún mínimo que señalar.' },
	'lleno': { t: 'No {cuantos|cabe|caben}: este dibujo admite {maximo} valores y ya hay {tamano}. Saca alguno antes de seguir.' },
	'noEsta': { t: '{valor} no está en el montículo: no hay nada que cambiar.' },
	'consultar': { t: 'El puntero al mínimo señala a {minimo}. Basta con mirarlo.' },

	'insertar.raiz': {
		t: '{valor} entra en la lista de raíces como un árbol de un solo nodo. No se une con nadie.',
		porque: 'Un montículo binomial lo uniría ya con los de su tamaño. Aquí se aplaza: si nadie pide el mínimo, ese trabajo sobra.'
	},
	'minimo.primero': { t: 'No había ninguno, así que el mínimo es {nodo}.' },
	'minimo.cambia': { t: '{nodo} es menor que {antes}: el puntero al mínimo pasa a señalarlo a él.' },
	'minimo.sigue': { t: '{nodo} no es menor que {antes}: el puntero al mínimo se queda donde estaba.' },
	'minimo.yaEra': { t: '{nodo} ya era el mínimo, y ahora con más razón.' },

	'unir.llega': { t: 'Llega otro montículo con {cuantos} {cuantos|raíz suelta|raíces sueltas}. Su mínimo es {minimo}.' },
	'unir.encadena': {
		t: 'Las dos listas de raíces se encadenan en una sola, a partir de {primero}. Ningún árbol cambia.',
		porque: 'Son listas circulares: basta con abrir las dos por un punto y enganchar los extremos. Cuesta lo mismo con diez raíces que con un millón.'
	},

	'unir.vacio': { t: 'Aquí no había ninguna raíz: la lista que llega, la de {primero}, se queda tal cual.' },

	'extraer.sale': { t: 'El puntero dice cuál es el mínimo sin buscar: {minimo}. Va a salir de la lista de raíces.' },
	'extraer.sinHijos': { t: '{sale} no tenía hijos: la lista de raíces se cierra sin él.' },
	'extraer.unHijo': {
		t: '{sale} tenía un solo hijo: {hijo}. Ocupa su sitio en la lista de raíces, con todo lo que cuelga de él.',
		porque: 'Si estaba marcado, pierde la marca: solo sirve para los que tienen padre. Algunos libros se la quitan más tarde, al volver a colgarlo, y el resultado es el mismo.'
	},
	'extraer.hijos': {
		t: 'Los hijos de {sale} suben a la lista de raíces: {hijos}. Cada uno trae todo lo que cuelga de él.',
		porque: 'Si alguno estaba marcado, pierde la marca: solo sirve para los que tienen padre. Algunos libros se la quitan más tarde, al volver a colgarlo, y el resultado es el mismo.'
	},
	'extraer.ultimo': { t: '{sale} era el único valor: el montículo queda vacío.' },

	'consolidar.empieza': {
		t: 'El nuevo mínimo es una de las {cuantas} raíces y hay que mirarlas todas. De paso se unirán las que tengan el mismo grado, que es su número de hijos.',
		porque: 'La tabla recuerda qué raíz hay de cada grado, para encontrarle pareja a la siguiente sin buscarla. Es el trabajo que las inserciones dejaron para luego. Se paga una vez: después quedan pocas raíces y la próxima extracción será corta.'
	},
	'consolidar.apunta': { t: 'La raíz {raiz} tiene grado {grado} y esa casilla está libre: se apunta ahí.', caso: 'Casilla libre', pregunta: GRADO },
	'consolidar.choca': {
		t: 'La raíz {raiz} tiene grado {grado}, igual que {otra}, ya apuntada en esa casilla. Se unen, y arriba queda la menor: {arriba}.',
		caso: 'Casilla ocupada', pregunta: GRADO,
		porque: 'Al unir solo árboles con el mismo número de hijos, un árbol con muchos hijos siempre tiene muchos nodos. Así ninguna raíz llega a tener demasiados.'
	},
	'consolidar.empate': {
		t: 'La raíz {raiz} tiene grado {grado} y en esa casilla ya hay otra, también con valor {otra}. Se unen, y da igual cuál quede arriba.',
		caso: 'Casilla ocupada', pregunta: GRADO
	},
	'consolidar.une': { t: '{abajo} se cuelga de {arriba}, que sube a grado {siguiente}. La casilla {grado} queda libre y se prueba con la siguiente.', caso: 'Unión' },
	'consolidar.minimo': { t: 'Ya no hay dos raíces con el mismo grado. Se recorren las que quedan y la menor es {minimo}, el nuevo mínimo.' },
	'consolidar.sola': { t: 'Queda una sola raíz, {minimo}: es el nuevo mínimo.' },

	'disminuir.noMenor': {
		t: '{nuevo} no es menor que {valor}. Aquí solo se puede bajar un valor, así que no se cambia nada.',
		porque: 'Un valor que baja solo puede chocar con su padre. Uno que sube podría chocar con todos los que tiene debajo.'
	},
	'disminuir.cambia': {
		t: '{antes} pasa a ser {valor}. Hay que comprobar si todavía puede estar donde está.',
		porque: 'Quien pide el cambio ya sabe en qué nodo está el valor. Buscarlo sería lento, porque un montículo no dice por dónde ir.'
	},
	'disminuir.raiz': { t: '{nodo} es una raíz: no tiene padre con quien chocar y no hay nada que cortar.' },
	'disminuir.vale': { t: '{nodo} no es menor que su padre, {padre}: puede quedarse, y el mínimo tampoco cambia.', pregunta: CORTE },
	'disminuir.rompe': {
		t: '{nodo} es menor que su padre, {padre}: ya no puede estar debajo. Se va a cortar.', pregunta: CORTE,
		porque: 'Un montículo binario lo subiría cambiándolo de sitio con cada padre. Aquí se corta de una vez, esté a la profundidad que esté.'
	},
	'corte.hecho': { t: '{nodo} se separa de {padre} y pasa a ser una raíz más. Si algo cuelga de él, se va con él.', caso: 'Corte' },
	'cascada.marca': {
		t: '{nodo} pierde su primer hijo desde que cuelga de {padre}: se queda en su sitio, pero marcado. No hay más cortes.', caso: 'Primer hijo perdido', pregunta: CASCADA,
		porque: 'La marca es un aviso: este nodo ya ha perdido uno y no puede perder otro sin que se note. Si pudiera perderlos todos, habría raíces con muchos hijos y casi ningún nodo debajo.'
	},
	'cascada.corta': {
		t: '{nodo} ya estaba marcado: es el segundo hijo que pierde desde que cuelga de {padre}. Se corta y pasa a ser una raíz, sin marca.', caso: 'Segundo hijo perdido', pregunta: CASCADA,
		porque: 'Ahora es {padre} quien ha perdido un hijo, y hay que hacerle la misma pregunta. Por eso los cortes pueden subir en cascada.'
	},
	'cascada.raiz': {
		t: '{nodo} ha perdido un hijo, pero es una raíz y las raíces no se marcan. No hay más cortes.', caso: 'Es una raíz', pregunta: CASCADA,
		porque: 'La marca sirve para saber cuándo cortar a alguien de su padre. Una raíz no tiene padre.'
	},

	'eliminar.infinito': {
		t: 'Para eliminar {valor} lo cambiamos por {infinito} (menos infinito), menor que cualquier otro. Así será el mínimo, y sacar el mínimo ya sabemos hacerlo.'
	},
	'eliminar.sale': { t: 'El puntero al mínimo señala a {infinito}. Va a salir, y con él desaparecerá el {valor} que queríamos eliminar.' }
};
