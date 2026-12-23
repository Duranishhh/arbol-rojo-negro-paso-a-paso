const TAMBIEN_VECINA = { t: 'En la tabla, la siguiente de la {linea} está pegada a esta. ¿Y en la memoria?', opciones: ['También: es la de al lado', 'No: hay que dar un salto'] };

export default {
	'cuenta.pide': {
		t: 'Vamos a la fila {fila}, columna {columna}. En la memoria no hay filas ni columnas, solo posiciones seguidas: hay que calcular en cuál está.',
		porque: 'La memoria es una fila larguísima de casillas numeradas. La tabla es una manera cómoda de pensar en ella, pero alguien tiene que traducir.'
	},
	'cuenta.sinSalto': {
		t: 'Es la {bloque} 0: no tiene ninguna otra {bloque} delante, así que no hay nada que saltarse.', caso: 'La primera'
	},
	'cuenta.salto': {
		t: 'Delante {delante|va|van} {delante} {bloques}, a {largo} valores por {bloque}. Nos saltamos {delante} × {largo} = {salto}.',
		porque: 'Primero se guarda entera la {bloque} 0, detrás la 1, y así hasta el final. Para llegar a la {bloque} {delante} hay que pasar por encima de todas las anteriores.',
		pregunta: { t: 'En cada {bloque} caben {largo} valores. ¿Cuántos hay que saltarse para llegar a la {bloque} {delante}?' }
	},
	'cuenta.sinSuma': {
		t: 'Es la primera casilla de su {bloque}: no hay que sumar nada más. Está en la posición {posicion}.'
	},
	'cuenta.suma': {
		t: 'Ya en la {bloque} {delante}, delante {dentro|queda|quedan} {dentro} {dentro|valor|valores} de la misma {bloque}. Sumamos {salto} + {dentro} y sale la posición {posicion}.',
		porque: 'La {otra} dice cuántos valores hay delante dentro de la misma {bloque}. Por eso se cuenta desde 0: el primero no tiene ninguno.'
	},
	'leer': {
		t: 'En la posición {posicion} está {valor}. Hemos ido directos, sin mirar ninguna otra casilla.',
		porque: 'Son dos o tres operaciones, tenga la matriz diez casillas o diez millones. Por eso leer cualquiera cuesta siempre lo mismo.'
	},
	'escribir': {
		t: '{valor} se escribe en la posición {posicion}, encima de {viejo}. Cambia también en la tabla: es la misma casilla, vista de otra manera.'
	},

	'fuera.noExiste': {
		t: 'La {cual} {pedida} no existe: se cuenta desde 0, así que la última es la {ultima}. Hay que comprobarlo antes de calcular nada.', caso: 'Fuera de la matriz'
	},
	'fuera.deOtra': {
		t: 'Si nadie lo comprueba, la cuenta sale igual: {delante} × {largo} + {dentro} = {posicion}. Pero ahí está {otra}, el de la fila {suFila}, columna {suColumna}.', caso: 'Fuera de la matriz',
		porque: 'Es un fallo difícil de ver: la posición existe, así que nada avisa de que ese valor no es el que se pedía. Pasarse por el final de una {bloque} lleva al principio de la siguiente.'
	},
	'fuera.memoria': {
		t: 'Si nadie lo comprueba, la cuenta da {delante} × {largo} + {dentro} = {posicion}. Pero la matriz acaba en la posición {ultima}: esa ya no es suya.', caso: 'Fuera de la matriz',
		porque: 'Algunos lenguajes se detienen con un error. Otros leen lo que haya ahí, que no tiene nada que ver con la matriz; y escribir es peor, porque puede estropear datos de otra parte del programa.'
	},

	'vuelta.pide': {
		t: 'Ahora al revés: ¿de qué casilla de la matriz es la posición {posicion}? Basta con repartir las posiciones en grupos de {largo}, uno por {bloque}.'
	},
	'vuelta.bloque': {
		t: 'En cada {bloque} caben {largo}. Dividimos {posicion} entre {largo}, sin decimales, y sale {delante}: está en la {bloque} {delante}.',
		porque: 'El resultado dice cuántas van enteras delante. Como la primera es la 0, ese mismo número es el de la {bloque} que buscamos.'
	},
	'vuelta.dentro': {
		t: 'El resto de la división es {dentro}: son los valores que tiene delante en su {bloque}, así que va en la {otra} {dentro}. Es la casilla de {valor}.',
		porque: 'Cada casilla tiene una posición, y cada posición, una casilla. Por eso se puede ir y volver sin guardar nada.'
	},

	'recorrer.empieza': { t: 'Vamos a pasar por todas, {linea} a {linea}. Empezamos por {valor}, que está en la posición {posicion}.' },
	'recorrer.vecina': { t: 'La siguiente de la {linea} es {valor}, y en la memoria está justo al lado, en la posición {posicion}.', pregunta: TAMBIEN_VECINA },
	'recorrer.salta': {
		t: 'La siguiente de la {linea} es {valor}. En la memoria queda {lejos} posiciones más allá, en la {posicion}: hay que saltar.', pregunta: TAMBIEN_VECINA,
		porque: 'En la tabla parecen vecinas, pero no se guardaron seguidas. Entre las dos hay casillas que ahora no tocan.'
	},
	'recorrer.lineaSeguida': { t: 'La {linea} {numero} empieza donde acabó la anterior. Otra vez todo seguido: de la posición {primera} a la {ultima}.' },
	'recorrer.lineaSaltos': { t: 'Para la {linea} {numero} hay que volver atrás, de la posición {antes} a la {primera}. Y otra vez a saltos: {posiciones}.' },
	'recorrer.finSeguido': {
		t: 'Ya están las {cuantas}, sin saltar ni una vez: el orden de la visita es el mismo en que se guardaron.',
		porque: 'La memoria no se trae de casilla en casilla, sino en bloques de vecinas. Si la siguiente está al lado, casi siempre ha llegado ya con la anterior.'
	},
	'recorrer.finSaltos': {
		t: 'Ya están las {cuantas}. Hemos dado {saltos} saltos por la memoria, porque el orden de la visita no es el mismo en que se guardaron.',
		porque: 'En el otro orden se visitan las mismas casillas sin saltar; lo que cambia es el tiempo. La memoria se trae en bloques de vecinas, y si se salta, casi todo lo traído no se aprovecha. En una matriz grande puede tardar varias veces más.'
	},

	'trasponer.noCuadrada': {
		t: 'Con {filas} filas y {columnas} columnas, la traspuesta tendría otra forma: {columnas} filas y {filas} columnas. Aquí solo se traspone una matriz cuadrada.', caso: 'No es cuadrada',
		porque: 'En una cuadrada, cada casilla tiene enfrente a otra y basta con cambiarlas por parejas. Si no lo es, lo normal es copiarla en otra matriz.'
	},
	'trasponer.diagonal': {
		t: 'Trasponer es convertir las filas en columnas. Los de la diagonal tienen el mismo número de fila que de columna: no se mueven.'
	},
	'trasponer.cambia': { t: '{baja} baja a la fila {c}, columna {f}, y {sube} ocupa su sitio en la fila {f}, columna {c}.' },
	'trasponer.fin': {
		t: 'Hemos cambiado {parejas} {parejas|pareja|parejas} y no queda ninguna: las de debajo de la diagonal ya se movieron con las de encima.',
		porque: 'Cada pareja tiene un valor a cada lado de la diagonal. Si también se recorriera el otro lado, cada pareja se cambiaría dos veces y todo quedaría como al principio.',
		pregunta: { t: 'Ya se han cambiado todas las de encima de la diagonal. ¿Qué toca ahora?', opciones: ['Parar: ya está', 'Hacer lo mismo con las de debajo'] }
	},

	'triangular.pide': {
		t: 'Vamos a la fila {fila}, columna {columna}. Lo primero es saber si esa casilla se guarda o es uno de los ceros de encima de la diagonal.',
		porque: 'La diagonal baja de la esquina de arriba a la izquierda hasta la de abajo a la derecha. Son las casillas con el mismo número de fila que de columna.'
	},
	'triangular.guardada': {
		t: 'La columna {columna} no pasa de la fila {fila}, así que queda en la diagonal o por debajo: {valor} sí se guarda.', caso: 'Se guarda'
	},
	'triangular.cero': {
		t: 'La columna {columna} es mayor que la fila {fila}: queda por encima de la diagonal. La respuesta es 0, sin tocar la memoria.', caso: 'Cero que no se guarda',
		porque: 'De una matriz así ya se sabe que ahí solo hay ceros. Guardarlos sería gastar casi la mitad de las casillas en algo que no dice nada.'
	},
	'triangular.sinSitio': {
		t: 'La columna {columna} es mayor que la fila {fila}: ahí solo puede haber un cero. No hay ninguna casilla donde guardar {valor}.', caso: 'Cero que no se guarda',
		porque: 'Si hiciera falta escribir ahí, la matriz dejaría de ser triangular y habría que guardarla entera.'
	},
	'triangular.saltoUno': { t: 'Delante solo va la fila 0, que guarda un solo valor: nos lo saltamos.' },
	'triangular.salto': {
		t: 'Cada fila guarda un valor más que la anterior. Las que van delante de la fila {fila} suman {suma} = {salto}: nos los saltamos.',
		porque: 'No hace falta sumar uno a uno. Se multiplica la fila por la siguiente y se parte por dos: {fila} × {siguiente} ÷ 2 = {salto}.',
		pregunta: { t: 'La fila 0 guarda un valor, la 1 guarda dos, la 2 guarda tres… ¿Cuántos hay que saltarse para llegar a la fila {fila}?' }
	},

	'escalonada.principal': {
		t: 'El arreglo principal no guarda valores, sino dónde empieza cada fila. Miramos su posición {fila}.',
		porque: 'Cada fila es un arreglo aparte y puede estar en cualquier sitio de la memoria. No hay cuenta que lo adivine: hay que tenerlo apuntado.'
	},
	'escalonada.sigue': { t: 'Seguimos su enlace y llegamos a {primero}, donde empieza la fila {fila}, que tiene {largo} {largo|valor|valores}.' },
	'escalonada.lee': {
		t: 'Dentro de la fila, la posición {columna} guarda {valor}. Han hecho falta dos viajes a la memoria: uno por el enlace y otro por el valor.',
		porque: 'En la matriz de un solo bloque basta con uno. A cambio, aquí cada fila puede tener la longitud que quiera.'
	},
	'escalonada.escribe': { t: 'En la posición {columna} de la fila se escribe {valor}, encima de {viejo}. Las demás filas ni se enteran.' },
	'escalonada.corta': {
		t: 'La fila {fila} se acaba en la columna {ultima}: aquí no hay columna {columna}, aunque alguna otra fila sí la tenga.', caso: 'Fila más corta',
		porque: 'Cuando las filas no miden lo mismo, no vale comprobar la columna una sola vez para todas. Hay que mirar la longitud de la fila en la que se está.'
	},
	'escalonada.ninguna': {
		t: 'La fila {fila} se acaba en la columna {ultima}, y ninguna otra llega a la columna {columna}. Ahí no hay nada que leer ni sitio donde escribir.', caso: 'Fuera de la matriz'
	},
	'escalonada.misma': { t: 'La fila {una} ya está en su sitio: cambiarla por sí misma no hace nada.' },
	'escalonada.aparta': {
		t: 'Para cambiar las filas {una} y {otra} no hace falta mover valores. Primero apuntamos aparte dónde empieza la fila {una}, la de {primero}.',
		porque: 'El primer cambio va a pisar ese enlace. Si no se apunta antes, ya nadie sabría dónde está esa fila.',
		pregunta: { t: 'Hay que cambiar de sitio las filas {una} y {otra}. ¿Qué es lo que se mueve?', opciones: ['Todos los valores de las dos filas', 'Solo los dos enlaces'] }
	},
	'escalonada.primerEnlace': { t: 'La posición {una} pasa a señalar la fila que empieza por {primero}. Por un momento, las posiciones {una} y {otra} señalan la misma.' },
	'escalonada.segundoEnlace': {
		t: 'La posición {otra} señala la fila que habíamos apuntado, la de {primero}. Las filas han cambiado de sitio y ningún valor se ha movido.',
		porque: 'Da igual que las filas tengan tres valores o tres mil: siempre son dos enlaces. En una matriz de un solo bloque habría que mover todos los valores de las dos filas.'
	}
};
