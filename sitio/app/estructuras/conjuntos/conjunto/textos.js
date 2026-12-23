const ENTRA = { t: 'Ya sabemos qué cubeta de {cual} le toca a {valor}. ¿Cambia el conjunto?', opciones: ['Sí: {valor} entra', 'No: ya estaba'] };
const PASA = opciones => ({ t: 'Le toca a {valor}, que está en {de}. ¿Llega al resultado?', opciones });
const EN_LOS_DOS = PASA(['Sí: también está en {otro}', 'No: en {otro} no está']);
const SOLO_EN_UNO = PASA(['Sí: en {otro} no está', 'No: también está en {otro}']);
const UNIR = { t: 'Llega {valor}, de B. ¿Hay que añadirlo al resultado?', opciones: ['Sí: todavía no está', 'No: ya está'] };
const MITAD = { t: 'Buscamos {valor}. El del medio de los que quedan es {medio}. ¿Dónde puede estar?', opciones: ['A su izquierda', 'Es ese mismo', 'A su derecha'] };
const AVANZA = { t: 'Ya están comparados. ¿Qué cursor avanza?', opciones: ['El de A', 'El de B', 'Los dos'] };
const DESCARTA = 'Van de menor a mayor. Si quedan dos en el medio, se mira el de la izquierda. Con una sola mirada se descartan, además del que se mira, todos los que quedan al otro lado.';
const CUBETA = 'Una cubeta es un compartimento en el que se juntan los valores que dan el mismo resto. {valor} no puede estar en ninguna otra: basta con mirar esa.';
const VACIO = 'El conjunto vacío es un conjunto como cualquier otro: no es un error, es una respuesta.';

