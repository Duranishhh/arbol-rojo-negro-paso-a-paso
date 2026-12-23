const LADO = {
	t: '{nuevo} está en {sitio} y {nodo}, en {suSitio}. ¿Qué se compara y hacia dónde va {nuevo}?',
	opciones: ['La x: a la izquierda', 'La x: a la derecha', 'La y: hacia abajo', 'La y: hacia arriba']
};
const MIRAR = { t: '¿Hay que mirar en el trozo de {hijo}?', opciones: ['Sí: el círculo entra en él', 'No: el círculo no llega'] };
const QUE_HACER = { t: 'Le toca al trozo de {punto}. ¿Qué hacemos con él?', opciones: ['Descartarlo entero', 'Quedárnoslo entero', 'Mirar punto a punto'] };

const RAIZ = { t: 'La raíz corta por x. ¿A quién conviene poner ahí para que el reparto quede lo más parejo posible?' };

export default {
	'vacio': { t: 'Todavía no hay ningún punto en el plano. Inserta alguno para empezar.' },
	'vaciar': { t: 'Se quitan todos los puntos. El plano queda sin cortes.' },
	'lleno': { t: 'El dibujo admite {maximo} puntos. Elimina alguno para seguir.' },
	'noEsta': { t: 'El punto {punto} no está en el plano.' },

	// ---- Insertar
	'insertar.raiz': {
		t: '{nuevo} es el primer punto, así que ocupa la raíz. Por él pasa un corte que divide el plano en dos: a un lado, las x menores; al otro, las demás.',
		caso: 'Primer punto'
	},
	'insertar.empieza': { t: 'Llega {nuevo}, en {sitio}. Para encontrarle sitio se empieza por la raíz, {raiz}.' },
	'bajar.xMenor': { t: '{nodo} corta por x, en el {b}. La x de {nuevo} es {a}, menor: va a la izquierda.', pregunta: LADO },
	'bajar.xMayor': { t: '{nodo} corta por x, en el {b}. La x de {nuevo} es {a}, mayor: va a la derecha.', pregunta: LADO },
	'bajar.yMenor': { t: '{nodo} corta por y, en el {b}. La y de {nuevo} es {a}, menor: va hacia abajo, que en el árbol es la izquierda.', pregunta: LADO },
	'bajar.yMayor': { t: '{nodo} corta por y, en el {b}. La y de {nuevo} es {a}, mayor: va hacia arriba, que en el árbol es la derecha.', pregunta: LADO },
	'bajar.empate': {
		t: '{nodo} corta por {eje}, en el {b}, y {nuevo} tiene justo esa {eje}. Los empates van siempre {hacia}.', caso: 'Empate', pregunta: LADO,
		porque: 'Da igual a qué lado vayan, pero tiene que ser siempre el mismo. Si no, para buscar un punto habría que mirar en los dos.'
	},
	'insertar.cuelga': {
		t: 'Ahí no hay nadie. {nuevo} se cuelga de {padre} y corta su trozo {como}.',
		porque: 'Cada nivel del árbol corta en un sentido: el primero por x, el segundo por y, el tercero otra vez por x. Y el corte no cruza todo el plano: solo el trozo en el que ha caído el punto.'
	},
	'insertar.repetido': { t: 'En ese sitio ya está {punto}. No se añade otro encima.', caso: 'Repetido' },

	// ---- El más cercano
	'cerca.empieza': { t: 'Ponemos una marca en {sitio}. ¿Qué punto tiene más cerca? Vamos a averiguarlo sin medirlos todos.' },
	'cerca.primero': { t: 'Se empieza por la raíz. {punto} está a {distancia} de la marca. El círculo tiene ese tamaño: solo puede ganarle un punto que esté dentro.' },
	'cerca.mejor': { t: '{punto} está a {distancia}, más cerca que {antes}. Pasa a ser el mejor y el círculo se encoge.' },
	'cerca.peor': { t: '{punto} está a {distancia}. No mejora a {mejor}, que está a {radio}, y el círculo se queda como estaba.' },
	'cerca.encima': { t: '{punto} está justo en la marca. Nadie puede estar más cerca, así que no hay que mirar más.' },
	'cerca.lado': {
		t: 'La marca cae en el trozo de {hijo}. Ese lado se mira antes que el de {otro}.',
		porque: 'Alrededor de la marca es más fácil dar pronto con un punto cercano. Cuanto antes se encoja el círculo, más trozos se podrán descartar.'
	},
	'cerca.entra': {
		t: 'El trozo de {hijo} empieza a {lejos} de la marca, y {mejor} está más lejos, a {radio}. Ahí podría haber alguien mejor: hay que mirar.',
		caso: 'El círculo entra', pregunta: MIRAR,
		porque: 'El punto más cercano puede estar al otro lado de un corte. Quedarse con el del trozo donde cae la marca es el error más común.'
	},
	'cerca.poda': {
		t: 'El trozo de {hijo} empieza a {lejos} de la marca, y {mejor} ya está a {radio}. Ahí nadie puede mejorarlo: se descarta entero.',
		caso: 'El círculo no llega', pregunta: MIRAR,
		porque: 'Da igual cuántos puntos haya en ese trozo. Todos están, como poco, a {lejos}, y no hace falta medir ninguno.'
	},
	'cerca.fin': { t: 'El más cercano es {mejor}, a {radio} de la marca. Distancias medidas: {medidos} de {total}.' },

	// ---- Rectángulo
	'rango.empieza': { t: 'Queremos los puntos de este rectángulo: x de {x1} a {x2}, y de {y1} a {y2}. Los bordes también cuentan. Se empieza por la raíz, {raiz}, y su trozo es el plano entero.' },
	'rango.fuera': { t: 'El trozo de {punto} queda fuera del rectángulo. Se descarta entero, sin mirar ningún punto.', caso: 'Fuera', pregunta: QUE_HACER },
	'rango.entero': {
		t: 'El trozo de {punto} cabe entero en el rectángulo. {n|Vale su único punto, sin mirarlo|Valen todos sus puntos, sin mirarlos uno a uno}: {lista}.', caso: 'Dentro', pregunta: QUE_HACER,
		porque: 'Es donde más trabajo se ahorra: en ese trozo podría haber miles de puntos y bastaría con esta única comprobación.'
	},
	'rango.medioSi': { t: 'El trozo de {punto} entra solo en parte. {punto} está dentro, así que vale. Falta mirar lo que cuelga de él.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.medioNo': { t: 'El trozo de {punto} entra solo en parte. {punto} está fuera, pero lo que cuelga de él podría estar dentro.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.hojaSi': { t: 'El trozo de {punto} entra solo en parte. De {punto} no cuelga nadie, así que basta con mirarlo a él: está dentro.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.hojaNo': { t: 'El trozo de {punto} entra solo en parte. De {punto} no cuelga nadie, así que basta con mirarlo a él: está fuera.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.fin': { t: 'Puntos dentro del rectángulo: {lista}. Mirados uno a uno: {mirados} de {total}.' },
	'rango.nadie': { t: 'Dentro del rectángulo no hay ningún punto. Mirados uno a uno: {mirados} de {total}.' },

	// ---- Eliminar
	'eliminar.elegido': { t: 'Vamos a quitar {punto}. De él no cuelga nadie, así que no hay nada que recolocar.', caso: 'Sin nadie debajo' },
	'eliminar.hoja': { t: '{punto} ya no está, y su corte ha desaparecido con él.', caso: 'Sin nadie debajo' },
	'eliminar.ultimo': { t: '{punto} era el único punto. El plano queda vacío.' },
	'eliminar.hueco': {
		t: 'Quitamos {punto}. De él {n|colgaba otro punto|colgaban otros puntos}, así que queda un hueco que alguien tiene que ocupar.', caso: 'Queda un hueco',
		porque: 'No vale con subir a un hijo sin más. Cambiaría de nivel, pasaría a cortar en el otro sentido y todo lo que cuelga de él quedaría mal repartido.'
	},
	'eliminar.pasa': {
		t: 'A la derecha del hueco no hay nadie. Todo lo que cuelga a su izquierda se pasa a la derecha.', caso: 'Solo hay lado izquierdo',
		porque: 'El hueco lo ocupará el de {eje} menor. Los demás empatarán con él o serán mayores, y su lado es el derecho. Eligiendo el mayor, un empate quedaría en el lado equivocado.'
	},
	'eliminar.busca': {
		t: 'El hueco corta por {eje}. Lo puede ocupar el punto de {eje} menor de los que cuelgan a su derecha. Para saber cuál es, {n|basta con mirar|se miran}: {mirados}.',
		porque: 'En un punto que corta por {eje}, los que tienen una {eje} menor están a su izquierda, y basta con seguir por ahí. En los que cortan por {otro} pueden estar en cualquiera de los dos lados.'
	},
	'eliminar.sube': {
		t: '{punto} tiene la {eje} menor, {valor}. Ocupa el hueco, y el corte pasa por él. Ahora el hueco está donde estaba {punto}.',
		pregunta: { t: 'Hace falta el de {eje} menor de los que cuelgan a la derecha del hueco. ¿Quién es?' },
		porque: 'A su izquierda siguen quedando los menores que él, y a su derecha, los iguales o mayores. El corte se mueve, pero nadie cambia de lado.'
	},
	'eliminar.fin': { t: 'Del hueco ya no cuelga nadie: se quita sin más. {punto} ya no está y los demás cortes siguen valiendo.' },

	// ---- Equilibrar
	'equilibrar.nada': { t: 'Con menos de tres puntos no hay nada que repartir mejor.' },
	'equilibrar.yaEsta': {
		t: 'Con {cuantos} puntos hacen falta al menos {antes} niveles, y son justo los que tiene. No hay nada que mejorar.', caso: 'Ya es lo más bajo posible',
		porque: 'En el primer nivel cabe un punto, en el segundo dos, en el tercero cuatro: cada nivel admite el doble que el anterior.'
	},
	'equilibrar.ver': {
		t: 'Hay {cuantos} puntos, y el árbol tiene {antes} niveles. Con giros no se puede arreglar: hay que rehacerlo entero.',
		porque: 'Los giros de los árboles de búsqueda no sirven aquí. Al girar, un punto cambia de nivel y pasaría a cortar en el otro sentido.'
	},
	'equilibrar.suelta': { t: 'Se borran todos los cortes. Los puntos siguen en su sitio del plano, pero hay que volver a colocarlos en el árbol.' },
	'equilibrar.raiz': {
		t: 'Puestos en orden de x, el del medio es {punto}: será la raíz. A su izquierda {menores|queda|quedan} {menores}, y a su derecha, {mayores}.',
		pregunta: RAIZ
	},
	'equilibrar.raizEmpate': {
		t: 'El punto del medio empata en x con otros, y los empates van a la derecha. Lo más parejo es poner a {punto}: {menores} a su izquierda y {mayores} a su derecha.',
		caso: 'Empate en el medio', pregunta: RAIZ
	},
	'equilibrar.nivel': {
		t: 'En cada trozo se hace lo mismo, ahora por {eje}: corta el que queda en medio. {n|Punto elegido|Puntos elegidos} en este nivel: {lista}.',
		porque: 'Si el del medio empata con otros, no se puede cortar entre ellos, porque los empates van juntos a la derecha. Se corta entonces por el sitio más parejo que se pueda.'
	},
	'equilibrar.fin': {
		t: 'El árbol está rehecho. Niveles que tenía: {antes}. Niveles que tiene: {ahora}.',
		porque: 'Si cada corte deja la mitad a cada lado, mil puntos caben en diez niveles.'
	}
};
