const SI_NO = ['Sí', 'No'];
const LLENO = { t: 'Un árbol es lleno si cada nodo tiene dos hijos o ninguno. ¿Este lo es?', opciones: SI_NO };
const COMPLETO = { t: 'Un árbol es completo si se llena por niveles, de izquierda a derecha, sin dejar huecos en medio. ¿Este lo es?', opciones: SI_NO };
const PERFECTO = { t: 'Un árbol es perfecto si en cada nivel están todos los nodos que caben. ¿Este lo es?', opciones: SI_NO };
const DEGENERADO = { t: 'Un árbol es degenerado si ningún nodo tiene dos hijos. ¿Este lo es?', opciones: SI_NO };

const DOS_IZQUIERDA = 'En un árbol binario, izquierda y derecha son sitios distintos. Un hijo único a la izquierda y uno a la derecha dan árboles diferentes.';

export default {
	'vacio': { t: 'El árbol está vacío: no hay ningún nodo.' },
	'noEsta': { t: '{valor} no está en el árbol.' },

	// ---- Añadir -------------------------------------------------------------------
	'colgar.repetido': { t: '{valor} ya está en el árbol. Elige otro, para no confundirlos.' },
	'colgar.tope': { t: 'El dibujo admite {maximo} nodos. En la memoria cabrían más, pero aquí hay que quitar alguno.' },
	'colgar.ocupado': { t: '{padre} ya tiene un hijo {lado}: {hijo}. En un árbol binario no hay más sitios por ese lado.' },
	'colgar.hondo': { t: '{padre} está en el nivel {maximo} y el dibujo no baja más. Cuélgalo más arriba.' },

	'enlazado.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz. Sus dos enlaces son nulos.' },
	'enlazado.nuevo': { t: 'Se crea un nodo para {valor}, con sus dos enlaces nulos. El enlace {lado} de {padre} todavía es nulo.' },
	'enlazado.engancha': { t: 'El enlace {lado} de {padre} pasa a señalar al nodo nuevo: {valor} ya es su hijo {lado}.', porque: DOS_IZQUIERDA },
	'enlazado.hueco.llenos': { t: '{valor} va al primer hueco. Miramos por niveles, de izquierda a derecha. {n|Este ya tiene|Estos ya tienen} sus dos hijos: {llenos}.' },
	'enlazado.hueco': {
		t: 'El nodo {padre} no tiene hijo {lado}: ese es el primer hueco del árbol.',
		pregunta: { t: '{valor} va al primer hueco, por niveles y de izquierda a derecha. ¿Qué hijo será?' },
		porque: 'Si siempre se llena el primer hueco, ningún nivel empieza antes de terminar el anterior. Así el árbol queda lo más bajo posible.'
	},

	'arreglo.raiz': { t: 'El árbol estaba vacío. La raíz va siempre en la posición 0: ahí se guarda {valor}.' },
	'arreglo.calcula': {
		t: '{padre} está en la posición {i}. A su hijo {lado} le toca el doble más {mas}: 2 × {i} + {mas} = {posicion}.',
		porque: 'Las posiciones siguen el orden de los niveles. Delante de los hijos de {padre} van la raíz y los dos hijos de cada nodo anterior, estén o no: por eso sale el doble y un poco más.',
		pregunta: { t: 'Al hijo izquierdo le toca el doble de la posición de su padre más 1; al derecho, el doble más 2. {padre} está en la {i}. ¿Dónde irá su hijo {lado}?' }
	},
	'arreglo.hueco': {
		t: 'Miramos las casillas desde la 0. La primera vacía es la {posicion}, que es el sitio del hijo {lado} de {padre}.',
		porque: 'Las casillas van en el mismo orden en que se lee el árbol: por niveles y de izquierda a derecha.'
	},
	'arreglo.hueco.fuera': { t: 'Todas las casillas están ocupadas, hasta la {ultima}. La siguiente sería la {posicion}, y todavía no existe.' },
	'arreglo.crece': {
		t: 'La posición {posicion} queda fuera: el arreglo acaba en la {ultima}. Se pasa todo a otro de {casillas} casillas, que da para {nivel} niveles.',
		porque: 'Cada nivel tiene sitio para el doble de nodos que el anterior. Bajar un nivel más obliga a doblar el arreglo, aunque solo haya un valor que guardar.'
	},
	'arreglo.entra': {
		t: '{valor} entra en la posición {posicion}. No se guarda ningún enlace: la posición ya dice de quién es hijo.',
		porque: 'Ahora hay {ocupadas} casillas ocupadas de {casillas}. Si queda alguna vacía en medio, hay que dejarla: sin ella, las cuentas ya no saldrían.'
	},

	// ---- Quitar -------------------------------------------------------------------
	'quitar.hoja': { t: '{valor} no tiene hijos: es una hoja. Al quitarla no se queda nadie suelto.' },
	'quitar.unico': { t: '{valor} era el único nodo. El árbol queda vacío.' },
	'quitar.interno': { t: '{valor} no es una hoja. Si se quita sin más, lo que cuelga de ahí queda suelto: hay que poner otro valor en su sitio.' },
	'quitar.ultimo': {
		t: 'Se elige el último por niveles, {ultimo}. Siempre es una hoja: se puede llevar a otro sitio sin dejar a nadie suelto.',
		porque: 'En este árbol no hay ningún orden entre los valores, así que cualquiera puede ocupar el sitio de {valor}. En un árbol de búsqueda habría que elegir con más cuidado.'
	},
	'enlazado.quitar.suelta': {
		t: 'El enlace {lado} de {padre} pasa a ser nulo, y se libera el nodo de {valor}.',
		porque: 'El nodo no sabe quién es su padre, porque los enlaces solo bajan. Para cambiar ese enlace antes hay que encontrarlo desde la raíz.'
	},
	'enlazado.quitar.sube': { t: 'El valor {ultimo} pasa al nodo donde estaba {valor}. Los enlaces de ese nodo no se tocan, así que nadie pierde a su padre.' },
	'enlazado.quitar.vacio': { t: 'El nodo de abajo se ha quedado sin valor y sobra. El enlace {lado} de {padre} pasa a ser nulo, y ese nodo se libera.' },
	'arreglo.quitar.vacia': { t: '{valor} desaparece y la posición {posicion} queda vacía. El arreglo no encoge: su sitio sigue ahí.' },
	'arreglo.quitar.sube': { t: '{ultimo} pasa de la posición {antes} a la {posicion}, donde estaba {valor}. La {antes} queda vacía.' },

	// ---- Qué forma tiene ------------------------------------------------------------
	'forma.lleno.si': {
		t: 'Lleno quiere decir que cada nodo tiene dos hijos o ninguno. Aquí lo cumplen todos: es lleno.', caso: 'Lleno', pregunta: LLENO,
		porque: 'En un árbol lleno siempre hay una hoja más que nodos con hijos. Aquí, hojas: {hojas}. Nodos con hijos: {internos}.'
	},
	'forma.lleno.no': { t: 'Lleno quiere decir que cada nodo tiene dos hijos o ninguno. El nodo {valor} tiene uno solo: no es lleno.', caso: 'Lleno', pregunta: LLENO },
	'enlazado.completo.si': {
		t: 'Contamos por niveles, de izquierda a derecha. Hasta el último, {ultimo}, no hay ningún hueco: es completo.', caso: 'Completo', pregunta: COMPLETO,
		porque: 'En un árbol completo solo pueden faltar nodos al final del último nivel. Ser completo no obliga a ser lleno, ni al revés.'
	},
	'enlazado.completo.no': {
		t: 'Contamos por niveles, de izquierda a derecha. El nodo {padre} no tiene hijo {lado} y más adelante todavía está {valor}: no es completo.', caso: 'Completo', pregunta: COMPLETO,
		porque: 'En un árbol completo, después del primer hueco ya no puede haber ningún nodo.'
	},
	'arreglo.completo.si': {
		t: 'Las casillas siguen el orden de los niveles. Hasta la última ocupada, la {posicion}, no hay ninguna vacía: es completo.', caso: 'Completo', pregunta: COMPLETO,
		porque: 'Un árbol completo ocupa las primeras casillas, todas seguidas. Solo puede sobrar sitio al final, y por eso los montículos se guardan así.'
	},
	'arreglo.completo.no': {
		t: 'Las casillas siguen el orden de los niveles. La {hueco} está vacía y después, en la {posicion}, todavía está {valor}: no es completo.', caso: 'Completo', pregunta: COMPLETO,
		porque: 'En un árbol completo, después del primer hueco ya no puede haber ningún nodo. En el arreglo ese hueco es una casilla desperdiciada.'
	},
	'forma.perfecto.si': {
		t: 'Perfecto quiere decir que ningún nivel tiene huecos. En cada uno cabe el doble que en el anterior, y están todos: {suma} = {total}. Es perfecto.', caso: 'Perfecto', pregunta: PERFECTO,
		porque: 'Un árbol perfecto es también lleno y completo. Es el que mete más nodos en menos niveles.'
	},
	'forma.perfecto.raiz.si': { t: 'Perfecto quiere decir que ningún nivel tiene huecos. En el nivel 1 solo cabe un nodo, y ahí está {valor}: es perfecto.', caso: 'Perfecto', pregunta: PERFECTO },
	'forma.perfecto.no': { t: 'Perfecto quiere decir que ningún nivel tiene huecos. En el nivel {nivel} caben {caben} nodos y hay {hay}: no es perfecto.', caso: 'Perfecto', pregunta: PERFECTO },
	'forma.degenerado.si': {
		t: 'Degenerado quiere decir que ningún nodo tiene dos hijos. Aquí es así, y en cada nivel hay un solo nodo: es degenerado.', caso: 'Degenerado', pregunta: DEGENERADO,
		porque: 'Es una lista disfrazada de árbol. Da igual que tuerza a un lado o a otro: para llegar al fondo hay que pasar por todos.'
	},
	'forma.degenerado.no': { t: 'Degenerado quiere decir que ningún nodo tiene dos hijos. El nodo {valor} tiene dos: no es degenerado.', caso: 'Degenerado', pregunta: DEGENERADO },
	'forma.fin': {
		t: 'Resultado: este árbol es {formas}.',
		porque: 'Cuidado con los nombres, porque no todos los libros usan los mismos. En algunos, «completo» o «lleno» es lo que aquí se llama perfecto.'
	},
	'forma.ninguna': { t: 'No es ninguna de las cuatro cosas. Es lo más normal: esas formas son casos especiales.' },

	// ---- Altura -------------------------------------------------------------------
	'altura.hojas': {
		t: 'La altura son los niveles que hay desde un nodo hasta abajo. Una hoja mide 1, porque por debajo solo tiene huecos.',
		porque: 'Se empieza por abajo porque la altura de cada nodo depende de la de sus dos ramas. Un hueco mide 0.'
	},
	'altura.una': { t: '{valor} solo tiene rama {lado}, que mide {mayor}. {valor} añade un nivel: mide {altura}.' },
	'altura.dos': {
		t: 'Las ramas de {valor} miden {izq} y {der}. Cuenta solo la más alta, y {valor} añade un nivel: mide {altura}.',
		pregunta: { t: 'Las ramas de {valor} miden {izq} y {der}. ¿Cuánto mide {valor}?' }
	},
	'altura.fin': {
		t: 'El árbol mide {altura}, los niveles de su camino más largo. Mejor repartido, con esos {total} nodos bastarían {minima}.',
		porque: 'Algunos libros cuentan los enlaces del camino en vez de los nodos, y les sale uno menos: una hoja mide 0 y un árbol vacío, −1.'
	},
	'altura.justa': {
		t: 'El árbol mide {altura}. Más bajo no puede ser: con un nivel menos no habría sitio suficiente.',
		porque: 'Cada nivel dobla el sitio del anterior. Con esta altura, el máximo de nodos es {caben}.'
	},
	'altura.lista': {
		t: 'El árbol mide {altura}: tantos niveles como nodos. Más alto no puede ser.',
		porque: 'Bien repartidos bastarían {minima}. Bajar de la raíz a un nodo cuesta lo que mida el camino, así que en los árboles la forma importa.'
	},
	'arreglo.altura.ultima': { t: 'Buscamos desde el final la última casilla ocupada: es la {posicion}, con {valor}. Nadie está más abajo que {valor}.' },
	'arreglo.altura.fin': {
		t: 'El nivel {altura} ocupa las posiciones de la {desde} a la {hasta}, y ahí está la {posicion}: el árbol mide {altura}.',
		porque: 'Cada nivel ocupa siempre las mismas casillas: la 0 para el primero, la 1 y la 2 para el segundo, de la 3 a la 6 para el tercero.'
	},
	'arreglo.altura.sola': { t: 'La posición {posicion} es la del nivel 1. No hay nadie más: el árbol mide 1.' },

	// ---- Padre e hijos -------------------------------------------------------------
	'enlazado.hijos.dos': { t: 'Basta con mirar los enlaces de {valor}: el izquierdo lleva a {izq} y el derecho, a {der}.' },
	'enlazado.hijos.uno': { t: 'Basta con mirar los enlaces de {valor}: el {lado} lleva a {hijo} y el {otro} es nulo.' },
	'enlazado.hijos.ninguno': { t: 'Los dos enlaces de {valor} son nulos: no tiene hijos.' },
	'enlazado.padre': {
		t: 'Al padre no lleva ningún enlace. Hay que buscarlo desde la raíz: es {padre}. Nodos mirados: {mirados}.',
		porque: 'Los enlaces solo bajan. Muchos programas añaden a cada nodo un tercer enlace, hacia su padre, para no tener que buscarlo.'
	},
	'enlazado.padre.raiz': { t: '{valor} es la raíz: no tiene padre.' },

	'arreglo.hijos': {
		t: '{valor} está en la posición {i}. Sus hijos van en el doble más 1 y en el doble más 2: la {a} y la {b}.',
		pregunta: { t: 'Los hijos van en el doble de la posición de su padre más 1 y más 2. {valor} está en la {i}. ¿Dónde irían los suyos?' }
	},
	'arreglo.hijos.dos': { t: 'En la {a} está {izq}, el izquierdo, y en la {b} está {der}, el derecho. No ha hecho falta ningún enlace.' },
	'arreglo.hijos.uno': { t: 'La {vacia} está vacía. {valor} solo tiene un hijo, {hijo}.' },
	'arreglo.hijos.ninguno': { t: 'Las dos casillas están vacías: {valor} no tiene hijos.' },
	'arreglo.hijos.fuera': { t: 'El arreglo acaba en la {ultima}, así que esas casillas no existen: {valor} no tiene hijos.' },
	'arreglo.padre': {
		t: 'Para subir al padre se hace al revés: {i} − 1 = {menos}, y la mitad, sin decimales, es {p}. Ahí está {padre}.',
		porque: 'La misma cuenta sirve para los dos hijos, porque al quitar los decimales los dos caen en el mismo número.'
	},
	'arreglo.padre.raiz': { t: '{valor} está en la posición 0: es la raíz y no tiene padre.' }
};
