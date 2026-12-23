const HIJO = { t: 'Estamos en el nodo {nodo}. ¿Dónde cae {valor}?' };
const LLEGADA = { t: '{clave} llega a la hoja {hoja}, donde caben {maximo} claves. ¿Qué va a pasar?', opciones: ['Cabe y hemos terminado', 'No cabe: habrá que hacer algo más'] };
const SOBRA = {
	t: 'Al nodo {nodo} le sobra una clave: el máximo es {maximo}. Se mira primero al hermano izquierdo y luego al derecho. ¿Qué toca?',
	opciones: ['Repartir con el hermano izquierdo', 'Repartir con el hermano derecho', 'Al lado está todo lleno: de dos nodos se harán tres']
};
const PADRE_GANA = {
	t: 'Donde el padre, {padre}, tenía una clave para separar dos nodos, necesitará dos. Su máximo es {maximo}. ¿Cómo quedará?',
	opciones: ['Le cabe: hemos terminado', 'Se pasa: también habrá que arreglarlo']
};
const FALTA = ['Con claves suficientes', 'Por debajo del mínimo'];
const ARREGLO = {
	t: 'Al nodo {nodo} le falta una clave: el mínimo es {minimo}. Se mira primero al hermano izquierdo y luego al derecho. Si el nodo está en un extremo, se mira también dos puestos más allá. ¿Qué toca?',
	opciones: ['Repartir con el hermano izquierdo', 'Repartir con el hermano derecho', 'Repartir entre tres hermanos seguidos', 'Ninguno puede ceder claves: de tres nodos se harán dos']
};
const PADRE_PIERDE = {
	t: 'El padre, {padre}, tendrá un hijo menos y una clave menos. El mínimo es {minimo}, y a la raíz le basta con una. ¿Cómo quedará?',
	opciones: ['Aún cumple: hemos terminado', 'No llega: también habrá que arreglarlo']
};

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo que leer.' },
	'vaciar': { t: 'Se quitan todas las claves. El árbol queda vacío.' },
	'lleno': { t: 'Este dibujo admite {tope} claves. Elimina alguna para seguir.' },

	'bajar.primero': {
		t: 'Se lee el nodo {nodo}: {valor} va antes que {siguiente}, así que seguimos por el primer hijo.', pregunta: HIJO,
		porque: 'Se busca igual que en un árbol B. De ese hijo cuelgan solo claves menores que {siguiente}; las demás ramas se descartan sin leerlas.'
	},
	'bajar.medio': {
		t: 'Se lee el nodo {nodo}: {valor} va entre {anterior} y {siguiente}, así que seguimos por el hijo que cuelga entre las dos.', pregunta: HIJO,
		porque: 'Se busca igual que en un árbol B. De ese hijo cuelgan solo claves entre {anterior} y {siguiente}; las demás ramas se descartan sin leerlas.'
	},
	'bajar.ultimo': {
		t: 'Se lee el nodo {nodo}: {valor} va después de {anterior}, así que seguimos por el último hijo.', pregunta: HIJO,
		porque: 'Se busca igual que en un árbol B. De ese hijo cuelgan solo claves mayores que {anterior}; las demás ramas se descartan sin leerlas.'
	},
	'buscar.si': {
		t: '{clave} está en el nodo {nodo}. Lecturas de disco: {lecturas}.',
		porque: 'Buscar no cambia respecto a un árbol B: una lectura por nivel. Lo que se gana es que, con los nodos más llenos, a veces hace falta un nivel menos.'
	},
	'buscar.no': { t: 'Se lee la hoja {hoja}: {valor} no aparece y debajo no hay nada más. No está en el árbol. Lecturas de disco: {lecturas}.' },

	'insertar.primera': { t: '{clave} es la primera clave. Su nodo es raíz y hoja a la vez.' },
	'insertar.repetida': { t: '{clave} ya está en el árbol. Cada clave aparece una sola vez, así que no cambia nada.' },
	'insertar.cabe': { t: 'La hoja {hoja} tiene sitio: {clave} entra en su lugar y no hay que tocar nada más.', pregunta: LLEGADA },
	'insertar.desborda': { t: '{clave} entra en la hoja {hoja}. Ya son {n} claves y el máximo es {maximo}: sobra una.', caso: 'Sobra una clave', pregunta: LLEGADA },
	'insertar.fin': { t: '{clave} ya está dentro y ningún nodo se pasa de su máximo. Repartos: {repartos}. Divisiones: {divisiones}.' },

	'sobra.izquierda': {
		t: 'Antes de crear un nodo se mira al lado. El hermano izquierdo, {hermano}, tiene sitio: se reparten las claves entre los dos.', caso: 'Reparto', pregunta: SOBRA,
		porque: 'Un árbol B partiría el nodo sin mirar y dejaría dos mitades a medio llenar. Repartiendo se aprovecha el sitio que ya había.'
	},
	'sobra.derecha': {
		t: 'Antes de crear un nodo se mira al lado. El hermano derecho, {hermano}, tiene sitio: se reparten las claves entre los dos.', caso: 'Reparto', pregunta: SOBRA,
		porque: 'Un árbol B partiría el nodo sin mirar y dejaría dos mitades a medio llenar. Repartiendo se aprovecha el sitio que ya había.'
	},
	'sobra.llenos': {
		t: 'Al lado tampoco hay sitio: {hermano} también está lleno. Ahora sí hace falta un nodo más: de estos dos saldrán tres.', caso: 'Dos en tres', pregunta: SOBRA,
		porque: 'Lo que llena dos nodos, repartido entre tres, los deja llenos a unos dos tercios. Si solo se partiera uno, sus mitades quedarían a medias.'
	},
	'fila.dos': {
		t: 'Se ponen en fila las claves de estos nodos y lo que los separa en el padre: {n} en total. La del medio, {separa1}, separará los dos grupos.', caso: 'Se juntan y se reparten',
		pregunta: { t: 'Se van a juntar las claves de estos nodos con lo que los separa en el padre. Puestas en orden, ¿cuál quedará en el medio?' },
		porque: 'Si no salen dos grupos justos, el de la derecha se lleva una más. Las claves del padre entran en la cuenta: están en medio de los nodos, también en el orden.'
	},
	'fila.tres': {
		t: 'Se ponen en fila las claves de estos nodos y lo que los separa en el padre: {n} en total. {separa1} y {separa2} separarán los tres grupos.', caso: 'Se juntan y se reparten',
		porque: 'Los tres grupos salen lo más iguales posible. Si sobra alguna clave, se la llevan los de la derecha.'
	},
	'reparto.hecho': {
		t: '{sube} sube al padre y {baja} baja con las demás. Quedan {primero} y {segundo}, sin crear ningún nodo.', caso: 'Reparto',
		porque: 'El padre conserva el mismo número de claves y de hijos. Por eso un reparto nunca causa problemas más arriba.'
	},
	'reparto.repone': {
		t: '{sube} sube al padre y {baja} baja con las demás. Quedan {primero} y {segundo}, los dos con claves suficientes.', caso: 'Reparto',
		porque: 'Se podría pasar una sola clave, pero repartir por igual deja a los dos con margen para el próximo cambio.'
	},
	'reparto.conHijos': {
		t: '{sube} sube al padre y {baja} baja con las demás. Los hijos acompañan a sus claves: quedan {primero} y {segundo}.', caso: 'Reparto',
		porque: 'Todo nodo con hijos tiene uno más que claves. Como se corta por el mismo sitio, cada hijo sigue estando entre las mismas claves que antes.'
	},
	'reparto.entreTres': { t: 'Las claves quedan repartidas entre los tres: {primero}, {segundo} y {tercero}. En el padre los separan {separa1} y {separa2}.', caso: 'Reparto entre tres' },
	'tres.cabe': {
		t: 'Donde había dos nodos llenos hay tres con sitio libre: {primero}, {segundo} y {tercero}. {separa1} y {separa2} los separan en el padre.', caso: 'Dos en tres', pregunta: PADRE_GANA,
		porque: 'Cada uno nace lleno a unos dos tercios y aún admite claves. Es la idea central del árbol B*: menos sitio perdido en cada nodo.'
	},
	'tres.desborda': {
		t: 'Hay tres nodos con sitio libre: {primero}, {segundo} y {tercero}. Pero el padre se pasa ahora de su máximo, {maximo}: le toca a él.', caso: 'Dos en tres', pregunta: PADRE_GANA
	},
	'raiz.elige': {
		t: 'La raíz tiene {n} claves y su máximo es {maximo}. No tiene hermanos con quien repartir: se parte en dos por la del medio, {sube}.', caso: 'División de la raíz',
		porque: 'El máximo de la raíz es justo el doble del mínimo de los demás nodos. Así, cuando se parte, ninguna mitad nace corta.'
	},
	'raiz.parte': {
		t: '{sube} estrena una raíz nueva. Las dos mitades, {izquierda} y {derecha}, nacen justo en el mínimo, {minimo}. El árbol gana un nivel por arriba.', caso: 'División de la raíz'
	},

	'eliminar.hoja': { t: '{clave} está en una hoja: se puede quitar sin dejar ningún hijo suelto.' },
	'quitar.basta': {
		t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}, así que hemos terminado.',
		pregunta: { t: 'El mínimo de claves es {minimo}. ¿Cómo queda la hoja sin {clave}?', opciones: FALTA }
	},
	'quitar.falta': {
		t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}: hay que arreglarlo.', caso: 'Falta una clave',
		pregunta: { t: 'El mínimo de claves es {minimo}. ¿Cómo queda la hoja sin {clave}?', opciones: FALTA },
		porque: 'El mínimo es dos tercios de lo que cabe, redondeando hacia abajo. En un árbol B basta con la mitad, así que aquí se suele llegar antes a este caso.'
	},
	'quitar.raiz': { t: 'Se quita {clave}. Esta hoja es también la raíz, la única a la que no se le exige el mínimo: hemos terminado.' },
	'eliminar.vacio': { t: '{clave} era la única clave: el árbol queda vacío.' },
	'eliminar.interna': {
		t: '{clave} separa dos ramas: no se puede quitar sin más. La sustituirá la mayor de su rama izquierda.', caso: 'Clave con hijos',
		pregunta: { t: '{clave} separa dos ramas. ¿Quién puede ocupar su sitio?', opciones: ['La mayor de su rama izquierda', 'La menor de su rama izquierda', 'La clave de al lado, en el mismo nodo'] },
		porque: 'Es la que va justo antes en el orden, así que las dos ramas siguen bien separadas. Y está en una hoja, donde es fácil quitarla.'
	},
	'relevo.baja': { t: 'La mayor está siempre a la derecha del todo: se lee el nodo {nodo} y seguimos por su último hijo.', caso: 'Clave con hijos' },
	'relevo.hoja': { t: 'En la hoja {hoja}, la última clave es {relevo}. Es la que va justo antes que {clave}.', caso: 'Clave con hijos' },
	'relevo.sube': { t: '{relevo} ocupa el sitio de {clave}, que desaparece. El hueco ha pasado a una hoja.', caso: 'Clave con hijos' },
	'relevo.basta': {
		t: 'A la hoja le falta la clave que ha subido. Claves que le quedan: {n}. El mínimo es {minimo}, así que hemos terminado.',
		pregunta: { t: 'La hoja ha cedido {relevo}. El mínimo de claves es {minimo}. ¿Cómo queda?', opciones: FALTA }
	},
	'relevo.falta': {
		t: 'A la hoja le falta la clave que ha subido. Claves que le quedan: {n}. El mínimo es {minimo}: hay que arreglarlo.', caso: 'Falta una clave',
		pregunta: { t: 'La hoja ha cedido {relevo}. El mínimo de claves es {minimo}. ¿Cómo queda?', opciones: FALTA }
	},

	'falta.izquierda': { t: 'El hermano izquierdo, {hermano}, tiene más claves que el mínimo y puede ceder: se reparten entre los dos.', caso: 'Reparto', pregunta: ARREGLO },
	'falta.derecha': { t: 'El hermano derecho, {hermano}, tiene más claves que el mínimo y puede ceder: se reparten entre los dos.', caso: 'Reparto', pregunta: ARREGLO },
	'falta.lejos': {
		t: 'El hermano de al lado, {medio}, está justo en el mínimo. Pero el siguiente, {hermano}, sí puede ceder: las claves se reparten entre los tres.', caso: 'Reparto entre tres', pregunta: ARREGLO,
		porque: 'Una clave no puede saltarse a {medio}, porque rompería el orden. Hay que juntar las de los tres y volver a repartirlas.'
	},
	'falta.nadie': {
		t: 'Los hermanos cercanos están justo en el mínimo y no pueden ceder claves: de estos tres nodos se harán dos.', caso: 'Tres en dos', pregunta: ARREGLO,
		porque: 'Es el camino contrario al de insertar. Allí, dos nodos llenos daban tres; aquí, tres nodos en el mínimo caben en dos.'
	},
	'dos.basta': { t: 'De los tres nodos quedan dos: {primero} y {segundo}, separados por {sube}. El padre tiene una clave menos y aún cumple.', caso: 'Tres en dos', pregunta: PADRE_PIERDE },
	'dos.falta': {
		t: 'De los tres nodos quedan dos: {primero} y {segundo}. Pero el padre tiene una clave menos y no llega a su mínimo, {minimo}: ahora le toca a él.', caso: 'Tres en dos', pregunta: PADRE_PIERDE
	},
	'falta.dosSolos': {
		t: 'Bajo la raíz solo hay dos nodos y ninguno puede ceder claves. Con {separa}, la que los separa, caben justo en uno.', caso: 'Dos en uno',
		porque: 'Ese nodo será la raíz, que admite {maximo} claves: justo las que suman. Es la división de la raíz, al revés.'
	},
	'uno.raiz': { t: '{separa} baja entre los dos y todo queda en un solo nodo, {unido}. Es la nueva raíz: el árbol pierde un nivel.', caso: 'Dos en uno' },
	'eliminar.fin': { t: '{valor} ya no está y todas las reglas se cumplen.' }
};
