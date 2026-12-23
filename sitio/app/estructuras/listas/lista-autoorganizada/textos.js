const DONDE_QUEDARA = { t: '{valor} ha aparecido en la posición {puesto}. ¿Dónde quedará con esta regla?', opciones: ['Un puesto más adelante', 'El primero', 'Donde estaba'] };
const SE_MUEVE = { t: 'La cuenta de {valor} es {veces} y la de {a}, justo delante, {suyas}. ¿Se mueve {valor}?', opciones: ['Sí, lo adelanta', 'No, se queda donde está'] };

export default {
	'vacia': { t: 'La cabeza es nula: la lista está vacía y no hay ningún nodo que mirar.' },
	'vaciar': { t: 'La lista queda vacía, con la cabeza nula, y los totales vuelven a cero.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que quitar alguno.' },

	// Insertar
	'insertar.unico': { t: 'La lista está vacía: la cabeza pasa a señalar a {valor}.', caso: 'Lista vacía' },
	'insertar.recorre': {
		t: 'Miramos toda la lista y {valor} no está. El último es {ultimo}.',
		porque: 'Cada valor aparece una sola vez. Antes de añadirlo hay que comprobar que no estaba.'
	},
	'insertar.alFinal': { t: '{valor} entra por el final, detrás de {ultimo}. Ya se adelantará si alguien lo busca.' },
	'insertar.repetido': { t: '{valor} ya está en la lista, en la posición {puesto}. No se añade otra vez.' },

	// Buscar
	'buscar.distinto': { t: 'Comparamos {valor} con {actual}: no es. Seguimos por su enlace.' },
	'buscar.si': {
		t: 'Comparamos {valor} con {actual}: es el que buscamos. Está en la posición {puesto}, así que la búsqueda ha costado {puesto}.',
		porque: 'El coste son las comparaciones. En una lista se mira de uno en uno desde el principio, así que conviene tener delante lo que más se busca.'
	},
	'buscar.no': {
		t: 'El enlace de {ultimo} es nulo: la lista se ha acabado y {valor} no está. Comparaciones hechas: {coste}.',
		porque: 'Cuando un valor no está, da igual cómo vayan colocados los demás: hay que mirarlos todos. Y como no se ha encontrado a nadie, nadie se mueve.'
	},
	'regla.yaEsta': { t: '{valor} ya es el primero: no hay nada que mover.', caso: 'Ya estaba delante' },

	// Mover al frente
	'frente.saca': {
		t: 'El encontrado pasa al frente. Primero sale de su sitio: el enlace de {a} se lo salta y pasa a señalar a {b}.',
		porque: 'La apuesta es sencilla: lo que se acaba de buscar se volverá a buscar pronto.',
		pregunta: DONDE_QUEDARA
	},
	'frente.sacaUltimo': {
		t: 'El encontrado pasa al frente. Primero sale de su sitio: era el último, así que el enlace de {a} pasa a ser nulo.',
		porque: 'La apuesta es sencilla: lo que se acaba de buscar se volverá a buscar pronto.',
		pregunta: DONDE_QUEDARA
	},
	'frente.enlaza': { t: 'El enlace de {valor} pasa a señalar a {primero}, que hasta ahora era el primero.' },
	'frente.cabeza': {
		t: 'Y la cabeza pasa a señalar a {valor}. Si se vuelve a buscar ahora, bastará una comparación.',
		porque: 'Lo que iba delante retrocede un puesto de golpe, sin mover los nodos uno a uno. Bastan tres cambios de enlace, por lejos que estuviera el encontrado.'
	},

	// Trasponer
	'trasponer.saca': {
		t: 'El encontrado adelanta un puesto y se cambia con {a}. Primero, el enlace de {a} se salta a {valor} y pasa a señalar a {b}.',
		porque: 'Una sola búsqueda no demuestra mucho. Con esta regla, para llegar al principio hay que ganárselo puesto a puesto.',
		pregunta: DONDE_QUEDARA
	},
	'trasponer.sacaUltimo': {
		t: 'El encontrado adelanta un puesto y se cambia con {a}. {valor} era el último, así que el enlace de {a} pasa a ser nulo.',
		porque: 'Una sola búsqueda no demuestra mucho. Con esta regla, para llegar al principio hay que ganárselo puesto a puesto.',
		pregunta: DONDE_QUEDARA
	},
	'trasponer.enlaza': { t: 'El enlace de {valor} pasa a señalar a {a}, que ahora irá detrás.' },
	'trasponer.engancha': {
		t: 'Y el enlace de {p} pasa a señalar a {valor}, que ha ganado un puesto.',
		porque: 'Para cambiar este enlace hay que saber quién iba antes de {a}, y en esta lista no se puede volver atrás. Por eso, al buscar, se llevan señalados los dos nodos de antes.'
	},
	'trasponer.cabeza': { t: 'Delante de {a} no había nadie, así que quien cambia es la cabeza: pasa a señalar a {valor}, que ya es el primero.' },

	// Por frecuencia
	'frecuencia.suma': { t: 'Cada nodo lleva la cuenta de las veces que lo han buscado. La de {valor} sube a {veces}.' },
	'frecuencia.quieto': {
		t: 'La cuenta de {a}, justo delante, es {suyas}. La de {valor} es {veces} y no la supera: se queda donde está.', caso: 'No lo supera',
		pregunta: SE_MUEVE
	},
	'frecuencia.saca': {
		t: 'La cuenta de {a}, justo delante, es {suyas}: {valor} tiene que adelantarlo. Sale de su sitio: el enlace de {a} se lo salta y pasa a señalar a {b}.', caso: 'Lo supera',
		pregunta: SE_MUEVE
	},
	'frecuencia.sacaUltimo': {
		t: 'La cuenta de {a}, justo delante, es {suyas}: {valor} tiene que adelantarlo. Sale de su sitio y, como era el último, el enlace de {a} pasa a ser nulo.', caso: 'Lo supera',
		pregunta: SE_MUEVE
	},
	'frecuencia.enlaza': {
		t: 'Volvemos a la cabeza en busca del primero con una cuenta menor que {veces}: es {b}, con {suyas}. El enlace de {valor} pasa a señalarlo.',
		porque: 'Los enlaces no dejan ir hacia atrás, así que el sitio se busca otra vez desde el principio.'
	},
	'frecuencia.engancha': { t: 'Y el enlace de {p} pasa a señalar a {valor}. La lista vuelve a ir de más a menos buscado.' },
	'frecuencia.cabeza': { t: 'Delante de {b} no había nadie: la cabeza pasa a señalar a {valor}, que ahora es el más buscado.' },

	// Varias búsquedas seguidas
	'serie.yaEsta': { t: 'Buscamos {valor}. Ya estaba el primero: cuesta 1 y no se mueve.' },
	'serie.yaEstaYSuma': { t: 'Buscamos {valor}. Ya estaba el primero: cuesta 1 y no se mueve. Su cuenta sube a {veces}.' },
	'serie.frente': { t: 'Buscamos {valor}. Estaba en la posición {puesto}: cuesta {puesto} y pasa al frente.' },
	'serie.trasponer': { t: 'Buscamos {valor}. Estaba en la posición {puesto}: cuesta {puesto} y se cambia con {a}.' },
	'serie.adelanta': { t: 'Buscamos {valor}. Estaba en la posición {puesto}: cuesta {puesto}. Su cuenta sube a {veces} y pasa a la posición {ahora}.' },
	'serie.quieto': { t: 'Buscamos {valor}. Estaba en la posición {puesto}: cuesta {puesto}. Su cuenta sube a {veces}, que no supera la de {a}: no se mueve.' },
	'serie.no': { t: 'Buscamos {valor}, que no está. Hay que mirarlos todos: cuesta {coste}.' },
	'serie.mejor': {
		t: 'Comparaciones en toda la serie: {gastadas}. Sin mover a nadie habrían sido {quieta}: la regla ha ahorrado {diferencia}.', caso: 'Sale a cuenta',
		porque: 'Estas reglas aciertan cuando unos pocos valores se llevan casi todas las búsquedas. Si todos se buscaran por igual y al azar, de media daría lo mismo el orden.'
	},
	'serie.peor': {
		t: 'Comparaciones en toda la serie: {gastadas}. Sin mover a nadie habrían sido {quieta}: esta vez la regla sale perdiendo por {diferencia}.', caso: 'Sale cara',
		porque: 'Ninguna regla acierta siempre. Todas suponen que lo que se ha buscado se volverá a buscar, y hay series en las que pasa justo lo contrario.'
	},
	'serie.igual': { t: 'Comparaciones en toda la serie: {gastadas}, las mismas que sin mover a nadie. Esta vez la regla no ha servido de nada.', caso: 'Empate' },

	// Eliminar
	'eliminar.no': { t: 'El enlace de {ultimo} es nulo: {valor} no está y no hay nada que quitar.' },
	'eliminar.salta': { t: 'Encontrado. El enlace de {a} se salta a {nodo} y pasa a señalar a {b}.', caso: 'En medio' },
	'eliminar.primero': { t: 'Encontrado: {nodo} es el primero. La cabeza pasa a señalar a {b}.', caso: 'El primero' },
	'eliminar.ultimo': { t: 'Encontrado: {nodo} es el último. El enlace de {a} pasa a ser nulo.', caso: 'El último' },
	'eliminar.unico': { t: 'Encontrado: {nodo} es el único. La cabeza pasa a ser nula.', caso: 'El único' },
	'eliminar.fin': { t: 'Se libera la memoria de {nodo}. {tamano|Queda|Quedan} {tamano} {tamano|nodo|nodos}. Al eliminar, nadie más se mueve.' },
	'eliminar.finVacia': { t: 'Se libera la memoria de {nodo}. La lista se queda vacía.' }
};
