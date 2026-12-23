const FILA = { t: 'La última letra leída es {anterior}. Saltamos a la fila que empieza por ella. ¿En qué termina esa fila?' };

export default {
	'sinTexto': { t: 'Todavía no hay ningún texto con el que trabajar. Pon uno con «{boton}».' },

	// ---- Transformar ----
	'marca': {
		t: 'Al final de {texto} ponemos una marca, {marca}. No es una letra del texto y, al ordenar, va antes que todas.',
		porque: 'La marca dice dónde acaba el texto. Sin ella, «banana» y «nabana» darían el mismo resultado y no se podría volver atrás.'
	},
	'rota': { t: 'Pasamos la primera letra, {letra}, al final. Sale otra fila con las mismas letras: {fila}. Se llama rotación.' },
	'todas': { t: 'Lo repetimos hasta dar la vuelta entera. Quedan {cuantas} filas, una por cada letra y otra por la marca.' },
	'ordena.primera': {
		t: 'Ahora ponemos las filas en orden alfabético. Empezamos mirando solo la primera letra: la fila que empieza por {marca} pasa a ser la primera.'
	},
	'ordena.empate': {
		t: 'Las filas que empiezan por {letra} empatan. Deciden las letras siguientes, y va primero {primera}.',
		porque: 'Se comparan como en un diccionario, letra a letra hasta la primera distinta. Nunca hay que pasar de la marca, porque en cada fila está en otro sitio.',
		pregunta: { t: 'Varias filas empiezan por {letra}. ¿Cuál de estas va primero?' }
	},
	'columna': {
		t: 'Las filas ya están en orden. La última columna, leída de arriba abajo, es la transformada: {salida}.',
		porque: 'Se guarda solo esa columna, que ocupa lo mismo que el texto con su marca. En «Deshacer» se ve cómo vuelve a salir el texto a partir de ella.'
	},
	'rachas.menos': {
		t: 'Las letras iguales han quedado más juntas. Contando también las sueltas, el texto tenía {antes} grupos y la transformada, {ahora}. Así se comprime mejor.',
		porque: 'La última letra de una fila es la que va en el texto justo delante de la primera. Las filas que empiezan por «ue» van seguidas, y delante de «ue» hay muchas veces una «q»: en la última columna salen muchas q juntas.'
	},
	'rachas.igual': {
		t: 'Contamos los grupos de letras iguales seguidas, también las sueltas: {antes} en el texto y {ahora} en la transformada. Aquí no se gana nada.',
		porque: 'La transformada junta letras cuando el texto repite trozos. En un texto largo pasa mucho; en una palabra corta puede no pasar.'
	},

	// ---- Sin escribir la tabla ----
	'sufijos.inicio': {
		t: 'La tabla entera sobra. De cada fila basta la posición del texto donde empieza; hasta la {marca}, cada una es un final del texto.',
		porque: 'Lo que va detrás de la marca nunca decide el orden. Por eso ordenar las filas es ordenar los finales del texto. Esa lista de posiciones se llama arreglo de sufijos.'
	},
	'sufijos.primera': {
		t: 'La primera fila empieza en la posición {inicio}. Su última letra es la que va justo delante en el texto, la de la posición {previa}: {letra}.',
		porque: 'Una rotación empieza en su posición, da la vuelta y acaba justo antes de volver a ella.',
		pregunta: { t: 'La primera fila empieza en la posición {inicio} del texto. ¿En qué letra terminaba?', opciones: ['En {letra}, la de la posición {previa}', 'En {suya}, la de la posición {inicio}'] }
	},
	'sufijos.cero': { t: 'La fila que empieza en la posición {inicio} no tiene nada delante. Se da la vuelta y le toca lo último: la {marca}.', caso: 'El principio del texto' },
	'sufijos.resto': {
		t: 'Con {faltan|la que falta|las demás} se hace igual y sale lo mismo, {salida}, sin necesidad de las rotaciones.',
		porque: 'Con un millón de letras, la tabla tendría un billón de casillas. Las posiciones ordenadas son solo un millón de números.'
	},
	'sufijos.nada': { t: 'No quedan más filas. Sale lo mismo, {salida}, sin necesidad de las rotaciones.' },

	// ---- Deshacer ----
	'deshacer.inicio': { t: 'Solo tenemos {transformada}. Si es una transformada, es la última columna de una tabla ordenada; el resto de la tabla se ha perdido.' },
	'deshacer.primera': {
		t: 'La primera columna tiene las mismas letras, pero en orden alfabético. Ya sabemos cómo empieza y cómo termina cada fila.',
		porque: 'En cada columna de la tabla están todas las letras del texto. Y la primera está ordenada porque las filas lo estaban.'
	},
	'deshacer.numerar': {
		t: 'Numeramos las letras repetidas de arriba abajo. La primera {letra} de una columna es la misma letra del texto que la primera {letra} de la otra.',
		porque: 'Las filas que empiezan por esa letra están ordenadas por lo que va detrás de ella. Las que terminan en ella también, porque lo que va detrás es el resto de la fila. Por eso el orden es el mismo.',
		pregunta: {
			t: 'Hay varias {letra} en cada columna. La de más arriba en la última columna, ¿cuál es en la primera?',
			opciones: ['La de más abajo', 'La de más arriba', 'No se puede saber']
		}
	},
	'leer.primera': {
		t: 'La fila {fila} empieza por la marca y termina en {letra}. Lo que cierra una fila va justo delante de lo que la abre: es la última letra del texto.',
		porque: 'La fila es el texto dado la vuelta. Después de su última letra se sigue leyendo por la primera.'
	},
	'leer.sigue': { t: 'Buscamos esa misma {anterior} en la primera columna: abre la fila {fila}. Esa fila termina en {letra}, que va justo delante.', pregunta: FILA },
	'leer.fin': { t: 'La misma {anterior} abre la fila {fila}, que termina en la marca: delante ya no hay nada. El texto era {texto}.', pregunta: FILA },
	'leer.corta': {
		t: 'La fila {fila} termina en la marca y el texto tendría que estar completo, pero {cuantas|queda una letra|quedan letras} sin leer: {faltan}. {transformada} no sale de ningún texto.',
		caso: 'No es una transformada',
		porque: 'Al transformar un texto, los saltos pasan por todas las filas antes de volver a la marca. No vale cualquier mezcla de letras.'
	},

	// ---- Preparar el texto donde se busca ----
	'preparar.tabla': {
		t: 'Estas son las rotaciones ordenadas de {texto} con su marca. Para buscar bastan la primera columna y la última.',
		porque: 'Ni siquiera hace falta el texto: se puede rehacer con la última columna, como se ve en «Deshacer».'
	},
	'preparar.numerar': {
		t: 'Numeramos las letras repetidas de arriba abajo: la primera {letra} de una columna es la misma que la primera de la otra. También apuntamos en qué fila empieza cada letra.',
		porque: 'Las filas que empiezan por una letra y las que terminan en ella guardan el mismo orden: el de lo que va detrás de esa letra.'
	},
	'preparar.sinRepetidas': { t: 'No hay letras repetidas: cada una aparece una vez en cada columna. Apuntamos en qué fila empieza cada una.' },

	// ---- Buscar ----
	'buscar.inicio': {
		t: 'Lo que se busca se llama patrón. ¿Cuántas veces aparece {patron}? Lo leemos al revés, de la última letra a la primera.',
		porque: 'La última columna dice qué letra va delante de cada fila. Con ella se puede alargar un trozo por delante, pero no por detrás.'
	},
	'buscar.ultima': {
		t: 'El patrón termina en {letra}. {cuantas|Fila que empieza|Filas que empiezan} por ella: {filas}. {cuantas|La|Las} da la lista de primeras filas.',
		porque: 'Como la tabla está ordenada, las filas que empiezan igual van siempre juntas. Van desde la que dice la lista hasta justo antes de donde empieza la letra siguiente.'
	},
	'buscar.sinLetra': { t: 'Ninguna fila empieza por la {letra}: no está en el texto, así que {patron} tampoco.', caso: 'No está' },
	'buscar.mira': {
		t: 'Ahora toca la {letra}, que tiene que ir delante de {leido}. En {marcadas|la fila marcada|las filas marcadas}, la última columna tiene {halladas}.',
		porque: 'La última letra de una fila va en el texto justo delante de la primera. Y no se recorren las filas: otra tabla guarda cuántas veces ha salido cada letra hasta cada fila. Con mirarla al principio y al final de lo marcado se sabe cuántas hay.'
	},
	'buscar.salta': {
		t: 'Buscamos {cuantas|esa misma letra|esas mismas letras} en la primera columna. {cuantas|Abre la fila que empieza|Abren las filas que empiezan} por {nuevo}: {filas}.',
		porque: 'Basta una suma. Las filas de la {letra} empiezan en la {comienzo}. Letras iguales a ella que había en la última columna, por encima de lo que estaba marcado: {antes}. Sumando sale la primera fila nueva: {desde}.',
		pregunta: { t: 'Ya sabemos qué {letra} van delante de {leido}. ¿Dónde están las filas que empiezan por {nuevo}?' }
	},
	'buscar.nadie': {
		t: 'Ahora toca la {letra}, pero {marcadas|la fila marcada no termina|ninguna de las filas marcadas termina} en ella. Nunca va delante de {leido}: {patron} no está.',
		caso: 'No está',
		porque: 'Lo marcado son todas las apariciones de {leido}. Si ninguna lleva esa letra delante, no hay más sitios donde mirar.'
	},
	'buscar.fin': {
		t: 'No quedan letras. Cada fila marcada es una aparición: {patron} está {cuantas} {cuantas|vez|veces} en el texto.',
		porque: 'El trabajo depende de lo largo que sea el patrón, no del texto. Da igual buscar en una página que en un genoma entero.'
	},
	'buscar.donde': {
		t: 'Para saber dónde, se apunta además en qué posición del texto empieza cada fila. {patron} empieza en {cuantas|la posición|las posiciones} {posiciones}.',
		porque: 'Para gastar menos memoria se apuntan solo algunas. Desde las demás se salta de fila en fila, una letra atrás cada vez, hasta dar con una apuntada.'
	}
};