export default {
	'vaciar': { t: 'A y B se quedan vacíos.' },
	'lleno': { t: 'El dibujo admite {maximo} valores en cada conjunto y {cual} ya los tiene. En memoria cabrían más.' },
	'cargar.entran': { t: '{n|Entra|Entran de una vez} en {cual}: {valores}.' },
	'cargar.repetidos': { t: 'Un conjunto no guarda repetidos. No {n|entra|entran} otra vez en {cual}: {valores}.' },

	// ---- Un conjunto solo ----
	'cuenta': {
		t: 'El resto de dividir {valor} entre {m} es {i}: en {cual}, {valor} solo puede estar en la cubeta {i}.',
		porque: 'Una cubeta es un compartimento en el que se juntan los valores que dan el mismo resto. El resto está entre 0 y {ultima}, y para el mismo valor sale siempre igual: basta con mirar esa cubeta.',
		pregunta: { t: 'Hay {m} cubetas, de la 0 a la {ultima}. ¿Cuál le toca a {valor}?' }
	},
	'consultar.si': {
		t: '{valor} está en {cual}. Comparaciones: {veces}.', caso: 'Está',
		porque: 'Esta es la pregunta para la que existe un conjunto: ¿está o no está? No importa cuántas veces llegó ni en qué orden.'
	},
	'consultar.no': {
		t: 'En la cubeta {i} no está {valor}, así que no está en {cual}. Las demás no hace falta mirarlas. Comparaciones: {veces}.', caso: 'No está',
		porque: 'Si {valor} se hubiera añadido, la misma cuenta lo habría traído a esta cubeta.'
	},
	'anadir.repetido': {
		t: '{valor} ya estaba en {cual}: el conjunto se queda igual.', caso: 'Ya estaba',
		porque: 'Un conjunto solo recuerda quién está. Tener {valor} dos veces no cambiaría ninguna respuesta, y al quitarlo quedaría la otra copia.',
		pregunta: ENTRA
	},
	'anadir.entra': { t: '{valor} no está en la cubeta {i}, y no puede estar en otra: es nuevo en {cual} y entra.', caso: 'Es nuevo', pregunta: ENTRA },
	'quitar.no': { t: '{valor} no está en {cual}: no hay nada que quitar.', caso: 'No está' },
	'quitar.esta': { t: 'Aquí está {valor}. En un conjunto no hay repetidos, así que basta con quitar este.' },
	'quitar.fuera': { t: '{valor} sale de la cubeta {i}. Valores que quedan en {cual}: {quedan}.' },

	// ---- Buscar por mitades ----
	'mitad.vacio': { t: '{cual} está vacío: no hay con quién comparar {valor}.' },
	'mitad.menor': { t: '{valor} es menor que el del medio, {medio}: solo puede estar a su izquierda.', porque: DESCARTA, pregunta: MITAD },
	'mitad.mayor': { t: '{valor} es mayor que el del medio, {medio}: solo puede estar a su derecha.', porque: DESCARTA, pregunta: MITAD },
	'mitad.igual': { t: 'El que miramos es justo {medio}: ya lo tenemos.', pregunta: MITAD },
	'mitad.ultimo': { t: '{valor} es {comparado} que {medio}, y a su {lado} ya no queda ninguno por mirar.' },
	'orden.no': { t: 'No hay ningún sitio más donde pueda estar {valor}: no está en {cual}. Comparaciones: {veces}.', caso: 'No está' },
	'orden.enVacio': { t: '{valor} entra en {cual}, que estaba vacío: no hay que mover a nadie.' },
	'orden.alFinal': { t: '{valor} no estaba, y es mayor que todos los de {cual}. Entra al final sin mover a nadie.', caso: 'Al final' },
	'orden.hueco': {
		t: '{valor} no está, y le toca justo antes de {siguiente}. Para abrirle hueco, {mueve|se corre|se corren} {mueve} {mueve|valor|valores} un sitio a la derecha.', caso: 'Hay que abrir sitio',
		porque: 'Este es el precio de guardarlos en orden: buscar es rápido, pero cada valor nuevo empuja a todos los que son mayores que él.',
		pregunta: { t: '{valor} no está. ¿Cuántos valores hay que mover para dejarle su sitio?' }
	},
	'orden.ocupa': { t: '{valor} ocupa el hueco, y {cual} sigue de menor a mayor.' },
	'orden.cierra': { t: '{valor} sale. Para no dejar hueco, {mueve|se corre|se corren} {mueve} {mueve|valor|valores} un sitio a la izquierda.' },
	'orden.quitaUltimo': { t: '{valor} era el último de {cual}: sale sin mover a nadie.' },

	// ---- Dos cursores ----
	'cursores.menor': {
		t: '{menor} es menor que {mayor}. En {otro} ya solo quedan valores desde {mayor} en adelante, así que {menor} no está ahí.',
		porque: 'Es la ventaja de que los dos vayan en orden: con una comparación se sabe si {menor} está en {otro}, sin buscarlo.'
	},
	'cursores.igual': { t: 'Los dos cursores señalan {valor}: está en A y también en B.' },

	// ---- Unión ----
	'unir.vacios': { t: 'A y B están vacíos: su unión también es el conjunto vacío.', caso: 'Unión' },
	'unir.copia': { t: 'La unión tiene lo que esté en A, en B o en los dos. Todo lo de A vale, así que se copia entero.', caso: 'Unión' },
	'unir.sinCopia': { t: 'La unión tiene lo que esté en A, en B o en los dos. A está vacío: de ahí no sale nada.', caso: 'Unión' },
	'unir.repetido': {
		t: 'Llega {valor}, de B. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} del resultado ya está, porque vino de A: no se añade otra vez.', caso: 'En los dos',
		porque: 'El resultado también es un conjunto. Que un valor esté en los dos no significa que haya que ponerlo dos veces.', pregunta: UNIR
	},
	'unir.entra': { t: 'Llega {valor}, de B. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} del resultado no está: se añade.', caso: 'Solo en B', porque: CUBETA, pregunta: UNIR },
	'unir.fin': {
		t: 'La unión es {valores}. Comparaciones: {veces}.',
		porque: 'Se escribe A ∪ B y se lee «A unión B». Los valores salen por cubetas, y ese orden no significa nada: en un conjunto no hay primero ni último.'
	},
	'unir.empieza': {
		t: 'La unión tiene lo que esté en A, en B o en los dos. Un cursor señala el menor de cada conjunto: el menor de todos es uno de esos dos.', caso: 'Unión',
		porque: 'Si no se repite ninguno, saldrán {tope} valores: todos los de A y todos los de B. Por eso se reservan {tope} casillas para el resultado.'
	},
	'unir.conVacio': { t: 'La unión tiene lo que esté en A, en B o en los dos. {vacio} está vacío, así que todo saldrá de {lleno}.', caso: 'Unión' },
	'unir.pasa': { t: '{valor} pasa al resultado y avanza el cursor de {de}.', caso: 'Solo en uno', pregunta: AVANZA },
	'unir.unaVez': {
		t: '{valor} pasa al resultado una sola vez, y avanzan los dos cursores.', caso: 'En los dos',
		porque: 'Si solo avanzara uno, el otro {valor} pasaría después y quedaría repetido.', pregunta: AVANZA
	},
	'unir.resto': { t: 'En {otro} no quedan valores. Lo que falta de {cual} ya va en orden: pasa tal cual, sin comparar.' },
	'unirEnOrden.fin': {
		t: 'La unión es {valores}, y ha salido ya en orden. Comparaciones: {veces}.',
		porque: 'Se escribe A ∪ B y se lee «A unión B». Con cada comparación avanza al menos un cursor, así que nunca hay más comparaciones que valores entre los dos conjuntos.'
	},

	// ---- Intersección ----
	'cruzar.vacio': { t: '{cual} está vacío: no puede haber nada que esté en los dos.', caso: 'Intersección', porque: VACIO },
	'cruzar.menor': {
		t: 'La intersección tiene solo lo que está en los dos. Recorremos {de}, que tiene menos: {n} frente a {k}. Por cada valor preguntaremos en {otro}.', caso: 'Intersección',
		porque: 'Se hace una pregunta por cada valor recorrido, y cada pregunta cuesta casi lo mismo sea cual sea el tamaño del otro. Conviene recorrer el pequeño.',
		pregunta: { t: 'Hay que recorrer un conjunto y preguntar en el otro por cada valor. ¿Cuál conviene recorrer?', opciones: ['A', 'B'] }
	},
	'cruzar.empate': { t: 'La intersección tiene solo lo que está en los dos. Tienen el mismo tamaño, así que da igual: recorremos {de} y preguntamos en {otro}.', caso: 'Intersección' },
	'cruzar.esta': { t: 'Preguntamos en {otro} por {valor}. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} está.', caso: 'En los dos', porque: CUBETA, pregunta: EN_LOS_DOS },
	'cruzar.pasa': { t: '{valor} está en A y en B: pasa al resultado.', caso: 'En los dos' },
	'cruzar.no': { t: 'Preguntamos en {otro} por {valor}. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} no está: no pasa.', caso: 'Solo en uno', porque: CUBETA, pregunta: EN_LOS_DOS },
	'cruzar.empieza': { t: 'La intersección tiene solo lo que está en los dos. Un cursor señala el menor de cada conjunto, y pasarán los que coincidan.', caso: 'Intersección' },
	'cruzar.coincide': { t: '{valor} pasa al resultado, y avanzan los dos cursores.', caso: 'En los dos', pregunta: AVANZA },
	'cruzar.salta': {
		t: '{valor} no está en los dos, así que no pasa. Avanza el cursor de {de}.', caso: 'Solo en uno', pregunta: AVANZA,
		porque: 'Avanza siempre el que señala el menor. El otro todavía puede coincidir con alguno de los que vienen.'
	},
	'cruzar.seAcaba': { t: 'En {otro} no quedan valores: lo que falta de {cual} ya no puede coincidir con nada, y ni se mira.' },
	'cruzar.fin': { t: 'En común tienen {valores}. Comparaciones: {veces}.', porque: 'Se escribe A ∩ B y se lee «A intersección B».' },
	'cruzar.nada': { t: 'No tienen nada en común: la intersección es el conjunto vacío.', caso: 'Sin nada en común', porque: VACIO },

	// ---- Diferencia ----
	'restar.vacio': { t: '{de} está vacío: no hay nada a lo que quitarle lo de {otro}.', caso: 'Diferencia', porque: VACIO },
	'restar.empieza': {
		t: 'La diferencia tiene lo que está en {de} y no en {otro}. Recorremos {de} y, por cada valor, preguntamos en {otro}.', caso: 'Diferencia',
		porque: 'Aquí no se puede elegir a quién recorrer: solo los valores de {de} pueden acabar en el resultado.'
	},
	'restar.esta': { t: 'Preguntamos en {otro} por {valor}. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} está: se queda fuera.', caso: 'En los dos', porque: CUBETA, pregunta: SOLO_EN_UNO },
	'restar.no': { t: 'Preguntamos en {otro} por {valor}. El resto de dividirlo entre {m} es {i}, y en la cubeta {i} no está.', caso: 'Solo en uno', porque: CUBETA, pregunta: SOLO_EN_UNO },
	'restar.pasa': { t: '{valor} está en {de} y no en {otro}: pasa al resultado.', caso: 'Solo en uno' },
	'restar.cursores': { t: 'La diferencia tiene lo que está en {de} y no en {otro}. Un cursor señala el menor de cada conjunto, y solo pasarán valores de {de}.', caso: 'Diferencia' },
	'restar.conVacio': { t: 'La diferencia tiene lo que está en {de} y no en {otro}. {otro} está vacío, así que no puede quitar nada.', caso: 'Diferencia' },
	'restar.libre': { t: '{valor} no está en {otro}: pasa al resultado y avanza el cursor de {de}.', caso: 'Solo en uno', pregunta: AVANZA },
	'restar.ajeno': { t: '{valor} no está en {otro}, así que no quita nada. Avanza el cursor de {de}.', caso: 'No quita nada', pregunta: AVANZA },
	'restar.coincide': { t: '{valor} está en los dos: se queda fuera, y avanzan los dos cursores.', caso: 'En los dos', pregunta: AVANZA },
	'restar.resto': { t: 'En {otro} no quedan valores que puedan quitar algo. Lo que falta de {cual} pasa tal cual, sin comparar.' },
	'restar.fin': {
		t: 'Lo que está en {de} y no en {otro}: {valores}. Comparaciones: {veces}.',
		porque: 'Se escribe {de} − {otro} y se lee «{de} menos {otro}». El orden importa: {otro} − {de} es otra pregunta, y casi siempre da otra respuesta.'
	},
	'restar.nada': { t: 'Todo lo de {de} estaba también en {otro}: la diferencia es el conjunto vacío.', caso: 'No queda nada', porque: VACIO },

	// ---- Contenido ----
	'contenido.vacio': {
		t: '{de} está vacío, así que está dentro de {otro}: no tiene ningún valor que pueda faltar allí.', caso: 'Vacío',
		porque: 'La pregunta es si hay algún valor de {de} que no esté en {otro}. Si no hay valores, no hay ninguno que falte. El vacío está contenido en todos los conjuntos.'
	},
	'contenido.noCabe': { t: '{de} tiene más valores que {otro}: {n} frente a {k}. Alguno tiene que faltar en {otro}, así que {de} no está dentro. Se sabe sin mirar ninguno.', caso: 'No cabe' },
	'contenido.recorre': { t: '{de} está dentro de {otro} si todos sus valores están también en {otro}. Preguntamos allí por cada uno.' },
	'contenido.esta': { t: '{valor} está también en {otro}, en la cubeta {i}. De momento no falta ninguno.', porque: CUBETA },
	'contenido.falta': { t: '{valor} está en {de} y no en {otro}. Con uno que falte basta: {de} no está dentro de {otro}.', caso: 'Falta uno', porque: 'Para decir que no, sobra con un ejemplo. Para decir que sí hay que comprobarlos todos.' },
	'contenido.si': {
		t: 'Todos los valores de {de} están en {otro}: {de} está dentro de {otro}.', caso: 'Está dentro',
		porque: 'Se escribe {de} ⊆ {otro} y se dice que {de} es un subconjunto de {otro}. No hace falta que {otro} tenga nada más.'
	},
	'contenido.empieza': { t: '{de} está dentro de {otro} si todos sus valores están también en {otro}. Un cursor señala el menor de cada conjunto.' },
	'contenido.coincide': { t: '{valor} no falta: está en los dos. Avanzan los dos cursores.', pregunta: AVANZA },
	'contenido.sobra': { t: '{valor} sobra en {de}, pero no importa: solo hay que encontrar los de {otro}. Avanza el cursor de {de}.', pregunta: AVANZA },
	'contenido.seAcaba': { t: 'En {otro} no quedan valores y {valor} no ha aparecido: {de} no está dentro de {otro}.', caso: 'Falta uno' }
};
