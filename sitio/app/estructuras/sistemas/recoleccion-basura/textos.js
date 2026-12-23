const CONTADOR = {
	t: '{de} deja de señalar a {a}. ¿Qué pasará con {a}?',
	opciones: ['Se queda: todavía le llega alguna flecha', 'Se borra: ya no le llega ninguna']
};
const EN_CADENA = { ...CONTADOR, t: 'Al borrar {de} desaparece también su flecha a {a}. ¿Qué pasará con {a}?' };
const FLECHA = {
	t: 'Seguimos la flecha de {de} a {a}. ¿Qué toca hacer con {a}?',
	opciones: ['Ponerle la marca y dejarlo pendiente', 'Nada: con una vez basta', 'Volver a dejarlo pendiente']
};

export default {
	// ---- Explicar el dibujo -----------------------------------------------------------
	'explicar.variables': {
		t: 'p, q y r son variables: lo único que el programa tiene a mano. Cada una señala a un objeto o es nula, que se dibuja con una raya.'
	},
	'explicar.vacia': { t: 'Todavía no hay objetos. En la memoria caben {sitios}, uno por sitio.' },
	'explicar.objetos': {
		t: '{objeto} es un objeto. Puede señalar a otros, y ocupa uno de los {sitios} sitios de la memoria hasta que se borre.',
		porque: 'Es lo mismo que un nodo: un trozo de memoria con datos y con direcciones de otros.'
	},
	'explicar.contador': { t: 'El número que lleva {objeto} es su contador: cuántas flechas le llegan. Ahora, {n}.' },
	'explicar.enUso': {
		t: 'En uso está todo aquello a lo que se llega saliendo de una variable y siguiendo flechas: {vivos}.',
		porque: 'El programa no puede usar un objeto si no tiene cómo llegar a él. Da igual que otros objetos lo señalen.'
	},
	'explicar.basura': { t: 'Ningún camino que salga de una variable lleva hasta {basura}. El programa ya no puede llegar ahí: es basura, y ocupa sitio.' },
	'vaciar': { t: 'Se empieza de cero: las tres variables son nulas y los {sitios} sitios de la memoria están libres.' },

	// ---- Lo que no se puede hacer ---------------------------------------------------------
	'usar.noEsta': { t: 'No hay ninguna variable ni ningún objeto que se llame {nombre}.' },
	'usar.perdido': {
		t: '{nombre} sigue en la memoria, pero ninguna variable lleva hasta él. El programa no puede usarlo ni cambiar sus flechas.', caso: 'Ya no se alcanza'
	},
	'enlazar.aVariable': { t: 'Una flecha tiene que llevar a un objeto, y {a} es una variable.' },
	'enlazar.yaEsta': { t: '{de} ya señala a {a}: no hay nada que cambiar.' },
	'enlazar.tope': { t: '{de} ya tiene {maximo} flechas, que es el máximo de este dibujo. Corta alguna antes.' },
	'cortar.va': { t: 'Vamos a cortar la flecha que va de {de} a {a}.' },
	'cortar.noHay': { t: 'De {de} a {a} no va ninguna flecha: no hay nada que cortar.' },
	'nuevo.llena': { t: 'Los {sitios} sitios de la memoria están ocupados y todos los objetos están en uso. No cabe ninguno más.', caso: 'Memoria llena' },

	// ---- Contar flechas ---------------------------------------------------------------------
	'contar.nace': { t: 'Se crea el objeto {objeto} en el primer sitio libre. Su contador empieza en 0, porque todavía no le llega ninguna flecha.' },
	'contar.sube': {
		t: '{de} señala ahora a {a}. Le llega una flecha más, así que su contador sube a {n}.',
		porque: 'Si la variable señalaba antes a otro, ese baja después. En ese orden no hay peligro de borrar algo que se iba a volver a señalar.'
	},
	'contar.queda': {
		t: '{de} ya no señala a {a}: su contador baja a {n}. Como no es 0, {a} se queda.', caso: 'Queda alguien', pregunta: CONTADOR,
		porque: 'El contador no dice quién lo señala, solo cuántos. Con uno basta para no borrarlo.'
	},
	'contar.cero': {
		t: '{de} ya no señala a {a}: su contador baja a 0. No le llega ninguna flecha, así que se puede borrar ahora mismo.', caso: 'Contador a 0', pregunta: CONTADOR,
		porque: 'Es la ventaja de contar: se sabe en el acto que ya no hace falta, sin mirar el resto de la memoria.'
	},
	'cadena.queda': { t: '{de} se va a borrar, y con él su flecha a {a}. El contador de {a} baja a {n}: no es 0, así que de momento se queda.', caso: 'En cadena', pregunta: EN_CADENA },
	'cadena.cero': {
		t: '{de} se va a borrar, y con él su flecha a {a}. El contador de {a} baja a 0: también habrá que borrarlo.', caso: 'En cadena', pregunta: EN_CADENA,
		porque: 'Un solo corte puede borrar una cadena larga de objetos, uno detrás de otro.'
	},
	'contar.borrado': { t: '{objeto} ya no señala a nadie ni nadie lo señala. Se borra, y el sitio {sitio} de la memoria queda libre.' },
	'contar.perdidos': {
		t: 'Ninguna variable lleva ya hasta {objetos}. Pero se señalan entre ellos: sus contadores no son 0 y nadie los borrará.', caso: 'Un ciclo perdido',
		porque: 'Un ciclo es un camino de flechas que vuelve al principio. Cada uno mantiene vivo al siguiente. Es el gran fallo de contar: el contador no distingue una flecha útil de una que viene de otro objeto perdido.'
	},
	'contar.perdidoSolo': {
		t: 'Ninguna variable lleva ya hasta {objeto}. Pero se señala a sí mismo: su contador nunca bajará a 0 y nadie lo borrará.', caso: 'Un ciclo de uno'
	},
	'contar.perdidosDeOtro': {
		t: 'Ninguna variable lleva ya hasta {objetos}. Las flechas que llegan ahí vienen de objetos perdidos: el contador no bajará a 0 y nadie borrará nada.', caso: 'Perdido por otro',
		porque: 'Un ciclo perdido no se queda solo: arrastra a todo aquello a lo que solo se llegaba a través de él.'
	},
	'contar.llenaPerdidos': {
		t: 'No queda sitio, y ya nadie puede usar {perdidos}. Pero {n|su contador no es 0, así que no se borra|sus contadores no son 0, así que no se borran}.', caso: 'Memoria llena',
		porque: 'Por eso los lenguajes que cuentan, como Python, pasan además de vez en cuando un recolector que busca estos ciclos.'
	},

	// ---- Marcar y barrer: mientras el programa trabaja ------------------------------------------
	'marcar.nace': { t: 'Se crea el objeto {objeto} en el primer sitio libre. Todavía no lo señala nadie.' },
	'marcar.enlaza': { t: '{de} señala ahora a {a}. No hay ninguna cuenta que llevar: solo cambia la flecha.' },
	'marcar.redirige': { t: '{de} deja de señalar a {antes} y pasa a señalar a {a}. Nadie comprueba si {antes} hace falta todavía.' },
	'marcar.corta': { t: '{de} ya no señala a {a}. Nadie comprueba si {a} hace falta todavía.' },
	'marcar.perdidos': {
		t: 'Ninguna variable lleva ya hasta {objetos}. De momento no pasa nada: su sitio seguirá ocupado hasta la próxima recogida.', caso: 'Basura sin recoger',
		porque: 'Recoger cuesta tiempo, porque hay que mirarlo todo. Por eso no se hace a cada cambio, sino cuando empieza a faltar sitio.'
	},
	'nuevo.recoge': { t: 'Los {sitios} sitios de la memoria están ocupados. Antes de rendirse, se recoge la basura.', caso: 'Memoria llena' },

	// ---- Marcar ------------------------------------------------------------------------------------
	'recoger.vacia': { t: 'No hay ningún objeto en la memoria: no hay nada que recoger.' },
	'marcar.empieza': {
		t: 'El programa se detiene un momento. Vamos a poner una marca a todo lo que se pueda alcanzar, empezando por las variables.',
		porque: 'No se busca la basura, sino lo que está en uso. Lo que se quede sin marca es lo que sobra.'
	},
	'marcar.sinSalida': { t: 'Las tres variables son nulas. No hay ningún camino por el que empezar, así que nadie recibirá la marca.', caso: 'Nada en uso' },
	'marcar.marca': {
		t: '{de} señala a {a}. Le ponemos la marca y lo dejamos pendiente: después miraremos a quién señala él.', pregunta: FLECHA,
		porque: 'El orden en que se miren los pendientes da igual: al final reciben la marca los mismos.'
	},
	'marcar.yaTiene': {
		t: '{de} señala a {a}, que ya tiene marca. No hay que volver a mirarlo.', caso: 'Ya marcado', pregunta: FLECHA,
		porque: 'Gracias a la marca no se dan vueltas sin fin cuando unos objetos se señalan a otros en círculo.'
	},
	'marcar.sinFlechas': { t: 'Le toca a {objeto}, que no señala a nadie. Por aquí no hay más camino.' },

	// ---- Barrer ------------------------------------------------------------------------------------
	'barrer.empieza': {
		t: 'No queda nadie pendiente. Ahora toca barrer: recorrer la memoria sitio a sitio y borrar lo que no tenga marca, es decir, {basura}.',
		porque: 'Que otro objeto lo señale no lo salva. Si ese otro tampoco tiene marca, a ninguno de los dos se puede llegar.',
		pregunta: {
			t: 'No queda nadie pendiente y {n|sigue|siguen} sin marca {basura}. ¿A quién se borrará?',
			opciones: ['A todo el que no tenga marca', 'Solo a quien no tenga marca ni le llegue ninguna flecha', 'A nadie, hasta que falte sitio']
		}
	},
	'barrer.sinBasura': { t: 'No queda nadie pendiente y todos tienen marca: no sobra ninguno. Solo falta recorrer la memoria para quitar las marcas.', caso: 'Nada que borrar' },
	'barrer.queda': {
		t: 'Con marca: {objetos}. Aquí no se borra nada. Solo se quita la marca, para que la próxima recogida empiece de cero.'
	},
	'barrer.sobra': { t: 'Sin marca: {objetos}. Hasta ahí no se puede llegar, así que se borra con sus flechas y el sitio queda libre.' },
	'barrer.fin': { t: 'Recogida terminada: el programa puede seguir. Sitios libres en la memoria: {libres} de {sitios}.' }
};
