const SEGUIR = { t: 'Buscamos {valor} y toca mirar {actual}. ¿Qué hacemos?', opciones: ['Seguir con la siguiente', 'Parar: es este', 'Parar: ya no puede estar'] };
const LADO = { t: 'Buscamos {valor} y hemos mirado {actual}. ¿Qué toca?', opciones: ['Seguir por la izquierda', 'Seguir por la derecha', 'Parar: es este', 'Parar: no está'] };
const SALTO = { t: 'Buscamos {valor} y el salto ha caído en {actual}. ¿Qué toca?', opciones: ['Dar otro salto, el doble de largo', 'Volver a lo que nos hemos saltado', 'Parar: es este', 'Parar: no está'] };
const BLOQUE = { t: 'Buscamos {valor} y el último de este bloque es {actual}. ¿Qué toca?', opciones: ['Pasar al bloque siguiente', 'Mirar dentro de este bloque', 'Parar: es este', 'Parar: no está'] };
const PRIMERO = { t: 'Hemos dado con un {valor}, pero buscamos el primero de todos. ¿Qué toca?', opciones: ['Apuntarlo y seguir por la izquierda', 'Apuntarlo y seguir por la derecha', 'Parar: es el primero'] };
const ULTIMO = { t: 'Hemos dado con un {valor}, pero buscamos el último de todos. ¿Qué toca?', opciones: ['Apuntarlo y seguir por la izquierda', 'Apuntarlo y seguir por la derecha', 'Parar: es el último'] };

const ENCONTRADO = 'Es {actual}, el que buscamos: está en la posición {posicion}. Comparaciones hechas: {comparaciones}.';
const DONDE_IRIA = 'Saber dónde iría no es un detalle: si ahora hubiera que insertarlo, el sitio ya está encontrado. Solo faltaría hacerle hueco.';

