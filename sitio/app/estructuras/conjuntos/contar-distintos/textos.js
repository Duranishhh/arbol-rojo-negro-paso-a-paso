const DONDE_ESTA = { t: 'Los bits son {resto}. ¿En qué posición aparece el primer 1, contando desde 1?', opciones: ['{a}', '{b}', '{c}'] };
const DONDE_QUEDA = { t: 'Quedan estos bits: {resto}. ¿En qué posición aparece el primer 1, contando desde 1?', opciones: ['{a}', '{b}', '{c}'] };
const QUE_QUEDA = { t: 'El récord guardado es {antes} y ahora ha salido {posicion}. ¿Qué queda guardado?', opciones: ['Sigue {antes}', 'Pasa a {posicion}', 'Se suman: {suma}'] };
const QUE_REGISTRO = { t: 'Los {cuantos} primeros bits son {primeros}. Leídos como un número binario, ¿a qué registro mandan a {valor}?', opciones: ['{a}', '{b}', '{c}'] };

export default {
	'vaciar': { t: 'Se borra todo y se empieza a contar de cero.' },
	'lleno': {
		t: 'Este laboratorio admite {maximo} valores distintos, y con estos se pasaría. Vacía el contador para seguir.',
		porque: 'El límite lo pone la página, que sí guarda los valores para poder comparar. Un contador de verdad no los guarda y puede con miles de millones.'
	},

	// ---- Llega un valor ----
	'hash': {
		t: 'Llega {valor}. La función hash lo convierte en {cuantos} bits: ceros y unos que parecen echados a cara o cruz.',
		porque: 'Parecen al azar, pero no lo son: para {valor} salen siempre los mismos. Esa es la clave de todo, porque un valor repetido no puede aportar nada nuevo.'
	},
	'registro': {
		t: 'Los {cuantos} primeros bits eligen registro. {primeros}, leído como número binario, es {j}.',
		porque: 'Un registro es una casilla que recuerda un solo número. Al repartir los valores entre varios, cada registro ve solo una parte y da su propia opinión.',
		pregunta: QUE_REGISTRO
	},
	'racha': {
		t: 'En los bits que quedan buscamos el primer 1. Está en la posición {posicion}. Ceros que tiene delante: {ceros}.',
		porque: 'Es como tirar una moneda hasta que sale cara. Tardar mucho es raro, así que una racha larga de ceros es señal de que se ha intentado muchas veces.',
		pregunta: DONDE_QUEDA
	},
	'racha.sinCeros': {
		t: 'En los bits que quedan buscamos el primer 1. Está justo al principio: posición {posicion}.',
		porque: 'Le pasa a la mitad de los valores, igual que la mitad de las veces sale cara a la primera. No dice casi nada de cuántos han llegado.',
		pregunta: DONDE_QUEDA
	},
	'uno.racha': {
		t: 'Buscamos el primer 1, de izquierda a derecha. Está en la posición {posicion}. Ceros que tiene delante: {ceros}.',
		porque: 'Es como tirar una moneda hasta que sale cara. Tardar mucho es raro, así que una racha larga de ceros es señal de que se ha intentado muchas veces.',
		pregunta: DONDE_ESTA
	},
	'uno.racha.sinCeros': {
		t: 'Buscamos el primer 1, de izquierda a derecha. Está justo al principio: posición {posicion}.',
		porque: 'Le pasa a la mitad de los valores, igual que la mitad de las veces sale cara a la primera. No dice casi nada de cuántos han llegado.',
		pregunta: DONDE_ESTA
	},
	'racha.sinUnos': {
		t: 'Los {cuantos} bits que quedan son todos 0. Se cuenta como si el 1 viniera justo después: posición {posicion}.', caso: 'Ni un solo 1',
		porque: 'Es rarísimo, como sacar {cuantos} cruces seguidas. Por eso hay un tope en lo que puede guardar un registro.'
	},

	// ---- Guardar el récord ----
	'guardar.primero': { t: 'El registro {j} estaba sin estrenar. Guarda un {posicion}, su primer récord.' },
	'uno.guardar.primero': { t: 'Todavía no había ningún récord. Se guarda un {posicion}.' },
	'guardar.record': {
		t: 'El récord guardado era {antes}, y {posicion} es más: hay récord nuevo.', caso: 'Récord',
		pregunta: QUE_QUEDA
	},
	'guardar.igual': {
		t: 'El récord guardado es {antes}, y {posicion} no lo supera. Se queda como estaba.', caso: 'Sin récord',
		porque: 'Solo se guarda lo más lejos que se ha llegado. Cuantos más valores distintos pasen, más difícil será batirlo.',
		pregunta: QUE_QUEDA
	},
	'guardar.repetido': {
		t: 'El {valor} ya había pasado, y entonces dio los mismos bits. El récord ya lo tenía en cuenta: nada cambia.', caso: 'Repetido',
		porque: 'El contador no sabe que es repetido, ni le hace falta. Un valor que vuelve da el mismo registro y la misma posición, y eso nunca puede batir un récord que ya incluye ese intento.'
	},

	// ---- Muchos de golpe ----
	'cargar.tanda': { t: 'Distintos hasta ahora: {hay}. Registros que han batido su récord en esta tanda: {cambian} de {m}.' },
	'cargar.fin': {
		t: 'Valores nuevos que han pasado: {cuantos}. El contador sigue siendo lo mismo de antes, {m} números pequeños.',
		porque: 'Cada vez que se dobla la cantidad de valores, los récords suben más o menos 1. De mil a un millón solo suben unos 10. Por eso basta con guardar números tan pequeños.'
	},
	'uno.tanda': { t: 'Distintos hasta ahora: {hay}. Lo más lejos que ha salido el primer 1 es la posición {record}.' },
	'uno.reparto': {
		t: 'La mitad de los valores empieza por 1, la cuarta parte por 01, la octava por 001… Cada columna es más o menos la mitad de la anterior.',
		porque: 'De ahí sale la idea: si se dobla la cantidad de valores, lo normal es que se alcance una columna más. Mirando solo hasta dónde se ha llegado se puede adivinar cuántos había.'
	},
	'repetir': {
		t: 'Vuelven a llegar todos los valores de antes: {cuantos}. Ya van {llegadas} llegadas, pero ningún récord se ha movido.', caso: 'Repetidos',
		porque: 'Cada valor da siempre los mismos bits, así que la segunda vuelta repite exactamente los mismos intentos. Da igual que vuelvan una vez o cien.'
	},
	'repetir.vacio': { t: 'Todavía no ha llegado ningún valor, así que no hay nada que repetir.' },

	// ---- Estimar ----
	'estimar.vacio': { t: 'No hay ningún récord guardado, así que no ha llegado nada. La respuesta es 0.' },
	'estimar.opiniones': {
		t: 'Cada registro da su opinión: se empieza en 1 y se dobla tantas veces como diga su récord. El registro {j} tiene un {record} y opina {opinion}.',
		porque: 'Cada posición sale la mitad de veces que la anterior: la 1, 1 vez de cada 2; la 2, 1 de cada 4; la 3, 1 de cada 8. Por eso cada paso más en el récord dobla la opinión.'
	},
	'estimar.media': {
		t: 'Con la media normal saldría {media}, porque la {cuantos|arrastra el que opina|arrastran los que opinan} {mayor}. Usamos otra, la media armónica: {armonica}.',
		porque: 'Primero se da la vuelta a cada número: 8 pasa a ser 1 entre 8, y 512, 1 entre 512. Se hace la media de eso y se le vuelve a dar la vuelta. Un número muy alto, vuelto, es casi 0. Así, un registro con un golpe de suerte no estropea la respuesta.'
	},
	'estimar.media.parecida': {
		t: 'Combinamos las opiniones con la media armónica: {armonica}. La normal daría casi lo mismo, {media}, porque ningún registro se aleja mucho del resto.',
		porque: 'La media armónica apenas hace caso a los números muy altos. Aquí no se nota, pero cuando un registro tiene un golpe de suerte evita que estropee la respuesta.'
	},
	'estimar.bruta': {
		t: 'Eso es lo que habrá visto cada registro. Multiplicamos por los {m} que hay y por una corrección fija, {correccion}: salen {bruta}.',
		porque: 'Un récord guarda el golpe de más suerte, no lo normal, y por eso las opiniones tiran hacia arriba. La corrección lo compensa. Está calculada de antemano y solo depende de cuántos registros hay.'
	},
	'estimar.pocos': {
		t: 'No pasa de {limite} y quedan registros sin estrenar: {vacios} de {m}. Con tan pocos valores esta cuenta no es de fiar.', caso: 'Pocos valores',
		porque: 'Un registro sin estrenar no ha visto nada, pero en la cuenta opina 1. Con muchos así, la respuesta sale inflada. El límite de {limite} es dos veces y media el número de registros.'
	},
	'estimar.vacios': {
		t: 'Miramos los vacíos. Si siguen sin estrenar {vacios} de {m}, el número de valores que mejor encaja es {dice}.', caso: 'Pocos valores',
		porque: 'Es como tirar bolas a {m} cubos sin mirar: por los cubos que siguen vacíos se adivina cuántas bolas se han tirado. Cuando se llenan todos, el truco deja de servir y hay que volver a los récords.'
	},
	'estimar.final': {
		t: 'La respuesta es {dice} y la cifra de verdad, {real}. Se ha desviado {error} por ciento.',
		porque: 'Con {m} registros, lo normal es desviarse alrededor de un {tipico} por ciento. Cuando han llegado bastantes valores, ya no importa cuántos sean, solo cuántos registros hay. Con cuatro veces más registros, la mitad de error.'
	},
	'estimar.clavada': {
		t: 'La respuesta es {dice} y la cifra de verdad, {real}. Esta vez ha salido exacta.',
		porque: 'Ha habido suerte. Con {m} registros, lo normal es desviarse alrededor de un {tipico} por ciento.'
	},

	// ---- Estimar con un solo récord ----
	'uno.opinion': {
		t: 'El récord es {record}. Que el primer 1 salga justo ahí pasa 1 vez de cada {opinion}, así que habrán llegado unos {opinion}.',
		porque: 'Es el mismo cálculo que con una moneda. Para ver algo que pasa 1 vez de cada {opinion}, lo normal es tener que intentarlo unas {opinion} veces.'
	},
	'uno.mitad': {
		t: 'Pero un récord guarda el golpe de más suerte, y eso tira hacia arriba. Se compensa quedándose con la mitad: {dice}.',
		porque: 'Con esta corrección, unas veces se pasa y otras se queda corto, pero ya no se pasa casi siempre.'
	},
	'uno.cerca': {
		t: 'La respuesta es {dice} y la cifra de verdad, {real}. Esta vez se acerca, pero con un solo récord manda la suerte.',
		porque: 'Un solo valor raro que llegue a partir de ahora puede doblar la respuesta, o multiplicarla por cien. La solución es tener muchos registros y combinar sus opiniones.'
	},
	'uno.lejos': {
		t: 'La respuesta es {dice} y la cifra de verdad, {real}. No se parecen: con un solo récord manda la suerte.',
		porque: 'Basta un valor con mucha suerte para estropear la respuesta, y ya no hay forma de arreglarla, porque el récord nunca baja. Además, solo sabe responder 1, 2, 4, 8, 16… La solución es tener muchos registros y combinar sus opiniones.'
	},

	// ---- Juntar dos contadores ----
	'juntar.otro': {
		t: 'Otro contador igual que este ha contado por su lado. Valores que ha visto: {cuantos}. De ellos, los que también pasaron por aquí: {comunes}.',
		porque: 'Tiene que ser igual de verdad: los mismos registros y la misma función hash. Si no, el mismo valor daría bits distintos en cada sitio.'
	},
	'juntar.maximo': {
		t: 'En cada registro nos quedamos con el mayor de los dos récords. Los que suben aquí: {cambian}.',
		porque: 'El récord de todos los valores juntos es el mayor de los dos récords. No hace falta volver a mirar ni un solo valor.',
		pregunta: { t: 'Cada registro tiene su récord en los dos contadores. ¿Cómo se juntan?', opciones: ['Sumando los dos', 'Quedándose con el mayor', 'Haciendo la media'] }
	},
	'juntar.fin': {
		t: 'Es el mismo contador que si todo hubiera pasado por aquí. Distintos en total: {hay}. Un valor que hayan visto los dos solo cuenta una vez.',
		porque: 'Con dos listas de valores habría que buscar los repetidos. Aquí se resuelve solo, porque el mismo valor da el mismo récord en los dos sitios.'
	}
};
