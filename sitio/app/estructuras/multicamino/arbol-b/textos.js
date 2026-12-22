const HIJO = { t: 'Estamos en el nodo {nodo}. ¿Dónde cae {valor}?' };
const LLEGADA = { t: '{clave} llega a la hoja {hoja}. En un nodo caben {maximo} claves. ¿Qué va a pasar?', opciones: ['Cabe y hemos terminado', 'No cabe: habrá que dividir la hoja'] };
const PADRE_SUBE = { t: 'Va a subir {mediana} al padre, {padre}. El máximo de claves es {maximo}. ¿Cómo queda?', opciones: ['Le cabe: no hay que dividir más', 'Se pasa: también habrá que dividirlo'] };
const FALTA = ['Con claves suficientes', 'Por debajo del mínimo'];
const ARREGLO = {
	t: 'Al nodo {nodo} le falta una clave y el mínimo es {minimo}. Se pregunta primero al hermano izquierdo y luego al derecho. ¿Qué toca?',
	opciones: ['Presta el hermano izquierdo', 'Presta el hermano derecho', 'Nadie puede prestar: dos nodos se unen']
};
const PADRE_BAJA = {
	t: 'El padre ha cedido {separa}. ¿Cómo queda?',
	opciones: ['Bien: el arreglo termina aquí', 'Por debajo del mínimo: hay que arreglarlo también', 'Es la raíz y se ha quedado sin claves']
};

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo que leer.' },
	'vaciar': { t: 'Se quitan todas las claves y sus páginas quedan libres.' },
	'lleno': { t: 'Este dibujo admite {maximo} claves. Elimina alguna para seguir.' },

	'bajar.primero': {
		t: 'Se lee el nodo {nodo}: como {valor} va antes que {siguiente}, seguimos por el primer hijo.', pregunta: HIJO,
		porque: 'De ese hijo cuelgan solo claves menores que {siguiente}. Las demás ramas quedan descartadas sin leerlas.'
	},
	'bajar.medio': {
		t: 'Se lee el nodo {nodo}: como {valor} va entre {anterior} y {siguiente}, seguimos por el hijo que cuelga entre las dos.', pregunta: HIJO,
		porque: 'De ese hijo cuelgan solo claves entre {anterior} y {siguiente}. Las demás ramas quedan descartadas sin leerlas.'
	},
	'bajar.ultimo': {
		t: 'Se lee el nodo {nodo}: como {valor} va después de {anterior}, seguimos por el último hijo.', pregunta: HIJO,
		porque: 'De ese hijo cuelgan solo claves mayores que {anterior}. Las demás ramas quedan descartadas sin leerlas.'
	},

	'buscar.si': {
		t: '{clave} está en el nodo {nodo}. Lecturas de disco: {lecturas}.',
		porque: 'Lo lento es ir al disco, y se va una vez por nivel. Mirar las claves de un nodo ya leído casi no cuesta. Niveles que tendría, como mínimo, un árbol binario con las mismas claves: {niveles}.'
	},
	'buscar.no': {
		t: 'Se lee la hoja {hoja}: {valor} no aparece y debajo no hay nada más. No está en el árbol. Lecturas de disco: {lecturas}.'
	},

	'recorrer.entra': { t: 'Se lee el nodo {nodo}. Antes que su primera clave, {primera}, van todas las que cuelgan de su primer hijo.' },
	'recorrer.hoja': { t: 'La hoja {hoja} se lee de una vez y sus claves salen seguidas.' },
	'recorrer.separa': { t: 'Después va {clave}, la que separa esa rama de la siguiente.' },
	'recorrer.fin': {
		t: 'Las claves han salido de menor a mayor. Lecturas de disco: {lecturas}.',
		porque: 'Para pasar de una hoja a la siguiente hay que volver al padre. El árbol B+ se ahorra ese viaje enlazando las hojas entre sí.'
	},

	'insertar.primera': {
		t: '{clave} es la primera clave. Su nodo ocupa una página de disco y es raíz y hoja a la vez.',
		porque: 'Una página es el trozo que el disco lee de una sola vez. Como leer media página cuesta lo mismo que leerla entera, cada nodo se hace de ese tamaño.'
	},
	'insertar.repetida': { t: '{clave} ya está en el árbol. Cada clave aparece una sola vez, así que no cambia nada.' },
	'insertar.cabe': {
		t: 'La hoja {hoja} tiene sitio: {clave} entra en su lugar y no hay que tocar nada más.', pregunta: LLEGADA,
		porque: 'Una clave nueva entra siempre por una hoja. Más arriba, cada clave necesita un hijo a cada lado, y la nueva no trae ninguno.'
	},
	'insertar.desborda': {
		t: '{clave} entra en la hoja {hoja}. Ya son {n} claves y el máximo es {maximo}: hay que dividirla.', caso: 'No cabe', pregunta: LLEGADA,
		porque: 'El máximo es lo que cabe en una página de disco. Una página no se puede estirar, así que hace falta otra.'
	},
	'dividir.mediana': {
		t: 'La clave del medio es {mediana}: va a subir. Las demás se repartirán entre este nodo y uno nuevo.', caso: 'División',
		pregunta: { t: 'En el nodo {nodo} no caben {n} claves. ¿Cuál sube para partirlo por la mitad?' },
		porque: 'Subiendo la del medio, las dos mitades quedan igual de llenas y con sitio para crecer. Si el nodo tiene hijos, cada mitad se lleva los suyos.'
	},
	'dividir.dosCentros': {
		t: 'Hay dos claves en el medio y aquí sube siempre la primera, {mediana}. Las demás se repartirán entre este nodo y uno nuevo.', caso: 'División',
		pregunta: { t: 'El nodo {nodo} tiene dos claves en el medio y sube la primera de las dos. ¿Cuál es?' },
		porque: 'Es un convenio. Subiendo la otra también saldría un árbol válido, solo que con otra forma. Si el nodo tiene hijos, cada mitad se lleva los suyos.'
	},
	'dividir.sube': {
		t: '{mediana} sube al padre, {padre}, que tenía sitio. A su izquierda queda {izquierda} y a su derecha, un nodo nuevo: {derecha}.', caso: 'División', pregunta: PADRE_SUBE,
		porque: 'El padre tiene ahora un hijo más, y por eso necesita una clave más: la que separa las dos mitades.'
	},
	'dividir.sigue': {
		t: '{mediana} sube al padre, {padre}, con una mitad a cada lado. Ahora es el padre quien se pasa del máximo: hay que dividirlo también.', caso: 'División', pregunta: PADRE_SUBE,
		porque: 'Cada división añade una clave al padre. Si ya estaba lleno, el problema sube un nivel.'
	},
	'dividir.raiz': {
		t: 'No hay padre al que subir: {mediana} estrena una raíz nueva, con una mitad a cada lado. El árbol gana un nivel por arriba.', caso: 'Raíz nueva',
		pregunta: { t: 'El nodo que se divide es la raíz, así que no tiene padre. ¿Qué pasa con {mediana}?', opciones: ['Estrena una raíz nueva, encima', 'Estrena una hoja nueva, debajo', 'Se queda en una de las mitades'] },
		porque: 'Es la única forma de ganar altura. Al crecer por la raíz, todas las hojas bajan un nivel a la vez y siguen igualadas.'
	},
	'insertar.fin': { t: '{clave} ya está dentro y ningún nodo se pasa del máximo. Nodos divididos: {divisiones}.' },

	'eliminar.hoja': { t: '{clave} está en una hoja: se puede quitar sin dejar ningún hijo suelto.' },
	'quitar.basta': {
		t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}, así que hemos terminado.',
		pregunta: { t: 'El mínimo de claves es {minimo}. ¿Cómo queda la hoja sin {clave}?', opciones: FALTA }
	},
	'quitar.falta': {
		t: 'Se quita {clave}. Claves que quedan en la hoja: {n}. El mínimo es {minimo}: hay que reponer una.', caso: 'Faltan claves',
		pregunta: { t: 'El mínimo de claves es {minimo}. ¿Cómo queda la hoja sin {clave}?', opciones: FALTA },
		porque: 'Sin un mínimo, el árbol se llenaría de páginas casi vacías: ocuparían disco y habría que leer más para encontrar lo mismo.'
	},
	'quitar.raiz': { t: 'Se quita {clave}. Esta hoja es también la raíz, la única a la que no se le exige el mínimo: hemos terminado.' },
	'eliminar.vacio': { t: '{clave} era la única clave: su página queda libre y el árbol, vacío.' },
	'eliminar.interna': {
		t: '{clave} separa dos ramas: no se puede quitar sin más. La sustituirá la mayor de su rama izquierda.', caso: 'Clave con hijos',
		pregunta: { t: '{clave} separa dos ramas. ¿Quién puede ocupar su sitio?', opciones: ['La mayor de su rama izquierda', 'La menor de su rama izquierda', 'La clave de al lado, en el mismo nodo'] },
		porque: 'Es la que va justo antes en el orden. Ella y la que va justo después son las únicas que pueden ponerse ahí sin desordenar nada, y las dos están en hojas.'
	},
	'relevo.baja': { t: 'La mayor está siempre a la derecha del todo: se lee el nodo {nodo} y seguimos por su último hijo.', caso: 'Clave con hijos' },
	'relevo.hoja': { t: 'En la hoja {hoja}, la última clave es {relevo}. Es la que va justo antes que {clave}.', caso: 'Clave con hijos' },
	'relevo.sube': {
		t: '{relevo} ocupa el sitio de {clave}, que desaparece.', caso: 'Clave con hijos',
		porque: 'Entre {relevo} y {clave} no hay ninguna otra clave, así que las ramas siguen bien separadas. El hueco ha pasado a una hoja, donde es más fácil arreglarlo.'
	},
	'relevo.basta': {
		t: 'A la hoja le falta la clave que ha subido. Claves que le quedan: {n}. El mínimo es {minimo}, así que hemos terminado.',
		pregunta: { t: 'La hoja ha cedido {relevo}. El mínimo de claves es {minimo}. ¿Cómo queda?', opciones: FALTA }
	},
	'relevo.falta': {
		t: 'A la hoja le falta la clave que ha subido. Claves que le quedan: {n}. El mínimo es {minimo}: hay que reponer una.', caso: 'Faltan claves',
		pregunta: { t: 'La hoja ha cedido {relevo}. El mínimo de claves es {minimo}. ¿Cómo queda?', opciones: FALTA }
	},

	'prestar.izquierda': {
		t: 'El hermano izquierdo, {hermano}, tiene más claves del mínimo: puede prestar la última, {presta}.', caso: 'Préstamo', pregunta: ARREGLO,
		porque: 'Prestar es lo más barato: solo cambian los dos hermanos y su padre, y el problema no sube. Pero solo puede quien tiene más del mínimo, o se quedaría corto él. Preguntar primero al izquierdo es un convenio.'
	},
	'prestar.derecha': {
		t: 'El hermano derecho, {hermano}, tiene más claves del mínimo: puede prestar la primera, {presta}.', caso: 'Préstamo', pregunta: ARREGLO,
		porque: 'Prestar es lo más barato: solo cambian los dos hermanos y su padre, y el problema no sube. Pero solo puede quien tiene más del mínimo, o se quedaría corto él.'
	},
	'prestar.gira': {
		t: '{presta} sube al padre y {separa}, la que separaba a los dos hermanos, baja al nodo que la necesitaba.', caso: 'Préstamo',
		porque: 'Si {presta} pasara directamente al otro hermano, quedaría al lado equivocado de {separa}. Dando la vuelta por el padre, el orden se mantiene.'
	},
	'prestar.giraConHijo': {
		t: '{presta} sube al padre y {separa} baja al nodo que la necesitaba. El hijo {hijo} cambia de nodo con ellas.', caso: 'Préstamo',
		porque: 'Quien da una clave pierde también un hijo, y quien la recibe necesita uno más. Las claves de {hijo} van entre {presta} y {separa}: ese es su sitio.'
	},
	'fusion.ver': {
		t: 'Ningún hermano tiene claves de sobra: el nodo {nodo} se unirá con su hermano {hermano}.', caso: 'Fusión', pregunta: ARREGLO,
		porque: 'Si diera una clave un hermano que está en el mínimo, {minimo}, el que se quedaría corto sería él.'
	},
	'fusion.une': {
		t: '{separa}, la que los separaba, baja del padre y los une en un solo nodo: {unido}.', caso: 'Fusión',
		porque: 'El padre tiene un hijo menos, así que le sobra una clave: justo esa. Y siempre cabe todo: un nodo corto, otro en el mínimo y una clave más no llegan a pasarse del máximo.'
	},
	'padre.basta': {
		t: 'El padre, {padre}, ha cedido una clave y aún cumple el mínimo. El arreglo termina aquí.', caso: 'Fusión', pregunta: PADRE_BAJA
	},
	'padre.raiz': {
		t: 'El padre, {padre}, es la raíz, y a la raíz le basta con una clave. El arreglo termina aquí.', caso: 'Fusión', pregunta: PADRE_BAJA
	},
	'padre.falta': {
		t: 'El padre ha cedido una clave y se queda por debajo del mínimo, {minimo}. Ahora hay que arreglarlo a él, un nivel más arriba.', caso: 'Faltan claves', pregunta: PADRE_BAJA
	},
	'padre.raizVacia': {
		t: 'El padre era la raíz y ya no tiene claves: desaparece. Su único hijo es la nueva raíz y el árbol pierde un nivel.', caso: 'Raíz nueva', pregunta: PADRE_BAJA,
		porque: 'Es la única forma de perder altura. Como se quita por arriba, todas las hojas suben un nivel a la vez y siguen igualadas.'
	},
	'eliminar.fin': { t: '{valor} ya no está y todas las reglas se cumplen.' }
};
