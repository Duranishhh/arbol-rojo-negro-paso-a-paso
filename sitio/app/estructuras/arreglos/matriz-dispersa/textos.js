const COLUMNA = { t: 'Buscamos la columna {columna}, y {valor} está en la {suya}. ¿Qué haremos?', opciones: ['Seguir con el siguiente', 'Parar: es este', 'Parar: ahí no hay nada guardado'] };

const TRASPUESTA = { t: 'Mira la fila de cada tripleta, de izquierda a derecha. ¿Hemos terminado?', opciones: ['Sí, siguen en orden', 'No, hay que volver a ordenarlas'] };

export default {
	'lleno': { t: 'El dibujo admite {maximo} valores distintos de cero. Para seguir, escribe algún cero o carga otra matriz.' },

	// ---- Cargar una matriz ----------------------------------------------------------

	'cargar.ceros': { t: 'Toda la matriz son ceros: no hay ningún valor que guardar.' },
	'cargar.empieza': {
		t: 'De las {casillas} casillas de esta matriz, {total} no {total|es|son} cero. Vamos a guardar solo {total|esa|esas}.',
		porque: 'Una matriz en la que casi todo son ceros se llama dispersa. Guardar los ceros uno a uno es gastar memoria en repetir siempre lo mismo.'
	},
	'cargar.filaVacia': { t: 'La fila {fila} es toda de ceros: no se guarda nada.' },
	'cargar.ahorra': {
		t: 'Ya está guardada: {cuenta} = {ocupa} casillas de memoria, en lugar de {casillas}. Lo que no aparece es un cero.',
		porque: 'Con una matriz tan pequeña se ahorra poco. Con mil filas, mil columnas y cinco valores por fila, se pasa de un millón de casillas a menos de treinta mil.'
	},
	'cargar.noAhorra': {
		t: 'Ya está guardada, pero ocupa {cuenta} = {ocupa} casillas y la matriz entera son {casillas}. Aquí no compensa.',
		porque: 'Cada valor necesita sitio también para decir dónde va. Eso solo sale a cuenta cuando los ceros son muchísimos más, como suele pasar en las matrices grandes.'
	},
	'coo.fila': { t: 'Fila {fila}: {valores}. Cada valor se guarda con su fila y su columna. Las tres cosas juntas son una tripleta.' },
	'coo.otraFila': { t: 'Fila {fila}: {valores}. {cuantas|Se añade|Se añaden} {cuantas} {cuantas|tripleta|tripletas} detrás de las que había.' },
	'csr.primero': { t: 'Aquí la fila no se repite con cada valor. Se apunta una sola vez dónde empieza cada una: la fila 0, en la posición 0.' },
	'csr.fila': { t: 'Fila {fila}: {valores}. Al final de los dos arreglos se apunta cada valor con su columna.' },
	'csr.siguiente': { t: 'La fila {siguiente} empezará justo detrás: en la posición {posicion}.' },
	'csr.filaVacia': {
		t: 'La fila {fila} es toda de ceros: no se añade nada. La fila {siguiente} empieza en el mismo sitio, la posición {posicion}.', caso: 'Fila vacía',
		porque: 'Dos inicios iguales seguidos quieren decir que entre uno y otro no hay nada.'
	},
	'csr.final': {
		t: 'Se apunta también dónde acaba todo: en la posición {posicion}, justo detrás del último valor.',
		porque: 'Cada fila acaba donde empieza la siguiente. La última no tiene siguiente, así que hace falta un inicio de más.'
	},
	'enl.fila': { t: 'Fila {fila}: {valores}. Un nodo por valor. Cada uno se engancha detrás del último de su fila y debajo del último de su columna.' },

	// ---- Encontrar una casilla ------------------------------------------------------

	'leer.pide': { t: 'Queremos lo que hay en la fila {fila}, columna {columna}. En la matriz se ve enseguida, pero hay que encontrarlo en lo guardado.' },
	'coo.salta': {
		t: 'Las tripletas van por orden de fila. Hay que pasar por {cuantas} de filas anteriores para llegar a la fila {fila}.',
		porque: 'No hay nada que diga dónde empieza cada fila. Al estar ordenadas, se podría ir partiendo por la mitad, como en un arreglo ordenado.'
	},
	'coo.sinFila': { t: 'No hay ninguna tripleta de la fila {fila}.' },
	'csr.tramo': {
		t: 'El inicio de la fila {fila} es {desde} y el siguiente, {hasta}. Desde la posición {desde} hasta justo antes de la {hasta} hay {cuantos} {cuantos|valor|valores}.',
		porque: 'No se ha pasado por las filas de antes: dos lecturas bastan para saber dónde están los valores de cualquier fila.',
		pregunta: { t: 'El inicio de la fila {fila} es {desde} y el siguiente, {hasta}. ¿Cuántos valores tiene guardados la fila {fila}?' }
	},
	'csr.tramoVacio': {
		t: 'El inicio de la fila {fila} es {desde}, y el siguiente, también. Entre los dos no cabe nada: la fila es toda de ceros.', caso: 'Fila vacía',
		pregunta: { t: 'El inicio de la fila {fila} es {desde}, y el siguiente, también {hasta}. ¿Qué tiene la fila {fila}?', opciones: ['Un solo valor', 'Nada: es toda de ceros'] }
	},
	'enl.filaVacia': { t: 'El enlace de la fila {fila} es nulo: en esa fila no hay nada guardado.' },

	'busca.antes': { t: '{valor} está en la columna {suya}, antes de la {columna}: seguimos.', pregunta: COLUMNA },
	'busca.esta': { t: 'Columna {columna}: es la que buscamos, y ahí está {valor}.', pregunta: COLUMNA },
	'busca.sePasa': {
		t: '{valor} está en la columna {suya}: ya nos hemos pasado de la {columna}. Ahí no hay nada guardado.', pregunta: COLUMNA,
		porque: 'Dentro de una fila, las columnas van de menor a mayor. Si la buscada estuviera guardada, habría salido antes.'
	},
	'busca.filaAcaba': { t: 'En la fila {fila} no queda nada más, y la columna {columna} no ha salido: ahí no hay nada guardado.' },
	'leer.cero': {
		t: 'Fila {fila}, columna {columna}: vale 0. Si una casilla no está guardada, es que hay un cero.',
		porque: 'Ese es el trato: los ceros no se guardan, así que no encontrar algo también es una respuesta.'
	},

	// ---- Escribir ---------------------------------------------------------------------

	'escribir.pide': { t: 'Vamos a escribir {valor} en la fila {fila}, columna {columna}. Primero hay que saber si ahí ya hay algo guardado.' },
	'escribir.cambia': { t: 'Ya había un {viejo}: se cambia por {valor}. No hay que mover nada.', caso: 'Ya estaba' },
	'escribir.igual': { t: 'En la fila {fila}, columna {columna} ya estaba {valor}: no cambia nada.', caso: 'El mismo valor' },
	'escribir.nada': { t: 'En la fila {fila}, columna {columna} ya había un cero, y un cero no se guarda: no cambia nada.', caso: 'Un cero sobre otro' },

	'coo.hueco': { t: 'Su sitio es la posición {posicion}. {cuantas|Se corre|Se corren} {cuantas} {cuantas|tripleta|tripletas} una casilla para dejarle hueco.', caso: 'Valor nuevo' },
	'coo.entra': { t: 'En el hueco entra la tripleta de {valor}: fila {fila}, columna {columna}. Todas siguen en orden.' },
	'coo.alFinal': { t: 'Va detrás de todas: se añade la tripleta de {valor}, con su fila, {fila}, y su columna, {columna}. No se mueve ninguna.', caso: 'Al final' },
	'coo.quita': { t: 'Un cero no se guarda: la tripleta de {viejo} desaparece y queda un hueco.', caso: 'Escribir un cero' },
	'coo.cierra': { t: '{cuantas|Se corre|Se corren} {cuantas} {cuantas|tripleta|tripletas} una casilla para taparlo.' },
	'coo.eraUltima': { t: 'Era la última: no hay que mover ninguna. {total|Queda|Quedan} {total} {total|tripleta|tripletas}.' },

	'csr.hueco': {
		t: 'Su sitio es la posición {posicion}. En los dos arreglos, lo de detrás se corre una casilla: {cuantos} {cuantos|valor|valores} con su columna.', caso: 'Valor nuevo',
		porque: 'Esta forma es muy buena para leer y mala para cambiar. Por eso se suele reunir todo primero en otra, como las tripletas, y comprimirlo al final.'
	},
	'csr.entra': { t: 'En el hueco entran {valor} y su columna, la {columna}. Pero los inicios siguen como antes: hay que corregir los que van detrás del de su fila.' },
	'csr.alFinal': { t: 'Va detrás de todos: se añaden {valor} y su columna, la {columna}. Falta corregir los inicios.', caso: 'Al final' },
	'csr.sumaInicios': {
		t: 'La fila {fila} acaba ahora una posición más allá: se suma 1 a cada inicio que va detrás del suyo. {cuantos|Cambia|Cambian} {cuantos}.',
		pregunta: { t: 'La fila {fila} tiene ahora un valor más. ¿Qué inicios hay que corregir?', opciones: ['Ninguno', 'Solo el de la fila {fila}', 'Los que van detrás del de la fila {fila}'] },
		porque: 'El inicio de la fila {fila} no cambia: empieza donde empezaba, solo que ahora es más larga.'
	},
	'csr.quita': { t: 'Un cero no se guarda: desaparecen {viejo} y su columna, y queda un hueco.', caso: 'Escribir un cero' },
	'csr.cierra': { t: 'Para taparlo, lo de detrás se corre una casilla en los dos arreglos: {cuantos} {cuantos|valor|valores} con su columna.' },
	'csr.eraUltimo': { t: 'Era el último: no hay que mover ninguno. Los dos arreglos acaban una casilla antes.' },
	'csr.restaInicios': {
		t: 'La fila {fila} acaba ahora una posición antes: se resta 1 a cada inicio que va detrás del suyo. {cuantos|Cambia|Cambian} {cuantos}.',
		pregunta: { t: 'La fila {fila} tiene ahora un valor menos. ¿Qué inicios hay que corregir?', opciones: ['Ninguno', 'Solo el de la fila {fila}', 'Los que van detrás del de la fila {fila}'] }
	},

	// ---- Recorrer -----------------------------------------------------------------------

	'recorrer.pideFila': { t: 'Queremos todo lo que hay en la fila {fila}.' },
	'recorrer.valor': { t: '{valor}, en la columna {columna}.' },
	'recorrer.finFila': { t: 'Fila {fila}: {valores}. Las demás casillas son ceros, y no ha hecho falta pasar por ellas.' },
	'recorrer.filaNada': { t: 'La fila {fila} es toda de ceros. No había nada que recorrer.' },
	'columna.pide': {
		t: 'Queremos lo que hay en la columna {columna}. Pero lo guardado va fila a fila, así que habrá que mirar en todas las filas.',
		porque: 'Los valores de una columna no están juntos. Si lo que más se hace es ir por columnas, se guarda al revés, columna a columna.'
	},
	'columna.hay': { t: 'En la fila {fila} sí hay algo en la columna {columna}: {valor}.' },
	'columna.noHay': { t: 'En la fila {fila} no hay nada guardado en la columna {columna}.' },
	'columna.fin': { t: 'Columna {columna}: {valores}. Valores que ha habido que mirar para saberlo: {miradas} de {total}.' },
	'columna.finNada': { t: 'La columna {columna} es toda de ceros. Valores que ha habido que mirar para saberlo: {miradas} de {total}.' },

	// ---- Trasponer ------------------------------------------------------------------------

	'trasponer.ceros': { t: 'Las medidas ya han cambiado, y no hay más que hacer: todo son ceros, así que no había ninguna tripleta.' },
	'trasponer.pide': { t: 'Trasponer es convertir cada fila en una columna: de {filas} filas y {columnas} columnas se pasa a {columnas} filas y {filas} columnas.' },
	'trasponer.cambia': {
		t: 'En cada tripleta se intercambian la fila y la columna. Los valores ni se tocan. Tripletas cambiadas: {total}.',
		porque: 'La matriz que representan ya es la traspuesta, porque cada tripleta dice por sí sola dónde va su valor.'
	},
	'trasponer.ordena': { t: 'Habían quedado desordenadas. Se vuelven a poner por fila y, dentro de cada fila, por columna. Han cambiado de sitio: {movidas}.', pregunta: TRASPUESTA },
	'trasponer.yaOrdenadas': { t: 'Las tripletas siguen en orden: no hay que recolocar ninguna.', pregunta: TRASPUESTA },

	// ---- Listas cruzadas --------------------------------------------------------------------

	'enl.nuevo': { t: 'Se reserva un nodo para {valor}, de la fila {fila}, columna {columna}. Su primer enlace es para bajar por la columna; el segundo, para seguir por la fila.', caso: 'Valor nuevo' },
	'enl.suSiguiente': {
		t: 'En la lista de la {lista} {numero}, el enlace de {valor} señala a {b}.',
		porque: 'Se empieza por el enlace del nodo nuevo. Si se cambiara antes el otro, se perdería el camino hasta {b}.'
	},
	'enl.entra': { t: 'En la lista de la {lista} {numero}, el enlace de {a} pasa a señalar a {valor}.' },
	'enl.entraPrimero': { t: 'Delante no hay nadie: la lista de la {lista} {numero} empieza ahora en {valor}.' },
	'enl.faltaColumna': {
		t: 'En su fila ya está, pero quien baje por la columna {columna} no lo encontraría. Hay que engancharlo también ahí.',
		pregunta: { t: '{valor} ya está en la lista de su fila. ¿Queda algo por hacer?', opciones: ['No, ya está guardado', 'Sí, engancharlo en su columna'] }
	},
	'enl.baja': { t: 'Bajamos por la columna {columna}: {valor} está en la fila {suya}, antes de la {fila}. Seguimos.' },
	'enl.fin': {
		t: '{valor} está en las dos listas. Ningún otro valor se ha movido de sitio.',
		porque: 'En los arreglos habría que correr todo lo que va detrás. Aquí se paga de otra manera: con dos enlaces por cada valor.'
	},
	'enl.quitar': { t: 'Un cero no se guarda: el nodo de {valor} tiene que salir de sus dos listas. Primero, de la de su fila.', caso: 'Escribir un cero' },
	'enl.salta': { t: 'En la lista de la {lista} {numero}, el enlace de {a} salta por encima de {valor} y señala a {b}.' },
	'enl.quitaUltimo': { t: 'La lista de la {lista} {numero} acababa en {valor}. Ahora acaba en {a}, y su enlace pasa a ser nulo.' },
	'enl.quitaPrimero': { t: 'La lista de la {lista} {numero} empezaba en {valor}. Ahora empieza en {b}.' },
	'enl.quitaUnico': { t: 'En la lista de la {lista} {numero} solo estaba {valor}: ahora está vacía.' },
	'enl.sigueEnColumna': {
		t: 'Todavía no se puede borrar el nodo de {valor}: la lista de la columna {columna} sigue pasando por él.',
		pregunta: { t: '{valor} ha salido de la lista de su fila. ¿Se puede borrar ya su nodo?', opciones: ['Sí, ya no lo señala nadie', 'No, sigue en la lista de su columna'] }
	},
	'enl.libera': { t: 'El nodo de {valor} ya no está en ninguna lista: se libera su memoria. En esa casilla vuelve a haber un cero.' },

	'enl.listaNada': { t: 'El enlace de la {lista} {numero} es nulo: es toda de ceros.' },
	'enl.recorrePrimero': { t: 'La {lista} {numero} empieza en {valor}, que está en la {otra} {suya}.' },
	'enl.recorreSiguiente': { t: 'Su enlace lleva a {valor}, en la {otra} {suya}.' },
	'enl.recorreFin': {
		t: 'El último enlace es nulo. La {lista} {numero} tiene {valores}, y lo demás son ceros. Solo hemos pasado por sus nodos.',
		porque: 'Da igual ir por filas que por columnas: cada nodo guarda un enlace para cada camino.'
	}
};
