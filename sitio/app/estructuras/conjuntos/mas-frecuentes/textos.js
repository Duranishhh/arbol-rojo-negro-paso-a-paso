const LLEGA = { t: 'Llega la {letra}. ¿Qué pasa con los contadores?' };
const LLEGA_VOTO = { t: 'Llega la {letra}. ¿Qué hace el método?' };
const NO_LO_GUARDA = 'Un flujo es una fila de cosas que van pasando. Guardarlo entero sería imposible si no se acaba nunca. Por eso solo se guardan los contadores, y siempre los mismos.';

export default {
	'nada': { t: 'Todavía no ha pasado ninguna letra: no hay nada que decir.' },
	'vaciar': { t: 'Empieza un flujo nuevo, sin nada contado todavía.' },
	'llegan': { t: '{n|Llega|Llegan} {n} {n|letra|letras}. {n|Se mira|Se miran de una en una} y no se vuelve atrás.', porque: NO_LO_GUARDA },
	'lleno': {
		t: 'El dibujo admite {maximo} letras y ya están todas. Empieza un flujo nuevo para seguir probando.',
		porque: 'El límite es del dibujo. El método podría seguir siempre, porque no guarda las letras: solo sus contadores.'
	},

	// ---- Mayoría: un solo contador ----
	'mayoria.entra': { t: 'Llega la {letra}. Nadie va por delante, así que pasa a ser la candidata, con 1 a su favor.', caso: 'Candidata nueva', pregunta: LLEGA_VOTO },
	'mayoria.suma': { t: 'Llega otra {letra}, que es la candidata. Su cuenta sube a {cuenta}.', caso: 'A favor', pregunta: LLEGA_VOTO },
	'mayoria.anula': {
		t: 'Llega la {letra}, y la candidata es la {rival}. Se anulan una con otra: la cuenta baja a {cuenta}.', caso: 'En contra',
		porque: 'Se van juntas dos letras distintas. Si una letra sale más de la mitad de las veces, no hay bastantes de las otras para anularlas todas, y al final alguna queda.',
		pregunta: LLEGA_VOTO
	},
	'mayoria.empate': {
		t: 'Llega la {letra} y se anula con la última {rival} que quedaba. Ahora nadie va por delante: la próxima que llegue será la candidata.', caso: 'Empate',
		porque: 'Todo lo que ha pasado hasta aquí se ha anulado por parejas. Es como empezar de cero, y basta con recordar eso.',
		pregunta: LLEGA_VOTO
	},

	'mayoria.nadie': {
		t: 'Nadie va por delante: todas las letras se han anulado por parejas. Seguro que ninguna sale más de la mitad de las veces.', caso: 'No hay mayoría',
		porque: 'En cada pareja hay dos letras distintas. Una letra que saliera más de la mitad de las veces no tendría contrarias suficientes, y le quedaría alguna sin anular.'
	},

	// ---- Contadores que comparten los otros dos ----
	'contador.suma': { t: 'Llega la {letra}, que ya tiene contador. Su cuenta sube a {cuenta}.', caso: 'Tiene contador', pregunta: LLEGA },
	'contador.entra': { t: 'Llega la {letra}. No tiene contador, pero hay uno libre: se lo queda y empieza en 1.', caso: 'Hay uno libre', pregunta: LLEGA },

	// ---- Misra-Gries ----
	'misra.anula': {
		t: 'Llega la {letra}, sin contador y sin ninguno libre. Se anula con una de cada: todos bajan 1 y la {letra} no entra.', caso: 'Bajan todos',
		porque: 'Cada vez se van juntas {partes} letras distintas. Han pasado {n}, así que grupos como ese caben, como mucho, {caben}. Una letra que salga más veces que eso no se puede anular del todo.',
		pregunta: LLEGA
	},
	'misra.libera': {
		t: 'La cuenta de la {letras} se ha quedado a 0, y su contador queda libre para la próxima.',
		porque: 'La {letra} no se lo queda, aunque acabe de quedar libre: ella ya se ha anulado con las demás.'
	},
	'misra.liberaVarios': {
		t: 'Cuentas que se han quedado a 0: {letras}. Sus contadores quedan libres para las próximas.',
		porque: 'La {letra} no se queda con ninguno, aunque acaben de quedar libres: ella ya se ha anulado con las demás.'
	},

	// ---- Space-Saving ----
	'ahorro.menor': {
		t: 'Llega la {letra}, sin contador y sin ninguno libre. Le quita el suyo a la que menos lleva: la {otra}, con {minimo}.', caso: 'Cambia de dueña', pregunta: LLEGA
	},
	'ahorro.empate': {
		t: 'Llega la {letra} y no queda contador libre. Le quita el suyo a una de las que menos llevan, con {minimo}. Hay empate y sirve cualquiera: la {otra}.', caso: 'Cambia de dueña', pregunta: LLEGA
	},
	'ahorro.hereda': {
		t: 'La {letra} no empieza de cero: hereda lo que tenía la {otra}, {minimo}, y suma la suya. Su cuenta es {cuenta}.',
		porque: 'La {letra} pudo salir antes y perder su contador, y eso no se recuerda. Pero seguro que no salió más veces de las que marca el contador más bajo. Al heredar esa cuenta puede contarse de más, nunca de menos.',
		pregunta: { t: 'La {letra} se queda con el contador de la {otra}, que marca {minimo}. ¿En qué cuenta empieza?' }
	},

	// ---- Qué se sabe, sin repasar ----
	'nadie': {
		t: 'No queda ningún contador ocupado: todas se han anulado. Seguro que ninguna letra pasa de {fraccion}.', caso: 'Ninguna',
		porque: 'Cada grupo anulado tiene {partes} letras distintas. Una letra que hubiera salido más veces que grupos hay tendría todavía alguna sin anular.'
	},
	'consultar.mayoria': {
		t: 'Si alguna letra sale más de la mitad de las veces, es la {letra}. Pero la cuenta sola no dice si la hay: falta comprobarlo.',
		porque: 'Ser la candidata no lo demuestra. A veces lo es una letra que ha llegado la última, cuando las demás ya se habían anulado entre ellas.'
	},
	'consultar.exactas': { t: 'Ninguna letra se ha quedado nunca sin contador, así que las cuentas son exactas: {veces}.' },
	'consultar.cortas': {
		t: 'Las cuentas pueden quedarse cortas, como mucho en {perdidas}. Veces que ha salido cada una: {veces}.',
		porque: 'Cada grupo anulado se llevó, como mucho, una de cada letra, y hay {perdidas} {perdidas|grupo|grupos}. Por lo mismo, una letra sin contador no ha salido más de {perdidas} {perdidas|vez|veces}.'
	},
	'consultar.largas': {
		t: 'Las cuentas pueden pasarse, porque lo heredado quizá era de otras. Veces que ha salido cada una: {veces}.',
		porque: 'Una cuenta nunca se queda corta. Y una letra sin contador no ha salido más de {minimo} {minimo|vez|veces}, que es lo que marca el contador más bajo.'
	},

	// ---- Segunda vuelta ----
	'comprobar.empieza': {
		t: 'Segunda vuelta. Se relee el flujo contando solo las que tienen contador: {candidatas}. Frecuente es salir más de {fraccion} de {n}: al menos {minimo} {minimo|vez|veces}.',
		porque: 'Tener contador no basta. El método asegura que no se le escapa ninguna frecuente, pero también deja pasar alguna que no lo es. Eso sí: repasar solo se puede si el flujo se puede volver a leer, como un archivo.'
	},
	'comprobar.candidata': {
		t: 'Segunda vuelta. Se relee el flujo contando solo la candidata, {candidatas}. Para tener mayoría debe salir más de la mitad de {n}: al menos {minimo} {minimo|vez|veces}.',
		porque: 'Ser la candidata no basta: puede haberse quedado sola al final. Pero si la mayoría existe, es suya, así que no hay que contar ninguna otra. Eso sí: repasar solo se puede si el flujo se puede volver a leer, como un archivo.'
	},
	'comprobar.si': { t: 'La {letra} sale {veces} {veces|vez|veces}. Hacían falta al menos {minimo}, así que es frecuente de verdad.', caso: 'Frecuente' },
	'comprobar.no': { t: 'La {letra} sale {veces} {veces|vez|veces} y hacían falta al menos {minimo}. Tenía contador, pero no es frecuente.', caso: 'Falsa candidata' },
	'comprobar.mayoria': { t: 'La {letra} sale {veces} {veces|vez|veces}. Es más de la mitad de {n}: tiene la mayoría.', caso: 'Hay mayoría' },
	'comprobar.sinMayoria': {
		t: 'La {letra} sale {veces} {veces|vez|veces}. No es más de la mitad de {n}, así que aquí ninguna letra tiene mayoría.', caso: 'No hay mayoría',
		porque: 'No hace falta comprobar las demás. Si otra pasara de la mitad, la candidata habría sido ella.'
	},
	'comprobar.fin': { t: 'Frecuentes: {frecuentes}. No hay que repasar ninguna otra letra: si alguna más llegara a {minimo}, tendría contador.' },
	'comprobar.ninguna': { t: 'Ninguna letra es frecuente. No hay que repasar las demás: si alguna llegara a {minimo}, tendría contador.', caso: 'Ninguna' }
};
