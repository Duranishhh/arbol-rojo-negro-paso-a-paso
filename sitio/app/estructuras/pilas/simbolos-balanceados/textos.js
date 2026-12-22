const quePasa = {
	t: 'Llega {simbolo} y en la cima de la pila espera {cima}. ¿Qué toca?',
	opciones: ['Son pareja: {cima} sale de la pila', 'No encajan: el texto está mal', 'Buscar más abajo en la pila uno que encaje']
};

const comoAcaba = {
	t: 'Ya no queda nada por leer. Mira la pila: ¿está bien el texto?',
	opciones: ['Sí: cada uno ha encontrado su pareja', 'No: alguien se ha quedado sin cerrar']
};

export default {
	'largo': { t: 'El texto tiene {cuantos} símbolos, sin contar los espacios, y aquí caben {maximo}. Escribe uno más corto.' },
	'vacio': { t: 'No hay nada escrito. Nada se ha abierto, así que nada puede faltar por cerrar: está bien.', caso: 'Texto vacío' },
	'sinSimbolos': { t: 'En este texto no hay nada que abra ni que cierre. Sin parejas que comprobar, está bien.', caso: 'Sin parejas' },

	'inicio': {
		t: 'Leeremos de izquierda a derecha. Lo que se abra esperará en la pila hasta que llegue el símbolo que lo cierra.',
		porque: 'Lo último que se abre es lo primero que hay que cerrar. Es justo el orden en que una pila devuelve las cosas.'
	},
	'otros': { t: 'En «{trozo}» no hay nada que abra ni que cierre: se pasa de largo.' },

	// ---- Se abre ----
	'abre.primera': { t: 'Se abre {simbolo}. Entra en la pila y se queda esperando a su pareja.' },
	'abre.dentro': {
		t: 'Se abre {simbolo} cuando {debajo} todavía espera en la pila. Se pone encima, porque tendrá que cerrarse antes.',
		porque: 'Lo que se abre dentro de algo tiene que cerrarse también dentro. Mientras tanto, lo de debajo sigue esperando.'
	},

	// ---- Se cierra ----
	'cierra.mira': {
		t: 'Llega {simbolo}, que cierra. Solo puede cerrar lo último que sigue abierto, que es lo que hay en la cima: {cima}.',
		porque: 'Lo que hay debajo se abrió antes. No se puede cerrar mientras quede algo abierto dentro.'
	},
	'cierra.encaja': {
		t: '{cima} y {simbolo} son pareja. {cima} sale de la pila y vuelve a su sitio en el texto, unido con su cierre.',
		porque: 'Es lo último que seguía abierto y los dos son del mismo tipo. Ese par ya está resuelto y no hay que volver a mirarlo.',
		pregunta: quePasa
	},
	'error.cruzado': {
		t: '{simbolo} no cierra {cima}: son de tipos distintos. En la posición {lugar} hay un error y ya no hace falta seguir.', caso: 'No corresponde',
		porque: 'No vale buscar más abajo: {cima} está dentro y tiene que cerrarse antes. Por eso no basta con contar cuántos abren y cuántos cierran: las cuentas pueden salir y estar mal colocados.',
		pregunta: quePasa
	},
	'error.sobra': {
		t: 'Llega {simbolo} y la pila está vacía: nadie espera un cierre. El de la posición {lugar} sobra y el texto está mal.', caso: 'Cierre sin apertura',
		porque: 'Antes de sacar algo de una pila siempre hay que mirar si está vacía. Aquí, además, que esté vacía es la señal del error.',
		pregunta: { t: 'Llega {simbolo} y la pila está vacía. ¿Qué toca?', opciones: ['Apilarlo, y que espere a su pareja', 'Parar: el texto está mal', 'Saltárselo y seguir leyendo'] }
	},

	// ---- Se acaba el texto ----
	'fin.bien': {
		t: 'No queda nada por leer y la pila está vacía: todo lo que se abrió se ha cerrado, y en orden. El texto está bien.', caso: 'Todo encaja',
		porque: 'Hacen falta las dos cosas: que no haya habido ningún error al leer y que al final no quede nadie esperando.',
		pregunta: comoAcaba
	},
	'fin.falta': {
		t: 'No queda nada por leer, pero en la pila sigue {cima}, el de la posición {lugar}. Nadie lo ha cerrado: el texto está mal.', caso: 'Apertura sin cerrar',
		porque: 'Leer hasta el final sin errores no basta. La última comprobación es mirar que la pila haya quedado vacía.',
		pregunta: comoAcaba
	},
	'fin.faltan': {
		t: 'No queda nada por leer, pero {cuantos} siguen esperando en la pila: {pendientes}. Nadie los ha cerrado: el texto está mal.', caso: 'Aperturas sin cerrar',
		porque: 'Leer hasta el final sin errores no basta. La última comprobación es mirar que la pila haya quedado vacía.',
		pregunta: comoAcaba
	}
};
