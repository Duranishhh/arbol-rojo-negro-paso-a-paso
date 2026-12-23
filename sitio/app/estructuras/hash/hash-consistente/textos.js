const DE_QUIEN = 'Desde la posición {posicion} se avanza en sentido horario. ¿Qué servidor le toca a {clave}?';

export default {
	'sinServidores': { t: 'No hay ningún servidor en el anillo, así que ninguna clave tiene dónde guardarse. Primero hay que añadir uno.' },

	// ---- De una clave a su servidor ----
	'clave.calcula': {
		t: '{clave} por 37 son {producto}. Nos quedamos con las dos últimas cifras y sale su sitio en el anillo: la posición {posicion}.',
		porque: 'Esta cuenta es la función hash: convierte una clave en una posición, siempre la misma. Cualquier ordenador puede repetirla sin preguntar a nadie.'
	},
	'avanza.sigue': {
		t: 'Desde ahí se avanza en sentido horario. La primera marca está en la posición {hasta} y es de {servidor}: a {clave} le toca ese servidor.',
		porque: 'El programa no recorre el anillo posición a posición. Tiene las marcas ordenadas y encuentra la siguiente partiendo la lista por la mitad una y otra vez.',
		pregunta: { t: DE_QUIEN }
	},
	'avanza.vuelta': {
		t: 'De ahí al final no queda ninguna marca. Tras la posición 99 viene la 0, así que se sigue: la primera marca es la de {servidor}, en la {hasta}.', caso: 'Da la vuelta',
		porque: 'Por eso es un anillo y no una línea: no tiene final, y toda clave acaba encontrando una marca.',
		pregunta: { t: DE_QUIEN }
	},
	'avanza.justa': {
		t: 'Justo en la posición {hasta} está la marca de {servidor}, así que {clave} le toca a ese servidor sin avanzar.', caso: 'Encima de la marca',
		pregunta: { t: DE_QUIEN }
	},
	'clave.guarda': {
		t: '{clave} se guarda en el servidor {servidor}.',
		porque: 'No hace falta apuntar en ningún sitio dónde ha quedado. Quien la busque repetirá la cuenta y llegará al mismo servidor.'
	},
	'clave.repetida': { t: 'El servidor {servidor} ya tenía {clave}. La misma clave lleva siempre al mismo sitio, así que no se guarda dos veces.', caso: 'Clave repetida' },
	'clave.tope': { t: 'El dibujo admite {maximo} claves y ya no cabe otra. Quita alguna para seguir probando.' },
	'buscar.si': { t: '{servidor} tiene {clave}. {total|Es el único servidor, así que no podía estar en otro|No ha hecho falta preguntar a ningún otro servidor}.' },
	'buscar.no': {
		t: '{servidor} no tiene {clave}. Es el único sitio donde podría estar, así que no hay que buscar más: no está guardada.',
		porque: 'La cuenta es la misma al guardar y al buscar. Si alguien hubiera guardado {clave}, habría llegado a {servidor}.'
	},
	'quitarClave.esta': { t: '{servidor} tiene {clave}: es la que hay que borrar.' },
	'quitarClave.hecho': { t: '{clave} desaparece del servidor {servidor}. Las demás claves no se mueven.' },
	'cargar.caen': { t: 'La función hash da a cada clave su posición: {cuantas|cae|caen} {cuantas} {cuantas|clave nueva|claves nuevas} en el anillo.' },
	'cargar.reparte': {
		t: 'Cada clave avanza hasta la primera marca y se guarda en ese servidor. Ninguno guarda más que {servidor}: tiene {suyas} de {total}.',
		porque: 'Cuanto mayor es la parte del anillo que cubre un servidor, más claves suele recibir. La tabla dice qué porcentaje cubre cada uno.'
	},
	'cargar.unico': { t: 'Solo hay un servidor, así que todas las claves van a parar a {servidor}: ahora guarda {total}.' },
	'cargar.sobran': { t: '{sobran|Se ha quedado|Se han quedado} fuera {sobran} {sobran|clave|claves}: el dibujo no admite más de {maximo}.', caso: 'No caben todas' },
	'cargar.nada': { t: 'No se añade nada: todas esas claves ya estaban guardadas.' },
	'vaciar': { t: 'Se borran todas las claves. Los servidores siguen en su sitio del anillo.' },
	'vaciar.nada': { t: 'Ningún servidor guarda claves: no hay nada que borrar.' },

	// ---- Llega un servidor ----
	'servidor.esta': { t: 'El servidor {servidor} ya está en el anillo. Elige otro.' },
	'servidor.tope': { t: 'El servidor {servidor} necesita {cuantas} marcas y no caben: el dibujo admite {maximo} en total. Quita antes algún servidor.' },
	'servidor.primero': { t: '{servidor} es el único servidor. Todo el anillo es suyo: se empiece donde se empiece, la primera marca que aparece es suya.', caso: 'El primero' },
	'servidor.llega': {
		t: 'Llega el servidor {servidor}. La función hash también convierte los nombres en posiciones, y a {servidor} le da la {posicion}.',
		porque: 'Claves y servidores comparten el mismo anillo. Esa es la idea: el sitio de un servidor no depende de cuántos haya.'
	},
	'servidor.tramo': {
		t: '{servidor} pone su marca y se queda con el tramo que acaba en ella, de la posición {desde} a la {hasta}. Era de {pierde}.',
		porque: 'Las claves de ese tramo avanzaban hasta la marca de {pierde}. Ahora encuentran antes la de {servidor}. En el resto del anillo no cambia nada.',
		pregunta: { t: '{servidor} va a poner su marca en la posición {hasta}. ¿A quién le quita terreno?', opciones: ['Solo a {pierde}', 'Solo a {otro}', 'Un poco a cada servidor'] }
	},
	'mudanza.entra': {
		t: '{claves} {cuantas|estaba|estaban} en {origen}, pero la primera marca que {cuantas|encuentra|encuentran} ahora es de {destino}: {cuantas|se muda|se mudan} allí.',
		pregunta: { t: 'Parte del terreno de {origen} es ahora de {destino}. ¿Qué claves de {origen} se mudan?', opciones: ['Todas las de {origen}', 'Solo {claves}', 'Solo {quedan}'] }
	},
	'mudanza.ninguna': { t: 'En el terreno que ahora es de {servidor} no había ninguna clave. No se muda nada.', caso: 'Sin mudanza' },
	'mudanza.vacia': { t: 'Todavía no hay claves guardadas, así que {servidor} empieza vacío.' },
	'mudanza.cuentas': {
		t: 'En total, {mudadas|se ha mudado|se han mudado} {mudadas} de {total} {total|clave|claves}. Si el servidor lo decidiera el resto de dividir la clave entre cuántos servidores hay, {resto|habría cambiado|habrían cambiado} {resto}.',
		porque: 'En ese otro reparto, al pasar de {antes} a {ahora} la división ya no es la misma, y muchos restos cambian. En el anillo solo cambia de dueño una parte.'
	},

	// ---- Se va un servidor ----
	'servidor.falta': { t: 'El servidor {servidor} no está en el anillo: no hay nada que quitar.' },
	'quitar.unico': { t: '{servidor} es el único servidor y guarda claves. Si se quita, no habría a quién pasárselas: antes hay que añadir otro.', caso: 'El último que queda' },
	'quitar.ultimo': { t: 'Se quita {servidor}, que no guardaba nada. El anillo se queda sin servidores.' },
	'quitar.tramo': {
		t: 'Se quita la marca de {servidor}, que estaba en la {posicion}. Su tramo pasa entero a la marca siguiente, la de {hereda}.',
		porque: 'Quien avance por ese tramo ya no encuentra la marca de {servidor}. Sigue adelante y llega a la de {hereda}.',
		pregunta: { t: 'Hay que quitar a {servidor}. ¿Quién se queda con su tramo?', opciones: ['Solo {otro}', 'Solo {hereda}', 'Un poco cada servidor'] }
	},
	'mudanza.sale': { t: '{claves} {cuantas|avanza|avanzan} hasta la marca siguiente, que ahora es de {destino}, y {cuantas|se muda|se mudan} a ese servidor.' },
	'quitar.apagado': {
		t: '{servidor} ya no tiene marcas ni claves, así que se puede apagar.',
		porque: 'Si un servidor se avería de golpe, no le da tiempo a entregar nada. Por eso los sistemas reales guardan copias de cada clave en los servidores siguientes del anillo.'
	},

	// ---- Nodos virtuales ----
	'virtual.llega': {
		t: 'Llega el servidor {servidor} con {cuantas} marcas, de {primera} a {ultima}. La función hash da a cada una su propia posición.',
		porque: 'A cada marca se la llama nodo virtual. No es otro ordenador: es otro nombre del mismo servidor, y todo lo que caiga ahí lo guarda él.'
	},
	'virtual.tramos': {
		t: 'Cada marca se queda con el tramo que acaba en ella. Esta vez {cuantos|pierde|pierden} terreno {pierden}.',
		porque: 'Con una sola marca, el recién llegado aliviaría a un único servidor. Con varias, puede quitar un poco a unos cuantos.'
	},
	'virtual.sale': {
		t: 'Se quitan las {cuantas} marcas de {servidor}. Cada tramo pasa a la siguiente marca que quede: {cuantos|hereda|heredan} terreno {heredan}.',
		porque: 'Con una sola marca, todo iría a parar al servidor siguiente, que podría no dar abasto. Con varias, el peso suele repartirse.'
	}
};
