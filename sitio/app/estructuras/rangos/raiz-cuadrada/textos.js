const QUE_TOMAMOS = {
	t: 'El tramo va de la posición {desde} a la {hasta}. El bloque {bloque} ocupa de la {principio} a la {final}. ¿Qué tomamos de él?',
	opciones: ['Su resumen', 'Los valores que caen en el tramo, sueltos']
};

const QUE_RESUMEN = {
	t: 'Había un {viejo} y ahora hay un {nuevo}. Antes del cambio, el menor del bloque {bloque} era {antes}. ¿Qué hay que hacer con su resumen?',
	opciones: ['Dejarlo como está', 'Poner en él el valor nuevo', 'Repasar todos los valores del bloque']
};

const preguntaMinimo = antes => ({ ...QUE_RESUMEN, t: QUE_RESUMEN.t.replace('{antes}', antes) });

export default {
	// ---- Construir
	'construir.parte': {
		t: 'Hay {cuantos} {cuantos|valor|valores}. La raíz cuadrada de {cuantos} es {tamano}, así que hacemos bloques de {tamano}. {bloques|Sale|Salen} {bloques}, y cada bloque tendrá su resumen: un solo número que responde por todos sus valores.',
		porque: 'Con bloques pequeños habría muchos resúmenes que juntar; con bloques grandes, muchos valores sueltos en los bordes. La raíz cuadrada equilibra las dos cosas: hay más o menos tantos bloques como valores en cada uno.'
	},
	'construir.redondea': {
		t: 'Hay {cuantos} valores. La raíz cuadrada de {cuantos} queda entre {abajo} y {tamano}; la redondeamos hacia arriba y hacemos bloques de {tamano}. {bloques|Sale|Salen} {bloques}.',
		porque: 'No hace falta que la raíz sea exacta: solo se busca un tamaño de bloque parecido al número de bloques. Si al final no quedan valores para llenar el último, será más corto.',
		caso: 'Raíz no exacta'
	},
	'suma.resume': { t: 'El resumen del bloque {bloque} es la suma de lo que tiene dentro, {valores}: en total, {resumen}.' },
	'suma.resumeCorto': {
		t: 'Al último bloque solo le {cuantos|queda|quedan} {cuantos} {cuantos|valor|valores}. Se resume igual que los demás, y su suma es {resumen}.', caso: 'Último bloque incompleto'
	},
	'minimo.resume': { t: 'El resumen del bloque {bloque} es el menor de sus valores. Entre {valores}, el menor es {resumen}.' },
	'minimo.resumeCorto': {
		t: 'Al último bloque solo le {cuantos|queda|quedan} {cuantos} {cuantos|valor|valores}. Se resume igual que los demás, y su mínimo es {resumen}.', caso: 'Último bloque incompleto'
	},
	'construir.fin': {
		t: 'Listo: {cuantos} {cuantos|valor|valores} y {bloques} {bloques|resumen|resúmenes}. Cuando un tramo cubra un bloque entero, bastará con leer su resumen.'
	},

	// ---- Consultar
	'suma.pide': {
		t: 'Queremos la suma de la posición {desde} a la {hasta}. Iremos bloque a bloque: de los que entren enteros sirve el resumen; de los demás, solo valores sueltos.'
	},
	'suma.pideUno': { t: 'El tramo más corto que hay: solo la posición {desde}. Se hace igual, mirando si llena su bloque.', caso: 'Un solo valor' },
	'suma.entero': {
		t: 'El bloque {bloque} entra entero en el tramo. Su resumen, {resumen}, ya suma sus {cuantos} valores, así que no hace falta mirarlos. Llevamos {total}.',
		pregunta: QUE_TOMAMOS
	},
	'suma.sueltos': {
		t: 'El bloque {bloque} solo entra en parte. Su resumen contaría también valores de fuera, así que tomamos solo {cuantos|el valor que cae|los valores que caen} en el tramo: {sueltos}. Llevamos {total}.',
		porque: 'Esto solo pasa en los dos bordes del tramo. Todos los bloques que hay entre medias entran enteros.',
		pregunta: QUE_TOMAMOS
	},
	'suma.dentro': {
		t: 'El tramo cae dentro del bloque {bloque} sin llenarlo, y el resumen contaría valores de fuera. Tomamos {cuantos|el valor suelto|los valores sueltos}: {sueltos}. Llevamos {total}.',
		caso: 'Dentro de un bloque'
	},
	'suma.bloqueDeUno': { t: 'El bloque {bloque} entra entero y solo tiene un valor: su resumen es ese mismo, {resumen}. Llevamos {total}.' },
	'suma.fin': {
		t: 'El tramo suma {total}. Tenía {cuantos} valores y hemos tomado {miradas} {miradas|número|números}.',
		porque: 'Cuantos más valores hay, más se nota. Con un millón, los bloques son de mil: como mucho se toman unos tres mil números, entre los sueltos de los dos bordes y los resúmenes.'
	},
	'suma.finSinAhorro': {
		t: 'El tramo suma {total}. Esta vez los resúmenes no ahorran nada: hemos tomado {miradas} {miradas|número, el único valor que tenía|números, tantos como valores tenía}.',
		porque: 'Para ahorrar, el tramo tiene que cubrir entero algún bloque de varios valores. Los que no lo hacen son cortos, y por eso tampoco cuestan mucho.'
	},

	'minimo.pide': {
		t: 'Queremos el menor valor de la posición {desde} a la {hasta}. Iremos bloque a bloque: de los que entren enteros sirve el resumen; de los demás, solo valores sueltos.'
	},
	'minimo.pideUno': { t: 'El tramo más corto que hay: solo la posición {desde}. Se hace igual, mirando si llena su bloque.', caso: 'Un solo valor' },
	'minimo.entero': {
		t: 'El bloque {bloque} entra entero en el tramo. Su resumen, {resumen}, es el menor de sus {cuantos} valores, así que no hace falta mirarlos. El menor hasta ahora es {total}.',
		pregunta: QUE_TOMAMOS
	},
	'minimo.sueltos': {
		t: 'El bloque {bloque} solo entra en parte. Su resumen, {resumen}, podría venir de fuera del tramo, así que miramos {cuantos|el que cae|los que caen} dentro: {sueltos}. El menor hasta ahora es {total}.',
		porque: 'El resumen dice cuánto vale el menor, pero no en qué posición está. Si está fuera del tramo, daría una respuesta falsa.',
		pregunta: QUE_TOMAMOS
	},
	'minimo.dentro': {
		t: 'El tramo cae dentro del bloque {bloque} sin llenarlo, y el resumen podría venir de fuera. Miramos {cuantos|el valor suelto|los valores sueltos}: {sueltos}. El menor es {total}.',
		caso: 'Dentro de un bloque'
	},
	'minimo.bloqueDeUno': { t: 'El bloque {bloque} entra entero y solo tiene un valor: su resumen es ese mismo, {resumen}. El menor hasta ahora es {total}.' },
	'minimo.fin': {
		t: 'El menor del tramo es {total}. Tenía {cuantos} valores y hemos mirado {miradas} {miradas|número|números}.',
		porque: 'Las sumas prefijas no servirían aquí: una suma que sobra se resta, pero un mínimo no se puede quitar. Los bloques no necesitan quitar nada, solo juntar trozos.'
	},
	'minimo.finSinAhorro': {
		t: 'El menor del tramo es {total}. Esta vez los resúmenes no ahorran nada: hemos mirado {miradas} {miradas|número, el único valor que tenía|números, tantos como valores tenía}.',
		porque: 'Para ahorrar, el tramo tiene que cubrir entero algún bloque de varios valores. Los que no lo hacen son cortos, y por eso tampoco cuestan mucho.'
	},

	// ---- Cambiar
	'cambiar.igual': { t: 'En la posición {posicion} ya había un {valor}: no cambia nada, ni el valor ni el resumen.' },
	'suma.cambia': {
		t: 'En la posición {posicion} ponemos {nuevo} en lugar de {viejo}. El resumen del bloque {bloque} ya no vale{bloques||; los demás no cuentan esa posición y siguen bien}.',
		porque: 'Cada valor está en un solo bloque, así que un cambio estropea un solo resumen. En las sumas prefijas estropearía todas las que van detrás.',
		pregunta: { t: 'Vamos a cambiar el valor de la posición {posicion}, que está en el bloque {bloque}. ¿Qué resúmenes dejarán de valer?', opciones: ['Solo el de su bloque', 'El de su bloque y los que van detrás'] }
	},
	'suma.sube': {
		t: 'El valor ha subido {cambio}, así que la suma de su bloque sube lo mismo: de {antes} pasa a {resumen}. No hace falta volver a sumar el bloque.'
	},
	'suma.baja': {
		t: 'El valor ha bajado {cambio}, así que la suma de su bloque baja lo mismo: de {antes} pasa a {resumen}. No hace falta volver a sumar el bloque.'
	},
	'minimo.cambia': {
		t: 'En la posición {posicion} ponemos {nuevo} en lugar de {viejo}. Solo puede afectar al resumen del bloque {bloque}, que dice {resumen}. Hay que ver si sigue siendo cierto.'
	},
	'minimo.gana': {
		t: 'El {nuevo} es menor que {antes}, el mínimo que había. Pasa a ser el resumen del bloque, sin mirar los demás valores.', caso: 'Llega uno menor',
		pregunta: preguntaMinimo('{antes}')
	},
	'minimo.sigue': {
		t: 'El {viejo} que se va no era el menor, y el {nuevo} que llega no baja de {resumen}. El resumen se queda como está.', caso: 'El mínimo no se toca',
		pregunta: preguntaMinimo('{resumen}')
	},
	'minimo.repasa': {
		t: 'El {viejo} que se va era el menor del bloque. El resumen no recuerda quién iba detrás de él: hay que repasar todos los valores del bloque {bloque}.', caso: 'Se va el mínimo',
		porque: 'Con la suma bastaba con la diferencia. El mínimo no se puede deshacer así: guarda al ganador, pero olvida a todos los demás.',
		pregunta: preguntaMinimo('{resumen}')
	},
	'minimo.recalculado': { t: 'Entre {valores}, el menor es {resumen}. Ese es el nuevo resumen, y solo hemos tenido que mirar este bloque.' },
	'minimo.repetido': { t: 'En el bloque hay otro {resumen}, así que el mínimo sigue siendo el mismo.', caso: 'Mínimo repetido' },
	'minimo.unico': { t: 'El bloque {bloque} solo tiene ese valor, así que su mínimo es él mismo: {resumen}.', caso: 'Bloque de un valor' }
};
