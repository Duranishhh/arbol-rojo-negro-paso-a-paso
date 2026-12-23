const CUANTAS = { t: 'La tabla de {antes} cubetas se ha quedado pequeña. ¿Cuántas tendrá la nueva?', opciones: ['Una más', 'El doble'] };
const ADONDE = { t: 'Con {antes} cubetas, {clave} estaba en la {i}. Con {m}, ¿a cuál va?' };
const DOS_SITIOS = 'Al duplicar solo hay dos destinos posibles: el mismo número de cubeta o ese número más {antes}. Por eso las claves que compartían cubeta suelen separarse.';

export default {
	// ---- Encontrar la cubeta ----
	'calculo': {
		t: 'El resto de dividir {clave} entre {m} es {i}: a {clave} le toca la cubeta {i}.',
		porque: 'Se divide entre el número de cubetas que hay ahora. Si ese número cambia, la misma clave puede dar otro resto.'
	},
	'calculo.vieja': {
		t: 'Hay dos tablas, así que se mira primero en la vieja. {clave} entre {m} da resto {i}: cubeta {i}.',
		porque: 'Mientras dura la mudanza, una clave puede estar en cualquiera de las dos tablas, pero nunca en ambas.'
	},
	'mirar.vieja': {
		t: 'En la cubeta {i} de la vieja no está {clave}. Falta mirar en la nueva.',
		pregunta: { t: '{clave} no está en la cubeta {i} de la tabla vieja. ¿Ya se puede decir que no está guardada?', opciones: ['Sí: esa era su cubeta', 'No: falta la tabla nueva'] }
	},
	'calculo.nueva': { t: 'La nueva tiene {m} cubetas, así que hay que repetir la cuenta: {clave} entre {m} da resto {i}.' },

	// ---- Insertar ----
	'insertar.repetida': { t: '{clave} ya estaba guardada: no se añade otra vez.', caso: 'Clave repetida' },
	'insertar.vacia': { t: 'La cubeta {i} está vacía: {clave} entra ahí.' },
	'insertar.entra': {
		t: 'La cubeta {i} ya tenía claves y ninguna es {clave}. Entra al final de la cadena.', caso: 'Colisión',
		porque: 'Dos claves con el mismo resto comparten cubeta. No es un error, pero cuantas más compartan, más hay que comparar al buscar.'
	},
	'insertar.nueva': {
		t: '{clave} no está en ninguna de las dos. Entra en la nueva, en la cubeta {i}.', caso: 'Alta a mitad de mudanza',
		porque: 'Si entrara en la vieja habría que mudarla después. Como allí no entran claves nuevas, la vieja solo puede vaciarse.',
		pregunta: { t: '{clave} no está en ninguna de las dos tablas. ¿En cuál se guarda?', opciones: ['En la vieja, que aún se usa', 'En la nueva'] }
	},
	'fuera.tabla': { t: '{clave} se queda fuera: obligaría a pasar de {maximo} cubetas y el dibujo no da para más. En un programa real, la tabla volvería a crecer.' },
	'fuera.cubeta': { t: '{clave} se queda fuera: su cubeta tendría más de {maximo} claves y el dibujo no da para más. En un programa real no habría límite.' },

	// ---- El factor de carga ----
	'carga.bien': {
		t: 'Factor de carga: {n} {n|clave|claves} entre {m} cubetas, {carga}. No llega a {umbral}, así que la tabla se queda como está.',
		porque: 'El factor de carga dice cuántas claves tocan por cubeta, de media. Mientras sea bajo, las cadenas son cortas y buscar es rápido.'
	},
	'carga.justa': {
		t: '{n} entre {m} da {carga}: justo el umbral. Solo hay mudanza cuando se pasa, así que aún no toca.', caso: 'Justo en el umbral',
		pregunta: { t: '{n} claves entre {m} cubetas da {carga}, justo el umbral. ¿Toca ya mudarse a una tabla mayor?', opciones: ['Sí: se ha llegado al umbral', 'No: hay que pasarlo'] }
	},
	'carga.pasa': {
		t: 'Factor de carga: {n} claves entre {m} cubetas, {carga}. Se pasa del umbral, {umbral}, así que toca mudarse a una tabla mayor.', caso: 'Crecer',
		porque: 'El umbral es un acuerdo entre espacio y rapidez. Bajo, sobran cubetas; alto, se alargan las cadenas. No hay un número universal: Java usa 0,75 en sus diccionarios.'
	},
	'carga.mudando': {
		t: '{n} entre {m} da {carga}, más que el umbral, {umbral}. Pero hay una mudanza a medias: primero se acaba esa.', caso: 'Esperar',
		porque: 'Con tres tablas a la vez habría que mirar en las tres. Por un rato se tolera ir algo más lleno y, al acabar, se vuelve a comprobar.'
	},
	'carga.aguanta': {
		t: 'Factor de carga: {carga}. Para encoger tendría que bajar de {minimo}, así que la tabla sigue con {m} cubetas.',
		porque: 'El umbral para encoger es mucho más bajo que el de crecer. Si fueran casi iguales, meter y sacar una misma clave obligaría a mudarse cada vez.'
	},
	'carga.baja': {
		t: 'Factor de carga: {carga}, por debajo de {minimo}. Sobra mucho sitio: toca mudarse a otra más pequeña.', caso: 'Encoger',
		porque: 'Encoger es opcional: sirve para devolver memoria. Hay tablas, como la del diccionario de Java, que nunca lo hacen.'
	},
	'carga.minima': { t: 'La tabla se ha quedado vacía, pero ya tiene el tamaño mínimo, {m} cubetas: no encoge más.' },

	// ---- La tabla nueva ----
	'nueva.grande': {
		t: 'Se crea una tabla con el doble de cubetas: {m}. Está vacía, y hay que llevar a ella todas las claves.',
		porque: 'Se duplica para que la siguiente mudanza tarde en llegar. Si se añadieran cubetas de una en una, habría que mudarlo todo casi en cada alta.',
		pregunta: CUANTAS
	},
	'nueva.poco': {
		t: 'Se crea una tabla con el doble de cubetas: {m}. No se muda nada todavía: cada operación que venga vaciará una cubeta de la vieja.',
		porque: 'Mudarlo todo ahora haría esperar a quien solo ha pedido insertar una clave. Repartido, a cada operación le toca un poco.',
		pregunta: CUANTAS
	},
	'nueva.pequena': { t: 'Se crea una tabla con la mitad de cubetas: {m}. La vieja se descartará cuando no le quede ninguna clave.' },

	// ---- Recolocar ----
	'mover.sigue': {
		t: 'Se repite la cuenta: {clave} entre {m} da resto {j}. Pasa a la nueva con el mismo número de cubeta.', caso: 'Mismo número',
		porque: DOS_SITIOS, pregunta: ADONDE
	},
	'mover.cambia': {
		t: 'Se repite la cuenta: {clave} entre {m} da resto {j}. Antes estaba en la {i}, y ahora va {antes} más allá.', caso: 'Cambia de número',
		porque: `Si se copiara a la cubeta {i}, luego no se encontraría: la búsqueda iría directa a la {j}. ${DOS_SITIOS}`, pregunta: ADONDE
	},
	'mover.junta': {
		t: 'Se repite la cuenta: {clave} entre {m} da resto {j}. En la tabla pequeña le toca la cubeta {j}.', caso: 'Recolocar',
		porque: 'Al quedarse en la mitad ocurre lo contrario que al duplicar: dos cubetas de la vieja se juntan en una.'
	},
	'mudanza.fin': { t: 'En la vieja no queda ninguna clave, así que se descarta. Con {m} cubetas, el factor de carga es {carga}.', caso: 'Fin de la mudanza' },

	// ---- Poco a poco ----
	'turno': {
		t: 'Hay una mudanza a medias. Antes de seguir toca vaciar la cubeta {i} de la vieja: {k} {k|clave|claves}.', caso: 'Una cubeta por operación',
		porque: 'Este es el precio que paga cada operación mientras dura la mudanza. Las cubetas que ya están vacías se saltan.'
	},
	'turno.fin': { t: 'Cubeta {i} vaciada. Por ahora basta: la próxima operación vaciará la {siguiente}. Vamos con lo que se había pedido.' },

	// ---- Buscar ----
	'buscar.si': { t: 'Aquí está {clave}, en la cubeta {i}. Comparaciones: {veces}.', caso: 'Encontrada' },
	'buscar.siVieja': { t: '{clave} sigue en la cubeta {i} de la vieja. Ya no hace falta mirar en la nueva: nunca está en las dos.', caso: 'Encontrada en la vieja' },
	'buscar.no': { t: 'En la cubeta {i} no está {clave}, y no podría estar en otra: no está guardada.', caso: 'No está' },
	'buscar.noDoble': { t: 'En la cubeta {i} de la nueva tampoco está. Miradas las dos tablas, {clave} no está guardada.', caso: 'No está' },

	// ---- Eliminar ----
	'eliminar.marca': { t: 'Aquí está {clave}, en la cubeta {i}. Se saca de su cadena.' },
	'eliminar.fin': { t: '{clave} ya no está. Claves guardadas: {n}.' },
	'vaciar': { t: 'Se empieza de cero, con una tabla de {m} cubetas vacías.' },

	// ---- Insertar varias ----
	'cargar.entra': { t: '{clave} entra y no hay que mudar ninguna clave.' },
	'cargar.crece': { t: 'Con {clave} se pasa del umbral: la tabla crece a {m} cubetas. Claves mudadas de golpe: {k}.', caso: 'Pico' },
	'cargar.empieza': { t: '{clave} entra y se pasa del umbral: se abre una tabla de {m} cubetas. Claves mudadas en esta operación: {k}.', caso: 'Empieza una mudanza' },
	'cargar.mudando': { t: 'Antes de que entre {clave} se vacía una cubeta de la vieja. Claves mudadas: {k}.' },
	'cargar.repetida': { t: '{clave} ya estaba guardada: no se añade otra vez.' },
	'cargar.fuera': { t: '{clave} se queda fuera: en este dibujo no cabe.' },
	'cargar.fin': {
		t: 'Listo. Lo máximo que se ha mudado en una sola operación: {pico}. De media, por operación: {media}.',
		porque: 'Al duplicar, las mudanzas son cada vez mayores, pero también más raras. Por eso, por muchas claves que entren, la media se mantiene pequeña.'
	}
};
