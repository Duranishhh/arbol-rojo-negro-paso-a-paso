const REHACER = { t: 'Las firmas ya estaban hechas y {palabra} acaba de llegar. ¿Hay que rehacerlas mirando todas las palabras?', opciones: ['No, basta con comparar la nueva con lo apuntado', 'Sí, hay que mirarlas todas otra vez'] };
const QUE_APUNTA_B = { t: 'A ha apuntado el {otro}, que es el puesto de {otra}. ¿Y B?', opciones: ['El mismo número', 'Uno más bajo', 'Uno más alto'] };
const VALORES_POSIBLES = { t: 'Probamos con solo {k} barajas. ¿Qué estimaciones pueden salir?', opciones: ['Cualquiera entre 0 y 100 %', 'Solo 0, 25, 50, 75 o 100 %', 'Siempre la de verdad'] };
const PRECIO = 'Lo que se estima es la proporción de barajas que coinciden. Con 4 barajas solo hay cinco resultados posibles; con más, la cuenta puede afinar.';

export default {
	// ---- Los conjuntos ----
	'escribir': {
		t: 'El conjunto A tiene {na} {na|palabra|palabras} y el B tiene {nb}. Palabras que están en los dos: {comunes}.',
		porque: 'Cada conjunto resume un documento: qué palabras aparecen, sin repetir y sin importar el orden. Cuantas más compartan, más se parecen.'
	},
	'escribir.muchas': { t: 'Entre los dos suman {distintas} palabras distintas y en el dibujo caben {maximo}. Todo se queda como estaba.' },
	'vacio': { t: '{n|El conjunto|Los conjuntos} {vacios} no {n|tiene|tienen} palabras. Sin palabras no hay nada que resumir: añade alguna.' },

	// ---- Construir las firmas ----
	'firmar.barajar': {
		t: 'Barajamos un mazo de {mazo} cartas en el que cada palabra es una carta. El número es el puesto en el que ha salido.',
		porque: 'La misma palabra es la misma carta en los dos conjuntos, así que su puesto vale para A y para B. En la práctica no se baraja nada: una función hash da a cada palabra un número que parece al azar.'
	},
	'firmar.a': {
		t: 'De las palabras de A, la que ha salido antes es {palabra}. Su puesto, el {puesto}, es lo único que se apunta en la firma de A.',
		pregunta: { t: 'La firma de A guarda solo el puesto de la palabra de A que ha salido antes. ¿Cuál es?' }
	},
	'firmar.b.igual': {
		t: 'En B también sale antes {palabra}, así que apunta el mismo {puesto}. En esta baraja las firmas coinciden.',
		pregunta: QUE_APUNTA_B
	},
	'firmar.b.distinta': {
		t: 'En B sale antes {palabra}, con el {puesto}. En esta baraja las firmas no coinciden.',
		pregunta: QUE_APUNTA_B
	},
	'firmar.otra.igual': { t: 'Baraja {baraja}: puestos nuevos. En los dos conjuntos sale antes {pa}, y las dos firmas apuntan {ma}.' },
	'firmar.otra.distinta': { t: 'Baraja {baraja}: puestos nuevos. En A sale antes {pa}, con el {ma}; en B, {pb}, con el {mb}.' },
	'firmar.fin': {
		t: 'Cada conjunto queda resumido en {k} números: esa es su firma. Para comparar ya no hacen falta las palabras.',
		porque: 'La firma mide lo mismo tenga el conjunto cinco palabras o un millón. Ahí está el ahorro.'
	},

	// ---- Comparar ----
	'comparar.firmar': { t: 'Faltaban las firmas. Barajamos {k} veces y, en cada una, cada conjunto apunta su puesto más bajo.' },
	'comparar.igual': {
		t: 'Baraja {baraja}: las dos firmas tienen {ma}. La primera de todas las palabras es {palabra}, y está en los dos conjuntos.',
		caso: 'Coinciden',
		porque: 'Cualquier palabra puede salir la primera con la misma facilidad. Por eso, la proporción de barajas que coinciden se acerca a la proporción de palabras comunes.'
	},
	'comparar.distinta': {
		t: 'Baraja {baraja}: {ma} no es igual que {mb}. La primera de todas las palabras es {palabra}, y solo está en {donde}.',
		caso: 'No coinciden',
		porque: 'Si la primera de todas falta en un conjunto, ese conjunto tiene que apuntar otra que salió después.'
	},
	'comparar.estima': {
		t: 'Las firmas coinciden en {iguales} de {k} barajas. Con eso estimamos que los conjuntos se parecen un {estimado} %.',
		pregunta: { t: 'Las firmas coinciden en {iguales} de {k} barajas. ¿Qué parecido se estima?' }
	},
	'comparar.real.exacta': {
		t: 'El parecido de verdad son las palabras comunes divididas entre todas las distintas: {comunes} de {total}, un {real} %. Esta vez la firma acierta de lleno.',
		caso: 'Acierta',
		porque: 'Ha habido algo de suerte. Con {k} barajas lo normal es desviarse unos {tipico} puntos.'
	},
	'comparar.real.desvia': {
		t: 'El parecido de verdad son las palabras comunes divididas entre todas las distintas: {comunes} de {total}, un {real} %. La firma se desvía {desvio} {desvio|punto|puntos}.',
		caso: 'Se desvía',
		porque: 'La firma solo estima. Con {k} barajas lo normal es desviarse unos {tipico} puntos. Para que el error baje a la mitad hacen falta cuatro veces más barajas.'
	},
	'comparar.real.identicos': {
		t: 'Los dos conjuntos son el mismo: el parecido de verdad es {real} %. Con conjuntos iguales las firmas coinciden siempre.',
		caso: 'Iguales',
		porque: 'Al revés no vale: dos conjuntos distintos también pueden tener la misma firma por casualidad, sobre todo con pocas barajas.'
	},
	'comparar.real.disjuntos': {
		t: 'No comparten ninguna palabra: el parecido de verdad es {real} %. Aquí las firmas no pueden coincidir nunca.',
		caso: 'Nada en común',
		porque: 'Para coincidir, la primera de todas tendría que estar en los dos conjuntos, y no hay ninguna así.'
	},

	// ---- Otras barajas ----
	'rebarajar': {
		t: 'Barajamos otra vez y cada firma se rehace. Coincidían {antes} de {k}; ahora, {iguales}. El parecido de verdad sigue en {real} %.',
		porque: 'Los conjuntos no han cambiado: lo que varía es la suerte de cada baraja. Con pocas barajas, la estimación se mueve mucho.'
	},
	'rebarajar.siempre': {
		t: 'Barajamos otra vez y cada firma se rehace. Coincidían {antes} de {k} y ahora también {iguales}: con estos conjuntos, la suerte no influye.',
		porque: 'Con conjuntos iguales las firmas coinciden siempre; sin nada en común, nunca. En los demás casos sí depende de cada baraja.'
	},
	'rebarajar.sinFirmas': { t: 'Cambiamos de barajas. Como aún no hay firmas, se notará al construirlas.' },

	// ---- Más barajas ----
	'precision.real': { t: 'Dejamos la tabla a un lado. El parecido de verdad es {real} %: {comunes} de {total} {total|palabra|palabras}. Veamos cuánto se acercan firmas de distinto largo.' },
	'precision.desvia': {
		t: 'Con {k} barajas {iguales|coincide|coinciden} {iguales}: se estima un {estimado} %. Se desvía {desvio} {desvio|punto|puntos}.',
		porque: PRECIO,
		pregunta: VALORES_POSIBLES
	},
	'precision.clava': {
		t: 'Con {k} barajas {iguales|coincide|coinciden} {iguales}: se estima un {estimado} %. Sin contar decimales, es el de verdad.',
		porque: PRECIO,
		pregunta: VALORES_POSIBLES
	},
	'precision.fin': {
		t: 'Con {pocas} barajas lo normal es desviarse unos {conPocas} puntos; con {muchas}, unos {conMuchas}. Más barajas afinan, pero la firma ocupa más.',
		porque: 'Con cuatro veces más barajas, el error habitual baja a la mitad. Es lo habitual, no una promesa: a veces una firma corta acierta de casualidad.'
	},
	'precision.siempre': {
		t: 'Aquí el número de barajas da igual: con conjuntos iguales, o sin nada en común, la firma no falla nunca.',
		caso: 'Sin error'
	},

	// ---- Añadir ----
	'anadir.yaEsta': { t: 'La palabra {palabra} ya está en {donde}. Un conjunto no repite, así que nada cambia.', caso: 'Repetida' },
	'anadir.lleno': { t: 'Ya hay {maximo} palabras distintas, y en el dibujo no caben más. Quita alguna antes.' },
	'anadir.entra': { t: 'La palabra {palabra} entra en {donde}.' },
	'anadir.pasa': { t: 'La palabra {palabra} entra también en {donde}. Ahora es común a los dos.' },
	'anadir.baja': {
		t: 'Comparamos sus puestos con los apuntados. En {n|la baraja|las barajas} {barajas} sale antes, y ahí la firma cambia.',
		porque: 'Si la nueva sale antes que la apuntada, sale antes que todas las demás. No hace falta volver a mirarlas.',
		pregunta: REHACER
	},
	'anadir.igual': {
		t: 'Comparamos sus puestos con los apuntados y no sale antes en ninguna baraja. Las firmas se quedan igual.',
		porque: 'Por eso dos conjuntos distintos pueden tener la misma firma: esta palabra no ha dejado rastro.',
		pregunta: REHACER
	},

	// ---- Quitar ----
	'quitar.noEsta': { t: 'La palabra {palabra} no está en {donde}. No hay nada que quitar.', caso: 'No está' },
	'quitar.sale': { t: 'La palabra {palabra} sale {deDonde}.' },
	'quitar.vacio': { t: 'La palabra {palabra} sale {deDonde}. Ya no quedan palabras en {vacio}, así que se borran las firmas.' },
	'quitar.rehace': {
		t: 'En {n|la baraja|las barajas} {barajas} el puesto apuntado era el de {palabra}. Ahí volvemos a mirar todo el conjunto para encontrar el más bajo.',
		caso: 'Hay que rehacer',
		porque: 'La firma no guarda qué palabra iba la segunda. Añadir es barato, pero para quitar hay que conservar las palabras.'
	},
	'quitar.igual': { t: 'Ninguno de los puestos apuntados era el de {palabra}. Las firmas no cambian.' }
};
