const QUIEN_EMPIEZA = 'Todos los valores, desde la posición {posicion} hasta el último, tienen que moverse un sitio a la derecha. ¿Quién se mueve primero?';
const DONDE_PARA = { t: 'La búsqueda se ha parado en la posición {posicion}, y el tamaño es {tamano}. ¿Estaba el {valor}?', opciones: ['Sí, es un valor guardado', 'No, es el centinela'] };

const Y_LAS_LIBRES = { t: 'Ya se han mirado todos los valores guardados y quedan casillas libres. ¿Qué toca?', opciones: ['Parar: el {valor} no está', 'Mirar también las casillas libres'] };
const DONDE_ACABA = 'La búsqueda acaba donde acaba el tamaño. En las casillas libres puede quedar alguna copia vieja, pero esas ya no cuentan.';

export default {
	'vacio': { t: 'El arreglo está vacío: con tamaño 0 no hay nada que leer, cambiar, buscar ni quitar. Primero hay que insertar algún valor.', caso: 'Vacío' },
	'vaciar': {
		t: 'El tamaño pasa a 0 y con eso basta: ya no cuenta ninguna casilla.',
		porque: 'No hace falta borrar nada. Los valores de antes se quedan dentro, atenuados en el dibujo, hasta que otros se escriban encima.'
	},
	'lleno': {
		t: 'El {valor} no cabe: las {capacidad} casillas están ocupadas y un arreglo no puede crecer.', caso: 'Lleno',
		porque: 'Las casillas se piden todas juntas al principio y lo que viene detrás puede ser de otro. Para tener más sitio hay que pedir otro arreglo mayor y copiarlo todo.'
	},

	'insertar.fuera': {
		t: 'El {valor} no puede ir a la posición {posicion}: dejaría un hueco en medio. La más lejana que vale ahora es la {limite}.', caso: 'Dejaría un hueco',
		porque: 'Los valores van seguidos desde la posición 0, y el tamaño dice cuántos son. Si hubiera un hueco, contaría como un valor más.'
	},
	'insertar.vacio': { t: 'El arreglo está vacío, así que {valor} va en la posición {posicion}, la primera de todas.', caso: 'El primero' },
	'insertar.final': { t: '{valor} va detrás del último, en la posición {posicion}. Está libre: nadie tiene que moverse.', caso: 'Al final' },
	'insertar.ocupada': {
		t: '{valor} va en la posición {posicion}, pero ahí está {ocupante}. Para hacerle sitio hay que mover {cuantos} {valores} un sitio a la derecha.', caso: 'Hacer sitio'
	},
	'insertar.ultimo': {
		t: 'Empieza el último: {dato} se copia en la posición {a}, que está libre. En la {de} queda una copia vieja que ya no sirve.',
		porque: 'Se va de derecha a izquierda. Si empezara cualquier otro, caería encima de su vecino antes de que se hubiera apartado, y ese valor se perdería.',
		pregunta: { t: QUIEN_EMPIEZA, opciones: ['{ocupante}, el de la posición {posicion}', '{dato}, el último'] }
	},
	'insertar.soloUno': { t: 'Detrás de {dato} no hay nadie, así que basta con moverlo a él: se copia en la posición {a}, que está libre. En la {de} queda una copia vieja que ya no sirve.' },
	'correr': { t: 'Le toca a {dato}. Se copia en la posición {a}, encima de la copia vieja de {pisado}.' },
	'insertar.guarda': { t: '{valor} se guarda en la posición {posicion}. Solo falta anotar que hay uno más.' },
	'insertar.tapa': { t: 'Ya hay sitio. {valor} se guarda en la posición {posicion}, encima de la copia vieja de {pisado}.' },
	'insertar.tamano': {
		t: 'El tamaño sube a {tamano}, así que la casilla {ultima} ya cuenta. En total, {movidos} {movimientos}.',
		porque: 'Al insertar al final no se mueve nadie; al insertar al principio se mueven todos. Lo que cuesta depende de cuántos haya detrás.'
	},

	'eliminar.saca': {
		t: '{valor} sale de la posición {posicion}. Lo que queda en su casilla es una copia vieja, y hay que taparla.',
		porque: 'No puede quedarse un hueco en medio: el arreglo solo sabe que cuentan las primeras casillas, todas seguidas.'
	},
	'eliminar.elUltimo': { t: '{valor} es el último, así que sale sin que nadie tenga que moverse.', caso: 'El último' },
	'eliminar.vecino': {
		t: 'Empieza su vecino: {dato} se copia en la posición {a}, encima de la copia vieja de {pisado}.', caso: 'Conservar el orden',
		porque: 'Aquí se va de izquierda a derecha, al revés que al insertar. Cada uno ocupa una casilla que acaba de quedar libre, y así no se pierde ninguno.',
		pregunta: { t: 'Hay que tapar la posición {a} moviendo a los demás un sitio a la izquierda. ¿Quién se mueve primero?', opciones: ['{dato}, el vecino de al lado', '{ultimo}, el último'] }
	},
	'eliminar.unico': {
		t: 'Detrás solo queda {dato}: se copia en la posición {a}, encima de la copia vieja de {pisado}.', caso: 'Solo uno detrás',
		porque: 'El vecino es también el último, así que las dos formas de eliminar hacen lo mismo y el orden no cambia.'
	},
	'eliminar.salta': {
		t: 'El último, {ultimo}, salta a la posición {a} y la tapa. Los demás ni se enteran.', caso: 'Sin conservar el orden',
		porque: 'Basta un movimiento, en vez de mover a todos los de detrás. A cambio, {ultimo} se cuela delante de otros que iban antes: solo vale si el orden da igual.',
		pregunta: { t: 'Aquí el orden da igual. ¿Quién tapa la posición {a} con menos trabajo?', opciones: ['{vecino}, y detrás de él todos los demás', '{ultimo}, el último, y nadie más'] }
	},
	'eliminar.tamano': {
		t: 'El tamaño baja a {tamano}, así que lo que queda en la posición {posicion}, una copia de {sobra}, ya no cuenta. En total, {movidos} {movimientos}.',
		porque: 'No hace falta borrar esa copia. La próxima vez que se inserte algo, se escribirá encima.'
	},

	'posicion.noExiste': {
		t: 'La posición {posicion} no existe: con {capacidad} casillas, contando desde 0, la última es la {ultima}.', caso: 'Fuera del arreglo',
		porque: 'Es el despiste más corriente con los arreglos. Como se cuenta desde 0, la última posición siempre es una menos que la capacidad.'
	},
	'posicion.libre': {
		t: 'La casilla {posicion} existe, pero está libre. El tamaño es {tamano}: la última posición con un valor es la {ultima}.', caso: 'Casilla libre',
		porque: 'Dentro puede haber restos de algo que ya se quitó. Lo único que dice qué casillas cuentan es el tamaño.'
	},
	'leer': {
		t: 'Vamos directos a la posición {posicion}, sin mirar ninguna otra. Guarda {valor}.',
		porque: 'Las casillas son iguales y están seguidas, así que una cuenta corta dice dónde empieza cada una. En la variante «Direcciones» se ve esa cuenta.'
	},
	'escribir.llega': { t: 'Vamos directos a la posición {posicion}. {valor} va a ocupar el sitio de {viejo}.' },
	'escribir.cambia': { t: '{valor} se escribe encima de {viejo}, que se pierde. Nadie se mueve y el tamaño no cambia.' },

	'buscar.inicio': { t: 'Buscamos {valor}. Los valores no siguen ningún orden, así que puede estar en cualquier sitio: toca mirar desde el principio.' },
	'buscar.distinto': { t: 'En la posición {posicion} está {actual}: no es {valor}.' },
	'buscar.si': {
		t: 'En la posición {posicion} está {valor}. No hace falta seguir: ha bastado con mirar {miradas} {casillas}.', caso: 'Encontrado',
		porque: 'Si el valor estuviera repetido, este sería el primero de todos, porque se mira de izquierda a derecha.'
	},
	'buscar.no': {
		t: 'Hemos mirado {miradas} {casillas} y ya no quedan más valores: el {valor} no está.', caso: 'No está',
		porque: DONDE_ACABA, pregunta: Y_LAS_LIBRES
	},
	'buscar.soloCopia': {
		t: 'No quedan más valores: el {valor} no está. Lo que se ve en la posición {copia} es una copia vieja, fuera del tamaño, y no cuenta.', caso: 'No está',
		porque: DONDE_ACABA, pregunta: Y_LAS_LIBRES
	},

	'centinela.lleno': { t: 'El centinela necesita una casilla libre y las {capacidad} están ocupadas. Buscamos de la forma normal.', caso: 'Sin sitio para el centinela' },
	'centinela.pone': {
		t: 'Antes de buscar escribimos un {valor} de más en la primera casilla libre, la {posicion}. Es el centinela: si no aparece antes, la búsqueda se parará ahí.',
		porque: 'Al buscar de la forma normal hay que preguntar en cada casilla dos cosas: si es el valor y si quedan más. Con el centinela, la segunda pregunta solo se hace una vez, al parar.'
	},
	'centinela.si': { t: 'Nos paramos en la posición {posicion}, donde está {valor}. Como el tamaño es {tamano}, es uno de los guardados y no el centinela.', caso: 'Encontrado', pregunta: DONDE_PARA },
	'centinela.no': { t: 'Nos paramos en la posición {posicion}, que es la del centinela: {valor} no estaba entre los guardados.', caso: 'No está', pregunta: DONDE_PARA },

	'memoria.base': {
		t: 'Queremos llegar a la posición {posicion}. El arreglo solo recuerda dónde empieza, la base: la dirección {base}. Lo demás se calcula.',
		porque: 'La memoria es una fila larguísima de bytes numerados. El número de cada byte es su dirección.'
	},
	'memoria.sinSalto': {
		t: 'Delante de la posición 0 no hay ningún valor. No hay nada que saltar: empieza justo en la base, {base}.', caso: 'La primera',
		porque: 'Por eso se cuenta desde 0: la posición dice cuántos valores hay delante, y delante del primero no hay ninguno.'
	},
	'memoria.salto': {
		t: 'Delante de la posición {posicion} hay {posicion} {valores}. Cada uno ocupa {bytes} bytes, así que hay que saltar {salto} bytes.',
		porque: 'Todos ocupan lo mismo, así que basta multiplicar los que hay delante por lo que ocupa cada uno: {posicion} × {bytes} = {salto}. No hay que pasar por ninguno.',
		pregunta: { t: 'Cada valor ocupa {bytes} bytes. ¿Cuántos bytes hay que saltar desde la base para llegar a la posición {posicion}?', opciones: ['{a}', '{b}', '{c}'] }
	},
	'memoria.lee': {
		t: '{base} + {salto} = {direccion}. Ahí empieza la posición {posicion}: leemos sus {bytes} bytes y sale {valor}.',
		porque: 'Son una multiplicación y una suma, sea la posición 3 o la tres millones. Por eso leer cualquier posición cuesta siempre lo mismo.'
	},
	'memoria.escribe': { t: '{base} + {salto} = {direccion}. Ahí empieza la posición {posicion}: {valor} se escribe encima de {viejo}.' },
	'memoria.fuera': {
		t: '{base} + {salto} = {direccion}, pero el último byte del arreglo es el {fin}. Lo que hay en {direccion} ya es de otro, así que no se toca.', caso: 'Fuera del arreglo',
		porque: 'La cuenta también sale con posiciones que no existen. Por eso hay que mirar antes que la posición esté entre 0 y {ultima}: leer ahí da basura, y escribir estropea lo de otro.'
	},

	'recorrer.empieza': { t: 'Para recorrerlo entero empezamos en la base, {direccion}. Ahí está {valor}.' },
	'recorrer.sigue': { t: 'Sumamos {bytes} y llegamos a {direccion}. Ahí está {valor}.' },
	'recorrer.fin': {
		t: 'No quedan más valores. Ha bastado con ir sumando {bytes}, porque cada uno empieza donde acaba el anterior.',
		porque: 'Además, el procesador no trae los bytes de uno en uno, sino en bloques. Como los vecinos vienen juntos, recorrer un arreglo es de lo más rápido que hay.'
	}
};