export default {
	'vacio': { t: 'El arreglo está vacío: no hay nada que buscar ni que quitar. Inserta un valor o carga unos cuantos.' },
	'vaciar': { t: 'El arreglo se queda sin valores. Las casillas siguen ahí, todas libres.' },

	// ---- Cargar ---------------------------------------------------------------------
	'cargar.noCaben': { t: 'No caben: son {cuantos} valores y el arreglo solo tiene {capacidad} casillas. Se queda como estaba.' },
	'cargar.listo': { t: 'Valores que se guardan: {cuantos}. Ya vienen de menor a mayor, así que se puede empezar a buscar.' },
	'cargar.desorden': {
		t: 'Llegan {cuantos} valores desordenados. Así no sirven: mirar uno no diría nada de los que tiene a los lados.',
		porque: 'Si se buscara por mitades en un arreglo sin ordenar, se podría descartar justo el lado bueno. La respuesta sería «no está» aunque estuviera.'
	},
	'cargar.ordena': {
		t: 'Los ordenamos de menor a mayor. Ahora, a la izquierda de cada valor solo hay menores o iguales, y a su derecha, mayores o iguales.',
		porque: 'Ordenar cuesta bastante más que buscar una vez. Compensa cuando se va a buscar muchas veces en los mismos datos.'
	},

	// ---- Casilla a casilla ---------------------------------------------------------------
	'lineal.inicio': {
		t: 'Buscamos {valor} casilla a casilla, desde la izquierda. Como los valores están ordenados, podremos parar en cuanto salga uno mayor.'
	},
	'lineal.menor': { t: 'En la posición {posicion} está {actual}, que es menor que {valor}. Si está, será más adelante: seguimos.', pregunta: SEGUIR },
	'lineal.tanda': { t: 'Miramos los {cuantos} siguientes: {vistos}. Todos son menores que {valor}.' },
	'lineal.acaba': { t: '{actual} es el último y también es menor que {valor}. No queda ninguna casilla por mirar.', pregunta: SEGUIR },
	'lineal.mayor': {
		t: '{actual} ya es mayor que {valor}, y lo que haya detrás también lo será. No hace falta seguir.', pregunta: SEGUIR,
		porque: 'Es la única ventaja del orden cuando se mira casilla a casilla: si el valor no está, muchas veces se sabe antes de llegar al final.'
	},
	'lineal.igual': {
		t: ENCONTRADO, caso: 'Encontrado', pregunta: SEGUIR,
		porque: 'Se hacen tantas comparaciones como casillas haya hasta él. Si está de los últimos, hay que pasar por casi todas.'
	},

	// ---- Por mitades ----------------------------------------------------------------------
	'binaria.inicio': {
		t: 'Buscamos {valor}. De momento puede estar en cualquier casilla. Izquierda y derecha señalan la primera y la última de la zona que queda por mirar.',
		porque: 'En un arreglo ordenado, mirar una casilla también dice algo de las demás. Si el valor que buscamos es mayor, sobran esa y todas las de su izquierda.'
	},
	'binaria.medio': {
		t: 'Miramos la casilla de en medio de lo que queda: entre la {izq} y la {der}, es la {medio}. Guarda {actual}.',
		porque: 'La cuenta es ({izq} + {der}) ÷ 2, y si no sale justa se redondea hacia abajo. Se elige la de en medio porque, salga lo que salga, descarta la mitad.',
		pregunta: { t: 'Puede estar entre la posición {izq} y la {der}. Queremos descartar muchas casillas, salga lo que salga. ¿Cuál conviene mirar?', opciones: ['La {izq}, la primera', 'La {medio}, la de en medio', 'La {der}, la última'] }
	},
	'binaria.unica': { t: 'Solo queda una casilla por mirar, la {posicion}. Guarda {actual}.' },
	'binaria.derecha': { t: '{valor} es mayor que {actual}. Fuera {actual} y todo lo de su izquierda, que tampoco llega.', caso: 'Por la derecha', pregunta: LADO },
	'binaria.izquierda': { t: '{valor} es menor que {actual}. Fuera {actual} y todo lo de su derecha, que también se pasa.', caso: 'Por la izquierda', pregunta: LADO },
	'binaria.cruza': {
		t: '{valor} es {relacion} que {actual}, y no quedaba nadie más por ese lado. Izquierda y derecha se han cruzado: hay que parar.', caso: 'Se cruzan', pregunta: LADO,
		porque: 'La zona iría de la posición {izq} a la {der}, al revés: ya no tiene ninguna casilla. Esa es la señal para acabar cuando el valor no está.'
	},
	'binaria.igual': {
		t: ENCONTRADO, caso: 'Encontrado', pregunta: LADO,
		porque: 'Comparaciones mirando casilla a casilla: {unaAUna}. Con tan pocos valores casi da igual, pero entre mil bastan 10 por mitades, y entre un millón, 20.'
	},

	// ---- Por mitades, con repetidos ----------------------------------------------------------
	'primero.inicio': {
		t: 'Buscamos el primer {valor}, el que está más a la izquierda. Iremos por mitades, pero sin parar al encontrar uno.',
		porque: 'La búsqueda normal se para en cuanto da con uno, y si está repetido puede ser cualquiera de ellos.'
	},
	'primero.apunta': {
		t: 'En la posición {posicion} hay un {valor}, pero podría haber otro antes. Lo apuntamos y seguimos por la izquierda.', caso: 'Uno de ellos',
		porque: 'Los iguales están siempre juntos. Si hay otro antes, estará pegado a este por la izquierda.',
		pregunta: PRIMERO
	},
	'primero.seguro': { t: 'En la posición {posicion} hay un {valor}, y a su izquierda no queda nada por mirar. No puede haber otro antes: es el primero.', caso: 'Es el primero', pregunta: PRIMERO },
	'apuntado.vale': {
		t: '{valor} es {relacion} que {actual}, y ya no queda ninguna casilla por mirar. Vale el último que apuntamos, el de la posición {posicion}.', caso: 'Vale el apuntado',
		pregunta: { t: 'Buscamos {valor}, tenemos uno apuntado y ahora hemos mirado {actual}. ¿Qué toca?', opciones: ['Seguir por la izquierda', 'Seguir por la derecha', 'Parar: vale el apuntado', 'Parar: no está'] }
	},
	'primero.fin': { t: 'El primer {dato} está en la posición {posicion}. Comparaciones hechas: {comparaciones}.', caso: 'Encontrado' },
	'contar.inicio': {
		t: '¿Cuántas veces está {valor}? Los iguales van todos seguidos, así que basta con saber dónde está el primero y dónde el último.'
	},
	'ultimo.inicio': { t: 'El primer {valor} está en la posición {posicion}. Ahora buscamos el último, desde ahí hasta el final.' },
	'ultimo.apunta': {
		t: 'En la posición {posicion} hay un {valor}, pero podría haber otro después. Lo apuntamos y seguimos por la derecha.', caso: 'Uno de ellos',
		pregunta: ULTIMO
	},
	'ultimo.seguro': { t: 'En la posición {posicion} hay un {valor}, y a su derecha no queda nada por mirar. No puede haber otro después: es el último.', caso: 'Es el último', pregunta: ULTIMO },
	'contar.fin': {
		t: 'El primero está en la posición {primero} y el último en la {ultimo}. Veces que aparece {valor}: {cuantos}. Comparaciones hechas: {comparaciones}.',
		porque: 'No se han contado uno a uno: es una resta, {ultimo} menos {primero}, más 1. Con mil repetidos costaría casi lo mismo.'
	},

	// ---- Calculando por dónde cae --------------------------------------------------------------
	'interpolacion.inicio': {
		t: 'Buscamos {valor}. Miramos primero los dos extremos, {a} y {b}: con ellos se puede calcular por dónde caerá.',
		porque: 'Es lo que se hace con un diccionario de papel: para buscar «zapato» nadie lo abre por la mitad, sino casi al final.'
	},
	'interpolacion.solo': { t: 'Buscamos {valor}, y en el arreglo solo está {a}.' },
	'interpolacion.calcula': {
		t: 'De {menor} a {mayor} hay {total}. De {menor} a {valor} hay {dista}: más o menos el {tanto} % del camino. A esa altura de la zona está la posición {posicion}.',
		porque: 'La zona va de la posición {izq} a la {der}, así que su largo es {huecos}. Multiplicado por {dista} ÷ {total} da {exacto}. Sin los decimales queda {avance}, y se cuenta desde la {izq}.',
		pregunta: { t: 'La zona por mirar va de {menor} a {mayor}. Si los valores están bien repartidos, ¿por dónde caerá {valor}?', opciones: ['Cerca de {menor}', 'Hacia la mitad', 'Cerca de {mayor}'] }
	},
	'interpolacion.corto': { t: 'Ahí está {actual}, que es menor que {valor}: nos hemos quedado cortos. Fuera él y todo lo de su izquierda.', caso: 'Por la derecha', pregunta: LADO },
	'interpolacion.pasado': { t: 'Ahí está {actual}, que es mayor que {valor}: nos hemos pasado. Fuera él y todo lo de su derecha.', caso: 'Por la izquierda', pregunta: LADO },
	'interpolacion.igual': {
		t: ENCONTRADO, caso: 'Encontrado', pregunta: LADO,
		porque: 'Cuanto mejor repartidos están los valores, más afina la cuenta. Con un millón de valores bien repartidos suelen bastar 4 o 5 intentos.'
	},
	'interpolacion.extremo': {
		t: 'No hace falta calcular: {actual} es justo un extremo de la zona. Está en la posición {posicion}. Comparaciones hechas: {comparaciones}.', caso: 'Encontrado',
		porque: 'Mirar primero los extremos evita además un tropiezo: si los dos fueran iguales, la cuenta tendría que dividir entre cero.'
	},
	'interpolacion.fuera': {
		t: 'La zona por mirar va de {menor} a {mayor}, y {valor} se sale de ahí. No hace falta calcular nada.', caso: 'Fuera de los extremos',
		porque: 'Si se hiciera la cuenta igualmente, saldría una posición de fuera de la zona, o incluso de fuera del arreglo.'
	},
	'interpolacion.noEs': { t: 'En lo que queda solo hay {menor}, y no es {valor}. No hace falta calcular nada.' },

	// ---- A saltos cada vez el doble de largos ----------------------------------------------------
	'exponencial.inicio': {
		t: 'Buscamos {valor}. Empezamos por el principio y saltamos cada vez el doble de lejos, hasta pasarnos.',
		porque: 'Así no hace falta saber cuántos valores hay. Y si el que buscamos está cerca del principio, se llega enseguida.'
	},
	'exponencial.primera': { t: 'El primero es {actual}, menor que {valor}. Miramos el siguiente, en la posición 1, y a partir de ahí iremos doblando.' },
	'exponencial.salta': { t: 'En la posición {posicion} está {actual}, que sigue siendo menor. El próximo salto va al doble: a la {siguiente}.', caso: 'Otro salto', pregunta: SALTO },
	'exponencial.pasa': {
		t: 'En la posición {posicion} está {actual}: nos hemos pasado. {valor} solo puede estar de la {izq} a la {der}, y ahí se busca por mitades.', caso: 'Nos pasamos', pregunta: SALTO,
		porque: 'El salto anterior se quedó corto y este se ha pasado: lo que se busca queda atrapado en medio.'
	},
	'exponencial.pasaUna': { t: 'En la posición {posicion} está {actual}: nos hemos pasado. {valor} solo puede estar en la {izq}, la única que nos hemos saltado.', caso: 'Nos pasamos', pregunta: SALTO },
	'exponencial.nada': { t: 'En la posición {posicion} está {actual}, que ya es mayor que {valor}. Antes de él no queda ninguna casilla por mirar.', caso: 'Nos pasamos', pregunta: SALTO },
	'exponencial.seSale': { t: 'En la posición {posicion} está {actual}, que es menor. El próximo salto se saldría del arreglo, así que buscamos por mitades en lo que queda.', caso: 'Se acaba el arreglo' },
	'exponencial.seAcaba': { t: 'En la posición {posicion} está {actual}, que es menor que {valor} y es el último. No queda nada por mirar.', caso: 'Se acaba el arreglo', pregunta: SALTO },
	'exponencial.igual': { t: ENCONTRADO, caso: 'Encontrado', pregunta: SALTO },
	'exponencial.mitades': {
		t: ENCONTRADO, caso: 'Encontrado', pregunta: LADO,
		porque: 'Entre los saltos y las mitades, el trabajo depende de lo lejos del principio que esté el valor. Da igual cuántos haya detrás.'
	},

	// ---- Bloque a bloque --------------------------------------------------------------------------
	'saltos.inicio': {
		t: 'Buscamos {valor}. Partimos el arreglo en bloques de {largo} y, de cada uno, miramos solo el último, que es su mayor.',
		porque: 'El largo de cada bloque es la raíz cuadrada de cuántos valores hay, sin decimales. Aquí, la raíz de {n}. Con bloques más largos habría que mirar mucho dentro; con bloques más cortos, dar muchos saltos.'
	},
	'saltos.salta': { t: '{actual} es el mayor de su bloque y aun así es menor que {valor}. El bloque entero sobra: pasamos al siguiente.', caso: 'Otro bloque', pregunta: BLOQUE },
	'saltos.agotado': { t: '{actual} es el mayor de todos y es menor que {valor}. No quedan más bloques.', caso: 'Se acaba el arreglo', pregunta: BLOQUE },
	'saltos.entra': { t: '{actual} es mayor que {valor}: si está, tiene que ser en este bloque. Volvemos a su principio y miramos uno a uno.', caso: 'Este es el bloque', pregunta: BLOQUE },
	'saltos.solo': { t: '{actual} es mayor que {valor} y está solo en su bloque. No queda dónde mirar.', pregunta: BLOQUE },
	'saltos.igual': { t: ENCONTRADO, caso: 'Encontrado', pregunta: BLOQUE },
	'saltos.sigue': { t: '{actual} es menor que {valor}: pasamos al siguiente del bloque.', pregunta: SEGUIR },
	'saltos.acaba': { t: '{actual} es menor que {valor}, y el siguiente es {ultimo}, que ya vimos que es mayor. En el bloque no queda nadie más: paramos.', pregunta: SEGUIR },
	'saltos.para': { t: '{actual} ya es mayor que {valor}. Lo que queda del bloque también se pasa: paramos.', pregunta: SEGUIR },
	'saltos.dentroIgual': { t: ENCONTRADO, caso: 'Encontrado', pregunta: SEGUIR },

	// ---- Cuando no está ------------------------------------------------------------------------------
	'no.entre': { t: '{valor} no está: no queda ninguna casilla donde pueda estar. Su sitio sería la posición {posicion}, entre {a} y {b}. Comparaciones hechas: {comparaciones}.', caso: 'No está', porque: DONDE_IRIA },
	'no.primero': { t: '{valor} no está: es menor que todos. Su sitio sería la posición {posicion}, delante de {b}. Comparaciones hechas: {comparaciones}.', caso: 'No está', porque: DONDE_IRIA },
	'no.ultimo': { t: '{valor} no está: es mayor que todos. Su sitio sería la posición {posicion}, detrás de {a}. Comparaciones hechas: {comparaciones}.', caso: 'No está', porque: DONDE_IRIA },

	// ---- Insertar --------------------------------------------------------------------------------------
	'lleno': { t: '{valor} no cabe: las {capacidad} casillas están ocupadas. Antes hay que quitar alguno.' },
	'insertar.primero': { t: 'El arreglo está vacío. {valor} entra en la posición 0 y ya está: uno solo siempre está en orden.' },
	'insertar.sitio': { t: 'Ya sabemos dónde va {valor}: en la posición {posicion}, justo delante de {siguiente}, que es el primero mayor que él.' },
	'insertar.igual': {
		t: 'Ya hay un {igual}. Se admiten repetidos, así que {valor} va justo detrás de él, en la posición {posicion}.',
		porque: 'Delante también quedaría en orden, pero habría que mover a uno más.'
	},
	'insertar.final': { t: '{valor} es mayor que todos: va al final, en la posición {posicion}. Está libre, así que nadie tiene que moverse.' },
	'insertar.hueco': {
		t: 'Para hacerle sitio, los {cuantos} que van detrás se corren un puesto a la derecha. Empieza el último, {ultimo}, para que nadie pise a nadie.',
		pregunta: { t: '{valor} tiene que quedar en la posición {posicion}. ¿Quién se mueve?', opciones: ['Todos los que van detrás', 'Solo el que está en esa posición', 'Nadie: hay casillas libres al final'] }
	},
	'insertar.huecoUno': { t: 'Para hacerle sitio, {dato} se corre un puesto a la derecha. Detrás de él no hay nadie más.' },
	'insertar.fin': {
		t: '{valor} entra en la posición {posicion} y el arreglo sigue ordenado. Comparaciones: {comparaciones}. Movimientos: {movimientos}.',
		porque: 'Buscar mejor solo ahorra comparaciones. A los que van detrás hay que moverlos igual, y pueden ser todos.'
	},

	// ---- Eliminar ----------------------------------------------------------------------------------------
	'eliminar.no': { t: '{valor} no está en el arreglo, así que no hay nada que quitar.' },
	'eliminar.saca': { t: 'Sale {valor} y deja un hueco en la posición {posicion}. No puede quedarse así: los valores tienen que ir seguidos.' },
	'eliminar.ultimo': { t: 'Sale {valor}. Era el último, así que nadie tiene que moverse. Valores que quedan: {tamano}.' },
	'eliminar.cierra': { t: 'Los {cuantos} que van detrás se corren un puesto a la izquierda y tapan el hueco. Comparaciones: {comparaciones}. Movimientos: {movimientos}.' },
	'eliminar.cierraUno': { t: '{dato} se corre un puesto a la izquierda y tapa el hueco. Comparaciones: {comparaciones}. Movimientos: {movimientos}.' }
};
