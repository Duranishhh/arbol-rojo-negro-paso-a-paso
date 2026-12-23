const QUE_SE_SABE = { t: 'Toca mirar la posición {p}. Después de verla, ¿qué se podrá decir de {palabra}?', opciones: ['Todavía nada seguro', 'Seguro que no está', 'Seguro que está'] };
const QUE_RESPONDE = { t: 'Ya no queda nada por mirar y no ha salido ningún 0. ¿Qué responde el filtro sobre {palabra}?', opciones: ['Que seguro que está', 'Que puede que sí', 'Que no está'] };
const SIN_MIEDO = { t: 'El filtro solo ve unos y ceros. ¿Puede poner a 0 lo de {palabra} sin miedo?', opciones: ['No, puede ser también de otra palabra', 'Sí, es solo de {palabra}'] };
const SIGUEN_BIEN = { t: 'Ya se ha terminado de restar. ¿Sigue reconociendo el filtro todo lo que hay en la lista?', opciones: ['Sí, todo', 'No, niega alguna palabra'] };

export default {
	'vaciar': { t: 'Todas las posiciones vuelven a 0 y no queda ninguna palabra añadida.' },
	'lleno': {
		t: 'El dibujo admite {maximo} palabras y no cabe ninguna más. Vacía el filtro para seguir probando.',
		porque: 'El límite es del dibujo. En un filtro de verdad siempre cabe otra palabra, pero con cada una se equivoca más.'
	},

	// ---- Las posiciones de una palabra ----
	'calcular': {
		t: 'Las {k} funciones hash hacen cada una su cuenta con las letras de {palabra}. Posiciones que salen: {posiciones}.',
		porque: 'La misma palabra da siempre las mismas posiciones. Por dentro bastan dos cuentas: una dice dónde empezar, en la {inicio}, y la otra de cuánto en cuánto saltar, de {salto} en {salto}. Si se pasa del final, sigue por el principio.'
	},
	'calcular.una': {
		t: 'La función hash hace una cuenta con las letras de {palabra} y da una posición: la {posiciones}.',
		porque: 'La misma palabra da siempre la misma posición. Por eso luego se puede volver a encontrar.'
	},

	// ---- Añadir, con bits ----
	'poner.nueva': { t: 'La posición {p} estaba a 0 y se pone a 1.' },
	'poner.compartida': {
		t: 'La posición {p} ya estaba a 1 por {otra}, y así se queda. Las dos palabras comparten ese 1.', caso: 'Bit compartido',
		porque: 'El filtro no apunta quién puso cada 1. Por eso ocupa tan poco, y por eso a veces se confunde.'
	},
	'anadir.sinCambios': {
		t: 'Donde había que poner un 1 ya lo había, así que nada cambia. El filtro ya habría dicho «puede que sí» a {palabra}.', caso: 'Nada cambia'
	},
	'anadir.repetida': { t: 'La palabra {palabra} ya se había añadido y {k|su 1 sigue puesto|sus unos siguen puestos}. Repetirla no cambia nada.', caso: 'Repetida' },
	'anadir.fin': {
		t: 'La palabra {palabra} queda añadida. El filtro no ha guardado sus letras: de ella solo {k|queda su 1|quedan sus unos}.',
		porque: 'Da igual que la palabra tenga 4 letras o 400. Siempre ocupa lo mismo, y por eso tampoco se puede pedir al filtro la lista de lo que tiene.'
	},

	// ---- Añadir muchas ----
	'cargar.nada': { t: 'Todas esas palabras ya estaban añadidas. El filtro se queda igual.' },
	'cargar.palabra': { t: 'Posiciones de {palabra}: {posiciones}. Unos nuevos: {nuevos}.' },
	'cargar.fin': {
		t: 'Unos en el filtro: {unos} de {tamano}. De cada 100 palabras que no estén, daría por buenas {falsos}.',
		porque: 'Para equivocarse, todas las posiciones de una palabra tienen que caer por casualidad en un 1. Cuantos más unos hay, más fácil es que pase.'
	},
	'cargar.saturado': {
		t: 'Unos en el filtro: {unos} de {tamano}. De cada 100 palabras que no estén, daría por buenas {falsos}: ya casi no sirve.', caso: 'Demasiado lleno',
		porque: 'Un filtro lleno de unos dice «puede que sí» a todo. Antes de usarlo se calcula el tamaño: con unos 10 bits por palabra y 7 funciones, falla 1 vez de cada 100.'
	},

	// ---- Consultar ----
	'mirar.bit.primera': {
		t: 'En la posición {p} hay un 1. No basta para saberlo: pudo ponerlo {palabra} o pudo ponerlo otra.',
		pregunta: QUE_SE_SABE
	},
	'mirar.bit.otra': { t: 'En la posición {p} también hay un 1. Seguimos sin saberlo.', pregunta: QUE_SE_SABE },
	'mirar.bit.cero': {
		t: 'En la posición {p} hay un 0. Añadir {palabra} habría puesto ahí un 1, así que seguro que no está.', caso: 'Seguro que no',
		porque: 'Con un solo 0 basta y no hay que mirar más. Cuando este filtro dice que no, nunca se equivoca, porque un 1 no se borra jamás.',
		pregunta: QUE_SE_SABE
	},
	'mirar.contador.primera': {
		t: 'El contador de la posición {p} vale {cuanto}. No basta para saberlo: alguna palabra pasó por ahí, pero pudo ser otra.',
		pregunta: QUE_SE_SABE
	},
	'mirar.contador.otra': { t: 'El de la posición {p} vale {cuanto}: tampoco es 0. Seguimos sin saberlo.', pregunta: QUE_SE_SABE },
	'mirar.contador.cero': {
		t: 'El contador de la posición {p} está a 0. Añadir {palabra} habría sumado 1 ahí, así que no está.', caso: 'No está',
		porque: 'Con un solo 0 basta y no hay que mirar más. Este «no» es de fiar mientras solo se quiten palabras que se añadieron.',
		pregunta: QUE_SE_SABE
	},
	'mirar.falsoNegativo': {
		t: 'El contador de la posición {p} está a 0 y el filtro responde que {palabra} no está. Pero sí que está: es un falso negativo.', caso: 'Falso negativo',
		porque: 'Alguien quitó una palabra que no estaba y restó en posiciones que eran de otras. Un filtro que dice que no por error ya no sirve para nada.'
	},
	'consultar.quiza': {
		t: '{k|Su posición no está a 0|Ninguna de sus posiciones está a 0}. Lo más que puede decir el filtro es «puede que sí».', caso: 'Puede que sí',
		porque: 'Nunca puede asegurar que está. Lo mismo que se ha visto puede ser obra de otras palabras.',
		pregunta: QUE_RESPONDE
	},
	'consultar.acierto': {
		t: 'Esta vez es verdad: {palabra} se añadió. Lo sabemos por la lista de abajo; el filtro no tiene forma de comprobarlo.', caso: 'Puede que sí'
	},
	'consultar.falso': {
		t: 'Pero {palabra} no está en la lista: es un falso positivo. {k|Su posición ya estaba ocupada|Sus posiciones ya estaban ocupadas} por {otras}.', caso: 'Falso positivo',
		porque: 'No es un fallo, es el precio de ocupar tan poco. Por eso un «puede que sí» se comprueba después en el sitio de verdad, aunque sea lento. Con un «no» se ahorra ese viaje.'
	},
	'consultar.atascado': {
		t: 'Pero {palabra} no está en la lista. El contador de la posición {p} llegó a su tope y ya no baja, aunque nadie la use.', caso: 'Falso positivo'
	},

	// ---- Quitar, con bits ----
	'quitar.noEsta': { t: 'En la posición {p} hay un 0. Para el filtro, {palabra} no está, así que no hay nada que quitar.', caso: 'No está' },
	'quitar.tentacion': { t: 'Para borrar todo rastro de {palabra} habría que poner a 0 {k|su posición|sus posiciones}.' },
	'quitar.compartida': {
		t: 'Pero la posición {p} es también de {otra}. Con un 0 ahí, el filtro diría que {otra} no está, y sí está. No se puede quitar.', caso: 'Bit compartido',
		porque: 'Un 1 no dice cuántas palabras lo necesitan. Si en vez de un bit hubiera un contador, se podría restar 1 y las demás seguirían. Es lo que hace la otra variante.',
		pregunta: SIN_MIEDO
	},
	'quitar.sinSaber': {
		t: '{k|Ese 1 es|Esos unos son} solo de {palabra}, y lo sabemos por la lista. El filtro ve un 1, no quién lo puso: por si acaso, no se quita.', caso: 'No se puede saber',
		porque: 'Si se arriesgara y se equivocara, empezaría a negar palabras que sí están. Lo único bueno de este filtro es que sus «no» son seguros.',
		pregunta: SIN_MIEDO
	},

	// ---- Añadir, con contadores ----
	'sumar': { t: 'El contador de la posición {p} pasa de {antes} a {ahora}.' },
	'sumar.compartida': {
		t: 'Por la posición {p} ya había pasado {otra}. Su contador pasa de {antes} a {ahora}.', caso: 'Posición compartida',
		porque: 'Con un bit se quedaría en 1 y no se sabría que son varias. El contador lo recuerda, y gracias a eso se podrá quitar una sin estropear a la otra.'
	},
	'sumar.llega': {
		t: 'El contador de la posición {p} pasa de {antes} a {tope}, que es su tope. Desde ahora no volverá a moverse.', caso: 'Llega al tope',
		porque: 'Cada contador tiene un número fijo de bits, y con ellos no puede contar más allá. Si llegan más palabras, ya no sabrá cuántas son.'
	},
	'sumar.tope': {
		t: 'El contador de la posición {p} está en su tope, {tope}, y ahí se queda.', caso: 'En el tope',
		porque: 'Si siguiera sumando daría la vuelta a 0, como un cuentakilómetros, y el filtro negaría palabras que sí están. Quedarse quieto es menos malo: como mucho, habrá algún falso positivo más.'
	},
	'anadir.finContadores': { t: 'La palabra {palabra} queda añadida. El filtro no ha guardado sus letras: de ella solo queda lo que se ha sumado.' },
	'anadir.otraVez': { t: 'La palabra {palabra} queda añadida otra vez. Aquí repetir sí cuenta: para que desaparezca habrá que quitarla tantas veces como se añadió.', caso: 'Repetida' },

	// ---- Quitar, con contadores ----
	'quitar.comprobada': { t: '{k|Su contador no es 0|Ninguno de sus contadores es 0}, y además sabemos que {palabra} se añadió. Se puede quitar: se restará 1 en {k|su posición|cada posición}.',
		porque: 'Que no haya ningún 0 no basta: el filtro solo dice «puede que sí». Quien lo usa tiene que saber por otro lado que la palabra está dentro.' },
	'quitar.indebida': {
		t: 'La palabra {palabra} no está en la lista, pero el filtro no lo sabe: {k|su contador no es 0|ninguno de sus contadores es 0}. Va a restar 1 en {k|su posición|cada posición}.', caso: 'Falso positivo'
	},
	'restar': { t: 'El contador de la posición {p} baja de {antes} a {ahora}.' },
	'restar.compartida': { t: 'El contador de la posición {p} baja de {antes} a {ahora}. No llega a 0: por ahí pasa también {otra}.', caso: 'Posición compartida' },
	'restar.repetida': { t: 'El contador de la posición {p} baja de {antes} a {ahora}. No llega a 0, porque {otra} se añadió más de una vez.', caso: 'Repetida' },
	'restar.dano': { t: 'El contador de la posición {p} baja de 1 a 0. Pero {otra} sigue en la lista y usa esa posición: el filtro la negará.', caso: 'Baja de más' },
	'restar.tope': {
		t: 'El contador de la posición {p} está en su tope, {tope}, y no se toca.', caso: 'En el tope',
		porque: 'Al llegar al tope dejó de contar, así que no se sabe cuántas palabras pasaron por ahí. Restar podría dejarlo a 0 con alguna dentro.'
	},
	'quitar.fin': {
		t: 'La palabra {palabra} ya no está, y el filtro sigue reconociendo a todas las demás.',
		porque: 'Si compartía posición con otra, ese contador no ha llegado a 0.',
		pregunta: SIGUEN_BIEN
	},
	'quitar.quedaOtra': {
		t: 'Se ha quitado una vez, pero {palabra} sigue en la lista: se había añadido más veces. El filtro la sigue reconociendo.', caso: 'Repetida'
	},
	'quitar.sinEfecto': {
		t: 'Nada ha cambiado: donde había que restar por {palabra}, todo estaba en el tope.', caso: 'En el tope'
	},
	'quitar.ultima': { t: 'La palabra {palabra} ya no está. Era la última que quedaba.' },
	'quitar.descuadrado': {
		t: 'Esta vez el filtro no niega ninguna palabra de la lista, pero algún contador dice ya menos de lo que debería.', caso: 'Resta indebida',
		porque: 'Más adelante, al quitar otra palabra, ese contador puede llegar a 0 antes de tiempo. Solo se debe quitar lo que se sabe seguro que se añadió.'
	},
	'quitar.negadas': {
		t: 'El filtro niega ahora {n|una palabra que sí está|palabras que sí están}: {negadas}. {n|Es un falso negativo|Son falsos negativos}.', caso: 'Falso negativo',
		porque: 'Es lo peor que le puede pasar, porque sus «no» dejan de ser de fiar. Solo se debe quitar lo que se sabe seguro que se añadió.',
		pregunta: SIGUEN_BIEN
	}
};
