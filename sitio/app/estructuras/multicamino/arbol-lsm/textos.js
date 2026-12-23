const LLENA = {
	t: 'Hay que volcar la memoria, y el nivel 0 admite dos tramos como mucho. ¿Qué toca?',
	opciones: ['Escribirla en el disco como un tramo nuevo', 'Hacer sitio primero en el nivel 0', 'Meter cada clave en un tramo que ya existe']
};
const LAPIDA = { t: 'La menor clave pendiente es {clave}, y su versión más nueva es una lápida. ¿Qué hace la mezcla con ella?', opciones: ['La copia al tramo nuevo', 'La tira: ya no tapa nada'] };
const BORRAR = { t: 'Hay que borrar {clave}. ¿Cómo se hace?', opciones: ['Se anota en la memoria que está borrada', 'Se quita del todo, sin dejar rastro'] };

export default {
	'vacio': { t: 'No hay ninguna clave, ni en la memoria ni en el disco: no hay dónde buscar.' },
	'vaciar': { t: 'Se quita todo: la memoria y el disco quedan vacíos.' },
	'lleno': {
		t: 'El dibujo admite {tope} claves distintas, y las borradas cuentan mientras sigan ocupando sitio. Vuelca y compacta para quitarlas, o cambia una clave que ya exista.'
	},

	'poner.entra': {
		t: '{clave} entra en la memoria con {contenido}, en su sitio por orden. El disco no se toca.',
		porque: 'Escribir en el disco clave a clave, cada una en un sitio distinto, es lento. Aquí se juntan muchas en la memoria y se escriben todas de una vez.'
	},
	'poner.tapa': {
		t: '{clave} entra en la memoria con {contenido}. Lo que tenía en el disco sigue ahí, pero tapado: siempre se mira antes lo más nuevo.', caso: 'Versión nueva',
		pregunta: { t: 'En el disco ya hay una versión de {clave}. Al ponerla otra vez, ¿qué pasa con la del disco?', opciones: ['Nada: queda tapada por la nueva', 'Se busca en el disco y se cambia', 'Se borra del disco'] },
		porque: 'Buscarla para cambiarla costaría leer y escribir en el disco. El dibujo la atenúa para que tú lo veas, pero el árbol ni siquiera ha mirado si estaba.'
	},
	'poner.cambia': {
		t: '{clave} ya estaba en la memoria: ahora su contenido es {contenido}. No hace falta otra entrada.', caso: 'Ya en memoria',
		porque: 'La memoria es el único sitio donde algo se puede cambiar. En el disco, un tramo escrito ya no se modifica.'
	},
	'poner.revive': { t: '{clave} tenía en la memoria una lápida, la marca de borrada. Ahora la sustituye {contenido}: la clave vuelve a existir.', caso: 'Ya en memoria' },

	'borrar.tapa': {
		t: 'Se anota en la memoria una lápida para {clave}: una marca de que está borrada. La versión del disco sigue ahí, tapada.', caso: 'Lápida', pregunta: BORRAR,
		porque: 'Los tramos del disco no se modifican, así que no se puede quitar nada de ellos. Por eso borrar, al principio, no libera sitio: ocupa más.'
	},
	'borrar.ciega': {
		t: 'Se anota en la memoria una lápida para {clave}: una marca de que está borrada. Nadie ha comprobado si la clave existía.', caso: 'Lápida',
		porque: 'Comprobarlo obligaría a leer el disco. Una lápida de más no hace daño: la quitará una mezcla más adelante.'
	},
	'borrar.cambia': {
		t: '{clave} estaba en la memoria: su contenido deja paso a una lápida, la marca de que está borrada.', caso: 'Lápida', pregunta: BORRAR,
		porque: 'Si solo se quitara de la memoria, una versión más vieja que hubiera en el disco volvería a salir en las búsquedas.'
	},
	'borrar.repetida': { t: '{clave} ya tenía una lápida en la memoria. Todo sigue igual.' },

	'memoria.llena': {
		t: 'La memoria ha llegado a su tope de {n} claves. Hay que volcarla: pasarla entera al disco.',
		porque: 'En la práctica caben muchos miles de claves, así que se vuelca muy de vez en cuando. Y no hay que esperar: mientras una memoria se vuelca, se escribe en otra nueva.'
	},
	'volcar.vacia': { t: 'La memoria está vacía: no hay nada que volcar.' },
	'volcar.escribe': {
		t: 'La memoria se escribe de un tirón como un tramo nuevo del nivel 0 y queda vacía. El tramo sale ordenado porque la memoria ya lo estaba.', caso: 'Volcado', pregunta: LLENA,
		porque: 'Escribir seguido es lo más rápido que sabe hacer un disco. A partir de ahora este tramo solo se lee: nadie lo cambiará.'
	},
	'volcar.filtro': {
		t: 'El tramo guarda también su filtro de Bloom: cada clave enciende {encendidas} casillas, las barras altas. Servirá para no leer el tramo en vano.', caso: 'Volcado',
		porque: 'Un filtro es tan pequeño que se tiene a mano en la memoria. Si una clave tiene alguna casilla apagada, seguro que no está en el tramo.'
	},
	'nivel0.lleno': {
		t: 'El nivel 0 ya tiene {n} tramos, su tope. Antes de volcar hay que hacer sitio: se mezclarán entre ellos y con lo que haya en el nivel 1.', caso: 'Compactación', pregunta: LLENA,
		porque: 'Los tramos del nivel 0 pueden repetir claves, así que una búsqueda quizá tenga que mirarlos todos. Si se amontonaran, buscar sería cada vez más lento.'
	},
	'nivel1.desborda': {
		t: 'El nivel 1 tiene {n} claves y su tope es {limite}. Su tramo tiene que pasar al nivel 2.', caso: 'Nivel lleno',
		porque: 'En la práctica, el tope de cada nivel suele ser unas diez veces el del anterior. Así bastan muy pocos niveles para guardar muchísimas claves, y hay pocos sitios donde buscar.'
	},
	'nivel1.baja': {
		t: 'En el nivel 2 no hay nada con qué mezclar: el tramo cambia de nivel tal como está, sin volver a escribirse.', caso: 'Nivel lleno',
		pregunta: { t: 'El tramo del nivel 1 tiene que bajar y el nivel 2 está vacío. ¿Qué hace falta?', opciones: ['Solo cambiarlo de nivel', 'Volver a escribir todas sus claves'] }
	},

	'compactar.nada': { t: 'En el disco no hay ningún tramo: no hay nada que compactar.' },
	'compactar.yaEsta': { t: 'En el disco solo queda un tramo y está en el último nivel. No hay versiones viejas ni lápidas que quitar.' },
	'mezcla.empieza': {
		t: 'Empieza una mezcla hacia el nivel {nivel}. Tramos que entran: {n}. En cada uno se mira su primera clave.', caso: 'Compactación',
		porque: 'Compactar es reunir tramos en uno nuevo. Como todos están ordenados, basta con leerlos una vez de principio a fin.'
	},
	'mezcla.menor': {
		t: 'De las primeras claves de cada tramo, la menor es {clave}: se copia al tramo nuevo. En su tramo se pasa a mirar la siguiente, si la hay.', caso: 'Compactación',
		pregunta: { t: 'Cada tramo enseña su primera clave. ¿Cuál se copia antes al tramo nuevo?' },
		porque: 'Dentro de cada tramo, lo que viene detrás es mayor. Por eso la menor de todas tiene que ser una de las primeras.'
	},
	'mezcla.siguen': { t: 'Siempre pasa la menor clave pendiente: ahora, {claves}. {n|No está repetida|Ninguna está repetida} en los tramos que se mezclan.', caso: 'Compactación' },
	'mezcla.resto': {
		t: 'Solo queda un tramo con claves pendientes: {n|se copia|se copian} {claves} sin comparar con nadie.', caso: 'Compactación'
	},
	'mezcla.repetida': {
		t: '{clave} está en {n} de los tramos que se mezclan. Pasa solo la del más nuevo, con {contenido}; {viejas|la vieja se descarta|las viejas se descartan}.', caso: 'Clave repetida',
		pregunta: { t: 'La menor clave pendiente está en {n} tramos a la vez. ¿Cuál pasa?', opciones: ['Solo la del tramo más nuevo', 'Solo la del tramo más viejo', 'Todas'] },
		porque: 'Las viejas ya estaban tapadas y ninguna búsqueda llegaba a ellas. Ahora, por fin, dejan de ocupar sitio.'
	},
	'mezcla.lapidaPasa': {
		t: 'La versión más nueva de {clave} es una lápida. Se copia, porque más abajo queda un tramo donde puede haber una versión vieja.', caso: 'Lápida que sigue', pregunta: LAPIDA,
		porque: 'Si se tirara ya, la versión vieja de más abajo quedaría destapada y la clave borrada volvería a aparecer.'
	},
	'mezcla.lapidaTira': {
		t: 'La versión más nueva de {clave} es una lápida y más abajo no quedan tramos: ya no tapa nada. No se copia ninguna versión de {clave}.', caso: 'Lápida que se tira', pregunta: LAPIDA,
		porque: 'Este es el momento en que un borrado libera sitio de verdad: ni la lápida ni lo que tapaba llegan al tramo nuevo.'
	},
	'mezcla.fin': {
		t: 'El tramo nuevo, con su filtro, ocupa el nivel {nivel}. Solo ahora {n|se borra el tramo viejo|se borran los tramos viejos}.', caso: 'Compactación',
		porque: 'Mientras se mezcla, los tramos viejos siguen enteros: se puede buscar en ellos, y si se va la luz no se pierde nada.'
	},
	'mezcla.vacia': { t: 'No se ha copiado ninguna clave: {n|se borra el tramo viejo|se borran los tramos viejos} y no hace falta escribir ninguno nuevo.', caso: 'Compactación' },

	'buscar.enMemoria': { t: '{clave} está en la memoria, con {contenido}. Es lo más nuevo que hay: no hace falta leer el disco.' },
	'buscar.lapidaMemoria': { t: 'En la memoria hay una lápida para {clave}: está borrada. La respuesta es que no existe, y no hace falta leer el disco.', caso: 'Lápida' },
	'buscar.noEnMemoria': {
		t: '{clave} no está en la memoria. Se sigue por el disco, del tramo más nuevo al más viejo.',
		porque: 'Con ese orden, la primera versión que aparezca es la buena: las demás son más viejas.'
	},
	'buscar.sinDisco': { t: '{clave} no está en la memoria y en el disco no hay ningún tramo: no existe.' },
	'filtro.no': {
		t: 'Se consulta el filtro del {donde}: de las 2 casillas de {clave}, las subrayadas, {apagadas|una está apagada|ninguna está encendida}. Seguro que no está, así que no se lee.', caso: 'Lectura ahorrada',
		porque: 'Si {clave} estuviera en el tramo, al escribirlo habría encendido las dos.'
	},
	'filtro.si': {
		t: 'Se consulta el filtro del {donde}: las 2 casillas de {clave}, las subrayadas, están encendidas. Puede que esté: hay que leerlo.',
		porque: 'El filtro no sabe quién encendió cada casilla. Pudo ser {clave} o pudieron ser otras claves.'
	},
	'buscar.falsaAlarma': {
		t: 'Se lee el {donde} y {clave} no está: falsa alarma del filtro. Otras claves habían encendido sus casillas.', caso: 'Falsa alarma',
		porque: 'Una falsa alarma cuesta una lectura inútil, pero nunca da una respuesta equivocada. Con más casillas por clave hay menos.'
	},
	'buscar.si': {
		t: 'Se lee el {donde} y ahí está {clave}, con {contenido}. Lo que falte por mirar es más viejo: no hace falta. Tramos leídos: {lecturas}.',
		pregunta: { t: '{clave} aparece en el {donde}. ¿Se siguen mirando los tramos que faltan?', opciones: ['No: esta es la versión más nueva', 'Sí: puede haber una más nueva', 'Sí: hay que juntar todas las versiones'] },
		porque: 'El tramo está ordenado, así que dentro se llega enseguida a la clave.'
	},
	'buscar.lapida': {
		t: 'Se lee el {donde} y ahí hay una lápida para {clave}: está borrada. La respuesta es que no existe. Tramos leídos: {lecturas}.', caso: 'Lápida',
		pregunta: { t: 'En el {donde}, {clave} tiene una lápida. ¿Qué se responde?', opciones: ['Que no existe, y se deja de buscar', 'Nada: se sigue buscando hasta dar con un contenido'] },
		porque: 'Si se siguiera buscando, podría aparecer una versión anterior al borrado y se daría por buena.'
	},
	'buscar.noEsta': { t: 'No quedan más tramos: {clave} no existe. Tramos leídos: {lecturas}. Lecturas ahorradas por los filtros: {saltados}.' }
};
