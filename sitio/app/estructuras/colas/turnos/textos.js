export default {
	'nadie': { t: 'No espera ningún proceso, así que el procesador se queda libre. En este dibujo, el tiempo solo avanza cuando alguien lo usa.' },
	'vaciar': { t: 'Se empieza de nuevo: no hay procesos y la línea de tiempo queda vacía.' },

	// ---- Llegar ----
	'anadir.primero': {
		t: 'Llega el proceso {proceso}, que necesita {cuanto} de procesador: un cuadrito por instante. No espera nadie, así que será el siguiente.',
		porque: 'Un proceso es un programa en marcha. El procesador solo puede atender a uno cada vez, y los demás esperan en la cola.'
	},
	'anadir.final': { t: 'Llega el proceso {proceso}, que necesita {cuanto} de procesador. Se pone al final de la cola, detrás de {ultimo}.' },
	'anadir.tope': { t: 'El dibujo admite {maximo} procesos. Para añadir más hay que empezar de nuevo.' },
	'anadir.noCabe': { t: 'Un proceso de {cuanto} no cabe en la línea de tiempo, que llega hasta el {total}. Instantes que aún se pueden pedir: {libres}.' },
	'anadir.completa': { t: 'Los {total} instantes de la línea de tiempo ya están pedidos. Para añadir más procesos hay que empezar de nuevo.' },

	// ---- Un turno, por dentro ----
	'turno.entra': {
		t: 'Le toca a {proceso}, que está al frente: sale de la cola y entra en el procesador.',
		porque: 'No se mira cuánto pide cada uno, solo quién lleva más tiempo en la cola. Atender antes a los cortos es otra forma de repartir, pero los largos podrían no llegar a entrar nunca.',
		pregunta: { t: 'El procesador está libre, y {corto} necesita menos que {proceso}. ¿Quién entra?', opciones: ['{proceso}', '{corto}'] }
	},
	'turno.entero': {
		t: '{proceso} usa el turno entero, {cuanto}. No le ha bastado: aún necesita {resto}.',
		porque: 'Un instante es la unidad con la que medimos aquí el tiempo, y cada cuadrito vale uno. Los que se usan bajan a la línea de tiempo, a la fila de su proceso.',
		pregunta: { t: 'Un turno dura {turno}. Lo que le falta a {proceso}: {falta}. ¿Cuántos instantes usará?', opciones: ['{turno}', '{falta}'] }
	},
	'turno.justo': { t: '{proceso} usa el turno entero, {cuanto}, y es justo lo que le faltaba.' },
	'turno.corto': {
		t: '{proceso} usa solo {cuanto}, menos de un turno: era todo lo que le faltaba.', caso: 'Le sobra turno',
		porque: 'El turno es un máximo, no una obligación. Lo que sobra no se gasta en balde: el siguiente entra enseguida y empieza su propio turno, completo.',
		pregunta: { t: 'Un turno dura {turno}. Lo que le falta a {proceso}: {falta}. ¿Cuántos instantes usará?', opciones: ['{turno}', '{falta}'] }
	},
	'turno.vuelve': {
		t: 'Se acabó su turno y no ha terminado: {proceso} vuelve a la cola, al final, detrás de {ultimo}.',
		porque: 'Así nadie acapara el procesador. Quien espera sabe que, como mucho, tendrá que esperar un turno de cada uno de los que tiene delante.',
		pregunta: { t: '{proceso} ha gastado su turno y no ha terminado. ¿Qué pasa ahora?', opciones: ['Sigue hasta terminar', 'Vuelve al frente de la cola', 'Vuelve al final de la cola'] }
	},
	'turno.solo': { t: 'Se acabó su turno, pero no espera nadie más: {proceso} vuelve a la cola y será otra vez el siguiente.', caso: 'Está solo' },
	'turno.termina': {
		t: '{proceso} ha terminado en el instante {fin} y ya no vuelve a la cola. En total ha pasado {espera} esperando.',
		porque: 'La espera son los ratos en la cola: desde que llegó hasta que terminó, quitando lo que usó el procesador. En la línea de tiempo son las rayas.'
	},

	// ---- Todos los turnos, uno por paso ----
	'ejecutar.vuelve': { t: '{proceso} usa {cuanto} y vuelve a la cola. Aún necesita {resto}.' },
	'ejecutar.termina': { t: '{proceso} usa {cuanto} y termina, en el instante {fin}.' },
	'ejecutar.fin': {
		t: 'Todo hecho en el instante {fin}. Instantes de espera por proceso, de media: {espera}. Cambios de proceso en total: {cambios}.',
		porque: 'Lo que ha tardado cada uno, de media, en usar el procesador por primera vez: {estreno}. Con turnos cortos se empieza antes, pero hay más cambios, y en un ordenador real cada cambio también gasta tiempo.'
	}
};
