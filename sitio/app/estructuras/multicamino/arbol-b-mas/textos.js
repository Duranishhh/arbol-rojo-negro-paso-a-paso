const HIJO = { t: 'Estamos en el nodo {nodo} y buscamos el sitio de {valor}. ¿Por qué hijo seguimos?' };
const LLEGADA = { t: '{clave} llega a la hoja {hoja}. En un nodo caben {maximo} claves. ¿Qué va a pasar?', opciones: ['Cabe y hemos terminado', 'No cabe: habrá que dividir la hoja'] };
const COPIA = {
	t: 'La hoja nueva es {derecha}. ¿Qué tiene que subir para anunciarla?',
	opciones: ['Una copia de {senal}: el dato se queda en la hoja', 'El propio {senal}, que deja la hoja', 'Nada: basta con el enlace entre hojas']
};
const SUBE = { t: 'El nodo de señales se parte por {senal}. ¿Qué pasa con ella?', opciones: ['Sube y ya no queda en este nivel', 'Sube una copia y ella se queda aquí'] };
const TRAMO = {
	t: 'La última clave leída es {ultima} y el tramo llega hasta {hasta}. ¿Qué toca?',
	opciones: ['Seguir el enlace a la hoja de al lado', 'Parar: ya no puede haber más', 'Volver a subir y bajar por otra rama']
};
const FALTA = { t: 'El mínimo de una hoja es {minimo}. ¿Cómo queda sin {clave}?', opciones: ['Con claves suficientes', 'Por debajo del mínimo'] };
const ARREGLO = {
	t: 'A la hoja {hoja} le falta una clave: el mínimo es {minimo}. Se pregunta primero a la hermana izquierda y luego a la derecha. ¿Qué toca?',
	opciones: ['Presta la hermana izquierda', 'Presta la hermana derecha', 'Nadie puede prestar: dos hojas se unen']
};
const ARREGLO_SENALES = {
	t: 'Al nodo {nodo} le falta una señal. Se pregunta primero al hermano izquierdo y luego al derecho. ¿Qué toca?',
	opciones: ['Cede el hermano izquierdo', 'Cede el hermano derecho', 'Nadie puede ceder: dos nodos se unen']
};
const PADRE = {
	t: 'El padre ha perdido una señal y un hijo. ¿Cómo queda?',
	opciones: ['Bien: el arreglo termina aquí', 'Por debajo del mínimo: hay que arreglarlo también', 'Es la raíz y se ha quedado sin señales']
};

