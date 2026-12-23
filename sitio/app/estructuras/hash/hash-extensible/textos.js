const QUE_HACER = {
	t: '{clave} va a una cubeta llena. Sus claves comparten {local} {local|bit|bits} del final (es su profundidad) y el directorio mira {global}. ¿Qué hace falta?',
	opciones: ['Dividir solo esa cubeta', 'Duplicar el directorio y dividir la cubeta', 'Agrandar la tabla y repartir de nuevo todas las claves']
};
const REPARTO = 'El bit en color junto a cada clave es el que decide: 0, se queda; 1, pasa a la nueva. Las demás cubetas ni se leen.';
const REDIRIGIR = {
	porque: 'Si no se cambiara, al buscar una clave que acabe en {final} se leería la cubeta vieja y no aparecería.',
	pregunta: { t: 'La cubeta nueva guarda las claves que acaban en {final}. ¿Qué entradas la tienen que señalar?' }
};

export default {
	'mirar': {
		t: '{clave} en binario es {binario}. El directorio se fija en el final, {entrada}: esa entrada dice cuál es su cubeta.',
		porque: 'En binario, cada cifra (cada bit) vale el doble que la de su derecha: 1, 2, 4, 8, 16… Lo que valen sus unos, sumado, da {clave}: {suma}. Los bits que mira el directorio son su profundidad global, que ahora es {bits}.',
		pregunta: { t: '{clave} en binario es {binario}, y la profundidad global (los bits que mira el directorio) es {bits}. ¿A qué entrada del directorio va?' }
	},
	'vaciar': { t: 'Todo vuelve a empezar: un directorio de dos entradas, que mira un solo bit, y dos cubetas vacías.' },

	// ---- Buscar ----
	'buscar.si': {
		t: '{clave} está en la cubeta {cubeta}. La tabla guarda {claves} {claves|clave|claves} y ha bastado con leer una cubeta.', caso: 'Encontrada',
		porque: 'Cada cubeta es una página de disco, el trozo que se lee de una vez. El directorio dice cuál es, así que siempre basta con una lectura, por mucho que crezca la tabla.'
	},
	'buscar.no': {
		t: 'En la cubeta {cubeta} no aparece {clave}, así que no está en la tabla.', caso: 'No está',
		porque: 'Todas las claves con ese final van a esta cubeta. Si {clave} estuviera, estaría aquí.',
		pregunta: { t: 'Se lee la cubeta {cubeta} y {clave} no aparece. ¿Y ahora?', opciones: ['Seguir por la cubeta siguiente', 'Nada más: no está en la tabla'] }
	},

	// ---- Insertar ----
	'insertar.repetida': { t: '{clave} ya estaba en su cubeta. Cada clave se guarda una sola vez, así que no cambia nada.', caso: 'Clave repetida' },
	'insertar.cabe': { t: 'La entrada {entrada} lleva a la cubeta {cubeta}, que tiene sitio: {clave} entra y no hay que tocar nada más.', caso: 'Hay sitio' },
	'insertar.ahoraSi': { t: 'Ahora sí: {clave} acaba en {entrada} y en su cubeta hay sitio.' },
	'insertar.tope': {
		t: '{clave} no cabe. El directorio de este dibujo mira {tope} bits como mucho, y con esos acaba igual que toda su cubeta: {final}. Se queda fuera.', caso: 'Acaban igual',
		porque: 'Un directorio mayor sí las separaría, aunque para tan pocas claves saldría caro. Lo que no separa ninguno son claves a las que la función hash da el mismo número: entonces se cuelga una página más de la cubeta.'
	},
	'llena.dividir': {
		t: 'La cubeta {cubeta} está llena y {clave} no cabe. La señalan {cuantas} entradas, así que basta con dividirla: ya hay para las dos mitades.', caso: 'Dividir sin duplicar', pregunta: QUE_HACER,
		porque: 'La cubeta tiene profundidad {local}: es el número de bits del final que comparten sus claves. El directorio mira {global}, así que ya distingue más de lo que ella necesita.'
	},
	'llena.duplicar': {
		t: 'La cubeta {cubeta} está llena y {clave} no cabe. Hay que dividirla, pero solo la señala una entrada: primero toca duplicar el directorio.', caso: 'Duplicar y dividir', pregunta: QUE_HACER,
		porque: 'Dos mitades necesitan dos entradas distintas. Cuando la profundidad de la cubeta es igual que la del directorio, solo hay una.'
	},
	'llena.otraVez': {
		t: 'Mala suerte: las claves han caído todas en el mismo lado y {clave} sigue sin caber en la {cubeta}. Hay que dividir otra vez, mirando un bit más.', caso: 'Otra división',
		porque: 'Dividir no garantiza un reparto. Si las claves también coinciden en el bit nuevo, una mitad se queda con todo y la otra, vacía.'
	},
	'duplicar': {
		t: 'El directorio pasa de {antes} a {ahora} entradas. La mitad nueva es una copia de la otra: {nueva} señala a la misma cubeta que {vieja}.', caso: 'Duplicar el directorio',
		porque: 'Se copian enlaces, no claves. Ninguna cubeta se mueve ni se lee, y por eso cuesta tan poco.'
	},
	'dividir.crear': {
		t: 'Se crea otra cubeta. Una será para las claves que acaban en {vieja} y la nueva, para las que acaban en {nueva}.', caso: 'División',
		porque: 'Las dos tienen un bit más de profundidad: el que las distingue. Es el que aparece en color junto a cada clave.'
	},
	'repartir': { t: 'A la cubeta nueva pasan las que acaban en {nueva}: {pasan}. En la vieja se quedan las que acaban en {vieja}: {quedan}.', caso: 'División', porque: REPARTO },
	'repartir.ninguna': { t: 'Todas acaban en {vieja}, así que no se mueve ninguna. La cubeta nueva se queda vacía.', caso: 'División', porque: REPARTO },
	'repartir.todas': { t: 'Todas acaban en {nueva} y pasan a la cubeta nueva. La vieja se queda vacía.', caso: 'División', porque: REPARTO },
	'redirigir.una': { t: 'La entrada {entradas} deja de señalar a la cubeta vieja y señala a la nueva. Ya se puede llegar hasta ella.', caso: 'División', ...REDIRIGIR },
	'redirigir.varias': { t: 'Las entradas {entradas} acaban en {final}: dejan de señalar a la cubeta vieja y señalan a la nueva.', caso: 'División', ...REDIRIGIR },

	// ---- Insertar varias ----
	'cargar.entra': { t: '{clave} entra en la cubeta {cubeta}.' },
	'cargar.divide': { t: '{clave} no cabía: su cubeta se ha dividido y ahora está en la {cubeta}. El directorio no ha crecido.' },
	'cargar.duplica': { t: '{clave} no cabía. {veces|Ha hecho|Han hecho} falta {veces} {veces|división|divisiones}: el directorio crece hasta {entradas} entradas y {clave} queda en la cubeta {cubeta}.' },
	'cargar.repetida': { t: '{clave} ya estaba en la cubeta {cubeta}: no se añade otra vez.' },
	'cargar.tope': { t: '{clave} se queda fuera: su cubeta está llena de claves que acaban en {final}, igual que ella, y este dibujo no mira más bits.' },
	'cargar.fin': {
		t: 'Listo. Hay {claves} {claves|clave|claves}, {cubetas} cubetas y un directorio de {entradas} entradas.',
		porque: 'Si las claves se reparten bien, el directorio crece al ritmo de las cubetas. Si muchas acaban igual, crece mucho más deprisa que ellas.'
	},

	// ---- Eliminar ----
	'eliminar.esta': { t: '{clave} está en la cubeta {cubeta}. Vamos a sacarla.' },
	'eliminar.sale': { t: 'Sale {clave}. En la cubeta {cubeta} {quedan|queda|quedan} {quedan} {quedan|clave|claves}.' },
	'juntar.senala': {
		t: 'La cubeta {vacia} está vacía y sobra. {cuantas|La entrada|Las entradas} que la {cuantas|señalaba|señalaban} {cuantas|pasa|pasan} a señalar a la {queda}, su pareja.', caso: 'Juntar',
		porque: 'La pareja de una cubeta es la que se separó de ella en la última división: solo se diferencian en un bit. Juntarlas es deshacer esa división.'
	},
	'juntar.libera': {
		t: 'La cubeta vacía se libera. La que queda vuelve a admitir todas las claves que acaban en {queda}: su profundidad baja a {local}.', caso: 'Juntar',
		porque: 'Ya no tiene que distinguirse de su pareja, así que le basta con un bit menos.'
	},
	'juntar.no': {
		t: 'La cubeta {cubeta} se ha quedado vacía, pero no se puede juntar: su pareja, {pareja}, está dividida en otras más pequeñas. Se queda como está.', caso: 'No se puede juntar',
		porque: 'Solo se juntan dos cubetas de la misma profundidad. Las claves de su pareja están ahora en varias cubetas: hasta que esas se junten en una, no hay con quién unirse.',
		pregunta: { t: 'La cubeta {cubeta} se ha quedado vacía. ¿Qué pasa con ella?', opciones: ['Se junta con su pareja', 'Se queda: su pareja está dividida'] }
	},
	'reducir.sobra': {
		t: 'Ninguna cubeta tiene ya profundidad {global}: cada entrada de la segunda mitad señala a la misma cubeta que su gemela de la primera.', caso: 'Reducir el directorio',
		porque: 'Si las dos mitades son iguales, mirar el último bit añadido no sirve de nada.'
	},
	'reducir': { t: 'La mitad repetida sobra: el directorio pasa de {antes} a {ahora} entradas y mira un bit menos.', caso: 'Reducir el directorio' }
};
