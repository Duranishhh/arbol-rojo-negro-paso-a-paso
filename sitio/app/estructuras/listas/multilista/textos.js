const POR_NOMBRE = { t: 'Buscamos el sitio de {nodo} en la lista por nombre y toca mirar {actual}. ¿Qué haremos?', opciones: ['Seguir adelante', 'Parar: va justo delante'] };
const MISMA_EDAD = { t: '{nodo} y {actual} tienen {suya} años. A igual edad, va delante quien entró antes en la lista. ¿Qué haremos?', opciones: ['Seguir adelante', 'Parar: va justo delante'] };
const POR_EDAD = { t: '{nodo} tiene {edad} años y {actual}, {suya}. ¿Qué haremos en la lista por edad?', opciones: ['Seguir adelante', 'Parar: va justo delante'] };

export default {
	// ---- Dos órdenes ------------------------------------------------------------

	'vacia': { t: 'No hay ningún registro: las dos listas están vacías.' },
	'vaciar': { t: 'Las dos cabezas pasan a ser nulas. Ya no hay manera de llegar a ningún registro, así que se libera la memoria de todos.' },
	'lleno': { t: 'El dibujo admite {maximo} registros. En memoria cabrían más, pero aquí hay que eliminar alguno.' },

	'insertar.nuevo': {
		t: 'Se reserva un nodo para {nodo}, de {edad} años. Es uno solo, pero tiene dos enlaces: uno para la lista por nombre y otro para la lista por edad.',
		porque: 'También se podrían guardar dos listas con los datos copiados. Ocuparía el doble, y cada cambio habría que hacerlo en las dos copias sin olvidarse de ninguna.'
	},
	'insertar.unico': { t: 'No hay nadie más: las dos listas empiezan y acaban en {nodo}, y las dos cabezas señalan a su nodo.', caso: 'Listas vacías' },

	'nombre.sigue': { t: '{actual} va antes que {nodo} en el abecedario: el sitio está más adelante.', pregunta: POR_NOMBRE },
	'nombre.para': { t: '{actual} va después que {nodo} en el abecedario: {nodo} entra justo delante.', pregunta: POR_NOMBRE },
	'nombre.seAcaba': { t: 'Detrás de {ultimo} no queda nadie: {nodo} va al final de la lista por nombre.' },
	'nombre.repetido': { t: 'Ya hay un registro de {actual}. El nombre sirve para distinguir a cada persona, así que no puede repetirse.', caso: 'Nombre repetido' },
	'insertar.descarta': { t: 'El nodo de {nombre} se descarta. Aún no lo señalaba nadie, así que las listas están como antes.' },

	'edad.sigue': { t: '{actual} tiene {suya} años, menos que los {edad} de {nodo}: el sitio está más adelante.', pregunta: POR_EDAD },
	'edad.igual': {
		t: '{actual} también tiene {suya} años. A igual edad, va delante quien entró antes en la lista: {nodo} va detrás.', pregunta: MISMA_EDAD,
		porque: 'Las edades sí pueden repetirse. Hay que decidir qué se hace entonces, y hacerlo siempre igual.'
	},
	'edad.para': { t: '{actual} tiene {suya} años, más que los {edad} de {nodo}: {nodo} entra justo delante.', pregunta: POR_EDAD },
	'edad.seAcaba': { t: 'Detrás de {ultimo} no queda nadie: {nodo} va al final de la lista por edad.' },

	'enganchar.suSiguiente': {
		t: 'En la lista {lista}, el enlace de {nodo} señala a {b}.',
		porque: 'Se empieza por el enlace del nodo que entra: en esta lista aún no lo señala nadie, así que tocarlo no estropea nada.'
	},
	'enganchar.enMedio': { t: 'Y el enlace de {a} pasa a señalar a {nodo}. En la lista {lista} ya está en su sitio, entre {a} y {b}.', caso: 'En medio' },
	'enganchar.primero': { t: 'Delante no hay nadie: la lista {lista} empieza ahora en {nodo}.', caso: 'Al principio' },
	'enganchar.alFinal': { t: 'En la lista {lista}, el enlace de {a} pasa a señalar a {nodo}. El de {nodo} se queda nulo, porque detrás no hay nadie.', caso: 'Al final' },

	'insertar.falta': {
		t: 'Por nombre ya se encuentra a {nodo}, pero la lista por edad aún no sabe que existe. Hay que buscarle sitio también ahí.',
		porque: 'Es el error más típico: enlazar en una lista y olvidarse de la otra. No falla nada en el momento, pero quien recorra por edad no verá a {nodo}.',
		pregunta: { t: '{nodo} ya está en la lista por nombre. ¿Queda algo por hacer?', opciones: ['No, ya forma parte de la estructura', 'Sí, buscarle sitio en la lista por edad'] }
	},
	'insertar.fin': {
		t: '{nodo} está en las dos listas y sigue siendo un solo nodo. Registros: {total}.',
		porque: 'Su puesto por nombre no tiene nada que ver con su puesto por edad. Por eso ha habido que buscar dos veces.'
	},

	'buscar.sigue': { t: 'Buscamos a {nombre} por la lista de nombres. {actual} va antes: seguimos.' },
	'buscar.si': { t: 'Aquí está {nodo}. Hemos llegado siguiendo la lista por nombre.' },
	'buscar.sePasa': { t: '{actual} ya va después que {nombre} en el abecedario: si estuviera, habría salido antes. No está.' },
	'buscar.no': { t: 'Se acaba la lista y {nombre} no ha salido: no está.' },

	'quitar.enMedio': { t: 'En la lista {lista}, el enlace de {a} salta por encima de {nodo} y señala a {b}.', caso: 'En medio' },
	'quitar.ultimo': { t: 'La lista {lista} acababa en {nodo}. Ahora acaba en {a}, y su enlace pasa a ser nulo.', caso: 'Al final' },
	'quitar.primero': { t: 'La lista {lista} empezaba en {nodo}. Ahora su cabeza señala a {b}.', caso: 'Al principio' },
	'quitar.unico': { t: 'En la lista {lista} solo estaba {nodo}: su cabeza pasa a ser nula.', caso: 'El único nodo' },

	'eliminar.falta': {
		t: 'La lista por edad todavía pasa por {nodo}. Si borráramos ya el nodo, esa lista llevaría a un sitio que no existe.',
		pregunta: { t: '{nodo} ha salido de la lista por nombre. ¿Se puede borrar ya?', opciones: ['Sí, ya nadie lo señala', 'No, sigue en la lista por edad'] },
		porque: 'Un nodo solo se puede borrar cuando ha salido de todas las listas en las que estaba.'
	},
	'anterior.noEs': {
		t: 'Por edad, el siguiente de {a} es {b}. Buscamos a quien señala a {nodo}: seguimos.',
		porque: 'Al buscar a {nodo} por su nombre hemos visto quién va delante en esa lista, pero no quién va delante por edad. Para no tener que recorrer, muchas multilistas guardan también un enlace al anterior en cada lista.'
	},
	'anterior.es': { t: 'Por edad, el siguiente de {a} es {nodo}: este es el enlace que hay que cambiar.' },
	'eliminar.fin': { t: '{nodo} ya no está en ninguna lista: se libera su memoria. Registros que quedan: {total}.' },

	'cambiar.igual': { t: '{nodo} ya tiene {edad} años: no hay nada que cambiar.' },
	'cambiar.empieza': {
		t: '{nodo} va a pasar de {vieja} a {edad} años. Su nombre no cambia, así que la lista por nombre se queda como está. Solo hay que recolocar su nodo en la lista por edad.',
		pregunta: { t: 'Vamos a cambiar la edad de {nodo}: de {vieja} a {edad} años. ¿Qué lista habrá que tocar?', opciones: ['Solo la lista por edad', 'Solo la lista por nombre', 'Las dos'] }
	},
	'cambiar.dato': {
		t: 'Ya fuera de la lista por edad, el enlace de {nodo} queda nulo y sus {vieja} años pasan a ser {edad}. Ahora toca buscarle sitio.',
		porque: 'Si se cambiara la edad sin sacarlo antes, la lista quedaría desordenada, y buscar en ella daría respuestas equivocadas.'
	},
	'cambiar.fin': { t: '{nodo} ya está en el puesto que le toca con {edad} años. En la lista por nombre no se ha tocado ni un enlace.' },

	'listar.visita': { t: '{actual}. En la lista {lista}, su enlace lleva a {siguiente}.' },
	'listar.ultimo': { t: '{actual}. En la lista {lista}, su enlace es nulo: la lista acaba aquí.' },
	'listar.fin.nombre': { t: 'Orden por nombre: {nombres}. No ha hecho falta ordenar nada: los enlaces ya llevan ese orden.' },
	'listar.fin.edad': {
		t: 'Orden por edad: {nombres}. {total|Es el mismo nodo|Son los mismos nodos} que por nombre, {total|visto|recorridos} por el otro enlace.',
		porque: 'Con una sola lista habría que elegir un orden, y para sacar el otro habría que ordenar cada vez.'
	},

	// ---- Alumnos y asignaturas -----------------------------------------------------

	'cruzada.vaciar': { t: 'Todas las listas están vacías. Los alumnos y las asignaturas siguen, pero sus enlaces son nulos.' },

	'lista.vacia': { t: 'La lista de {dueno} está vacía: {buscado} será el primer nodo.', caso: 'Lista vacía' },
	'lista.sigue': { t: 'En la lista de {dueno}, {actual} va antes que {buscado}: seguimos.', porque: 'Todas las listas van en orden alfabético. Así se sabe cuándo se puede dejar de buscar.' },
	'lista.para': { t: 'En la lista de {dueno}, {actual} ya va después que {buscado}. Así que {buscado} no está, y su sitio es justo delante.' },
	'lista.seAcaba': { t: 'Detrás de {ultimo} no hay nada más en la lista de {dueno}: {buscado} no está, y su sitio es el final.' },
	'lista.esta': { t: 'En la lista de {dueno} está {buscado}: es el nodo que guarda un {nota}.' },

	'apuntar.empieza': { t: 'Vamos a apuntar a {quien} en {donde}. Primero recorremos la lista de {quien}, por si ya estaba y para saber dónde va.' },
	'apuntar.nuevo': {
		t: 'Se reserva un nodo que une a {quien} con {donde} y guarda la nota: {nota}. Es uno solo, con un enlace para cada lista.',
		porque: 'La nota no es solo de {quien} ni solo de {donde}: es de los dos a la vez. Por eso tiene un nodo propio en lugar de estar en uno de ellos.'
	},
	'apuntar.yaEstaba': { t: '{quien} ya estaba en {donde}. No se crea otro nodo: su nota pasa de {antes} a {nota}, y no se toca ningún enlace.', caso: 'Ya estaba' },
	'apuntar.igual': { t: '{quien} ya estaba en {donde} con un {nota}: no hay nada que cambiar.', caso: 'Ya estaba' },
	'apuntar.falta': {
		t: 'La lista de {quien} ya incluye {donde}, pero la lista de {donde} no incluye a {quien}. Falta la otra mitad.',
		pregunta: { t: 'El nodo ya está en la lista de {quien}. ¿Queda algo por hacer?', opciones: ['No, ya se llega hasta él', 'Sí, ponerlo en la lista de {donde}'] }
	},
	'apuntar.fin': { t: '{nodo} está en las dos listas. Se llega igual saliendo de {quien} que saliendo de {donde}.' },

	'cruzada.enMedio': { t: 'Y en la lista de {dueno}, el enlace de {a} pasa a señalar a {nodo}, que queda entre {a} y {b}.', caso: 'En medio' },
	'cruzada.alFinal': { t: 'En la lista de {dueno}, el enlace de {a} pasa a señalar a {nodo}. El de {nodo} se queda nulo, porque detrás no hay nada.', caso: 'Al final' },
	'cruzada.primero': { t: 'Delante no hay nada: el enlace de {dueno} señala ahora a {nodo}.', caso: 'Al principio' },

	'borrar.empieza': { t: 'Vamos a borrar a {quien} de {donde}. Primero hay que encontrar su nodo, siguiendo la lista de {quien}.' },
	'borrar.vacia': { t: 'El enlace de {dueno} es nulo: su lista está vacía.' },
	'borrar.para': { t: 'En la lista de {dueno}, {actual} ya va después que {buscado}: si {buscado} estuviera, habría salido antes.' },
	'borrar.seAcaba': { t: 'Detrás de {ultimo} no hay nada más en la lista de {dueno}, y {buscado} no ha salido.' },
	'borrar.noEsta': { t: '{quien} no está en {donde}: no hay nada que borrar.' },
	'borrar.falta': {
		t: 'La lista de {donde} todavía pasa por ese nodo. Hay que sacarlo también de ahí antes de borrarlo.',
		pregunta: { t: 'El nodo ha salido de la lista de {quien}. ¿Se puede borrar ya?', opciones: ['Sí, ya no lo señala nadie', 'No, sigue en la lista de {donde}'] }
	},
	'cruzada.anteriorNo': { t: 'En la lista de {dueno}, el siguiente de {actual} no es {buscado}: seguimos.' },
	'cruzada.anteriorEs': { t: 'En la lista de {dueno}, el siguiente de {actual} es {buscado}: este es el enlace que hay que cambiar.' },
	'cruzada.salta': { t: 'En la lista de {dueno}, el enlace de {a} salta por encima de {nodo} y señala a {b}.', caso: 'En medio' },
	'cruzada.quitaUltimo': { t: 'La lista de {dueno} acababa en {nodo}. Ahora acaba en {a}, y su enlace pasa a ser nulo.', caso: 'Al final' },
	'cruzada.quitaPrimero': { t: 'La lista de {dueno} empezaba en {nodo}. Ahora el enlace de {dueno} señala a {b}.', caso: 'Al principio' },
	'cruzada.quitaUnico': { t: 'En la lista de {dueno} solo estaba {nodo}: el enlace de {dueno} pasa a ser nulo.', caso: 'El único nodo' },
	'borrar.fin': { t: '{nodo} ya no está en ninguna lista: se libera su memoria. Lo demás que hubiera en las listas de {quien} y de {donde} sigue igual.' },

	'recorrer.nadie': { t: 'El enlace de {dueno} es nulo: su lista está vacía.' },
	'recorrer.primero': { t: 'El enlace de {dueno} lleva directamente al primero de su lista: {actual}, con un {nota}.' },
	'recorrer.siguiente': { t: 'El siguiente en la lista de {dueno} es {actual}, con un {nota}.' },
	'recorrer.fin.alumno': { t: 'El último enlace es nulo. Asignaturas de {dueno}: {nombres}. Solo hemos pasado por sus nodos.' },
	'recorrer.fin.asignatura': {
		t: 'El último enlace es nulo. Alumnos de {dueno}: {nombres}. No ha hecho falta mirar las listas de cada alumno.',
		porque: 'Si solo hubiera listas por alumno, habría que recorrerlas todas para saber quién está en {dueno}. El segundo enlace de cada nodo está justo para esto.'
	}
};