export default {
	'vacio': { t: 'El árbol está vacío: no hay ninguna hoja que leer.' },
	'vaciar': { t: 'Se quitan todas las claves y todas las señales. El árbol queda vacío.' },
	'lleno': { t: 'Con este orden, el dibujo admite {tope} claves. Elimina alguna para seguir.' },

	'bajar.primero': {
		t: 'Se lee el nodo {nodo}: {valor} es menor que {siguiente}, así que seguimos por el primer hijo.', pregunta: HIJO,
		porque: 'Las claves de los nodos de arriba son señales: solo dicen por dónde bajar. A la izquierda de {siguiente} está todo lo menor.'
	},
	'bajar.medio': {
		t: 'Se lee el nodo {nodo}: {valor} va entre {anterior} y {siguiente}, así que seguimos por el hijo que cuelga entre las dos.', pregunta: HIJO,
		porque: 'Las claves de los nodos de arriba son señales: solo dicen por dónde bajar. A la izquierda de cada una está lo menor; a la derecha, lo igual o mayor.'
	},
	'bajar.ultimo': {
		t: 'Se lee el nodo {nodo}: {valor} es mayor que {anterior}, así que seguimos por el último hijo.', pregunta: HIJO,
		porque: 'Las claves de los nodos de arriba son señales: solo dicen por dónde bajar. A la derecha de {anterior} está lo igual o mayor.'
	},
	'bajar.igual': {
		t: 'En el nodo {nodo} aparece {valor}, pero es solo una señal. El dato, si existe, está en una hoja: seguimos por la derecha de la señal.', caso: 'Señal, no dato', pregunta: HIJO,
		porque: 'La señal puede haber quedado de una clave ya eliminada, así que verla no demuestra nada. Lo que es igual a una señal está siempre a su derecha.'
	},

	'buscar.si': {
		t: '{clave} está en la hoja {hoja}. Lecturas de disco: {lecturas}.',
		porque: 'Toda búsqueda cuesta lo mismo, una lectura por nivel, porque los datos están todos abajo. A cambio, arriba solo hay señales: ocupan menos, caben más por nodo y el árbol queda más bajo.'
	},
	'buscar.no': { t: 'Se lee la hoja {hoja}: {valor} no aparece, así que no está en el árbol. Lecturas de disco: {lecturas}.' },
	'buscar.soloSenal': {
		t: 'En la hoja {hoja} no está {valor}. La señal de arriba quedó de una clave que ya se eliminó. Lecturas de disco: {lecturas}.', caso: 'Señal sin dato',
		porque: 'Por eso la búsqueda nunca se detiene en una señal: solo la hoja sabe si la clave existe.'
	},

	'tramo.alReves': { t: 'El tramo está del revés: {desde} es mayor que {hasta}, así que no puede haber nada en medio.' },
	'tramo.empieza': {
		t: 'Se lee la hoja {hoja}: aquí empieza el tramo. {cuantas|Sale|Salen} {salen}.',
		porque: 'Encontrar el principio cuesta lo mismo que buscar una clave. A partir de aquí no hace falta volver a subir.'
	},
	'tramo.todasMenores': {
		t: 'Se lee la hoja {hoja}: no llega a {desde}. De aquí no sale nada.',
		porque: 'Las señales llevan a la hoja donde estaría {desde}. Como no está, lo que venga después solo puede empezar en la hoja siguiente.'
	},
	'tramo.seSalta': { t: 'Se lee la hoja {hoja}: no tiene nada entre {desde} y {hasta}.' },
	'tramo.sigue': {
		t: 'El enlace lleva a la hoja de al lado, {hoja}, sin volver a subir. {cuantas|Sale|Salen} {salen}.', pregunta: TRAMO,
		porque: 'Las claves van en orden también de hoja en hoja. Mientras la última leída no llegue a {hasta}, en la siguiente puede haber más.'
	},
	'tramo.sePasa': {
		t: 'El enlace lleva a la hoja de al lado, {hoja}, pero su primera clave, {primera}, ya se pasa de {hasta}. De aquí no sale nada.', pregunta: TRAMO,
		porque: 'La última leída, {ultima}, no llegaba a {hasta}: había que mirar una hoja más para estar seguros.'
	},
	'tramo.fin': {
		t: 'La última clave leída, {ultima}, ya no es menor que {hasta}: a la derecha no queda nada del tramo. Claves encontradas: {n}. Lecturas de disco: {lecturas}.', pregunta: TRAMO,
		porque: 'Se baja una sola vez y después se lee una hoja tras otra. En un árbol B, sin enlaces, habría que subir y volver a bajar para cambiar de hoja.'
	},
	'tramo.sinMasHojas': { t: 'No quedan más hojas a la derecha: aquí termina el tramo. Claves encontradas: {n}. Lecturas de disco: {lecturas}.' },
	'tramo.nada': { t: 'No hay ninguna clave entre {desde} y {hasta}. Lecturas de disco: {lecturas}.' },

	'insertar.primera': { t: '{clave} es la primera clave. Su nodo es raíz y hoja a la vez.', porque: 'Mientras todo quepa en una hoja, no hace falta ninguna señal que lleve hasta ella.' },
	'insertar.repetida': { t: '{clave} ya está en su hoja. Cada clave aparece una sola vez entre los datos, así que no cambia nada.' },
	'insertar.cabe': {
		t: 'La hoja {hoja} tiene sitio: {clave} entra en su lugar. Arriba no hay nada que tocar.', pregunta: LLEGADA,
		porque: 'Las señales ya han traído a {clave} hasta esta hoja. Quien la busque después llegará por el mismo camino.'
	},
	'insertar.cabeRaiz': {
		t: 'La hoja {hoja} tiene sitio: {clave} entra en su lugar, por orden.', pregunta: LLEGADA,
		porque: 'Esta hoja es también la raíz: mientras sea la única, no hacen falta señales.'
	},
	'insertar.desborda': {
		t: '{clave} entra en la hoja {hoja}. Ya son {n} claves y el máximo es {maximo}: hay que dividirla.', caso: 'No cabe', pregunta: LLEGADA,
		porque: 'Cada nodo ocupa una página, el trozo que el disco lee de una vez. Una página no se puede estirar: hace falta otra.'
	},
	'hoja.parte': {
		t: 'La hoja se parte en dos: {hoja}, que sigue aquí, y {nueva}, una hoja nueva que ya apunta a la siguiente, {siguiente}.', caso: 'División de una hoja',
		porque: 'La hoja nueva se enlaza primero hacia delante. Si antes cambiara el enlace de la vieja, se perdería el camino a las hojas que siguen.'
	},
	'hoja.parteUltima': { t: 'La hoja se parte en dos: {hoja}, que sigue aquí, y {nueva}, una hoja nueva que será la última de la fila.', caso: 'División de una hoja' },
	'hoja.enlaza': {
		t: 'Ahora {hoja} apunta a la hoja nueva y la fila vuelve a estar completa. Falta poner arriba una señal, la clave que guía hasta ella.', caso: 'División de una hoja',
		porque: 'Con la fila bien enlazada ya se puede leer todo en orden. Pero quien baje desde la raíz todavía no sabe que esa hoja existe.'
	},
	'copia.cabe': {
		t: 'Una copia de {senal} sube como señal al padre, {padre}. El original se queda en la hoja.', caso: 'En las hojas se copia', pregunta: COPIA,
		porque: 'Los datos viven solo en las hojas: si {senal} se fuera de la suya, dejaría de estar en el árbol. Arriba basta una copia que diga dónde empieza la hoja nueva.'
	},
	'copia.desborda': {
		t: 'Una copia de {senal} sube al padre, {padre}, y el original se queda en la hoja. Pero el padre se pasa del máximo, {maximo}: hay que dividirlo.', caso: 'En las hojas se copia', pregunta: COPIA,
		porque: 'Los datos viven solo en las hojas: si {senal} se fuera de la suya, dejaría de estar en el árbol. Arriba basta una copia que diga dónde empieza la hoja nueva.'
	},
	'copia.raiz': {
		t: 'No hay padre: una copia de {senal} estrena una raíz nueva, con una hoja a cada lado. El original se queda abajo.', caso: 'Raíz nueva', pregunta: COPIA,
		porque: 'Es la primera señal del árbol: lo menor que {senal}, a la izquierda; {senal} y lo mayor, a la derecha.'
	},
	'senales.medio': {
		t: 'El nodo {nodo} tiene {n} señales y el máximo es {maximo}. Se parte por la del medio, {senal}.', caso: 'División de señales',
		porque: 'Si hay dos en el medio, se elige la segunda. Es un convenio: con la otra también saldría un árbol válido.'
	},
	'sube.cabe': {
		t: '{senal} sube al padre, {padre}, y aquí no deja copia. A su izquierda queda {izquierda}; a su derecha, {derecha}.', caso: 'Arriba no se copia', pregunta: SUBE,
		porque: 'Una señal no es un dato. En el padre ya separa a los dos nodos; repetirla aquí ocuparía sitio sin ayudar a decidir nada.'
	},
	'sube.desborda': {
		t: '{senal} sube al padre, {padre}, y aquí no deja copia. Ahora es el padre quien se pasa del máximo, {maximo}: hay que dividirlo.', caso: 'Arriba no se copia', pregunta: SUBE,
		porque: 'Una señal no es un dato. En el padre ya separa a los dos nodos; repetirla aquí ocuparía sitio sin ayudar a decidir nada.'
	},
	'sube.raiz': {
		t: 'No hay padre: {senal} sube a una raíz nueva y aquí no deja copia. El árbol gana un nivel por arriba.', caso: 'Arriba no se copia', pregunta: SUBE,
		porque: 'Una señal no es un dato. En la raíz ya separa a los dos nodos; repetirla aquí ocuparía sitio sin ayudar a decidir nada. Los datos no se han movido de las hojas.'
	},
	'insertar.fin': { t: '{clave} ya está en su hoja y ningún nodo se pasa del máximo. Nodos divididos: {divisiones}.' },

	'eliminar.hallada': {
		t: '{clave} está en una hoja, como todos los datos: se quita de ahí y nadie tiene que ocupar su sitio.',
		porque: 'En un árbol B, la clave puede estar arriba separando dos ramas, y entonces hay que buscarle un sustituto. Aquí ese caso no existe.'
	},
	'quitar.basta': { t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}, así que no hay que reponer nada.', pregunta: FALTA },
	'quitar.falta': {
		t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}: hay que reponer una.', caso: 'Faltan claves', pregunta: FALTA,
		porque: 'Sin un mínimo, el árbol se llenaría de hojas casi vacías y habría que leer más para encontrar lo mismo.'
	},
	'quitar.raiz': { t: 'Se quita {clave}. Esta hoja es también la raíz, la única a la que no se le exige el mínimo: hemos terminado.' },
	'eliminar.vacio': { t: '{clave} era la única clave: el árbol queda vacío.' },
	'eliminar.quedaSenal': {
		t: 'Arriba, {senal} sigue de señal aunque su dato ya no exista. No se toca: todavía separa bien.', caso: 'Señal sin dato',
		pregunta: { t: 'El dato {senal} ya no está, pero arriba queda su señal. ¿Qué se hace con ella?', opciones: ['Nada: sigue separando bien', 'Quitarla: su dato ya no existe', 'Cambiarla por la clave siguiente'] },
		porque: 'Una señal no promete que su clave exista. Solo reparte: lo menor, a la izquierda; lo demás, a la derecha. Cambiarla obligaría a escribir otro nodo para nada.'
	},
	'eliminar.fin': { t: '{valor} ya no está y todas las reglas se cumplen.' },

	'prestar.izquierda': {
		t: 'La hermana izquierda, {hermana}, tiene más claves del mínimo: puede prestar la última, {presta}.', caso: 'Préstamo', pregunta: ARREGLO,
		porque: 'Solo prestan las hojas que cuelgan del mismo padre: así basta con corregir una señal. Preguntar primero a la izquierda es un convenio.'
	},
	'prestar.derecha': {
		t: 'La hermana derecha, {hermana}, tiene más claves del mínimo: puede prestar la primera, {presta}.', caso: 'Préstamo', pregunta: ARREGLO,
		porque: 'Solo prestan las hojas que cuelgan del mismo padre: así basta con corregir una señal.'
	},
	'prestar.pasa': {
		t: '{presta} pasa directamente de una hoja a la otra. Pero ahora la señal {separa} ya no las separa bien.', caso: 'Préstamo',
		porque: 'En un árbol B la clave tendría que dar la vuelta por el padre. Aquí el dato va de hoja a hoja y arriba solo hay que corregir la señal.'
	},
	'prestar.senal': {
		t: 'La hoja derecha empieza ahora por {senal}: una copia suya sustituye a la señal {separa}.', caso: 'Préstamo',
		pregunta: { t: 'La señal {separa} ya no separa bien a las dos hojas. ¿Cuál tiene que ocupar su sitio?', opciones: ['Una copia de la primera de la hoja derecha', 'Una copia de la última de la hoja izquierda'] },
		porque: 'Lo que es igual a la señal se busca a su derecha. Por eso la señal es siempre la primera de la hoja derecha, no la última de la izquierda.'
	},
	'unir.ver': {
		t: 'Ninguna hermana tiene claves de sobra: la hoja {hoja} se unirá con su hermana {hermana}.', caso: 'Unión de hojas', pregunta: ARREGLO,
		porque: 'Si prestara una hoja que está en el mínimo, {minimo}, la que se quedaría corta sería ella. Y como a las dos les sobra sitio, caben en una.'
	},
	'unir.pasan': {
		t: 'La hoja izquierda recibe lo que había en la derecha, {claves}, y hereda su enlace. Nadie de la fila apunta ya a la hoja vacía.', caso: 'Unión de hojas',
		porque: 'Si el enlace no se cambiara, quien leyera un tramo entraría en una hoja que está a punto de borrarse.'
	},
	'unir.yaVacia': { t: 'La hoja derecha ya estaba vacía: basta con que la izquierda, {izquierda}, herede su enlace. Nadie de la fila apunta ya a la vacía.', caso: 'Unión de hojas' },
	'unir.tira': {
		t: 'La hoja vacía se borra y su señal, {separa}, se tira: ya no hay dos hojas que separar.', caso: 'En las hojas se tira',
		pregunta: { t: 'La hoja vacía se va a borrar. ¿Qué pasa con {separa}, la señal que separaba a las dos?', opciones: ['Se tira', 'Baja a la hoja unida', 'Se queda en el padre'] },
		porque: 'Una señal no es un dato. Si bajara a la hoja, aparecería una clave repetida, o una que ya se eliminó.'
	},
	'padre.basta': { t: 'El padre, {padre}, ha perdido una señal y aún cumple su mínimo, {minimo}. El arreglo termina aquí.', pregunta: PADRE },
	'padre.raiz': { t: 'El padre, {padre}, es la raíz, y a la raíz le basta con una señal. El arreglo termina aquí.', pregunta: PADRE },
	'padre.falta': { t: 'El padre ha perdido una señal y no llega a su mínimo, {minimo}. Ahora hay que arreglarlo a él, un nivel más arriba.', caso: 'Faltan señales', pregunta: PADRE },
	'padre.raizVacia': {
		t: 'El padre era la raíz y se ha quedado sin señales: desaparece. Su único hijo, {unido}, es la nueva raíz y el árbol pierde un nivel.', caso: 'Raíz nueva', pregunta: PADRE,
		porque: 'Una raíz sin señales no decide nada: solo obligaría a hacer una lectura más.'
	},

	'girar.izquierda': { t: 'El hermano izquierdo, {hermano}, tiene más señales del mínimo: puede ceder la última, {presta}.', caso: 'Préstamo de señales', pregunta: ARREGLO_SENALES },
	'girar.derecha': { t: 'El hermano derecho, {hermano}, tiene más señales del mínimo: puede ceder la primera, {presta}.', caso: 'Préstamo de señales', pregunta: ARREGLO_SENALES },
	'girar.hecho': {
		t: '{presta} sube al padre y {separa} baja al nodo que la necesitaba. El hijo {hijo} cambia de nodo con ellas.', caso: 'Préstamo de señales',
		porque: 'Las señales sí dan la vuelta por el padre. Las claves de {hijo} van entre {presta} y {separa}: así vuelven a quedar entre las dos.'
	},
	'juntar.ver': { t: 'Ningún hermano tiene señales de sobra: el nodo {nodo} se unirá con su hermano {hermano}.', caso: 'Unión de señales', pregunta: ARREGLO_SENALES },
	'juntar.baja': {
		t: 'La señal {separa} baja del padre y queda en medio. Los dos nodos son ahora uno: {unido}.', caso: 'Arriba se baja',
		pregunta: { t: 'Se unen dos nodos de señales. ¿Qué pasa con {separa}, la que los separa?', opciones: ['Baja y queda en medio', 'Se tira, como en las hojas', 'Se queda en el padre'] },
		porque: 'Aquí sí hace falta. Los hijos de los dos nodos quedan juntos y alguien tiene que separar al último de uno del primero del otro.'
	}
};
