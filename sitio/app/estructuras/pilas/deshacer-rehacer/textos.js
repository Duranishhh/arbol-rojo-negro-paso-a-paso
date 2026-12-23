export default {
	'vaciar': { t: 'Documento nuevo: la hoja está en blanco y las dos pilas, vacías.' },

	// ---- Hacer algo nuevo ----
	'hacer.escribir': { t: 'Se escribe {palabra} al final del documento.' },
	'hacer.borrar': { t: 'Se borra {palabra}, la última palabra del documento.' },
	'hacer.cambiar': { t: 'La última palabra, {antes}, se cambia por {palabra}.' },

	'apuntar.escribir': {
		t: 'La acción se apunta en la cima de la pila de deshacer. Para volver atrás bastará con quitar {palabra}.',
		porque: 'No hace falta guardar una copia del documento entero, solo lo que ha cambiado. Ocupa mucho menos.'
	},
	'apuntar.borrar': {
		t: 'La acción se apunta en la pila de deshacer junto con la palabra borrada. Sin ella no se podría recuperar {palabra}.',
		porque: 'Al borrar se pierde información. Por eso la acción tiene que llevarse consigo lo que hará falta para volver atrás.'
	},
	'apuntar.cambiar': {
		t: 'La acción se apunta en la pila de deshacer con las dos palabras: {antes} hará falta para deshacer y {palabra}, para rehacer.'
	},

	'hacer.olvida': {
		t: 'La pila de deshacer guarda {limite} acciones como mucho. Para hacer sitio se olvida la más antigua, {accion}.',
		caso: 'Historial lleno',
		porque: 'Guardarlo todo acabaría llenando la memoria. Una pila normal no deja sacar por la base; los editores que ponen un límite usan una bicola, que se abre por los dos lados.'
	},
	'hacer.tira': {
		t: 'Al hacer algo nuevo, la pila de rehacer se vacía. Ya no se puede recuperar esto: {perdidas}.',
		caso: 'Se pierde lo deshecho',
		porque: 'Rehacer repite una acción justo donde se hizo. El documento ha seguido por otro camino y esas acciones ya no encajan en él.',
		pregunta: { t: 'Se ha hecho algo nuevo y la pila de rehacer no está vacía. ¿Qué pasa con lo que hay en ella?', opciones: ['Se queda ahí, por si acaso', 'Se tira todo', 'Pasa a la pila de deshacer'] }
	},

	'escribir.lleno': { t: 'En esta hoja caben {maximo} palabras. Borra alguna, o deshaz, para seguir escribiendo.' },
	'borrar.nada': { t: 'El documento está en blanco: no hay nada que borrar. Como no cambia nada, tampoco se apunta nada.' },
	'cambiar.nada': { t: 'El documento está en blanco: no hay ninguna palabra que cambiar.' },
	'cambiar.igual': { t: 'La última palabra ya es {palabra}. Como no cambia nada, no se apunta nada.' },

	// ---- Deshacer ----
	'deshacer.nada': {
		t: 'La pila de deshacer está vacía: no queda ninguna acción que deshacer.',
		caso: 'Nada que deshacer',
		porque: 'Es lo que comprueba un editor para apagar el botón de deshacer: solo se puede pulsar si su pila tiene algo.'
	},
	'deshacer.saca': {
		t: 'Sale {accion}, la cima de la pila de deshacer: es la acción más reciente que sigue hecha.',
		porque: 'Se deshace al revés de como se hizo, empezando por lo último. Ese es justo el orden en que una pila devuelve las cosas.',
		pregunta: { t: 'Vamos a deshacer. ¿Qué acción sale primero?' }
	},
	'deshacer.escribir': {
		t: 'Se hace lo contrario de escribir: {palabra} se quita del documento.',
		pregunta: { t: 'La acción escribió {palabra}. ¿Qué hay que hacer para deshacerla?', opciones: ['Escribir {palabra} otra vez', 'Quitar {palabra}'] }
	},
	'deshacer.borrar': {
		t: 'Se hace lo contrario de borrar: {palabra} vuelve al final del documento.',
		pregunta: { t: 'La acción borró {palabra}. ¿Qué hay que hacer para deshacerla?', opciones: ['Escribir {palabra} otra vez', 'Borrar otra palabra'] }
	},
	'deshacer.cambiar': {
		t: 'Se hace el cambio al revés: donde pone {palabra} vuelve a poner {antes}.',
		pregunta: { t: 'La acción cambió {antes} por {palabra}. ¿Qué hay que hacer para deshacerla?', opciones: ['Borrar {palabra}', 'Volver a poner {antes}'] }
	},
	'deshacer.guarda': { t: 'La acción no se tira: {accion} pasa a la pila de rehacer, por si hay que repetirla.' },

	// ---- Rehacer ----
	'rehacer.nada': {
		t: 'La pila de rehacer está vacía: no hay nada que repetir.',
		caso: 'Nada que rehacer',
		porque: 'Esta pila solo se llena al deshacer, y se vacía en cuanto se hace algo nuevo.'
	},
	'rehacer.saca': {
		t: 'Sale {accion}, la cima de la pila de rehacer: es la acción más reciente que sigue deshecha.',
		pregunta: { t: 'Vamos a rehacer. ¿Qué acción sale primero?' }
	},
	'rehacer.escribir': { t: 'Se repite tal cual: {palabra} se escribe otra vez al final del documento.' },
	'rehacer.borrar': { t: 'Se repite tal cual: {palabra} se borra otra vez.' },
	'rehacer.cambiar': { t: 'Se repite tal cual: {antes} se cambia otra vez por {palabra}.' },
	'rehacer.guarda': {
		t: 'La acción {accion} vuelve a la pila de deshacer: ya se puede deshacer otra vez.',
		porque: 'Rehacer no es hacer algo nuevo: el documento sigue por el camino que ya conocía. Por eso la pila de rehacer no se vacía.'
	}
};
