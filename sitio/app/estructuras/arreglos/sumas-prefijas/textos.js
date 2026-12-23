const CUANTO_VALE = 'La casilla anterior guarda {anterior} y el valor nuevo es {valor}. ¿Qué va en la casilla {casilla}?';

export default {
	// ---- Sumas
	'construir.copia': {
		t: 'Debajo va otra fila, la de las sumas, con una casilla en cada raya que separa dos valores y otra en cada extremo. En total, {casillas}.',
		porque: 'Cada casilla de abajo guardará la suma de todo lo que hay a la izquierda de su raya. Por eso hay una más que valores: la primera raya no tiene nada delante, y la última lo tiene todo.'
	},
	'construir.cero': { t: 'La primera es 0, porque a la izquierda de su raya no hay ningún valor.' },
	'acumular.suma': {
		t: '{anterior} + {sumando} = {suma}: a lo que ya sumaba la casilla anterior se le añade un valor más.',
		porque: 'No hace falta volver a sumar desde el principio. La casilla de antes ya tiene todo lo demás.',
		pregunta: { t: CUANTO_VALE }
	},
	'acumular.resto': { t: 'Y así las que quedan, de la {primera} a la {ultima}: cada una es la anterior más el valor que tiene entre medias.' },
	'construir.fin': {
		t: 'Ya están todas. La última, {total}, es la suma del arreglo entero.',
		porque: 'Solo ha hecho falta una suma por valor, y se hace una única vez. A partir de aquí, sumar cualquier tramo es una resta.'
	},

	'sumar.pide': {
		t: 'Queremos la suma desde la posición {desde} hasta la {hasta}. No hace falta pasar por todas: bastan dos casillas de abajo.'
	},
	'sumar.pideUno': { t: 'El tramo más corto que hay: solo la posición {desde}. La cuenta es la misma, con dos casillas de abajo.', caso: 'Un solo valor' },
	'sumar.hasta': {
		t: 'En la raya donde acaba el tramo, la casilla {siguiente} guarda {final}: todo lo que hay desde el principio hasta ahí.',
		porque: 'La casilla 0 no suma ningún valor, la 1 suma el primero, la 2 suma los dos primeros… Van una por delante: la {hasta} dejaría fuera la posición {hasta}, y la {siguiente} ya la incluye.',
		pregunta: { t: 'El tramo acaba en la posición {hasta}, y esa también cuenta. ¿Qué casilla de abajo la incluye?', opciones: ['La {hasta}, que guarda {corta}', 'La {siguiente}, que guarda {final}'] }
	},
	'sumar.desde': { t: 'Pero ahí sobra lo que va delante del tramo. Lo dice la raya donde empieza: la casilla {desde} guarda {antes}.' },
	'sumar.desdeCero': {
		t: 'El tramo empieza en la posición 0: delante no hay nada que quitar. La casilla 0 guarda un 0, y la cuenta sale igual.', caso: 'Desde el principio',
		porque: 'Para esto está esa casilla de más. Sin ella habría que tratar aparte los tramos que empiezan en 0.'
	},
	'sumar.resta': {
		t: '{final} − {resta} = {total}. Eso suma el tramo, y solo hemos mirado dos casillas.',
		porque: 'Da igual que el tramo tenga tres valores o tres millones: siempre es una resta. Funciona porque lo que se sumó de más se puede quitar. Con el mínimo no valdría: no hay manera de «restar» un mínimo.'
	},

	'cambiar.igual': { t: 'En la posición {posicion} ya había un {valor}: no cambia nada, ni arriba ni abajo.' },
	'cambiar.valor': {
		t: 'En la posición {posicion} ponemos {valor} en lugar de {viejo}. {cuantas|La suma que lo incluía, la de su derecha, ya no vale|Las sumas que lo incluían, las de su derecha, ya no valen}.',
		porque: 'Cada suma cuenta todo lo que tiene a su izquierda, así que un solo valor está dentro de muchas a la vez.',
		pregunta: { t: 'Cambia el valor de la posición {posicion}. ¿Qué casillas de abajo dejan de valer?', opciones: ['Solo la que tiene al lado', 'Todas las de su derecha', 'Todas, también las de su izquierda'] }
	},
	'cambiar.fin': {
		t: 'Las sumas vuelven a ser ciertas. Por un solo cambio, hemos rehecho {cuantas} {cuantas|casilla|casillas}.',
		porque: 'Por eso las sumas prefijas son para datos que casi no cambian. Si cambian a menudo, el árbol de Fenwick guarda sumas más cortas y solo rehace unas pocas.'
	},

	// ---- Diferencias
	'dif.copia': { t: 'Debajo van las diferencias, una en cada raya: cuánto se sube o se baja al pasar de un valor al siguiente.' },
	'dif.primera': { t: 'El primero no tiene a nadie delante. Su diferencia es él mismo, {valor}: lo que hay desde cero hasta él.' },
	'dif.resta': { t: 'De {anterior} a {valor} hay {cambio}. Eso va en la casilla {posicion}, en la raya que los separa.' },
	'dif.resto': { t: 'Y así las que quedan, de la {primera} a la {ultima}. Empezando por la izquierda y sumando diferencias, se vuelve a cualquier valor.' },

	'tramo.cero': { t: 'Sumar 0 no cambia nada: no hay nada que apuntar.' },
	'tramo.pide': {
		t: 'Queremos aplicar {cambio} a todos los valores de la posición {desde} a la {hasta}. Los valores no los tocamos: el cambio se apunta en las diferencias.'
	},
	'tramo.pideUno': { t: 'Queremos aplicar {cambio} solo a la posición {desde}. Se hace igual que con un tramo largo: en las diferencias de sus bordes.', caso: 'Un solo valor' },
	'tramo.entra': {
		t: 'Al entrar en el tramo aplicamos {cambio}: la diferencia de la casilla {desde} queda en {queda}. Al sumar diferencias, el cambio llega a todos los valores desde ahí hasta el final.',
		porque: 'Dentro del tramo todos cambian lo mismo, así que la distancia entre ellos sigue igual. Solo cambia al cruzar los bordes.',
		pregunta: { t: 'Vamos a aplicar {cambio} a las posiciones de la {desde} a la {hasta}. ¿Qué diferencias cambian?', opciones: ['Las de todas esas posiciones', 'Solo la de entrar en el tramo y la de salir'] }
	},
	'tramo.sale': {
		t: 'Al salir hay que deshacerlo: en la casilla {salida} aplicamos {contrario} y queda en {queda}. Los de detrás se quedan como estaban.',
		porque: 'Los valores del tramo todavía no se han tocado; por eso salen atenuados. Se pondrán al día todos juntos, con una sola pasada.'
	},
	'tramo.sinSalida': {
		t: 'El tramo llega hasta el último valor. Detrás no hay nadie que deba quedarse como estaba, así que con un cambio basta.', caso: 'Hasta el final'
	},

	'reconstruir.nada': { t: 'No hay ningún cambio pendiente: los valores de arriba ya están al día.' },
	'reconstruir.inicio': { t: 'Toca poner al día los valores. Vamos de izquierda a derecha: cada uno es el anterior más su diferencia.' },
	'reconstruir.igual': { t: 'Vamos de izquierda a derecha: cada valor es el anterior más su diferencia. Hasta la posición {anterior} sale lo mismo que había.' },
	'reconstruir.primero': { t: 'El primero es su propia diferencia: {valor}.' },
	'reconstruir.suma': {
		t: '{anterior} {signo} {diferencia} = {valor}. La posición {posicion} ya está al día.',
		pregunta: { t: 'El valor anterior es {anterior}. ¿Cuánto vale ahora la posición {posicion}?' }
	},
	'reconstruir.mismo': { t: 'La diferencia es 0, así que la posición {posicion} vale lo mismo que la anterior: {valor}.' },
	'reconstruir.resto': { t: 'De la posición {siguiente} en adelante sale lo que ya había: lo que cambió al entrar en los tramos se deshizo al salir.' },
	'reconstruir.fin': {
		t: 'Todos al día. Una sola pasada ha resuelto {pendientes} {pendientes|suma pendiente|sumas pendientes}.',
		porque: 'Se podrían haber apuntado mil sumas antes de esta pasada, y habría costado lo mismo. Ahí está la ventaja: primero se apunta todo y se acumula una sola vez.'
	},

	'leer.alDia': { t: 'No hay ningún cambio pendiente, así que basta con mirar arriba: la posición {posicion} vale {valor}.' },
	'leer.pide': {
		t: '¿Cuánto vale ahora la posición {posicion}? Hay cambios pendientes y no nos fiamos de lo de arriba: hay que sumar las diferencias desde la primera hasta la suya.'
	},
	'leer.primera': { t: 'Delante de la primera no hay ninguna otra: vale lo que dice su diferencia, {valor}.' },
	'leer.total': {
		t: '{cuenta} = {total}. Eso vale la posición {posicion}. Hemos mirado {miradas} {miradas|casilla|casillas}.',
		porque: 'Es el precio del truco. Aplicar un cambio a un tramo cuesta dos casillas, pero saber un valor obliga a pasar por todas las de delante. Con las sumas prefijas pasa justo lo contrario.'
	},

	// ---- Plano
	'plano.bordes': {
		t: 'La tabla de sumas lleva una fila y una columna de más, llenas de ceros. Las demás guardarán todo lo que hay por encima y a su izquierda.',
		porque: 'Son el mismo truco que la casilla 0 de antes: gracias a esos ceros, los rectángulos pegados al borde no son un caso aparte.'
	},
	'plano.primeraFila': { t: 'La primera fila de valores no tiene nada por encima. Es una suma normal: lo de la izquierda más el valor nuevo.' },
	'plano.primeraColumna': { t: 'Al empezar la fila siguiente pasa lo mismo hacia abajo: {arriba} de encima más su valor, {valor}, hacen {suma}.' },
	'plano.vecinas': {
		t: 'La siguiente aprovecha dos sumas que ya están hechas. Juntamos la de encima, {arriba}, y la de la izquierda, {izquierda}.'
	},
	'plano.repetida': {
		t: 'Las dos incluían la esquina, que suma {esquina}: está contada dos veces. Quitamos una.',
		pregunta: { t: 'Hemos juntado lo de encima y lo de la izquierda. ¿Qué hay que arreglar antes de añadir el valor nuevo?', opciones: ['Nada: ya está todo contado una vez', 'La esquina, que está contada dos veces'] }
	},
	'plano.valor': { t: 'Y falta el valor de esta casilla, {valor}. El total es {suma}, con cada valor contado una sola vez.' },
	'plano.fila': { t: 'La fila {fila} de las sumas se completa con la misma cuenta en cada casilla: encima, más izquierda, menos esquina, más el valor.' },
	'plano.lista': { t: 'La tabla está completa. La última casilla, {total}, es la suma de todos los valores.' },

	'rectangulo.pide': {
		t: 'Queremos la suma de un rectángulo: filas de la {arriba} a la {abajo}, columnas de la {izquierda} a la {derecha}. Basta con unas pocas casillas de la otra tabla.'
	},
	'rectangulo.todo': {
		t: 'La casilla de la fila {fila}, columna {columna}, guarda {todo}: todo lo que hay desde el principio hasta la última casilla del rectángulo.'
	},
	'rectangulo.encima': { t: 'Sobra lo que hay por encima. Lo dice la casilla de la fila {fila}, columna {columna}: quitamos {encima}.' },
	'rectangulo.sinEncima': { t: 'Por encima del rectángulo no hay nada: su casilla está en la fila de los ceros, y quitar {encima} no cambia la cuenta.', caso: 'Pegado al borde' },
	'rectangulo.lado': {
		t: 'Lo que hay a la izquierda tampoco es del rectángulo. Lo dice la casilla de la fila {fila}, columna {columna}: quitamos {lado}.'
	},
	'rectangulo.sinLado': { t: 'A la izquierda del rectángulo no hay nada: su casilla está en la columna de los ceros, y quitar {lado} no cambia la cuenta.', caso: 'Pegado al borde' },
	'rectangulo.esquina': {
		t: 'La esquina estaba en los dos trozos, así que la hemos quitado dos veces. Devolvemos una: {esquina}.',
		porque: 'Lo de encima y lo de la izquierda se pisan justo en ese rincón. Es la misma cuenta que al contar cuánta gente habla inglés o francés: si se suman los dos grupos, quien habla ambos se cuenta dos veces.',
		pregunta: { t: 'Hemos quitado lo de encima y lo de la izquierda. ¿Ya está?', opciones: ['Sí: queda justo el rectángulo', 'No: la esquina se ha quitado dos veces', 'No: falta quitar también la esquina'] }
	},
	'rectangulo.sinEsquina': { t: 'Aquí no hay ninguna esquina que se haya quitado dos veces: la cuarta casilla es un {esquina}.', caso: 'Pegado al borde' },
	'rectangulo.total': {
		t: '{todo} − {encima} − {lado} + {esquina} = {total}. Eso suma el rectángulo, mirando solo cuatro casillas.',
		porque: 'Sería igual con un rectángulo de un millón de casillas. Las cámaras lo usan para encontrar caras: suman miles de recuadros por imagen sin repasar sus puntos.'
	},

	'cambiar.yaEstaba': { t: 'En la fila {fila}, columna {columna}, ya había un {valor}: no cambia nada.' },
	'plano.cambia': {
		t: 'En la fila {fila}, columna {columna}, ponemos {valor} en lugar de {viejo}. Dejan de valer todas las sumas que lo incluían: las de debajo y a la derecha.'
	},
	'plano.rehace': { t: 'Con la misma cuenta de siempre, las sumas vuelven a ser ciertas. Por un solo cambio, hemos rehecho {cuantas} {cuantas|casilla|casillas}.' }
};
