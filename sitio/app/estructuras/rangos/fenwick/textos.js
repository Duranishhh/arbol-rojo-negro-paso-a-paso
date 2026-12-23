export default {
	// ---- Qué suma cada casilla
	'mirar.binario': {
		t: 'La posición {casilla} se escribe {binario} en binario, solo con unos y ceros. Lo que importa es su último 1, con los ceros que lleve detrás: {cola}, que vale {cuantas}.',
		porque: 'En binario cada cifra vale el doble que la de su derecha: 110 es 4 + 2, o sea 6. También se ve sin binario, contando cuántas veces se deja partir el número por la mitad. El 6, una vez: vale 2. El 4, dos veces: vale 2 × 2, o sea 4. Un impar, ninguna: vale 1.'
	},
	'mirar.cubre': {
		t: 'Ese {cuantas} dice cuántas posiciones suma la casilla, contando hacia atrás desde la {casilla}. Cubre {cubre} y guarda {suma}.',
		porque: 'Por eso las posiciones empiezan en 1. El 0 no tiene ningún 1 en binario: una casilla 0 no abarcaría nada, y sumando 0 no se llega a ninguna otra.'
	},

	// ---- Sumar
	'sumar.pide': { t: 'Queremos la suma desde la primera posición hasta la {hasta}. En vez de ir valor a valor, juntaremos trozos que ya están sumados.' },
	'juntar.primera': {
		t: 'El trozo que acaba en la posición {casilla} está en la casilla {casilla}: cubre {cubre} y guarda {valor}.',
		porque: 'Cada casilla suma un tramo que acaba justo en su posición. Por eso, para sumar hasta la {casilla} se empieza por la casilla {casilla}.'
	},
	'juntar.salta': {
		t: 'Faltaba {falta}. El trozo que acaba ahí lo guarda la casilla {casilla}: cubre {cubre} y suma {valor}.',
		porque: 'El salto es lo que abarcaba la casilla anterior: {previa} − {largo} = {casilla}. Así los trozos encajan sin dejar huecos y sin contar nada dos veces.',
		pregunta: { t: 'La casilla {previa} ya está sumada. ¿Con cuál seguimos?' }
	},
	'sumar.fin': {
		t: 'Hemos llegado al principio y no falta nada: la suma es {total}. Ha bastado con mirar {miradas} {miradas|casilla|casillas}.',
		porque: 'Cada salto le quita un 1 al número en binario, así que nunca hay más saltos que cifras. Con un millón de valores bastan veinte.'
	},

	'tramo.pide': { t: 'Queremos la suma desde la posición {desde} hasta la {hasta}. El árbol solo sabe sumar desde el principio: sumaremos hasta la {hasta} y quitaremos lo que sobre.' },
	'tramo.desdeUno': { t: 'El tramo empieza en la primera posición, así que no sobra nada por delante. La suma es {total}.', caso: 'Desde el principio' },
	'tramo.lleva': { t: 'Hasta la posición {hasta} suman {total}, pero ahí sobra lo de delante: {sobra}. Lo sumamos aparte, de la misma manera.' },
	'tramo.resta': {
		t: '{total} − {sobra} = {queda}. Eso suma el tramo que pedíamos.',
		porque: 'Son dos sumas desde el principio y una resta, mida lo que mida el tramo. Solo funciona porque lo que se sumó de más se puede quitar: con el mínimo no valdría.'
	},

	// ---- Cambiar
	'cambiar.igual': { t: 'La posición {posicion} se queda como estaba, en {valor}. No cambia ninguna suma.' },
	'cambiar.sumar': { t: 'En la posición {posicion} toca {accion}: pasa de {antes} a {ahora}. Ahora hay que hacer lo mismo en todas las casillas que la cubren.' },
	'cambiar.poner': {
		t: 'En la posición {posicion} había {antes} y ponemos {ahora}. Las casillas que la cubren guardan sumas: lo que les toca es la diferencia, {accion}.',
		porque: 'Escribir {ahora} en esas casillas borraría lo que suman las demás posiciones. Con la diferencia, lo demás queda intacto.'
	},
	'subir.primera': { t: 'La primera que la cubre es la casilla {casilla}, la de su misma posición: pasa de {antes} a {ahora}.' },
	'subir.salta': {
		t: 'La siguiente que cubre la posición {posicion} es la casilla {casilla}. También cambia: de {antes} a {ahora}.',
		porque: 'Ahora el salto es hacia delante, pero mide lo mismo: lo que abarca la casilla. {previa} + {largo} = {casilla}. Las que quedan en medio empiezan más allá de la posición {posicion}, así que no la suman.',
		pregunta: { t: 'La casilla {previa} ya está al día. ¿Cuál es la siguiente que cubre la posición {posicion}?' }
	},
	'subir.fin': {
		t: '{previa} + {largo} = {fuera}, y el arreglo acaba en la casilla {tamano}: hemos terminado. {cuantas|Ha|Han} cambiado {cuantas} {cuantas|casilla|casillas}.',
		porque: 'Cada salto lleva a una casilla que abarca al menos el doble. Doblando, se llega enseguida al final: con un millón de valores, veinte casillas como mucho.'
	},

	// ---- Construir
	'construir.unValor': { t: 'Con un solo valor no hay nada que sumar: la única casilla guarda {valor} y el árbol ya está terminado.', caso: 'Un solo valor' },
	'construir.copia': {
		t: 'Cada casilla empieza con el valor de su posición. Las que abarcan una sola posición ya están completas; a las demás, atenuadas, les falta lo de delante.',
		porque: 'Las posiciones empiezan en 1 porque cada casilla abarca lo que diga su último 1 en binario. El 0 no tiene ninguno: no abarcaría nada.'
	},
	'construir.pasa': {
		t: 'La casilla {casilla} ya está completa. Le pasa su {suma} a la siguiente que la cubre entera, la {siguiente}: de {antes} a {ahora}.',
		porque: 'Solo a esa, y no a todas las que la cubren. La {siguiente} se lo pasará a la suya cuando le toque, ya incluido en su suma.',
		pregunta: { t: 'La casilla {casilla} ya está completa. ¿A cuál le pasa su suma?' }
	},
	'construir.resto': { t: 'De la {desde} en adelante se hace igual: cada una espera a estar completa y entonces le pasa su suma a la siguiente que la cubre.' },
	'construir.fin': {
		t: 'El árbol está terminado con una sola pasada. {sumas|Ha|Han} hecho falta {sumas} {sumas|suma|sumas}.',
		porque: 'Añadir los valores uno a uno también serviría, pero cada uno tendría que subir por todas sus casillas. Así, cada casilla suma una sola vez.'
	},

	// ---- Buscar por suma
	'buscar.pide': {
		t: '¿En qué posición la suma desde el principio llega a {meta}? Probamos con la casilla que más abarca, la {primera}. Después, cada salto será la mitad del anterior.',
		porque: 'Es como una rifa en la que cada posición tiene tantas papeletas como dice su valor: se busca de quién es la papeleta {meta}.'
	},
	'buscar.toma': {
		t: '{faltaba|Falta|Faltan} {faltaba} y la casilla {casilla} suma {suma}: no llega. La tomamos entera y {falta|pasa|pasan} a faltar {falta}.',
		porque: 'Si ni con todo su tramo se llega, lo que buscamos está más adelante. El próximo salto se cuenta desde esta casilla.',
		pregunta: { t: '{faltaba|Falta|Faltan} {faltaba} y la casilla {casilla} suma {suma}. ¿Qué hacemos con ella?', opciones: ['Tomarla y seguir más adelante', 'No tomarla: lo que buscamos está dentro'] }
	},
	'buscar.pasa': {
		t: '{faltaba|Falta|Faltan} {faltaba} y la casilla {casilla} suma {suma}: con ella ya se llega. Lo que buscamos está dentro de su tramo, así que no la tomamos.',
		pregunta: { t: '{faltaba|Falta|Faltan} {faltaba} y la casilla {casilla} suma {suma}. ¿Qué hacemos con ella?', opciones: ['Tomarla y seguir más adelante', 'No tomarla: lo que buscamos está dentro'] }
	},
	'buscar.noExiste': { t: 'Tocaría la casilla {casilla}, pero el arreglo acaba en la {tamano}. Probamos con un salto más corto.' },
	'buscar.fin': { t: 'Lo que hemos tomado cubre {llega} y suma {total}: se queda corto. Con la siguiente, la posición {posicion}, que vale {valor}, ya se llega a {meta}.' },
	'buscar.laPrimera': { t: 'No hemos tomado ninguna casilla: con el primer valor, {valor}, ya se llega a {meta}. Es la posición {posicion}.', caso: 'En la primera posición' },
	'buscar.noHay': { t: 'Ni con todos los valores se llega a {meta}: juntos suman {total}.', caso: 'No se llega' },
	'buscar.negativos': {
		t: 'Hay un valor negativo, {valor}. Así la suma puede bajar al avanzar, y esta búsqueda no sirve.',
		porque: 'Buscar por mitades exige que la suma no baje nunca: solo así, si en un punto ya se ha llegado, más adelante también.'
	}
};
