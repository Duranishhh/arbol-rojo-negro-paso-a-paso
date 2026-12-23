const DONDE_CABE = {
	t: 'La huella {huella} puede ir a la cubeta {a} o a la {b}. ¿Qué pasará?',
	opciones: ['Cabe en la {a}', 'La {a} está llena, pero cabe en la {b}', 'Están llenas las dos: habrá que echar otra huella']
};
const AL_LLEGAR = opciones => ({ t: 'Esa huella llega a la cubeta {c}. ¿Qué pasará?', opciones });
const LLEGADAS = ['Hay sitio y se queda', 'No hay sitio: entra y echa a otra'];
const QUE_SE_SABE = {
	t: 'Toca buscar la huella {huella} en la cubeta {c}. Después de mirar ahí, ¿qué dirá el filtro de {palabra}?',
	opciones: ['Todavía nada: hay que seguir mirando', 'Que seguro que no está', 'Que puede que sí']
};

export default {
	'vaciar': { t: 'Todas las cubetas quedan vacías y no hay ninguna palabra añadida.' },
	'lleno': {
		t: 'El dibujo admite {maximo} palabras y no cabe ninguna más. Quita alguna o vacía el filtro.',
		porque: 'El límite es del dibujo. Un filtro de verdad se prepara para millones.'
	},

	// ---- Huella y cubetas ----
	'calcular': {
		t: 'De las letras de {palabra} salen dos números: su huella, {huella}, y su primera cubeta, la {a}.',
		porque: 'Los dan dos funciones hash, cuentas que con la misma palabra siempre dan lo mismo. La huella es corta a propósito: es lo único que se guarda, y varias palabras pueden tener la misma.'
	},
	'calcular.segunda': {
		t: 'Su segunda cubeta sale de la primera y de la huella. La huella {huella} dice qué cifras binarias cambiar, y la {a} se convierte en la {b}.',
		porque: 'La fila del medio sale de la huella con otra función hash. Donde tiene un 1, la cifra se cambia; donde tiene un 0, se queda. Esta cuenta se llama XOR. Repetirla desde la {b} devuelve a la {a}, así que desde cualquiera de las dos se llega a la otra.'
	},

	// ---- Añadir ----
	'anadir.primera': { t: 'En la cubeta {a} hay sitio, y ahí se guarda la huella {huella}.', caso: 'Hay sitio', pregunta: DONDE_CABE },
	'anadir.segunda': { t: 'La cubeta {a} está llena, pero en la {b} hay sitio. La huella {huella} se guarda ahí.', caso: 'Hay sitio en la segunda', pregunta: DONDE_CABE },
	'anadir.sinSitio': {
		t: 'Las cubetas {a} y {b} están llenas. Hay que echar alguna huella para hacer sitio, y al azar toca en la cubeta {c}.', caso: 'Sin sitio',
		porque: 'De ahí viene el nombre: el cuco, «cuckoo» en inglés, nace en un nido ajeno y echa de él a las otras crías.',
		pregunta: DONDE_CABE
	},
	'echar.primera': {
		t: 'En la cubeta {c}, al azar, toca echar la huella {victima}. La huella {huella} ocupa su sitio.',
		porque: 'No se pierde nada todavía: la que sale también tiene otra cubeta donde puede estar.'
	},
	'echar.otra': { t: 'La cubeta {c} también está llena. Entra la huella {huella} y sale la {victima}, elegida al azar.', caso: 'Otra expulsión', pregunta: AL_LLEGAR(LLEGADAS) },
	'echar.igual': {
		t: 'La cubeta {c} está llena y al azar sale una huella igual a la que entra: la {victima}. El cambio no arregla nada.', caso: 'Huellas iguales',
		porque: 'Dos huellas iguales en la misma cubeta tienen también la misma otra cubeta. Se estorban siempre en los mismos sitios.'
	},
	'mudar.calcular': {
		t: 'La huella {huella} busca su otra cubeta con la misma cuenta: de la {c} pasa a la {destino}.',
		porque: 'Ya no se sabe de qué palabra era, porque solo se guardó la huella. Pero no hace falta: bastan la huella y la cubeta de la que sale.'
	},
	'mudar.cabe': { t: 'En la cubeta {c} hay sitio y la huella {huella} se queda. {n|Ha|Han} hecho falta {n} {n|expulsión|expulsiones}.', caso: 'Todas colocadas', pregunta: AL_LLEGAR(LLEGADAS) },
	'mudar.tope': {
		t: 'La cubeta {c} también está llena. Ya van {n} expulsiones, el máximo permitido, y la huella {huella} sigue sin sitio. Se deja de intentar.', caso: 'Demasiadas expulsiones',
		porque: 'Sin un máximo, las huellas podrían estar echándose unas a otras para siempre. En filtros grandes se permiten cientos.'
	},
	'anadir.noCabe': {
		t: 'La palabra {palabra} no se ha podido añadir. Cada huella vuelve a donde estaba antes de empezar.', caso: 'No cabe',
		porque: 'Si se dejara fuera la última huella echada, el filtro negaría una palabra que sí está. Lo que toca es avisar. Preparar un filtro más grande lo arregla, salvo que el problema sea la misma palabra repetida.'
	},
	'anadir.fin': { t: 'La palabra {palabra} queda añadida. De ella, el filtro solo guarda la huella {huella}.' },

	// ---- Añadir varias ----
	'cargar.palabra': { t: 'Con {palabra}, la huella {huella} se guarda en la cubeta {c}.' },
	'cargar.echando': { t: 'Con {palabra} no había sitio. Tras {n} {n|expulsión|expulsiones}, su huella, {huella}, está en la cubeta {c}.', caso: 'Con expulsiones' },
	'cargar.noCabe': { t: 'No cabe {palabra}: tras {n} expulsiones seguía sobrando una huella. Todas vuelven a su sitio y aquí se para.', caso: 'No cabe' },
	'cargar.fin': {
		t: 'No queda ninguna palabra por añadir. Hay {n} {n|huella|huellas} en {sitios} sitios.',
		porque: 'Cuanto más lleno está el filtro, más huellas se miran en cada consulta y más fácil es dar con una igual por casualidad: ahora, {falsos} de cada 100 veces.'
	},

	// ---- Consultar ----
	'mirar.falta': { t: 'En la cubeta {c} no está la huella {huella}. Puede estar en la otra, así que falta mirar la {b}.', pregunta: QUE_SE_SABE },
	'mirar.noEsta': {
		t: 'En la cubeta {c} tampoco está la huella {huella}. El filtro responde que {palabra} no está.', caso: 'No está',
		porque: 'Si se hubiera añadido, su huella estaría en una de esas dos cubetas. Este «no» es seguro mientras solo se quiten palabras que se añadieron.',
		pregunta: QUE_SE_SABE
	},
	'mirar.falsoNegativo': {
		t: 'En la cubeta {c} tampoco está la huella {huella}, y el filtro responde que {palabra} no está. Pero sí se añadió: es un falso negativo.', caso: 'Falso negativo',
		porque: 'Alguien quitó una palabra que nunca se añadió y se llevó esta huella, que era igual.'
	},
	'mirar.esta': {
		t: 'En la cubeta {c} hay una huella {huella}. A la pregunta de si está {palabra}, el filtro responde «puede que sí».', caso: 'Puede que sí',
		porque: 'No puede asegurarlo: otra palabra puede haber dejado una huella igual.',
		pregunta: QUE_SE_SABE
	},
	'consultar.acierto': { t: 'Es verdad: {palabra} está en la lista de palabras añadidas. El filtro no la tiene, así que él no puede comprobarlo.', caso: 'Puede que sí' },
	'consultar.falso': {
		t: 'Pero {palabra} no está en la lista: es un falso positivo. Tiene la misma huella y las mismas cubetas que {otras}.', caso: 'Falso positivo',
		porque: 'Es el precio de guardar tan poco. Con huellas más largas pasa menos, pero el filtro ocupa más.'
	},

	// ---- Quitar ----
	'quitar.noEsta': { t: 'La huella {huella} no está ni en la cubeta {a} ni en la {b}. No hay nada que quitar.', caso: 'No está' },
	'quitar.perdida': { t: 'La huella {huella} no está ni en la cubeta {a} ni en la {b}. Aunque {palabra} se añadió, su huella se perdió y no hay nada que quitar.', caso: 'Huella perdida' },
	'quitar.encontrada': {
		t: 'La huella {huella} está en la cubeta {c}, y {palabra} está en la lista. Toca quitar esa huella, y solo esa.',
		porque: 'Encontrar la huella no basta, porque puede ser de otra palabra. Quien usa el filtro tiene que saber por otro lado que la palabra se añadió.'
	},
	'quitar.indebida': {
		t: 'La huella {huella} está en la cubeta {c} y el filtro la va a borrar. Pero {palabra} nunca se añadió, y esa huella es también la de {otras}.', caso: 'No se había añadido'
	},
	'quitar.fin': {
		t: 'La huella {huella} ya no está en la cubeta {c}, y {palabra} deja de estar añadida. Ninguna otra huella cambia.',
		porque: 'En un filtro de Bloom las palabras comparten unos y no se pueden borrar. Aquí cada palabra añadida ocupa su propio sitio.'
	},
	'quitar.ultima': { t: 'Se ha borrado la huella {huella}, la de {palabra}. No queda ninguna palabra añadida.' },
	'quitar.gemela': {
		t: 'Se ha borrado solo una de las huellas {huella}. Queda la de {otra}, que es igual y tiene las mismas cubetas.', caso: 'Huellas iguales',
		porque: 'Da lo mismo cuál se borre, porque no se distinguen. Lo importante es quitar una sola, para que quede una por cada palabra añadida.'
	},
	'quitar.repetida': { t: 'Se ha borrado solo una de las huellas {huella}. La palabra {palabra} se había añadido más de una vez y todavía está.', caso: 'Repetida' },
	'quitar.dano': {
		t: 'Se ha borrado la última huella {huella} de la cubeta {c}. {n|La palabra|Las palabras} {negadas} {n|sigue|siguen} en la lista, pero el filtro ya {n|la|las} negará.', caso: 'Se pierde otra',
		porque: 'Por eso solo se debe quitar lo que se añadió. Mientras se cumpla, el filtro nunca niega una palabra añadida.'
	},
	'quitar.descuadrado': {
		t: 'Ahora {n|queda|quedan} {n} {n|huella|huellas} {huella} para {total} palabras añadidas. Todavía se encuentran todas, pero si se van quitando, alguna se quedará sin huella.', caso: 'Falta una huella'
	}
};
