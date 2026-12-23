const SE_QUEDA = 'La lista que había se queda como estaba.';
const DETRAS_DE_QUIEN = {
	t: 'Toca {nodo}. ¿Qué enlace pasará a señalarlo?',
	opciones: ['El de {interior}, el último de dentro de la sublista', 'El de {previo}, la sublista que se acaba de cerrar']
};
const POR_QUE_DETRAS = 'Cada elemento se engancha detrás del último de su misma lista. Una sublista cuenta ahí como un solo elemento, por mucho que lleve dentro.';
const SUMA_UNO = 'La profundidad cuenta los paréntesis que hay uno dentro de otro. Por eso cada lista añade el suyo a lo más hondo que tiene dentro.';

export default {
	// Escrita de forma que no se puede construir
	'mal.sinAbrir': { t: `Una lista empieza siempre por un paréntesis que se abre. ${SE_QUEDA}`, caso: 'Mal escrita' },
	'mal.sinCerrar': { t: `{faltan|Queda un paréntesis|Quedan varios paréntesis} sin cerrar, y no se sabe dónde acaba la lista. ${SE_QUEDA}`, caso: 'Mal escrita' },
	'mal.sobra': { t: `El primer paréntesis se cierra antes del final: sobra «{resto}». ${SE_QUEDA}`, caso: 'Mal escrita' },
	'mal.orden': { t: `Detrás de «{antes}» no puede ir «{despues}»: entre un elemento y otro va una coma, y solo una. ${SE_QUEDA}`, caso: 'Mal escrita' },
	'mal.honda': { t: `En el dibujo caben {maximo} paréntesis uno dentro de otro, y aquí hay más. ${SE_QUEDA}` },
	'mal.larga': { t: `Harían falta {nodos} nodos y en el dibujo caben {maximo}. ${SE_QUEDA}` },

	// Construir
	'construir.empieza': {
		t: 'Vamos a leer {lista} de izquierda a derecha. Cada elemento será un nodo; las comas solo los separan.',
		porque: 'Un elemento puede ser un átomo, que es un dato suelto como una letra o un número, o puede ser otra lista entera.'
	},
	'construir.abre': { t: 'Se abre el primer paréntesis: empieza la lista principal. De momento no tiene nada, así que la cabeza es nula.' },
	'atomo.primero': { t: 'Leemos {nodo}, que es un átomo: un dato suelto. Entra un nodo con la marca «átomo» y, como es el primero, lo señala la cabeza.' },
	'atomo.detras': { t: 'Leemos {nodo}, que es un átomo. Entra en un nodo nuevo, y el enlace al siguiente de {previo} pasa a señalarlo.', porque: POR_QUE_DETRAS, pregunta: DETRAS_DE_QUIEN },
	'atomo.dentro': {
		t: 'Leemos {nodo}, el primero de la sublista {dueno}. Lo señala el enlace hacia abajo del nodo que la contiene.',
		porque: 'Ese nodo tiene dos enlaces: el de abajo lleva a lo que hay dentro de la sublista, y el del final, al elemento que va detrás de ella.',
		pregunta: { t: 'Toca {nodo}, el primero de la sublista {dueno}. ¿Qué enlace pasará a señalarlo?', opciones: ['El enlace hacia abajo de {dueno}', 'El enlace al siguiente de {dueno}'] }
	},
	'sublista.primero': { t: 'Se abre otro paréntesis: el primer elemento es una lista, {nodo}. Entra un nodo con la marca «lista», y lo señala la cabeza.' },
	'sublista.detras': {
		t: 'Se abre otro paréntesis: el elemento es una lista, {nodo}. Entra un nodo con la marca «lista», detrás de {previo}.', porque: POR_QUE_DETRAS, pregunta: DETRAS_DE_QUIEN
	},
	'sublista.dentro': { t: 'Se abre otro paréntesis: {dueno} empieza por otra lista, {nodo}. Entra un nodo con la marca «lista», y lo señala el enlace hacia abajo de {dueno}.' },
	'sublista.baja': {
		t: 'Lo que se lea ahora va dentro de {nodo}, hasta que se cierre. La apuntamos encima de {fuera}, que también está a medias.',
		porque: 'La última lista que se abre es la primera que se cierra. Por eso se guardan en una pila, y siempre se trabaja con la de arriba.'
	},
	'cierra.sublista': { t: 'Se cierra {nodo}: su último elemento es {ultimo}, que se queda con el enlace al siguiente nulo. Volvemos a la lista de fuera, {fuera}.' },
	'cierra.vacia': {
		t: 'Se cierra {nodo} sin nada dentro: su enlace hacia abajo se queda nulo. Volvemos a la lista de fuera, {fuera}.', caso: 'Sublista vacía',
		porque: 'Una sublista vacía no es lo mismo que nada: ocupa un nodo y es un elemento más de la lista de fuera.'
	},
	'construir.fin': { t: 'Se cierra el primer paréntesis y la lista está completa. Hacia la derecha se va al siguiente elemento; hacia abajo, a lo que hay dentro.' },
	'construir.finVacia': { t: 'Se cierra el primer paréntesis sin nada dentro. La lista principal está vacía y la cabeza sigue siendo nula.', caso: 'Lista vacía' },

	// Profundidad
	'prof.empieza': {
		t: 'La profundidad dice cuántos paréntesis llega a haber uno dentro de otro. En {lista} apuntamos lo más hondo que encontremos: por ahora, 0.'
	},
	'prof.atomo': { t: 'El átomo {nodo} no tiene nada dentro: su profundidad es 0. En esta lista, lo más hondo sigue siendo {lleva}.' },
	'prof.baja': {
		t: 'Aparece una lista, {nodo}, y hay que saber su profundidad antes de seguir. Dejamos {fuera} en espera y bajamos, con un 0 apuntado.',
		porque: 'La sublista se mide igual que la de fuera. Resolver un problema con otro igual y más pequeño es la recursión.'
	},
	'prof.termina': {
		t: 'Se acaba {nodo}. Lo más hondo de dentro es {mayor}, y con su propio paréntesis hace {total}.', porque: SUMA_UNO,
		pregunta: { t: 'Se acaba {nodo}, y lo más hondo de dentro es {mayor}. ¿Cuál es su profundidad?', opciones: ['{mayor}', '{total}'] }
	},
	'prof.terminaVacia': { t: 'La sublista {nodo} no tiene nada dentro. Solo cuenta su propio paréntesis: su profundidad es {total}.', caso: 'Sublista vacía' },
	'prof.sube': { t: 'De vuelta en {fuera}: {nodo} tiene profundidad {total}, más que el {antes} que había apuntado. Ahora lo más hondo es {total}.' },
	'prof.noSube': { t: 'De vuelta en {fuera}: {nodo} tiene profundidad {total}, y lo apuntado ya era {antes}. No cambia.', porque: 'Cuenta la rama más honda, no la suma de todas.' },
	'prof.fin': {
		t: 'Se acaba la lista principal. Lo más hondo de dentro es {mayor}, y con su paréntesis hace {total}: esa es la profundidad.', porque: SUMA_UNO,
		pregunta: { t: 'Se acaba la lista principal, y lo más hondo de dentro es {mayor}. ¿Cuál es la profundidad?', opciones: ['{mayor}', '{total}'] }
	},
	'prof.finVacia': { t: 'La lista está vacía. Solo cuenta su propio paréntesis: la profundidad es {total}.', caso: 'Lista vacía' },

	// Contar átomos
	'atomos.empieza': { t: 'Vamos a contar los átomos, también los de las sublistas. En {lista} llevamos 0.' },
	'atomos.atomo': { t: 'El átomo {nodo} suma 1. En {lista} ya {lleva|va|van} {lleva}.' },
	'atomos.baja': {
		t: 'La sublista {nodo} no es un átomo: ella misma no suma nada. Bajamos a contar lo que tenga dentro, empezando en 0.',
		pregunta: { t: 'Toca {nodo}. ¿Cuánto se suma ahora mismo?', opciones: ['1, porque es un elemento de la lista', 'Nada: hay que contar lo que tenga dentro'] }
	},
	'atomos.vuelve': { t: 'Se acaba {nodo}, con {dentro} {dentro|átomo|átomos}. Se {dentro|suma|suman} a lo que llevaba {fuera}, que queda en {lleva}.' },
	'atomos.fin': { t: 'Se acaba la lista principal: en total hay {total} {total|átomo|átomos}. Las sublistas no se cuentan, solo lo que llevan dentro.' },

	// Aplanar
	'aplanar.empieza': {
		t: 'Aplanar es quedarse con los átomos en una sola lista, sin sublistas. La lista resultado empieza vacía.',
		porque: 'La original no se toca: los átomos se copian en nodos nuevos.'
	},
	'aplanar.primero': { t: 'El átomo {nodo} se copia en un nodo nuevo, el primero del resultado.' },
	'aplanar.copia': { t: 'El átomo {nodo} se copia al final del resultado, detrás de {previo}.' },
	'aplanar.baja': {
		t: 'La sublista {nodo} no se copia. Bajamos para copiar los átomos que tenga dentro.',
		pregunta: { t: 'Toca {nodo}. ¿Qué se copia en el resultado?', opciones: ['La sublista entera, como un elemento', 'Ella no: solo los átomos que tenga dentro'] }
	},
	'aplanar.vuelve': { t: 'Se acaba {nodo}. Volvemos a {fuera}, justo donde la habíamos dejado.', porque: 'Bajar en cuanto aparece una sublista, y volver después al mismo sitio, es lo que conserva el orden.' },
	'aplanar.fin': { t: '{total|Queda|Quedan} {total} {total|átomo|átomos} en un solo nivel, en el mismo orden en que se {total|leía|leían}. La lista original no ha cambiado.' },
	'aplanar.finVacia': { t: 'No había ningún átomo que copiar, así que el resultado es una lista vacía.', caso: 'Sin átomos' }
};
