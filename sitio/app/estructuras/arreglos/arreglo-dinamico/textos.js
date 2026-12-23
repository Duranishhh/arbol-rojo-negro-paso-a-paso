const TOCA_ENCOGER = 'Sale {valor}, el tamaño baja a {tamano} y el bloque es de {capacidad} casillas.';
const CUARTO = { t: `${TOCA_ENCOGER} Se encoge al bajar de un cuarto. ¿Toca ahora?`, opciones: ['Sí: a un bloque de la mitad', 'No: el bloque se queda como está'] };
const MITAD = { t: `${TOCA_ENCOGER} Se encoge al quedar medio lleno. ¿Toca ahora?`, opciones: ['Sí: a un bloque de la mitad', 'No: el bloque se queda como está'] };
const CUENTA = 'Escrituras de esta operación: {escrituras}. Repartiendo todas las hechas entre las {operaciones} operaciones, salen a {media} cada una.';

export default {
	'vacio': { t: 'El arreglo está vacío: no hay nada que quitar.' },
	'vaciar': { t: 'Empezamos de cero, con las cuentas borradas y un bloque nuevo de capacidad {capacidad}.' },
	'tope': { t: '{valor} no cabe en este dibujo, que llega hasta {maximo} casillas. En un programa de verdad, el arreglo se mudaría otra vez.' },

	// ---- Añadir ------------------------------------------------------------------------
	'anadir.primero': {
		t: 'El arreglo está vacío, así que {valor} va en la posición {posicion}, la primera. Basta con una escritura.', caso: 'Hay sitio',
		porque: 'Vacío no quiere decir sin casillas: el bloque está reservado desde el principio, con capacidad {capacidad}, aunque todavía no guarde nada.'
	},
	'anadir.cabe': {
		t: '{valor} va detrás del último, en la posición {posicion}. Estaba libre, así que basta con una escritura.', caso: 'Hay sitio',
		porque: 'El tamaño dice cuántas casillas se usan y la capacidad, cuántas hay. Mientras el tamaño sea menor, añadir es así de barato.'
	},
	'anadir.lleno': {
		t: '{valor} no cabe: no queda ninguna casilla libre. El bloque no se puede alargar, porque la memoria de detrás puede ser de otro. Toca mudarse a uno mayor.', caso: 'Está lleno',
		pregunta: { t: 'Llega {valor} y no queda ninguna casilla libre. ¿Qué se puede hacer?', opciones: ['Alargar el bloque una casilla', 'Pedir otro bloque mayor y mudarse', 'Poner {valor} en otro sitio, él solo'] }
	},
	'anadir.guarda': { t: 'Ahora sí hay sitio: {valor} se guarda en la posición {posicion}.' },
	'rellenar': { t: 'Llenamos las casillas libres con {nuevos}. No ha hecho falta copiar nada: una escritura por cada uno.' },
	'rellenar.lleno': { t: 'No queda ninguna casilla libre que llenar.' },

	// ---- La mudanza ------------------------------------------------------------------------
	'reserva.doble': {
		t: 'Pedimos otro bloque, el doble de grande: {capacidad} casillas seguidas. Está en otra parte de la memoria, a partir de la dirección {direccion}.',
		porque: 'Cuanto mayor es el arreglo, más sitio de sobra se pide y más tarda en volver a llenarse. Las mudanzas son cada vez más caras, pero también más raras.'
	},
	'reserva.cuatro': {
		t: 'Pedimos otro bloque con cuatro casillas más: {capacidad} seguidas. Está en otra parte de la memoria, a partir de la dirección {direccion}.',
		porque: 'Parece lo más prudente, porque apenas sobra sitio. El problema es que en cuanto lleguen cuatro más habrá que mudarse otra vez, con todo a cuestas.'
	},
	'reserva.mitad': {
		t: 'Pedimos otro bloque, la mitad de grande: {capacidad} casillas seguidas a partir de la dirección {direccion}.',
		porque: 'No siempre se pueden devolver solo las casillas que sobran. Lo seguro es mudarse, igual que al crecer.'
	},
	'copia.primera': {
		t: '{dato} se copia en el bloque nuevo, en la misma posición que tenía. El original sigue en el viejo, pero ya no hace falta.',
		porque: 'No se puede dejar una parte en cada bloque. Para ir directo a cualquier posición, todos los valores tienen que estar seguidos.',
		pregunta: { t: 'Ya hay bloque nuevo, vacío. ¿Qué pasa con los valores de antes?', opciones: ['Hay que copiarlos uno a uno', 'Se quedan donde están, y en el nuevo van los siguientes', 'El bloque nuevo ya nace con ellos dentro'] }
	},
	'copia.otra': { t: '{dato} se copia igual, detrás del primero.' },
	'copia.resto': {
		t: 'Los otros {cuantos} se copian igual, uno a uno, cada cual en su posición. Aquí se ven juntos, pero cada copia cuesta lo suyo.'
	},
	'mudanza.apunta': { t: 'El arreglo pasa a usar el bloque nuevo: desde ahora empieza en la dirección {direccion}.' },
	'mudanza.libera': {
		t: 'El bloque viejo se devuelve y otro podrá usarlo. Las direcciones de los valores han cambiado: las de antes ya no sirven.',
		porque: 'Es un fallo muy corriente en los lenguajes donde se manejan direcciones, como C: guardar la dirección de un valor, añadir otro y no caer en que el arreglo se había mudado.'
	},

	// ---- Las cuentas -------------------------------------------------------------------------
	'cuenta.doble': {
		t: CUENTA,
		porque: 'Tras mudarse, medio bloque queda libre: antes de la próxima mudanza caben casi tantos añadidos baratos como copias se acaban de hacer. Por eso la media nunca pasa de 3, por muchos valores que haya. A eso se le llama coste constante amortizado.'
	},
	'cuenta.cuatro': {
		t: CUENTA,
		porque: 'Hay una mudanza cada cuatro añadidos, y en cada una se copian cuatro más que en la anterior. De mudanza en mudanza, la media no para de subir. Para guardar 1000 valores harían falta 124 500 copias; duplicando, 1020.'
	},
	'cuenta.cuarto': {
		t: CUENTA,
		porque: 'Después de mudarse, el bloque no queda ni lleno ni casi vacío. Para que toque otra mudanza hay que añadir o quitar unos cuantos, y esas operaciones baratas compensan la cara.'
	},
	'cuenta.mitad': {
		t: 'Escrituras de esta operación: {escrituras}. La media ya va por {media}, y seguirá subiendo si añadimos y quitamos justo aquí.',
		porque: 'Al encoger con el bloque medio lleno, el nuevo sale lleno del todo: basta añadir uno para tener que crecer. Y al crecer queda casi a la mitad: basta quitar uno para tener que encoger.'
	},

	// ---- Quitar -------------------------------------------------------------------------------
	'quitar.queda': {
		t: 'Sale {valor}, el último. El tamaño baja a {tamano}, pero el bloque sigue siendo de {capacidad}: el sitio que sobra no se devuelve.',
		porque: 'Muchos lenguajes lo hacen así. Quitar es siempre barato, a cambio de que un arreglo que fue enorme siga ocupando lo mismo aunque se vacíe.'
	},
	'quitar.minima': { t: 'Sale {valor} y el tamaño baja a {tamano}. El bloque ya es el más pequeño que usamos, de {capacidad} casillas, así que no se encoge.', caso: 'No se encoge' },
	'quitar.aguantaCuarto': {
		t: 'Sale {valor}. El tamaño baja a {tamano}, que no es menos de un cuarto de {capacidad}: el bloque se queda como está.', caso: 'No se encoge', pregunta: CUARTO,
		porque: 'Se espera a propósito. Si se encogiera nada más quedar medio lleno, bastaría añadir uno para tener que mudarse de nuevo.'
	},
	'quitar.sobraCuarto': { t: 'Sale {valor}. El tamaño baja a {tamano}, menos de un cuarto de {capacidad}: sobra demasiado sitio y toca mudarse a un bloque menor.', caso: 'Se encoge', pregunta: CUARTO },
	'quitar.aguantaMitad': { t: 'Sale {valor}. El tamaño baja a {tamano}, todavía más de la mitad de {capacidad}: el bloque se queda como está.', caso: 'No se encoge', pregunta: MITAD },
	'quitar.sobraMitad': { t: 'Sale {valor}. El tamaño baja a {tamano}, la mitad de {capacidad}. Con la regla que hemos elegido, toca mudarse a un bloque menor.', caso: 'Se encoge', pregunta: MITAD }
};
