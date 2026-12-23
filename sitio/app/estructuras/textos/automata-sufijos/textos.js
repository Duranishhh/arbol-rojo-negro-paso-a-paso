const SALTO = {
	t: 'Saltamos por el enlace {deDesde} {aEstado}. ¿Qué toca con la {letra}?',
	opciones: ['Ponerle una flecha a {nuevo} y seguir', 'Parar: ya tiene una salida con esa letra']
};
const DECISION = {
	t: 'Con la {letra}, {estado} lleva a {destino}. ¿Sirve ese estado para {esperado}?',
	opciones: ['Sí: guarda {esperado} y ningún trozo más largo', 'No: guarda también trozos más largos, hay que separarlos']
};

export default {
	'vacio': { t: 'El texto está vacío y solo existe el inicio. Añade alguna letra.' },
	'vaciar': { t: 'Se borra el texto entero. Solo queda el inicio, donde todavía no se ha leído nada.' },
	'lleno': { t: 'En el dibujo caben {maximo} letras y ya no entra ninguna más. Vacía el texto para empezar otro.' },

	// ---- Añadir una letra ----
	'agregar.nuevo': {
		t: 'Añadimos la {letra} y el texto pasa a ser {nuevo}. Creamos un estado para él, todavía sin flechas.',
		porque: 'Un estado reúne los trozos que terminan justo en los mismos sitios del texto, y se llama como el más largo. El texto entero termina en un sitio nuevo, así que necesita el suyo.'
	},
	'agregar.primera': { t: 'Hasta ahora no había texto: del inicio sale una flecha con la {letra} a {nuevo}.' },
	'agregar.masLargo': {
		t: 'Los finales del texto de antes están en los estados de contorno doble, y todos se alargan con la {letra}. Empezamos por {estado}: flecha a {nuevo}.',
		porque: 'Quien lea cualquiera de esos finales y después la {letra} habrá leído un final del texto nuevo. Por eso todos necesitan una salida con esa letra.'
	},
	'agregar.salta': {
		t: 'El enlace de sufijo {deDesde}, la línea discontinua, lleva {aEstado}. No tiene salida con la {letra}: otra flecha a {nuevo}.',
		porque: 'El enlace de sufijo va de un estado al que guarda sus finales más cortos. Saltando de uno a otro se pasa por todos los de contorno doble.',
		pregunta: SALTO
	},
	'agregar.para': {
		t: 'El enlace de sufijo {deDesde}, la línea discontinua, lleva {aEstado}. Ya tiene una salida con la {letra}: no ponemos más flechas.',
		porque: 'El enlace de sufijo lleva al estado que guarda los finales más cortos. Si la {letra} ya había salido detrás de este final, también había salido detrás de los finales más cortos. Todos los que quedan tienen ya su flecha.',
		pregunta: SALTO
	},
	'enlace.nueva': {
		t: 'Ningún final tenía ya una salida con la {letra}: es nueva en el texto. El enlace de sufijo de {nuevo} va al inicio.',
		caso: 'Letra nueva',
		porque: 'El enlace de sufijo lleva al final más largo que está en otro estado. Aquí todos los finales acaban en una letra que no había salido, así que van juntos. Fuera solo queda el texto vacío.'
	},
	'enlace.sirve': {
		t: 'Esa salida debe llevar a {esperado} y lleva justo ahí. No hay nada que tocar: el enlace de {nuevo} también va a {destino}.',
		caso: 'El estado sirve',
		porque: 'Todos los trozos de ese estado son finales del texto nuevo. Siguen terminando en los mismos sitios unos que otros.',
		pregunta: DECISION
	},

	// ---- Separar un estado ----
	'separar.motivo': {
		t: 'Esa salida debe llevar a {esperado}, pero lleva a {destino}, que hasta ahora guardaba a los dos. Hay que separarlos.',
		caso: 'Hay que separar',
		porque: 'Compartían estado porque terminaban siempre en los mismos sitios. Ahora {esperado} termina también al final del texto, y {destino} no.',
		pregunta: DECISION
	},
	'separar.copia': {
		t: 'Damos a {propio} un estado propio, en color. Copia las flechas y el enlace de sufijo {deViejo}.',
		caso: 'Hay que separar',
		porque: 'Lo que venía detrás de uno venía detrás del otro, así que las salidas son las mismas. Solo cambia por dónde se llega a cada uno.'
	},
	'separar.flecha': { t: 'La flecha con la {letra} que sale {deEstado} deja {viejo} y pasa a {propio}.', caso: 'Hay que separar' },
	'separar.otraFlecha': {
		t: 'Seguimos saltando: la flecha con la {letra} {deEstado} también iba a {viejo}. Pasa a {propio}.',
		caso: 'Hay que separar',
		porque: 'Por ahí se leen trozos aún más cortos, que también se han ido al estado nuevo.'
	},
	'separar.enlaceViejo': {
		t: 'El enlace de sufijo de {viejo} pasa a {propio}, que ahora es el más largo de sus finales guardados en otro estado.',
		caso: 'Hay que separar'
	},
	'separar.enlaceNuevo': { t: 'Y el de {nuevo}, que aún no tenía, va al mismo sitio: también termina en {propio}.', caso: 'Hay que separar' },
	'agregar.fin': {
		t: 'El contorno doble pasa a los estados con finales del texto nuevo: {finales}.',
		porque: 'Se encuentran saltando de enlace en enlace desde {nuevo}. El inicio cuenta porque es el final de cero letras.'
	},

	// ---- Varias letras de un tirón ----
	'seguidas.inicio': { t: 'Añadimos {letras} de un tirón, con un paso por letra. Para ver cada cambio, añádelas de una en una.' },
	'seguidas.nueva': { t: 'La {letra} no había salido. Nace {nuevo}, le llega una flecha desde cada estado que tenía contorno doble y su enlace va al inicio.', caso: 'Letra nueva' },
	'seguidas.sirve': { t: 'Con la {letra} nace {nuevo}. Su enlace de sufijo va a {destino}, un estado que ya existía.', caso: 'El estado sirve' },
	'seguidas.separa': { t: 'Con la {letra} nace {nuevo}. Además, {destino} se separa de {viejo}, porque ahora termina en más sitios.', caso: 'Hay que separar' },

	// ---- Buscar ----
	'buscar.inicio': { t: '¿Está {trozo} en el texto? Salimos del inicio y seguimos una flecha por cada letra.' },
	'buscar.sigue': { t: 'La flecha con la {letra} que sale {deEstado} lleva a {destino}. Ya hemos leído {leido}.' },
	'buscar.faltaPrimera': { t: 'Del inicio no sale ninguna flecha con la {letra}: esa letra no está en el texto, y {trozo} tampoco.', caso: 'No está' },
	'buscar.falta': {
		t: '{DeEstado} no sale ninguna flecha con la {letra}. Detrás de {leido} nunca viene esa letra: {trozo} no está.',
		caso: 'No está',
		porque: 'Las flechas de un estado recogen todas las letras que vienen alguna vez detrás de sus trozos. Si falta una, no hay otro camino que probar.'
	},
	'buscar.si': {
		t: 'No quedan letras: {trozo} está en el texto.',
		caso: 'Está',
		porque: 'Todo camino que sale del inicio lee un trozo del texto. Ha bastado una flecha por letra, sin volver a mirar el texto.'
	},
	'buscar.siDentro': {
		t: 'No quedan letras: {trozo} está en el texto. Comparte estado con {estado} porque terminan siempre en los mismos sitios.',
		caso: 'Está',
		pregunta: { t: 'No quedan letras y hemos acabado en {estado}. ¿Está {trozo} en el texto?', opciones: ['Sí: había una flecha para cada letra', 'No: ese estado tiene otro nombre'] }
	},
	'buscar.final': {
		t: 'No quedan letras: {trozo} está en el texto. Y {estado} tiene contorno doble, así que el texto termina en {trozo}.',
		caso: 'Está, y es un final'
	},

	// ---- Contar apariciones ----
	'apariciones.inicio': { t: '¿Cuántas veces aparece {trozo}? Primero seguimos sus letras desde el inicio.' },
	'apariciones.llega': {
		t: 'Hemos llegado a {estado}. Ahora buscamos en cuántos sitios del texto terminan los trozos que guarda.',
		porque: 'Todos los trozos de un estado terminan en los mismos sitios. Contarlos es contar las veces que aparece {trozo}.'
	},
	'apariciones.propia': { t: '{estado} nació al añadir la letra número {fin}. Ahí termina una aparición: la marcamos en el texto.' },
	'apariciones.separado': {
		t: '{estado} no nació al añadir una letra: se separó de otro estado. No marca ningún sitio propio: miramos los estados que enlazan con él.',
		porque: 'Un enlace de sufijo dice que un texto termina en otro. Donde termine el que enlaza, termina también {estado}.'
	},
	'apariciones.otra': { t: 'El enlace de {estado} lleva a {hasta}: donde termina el primero, termina también el segundo. Marcamos la aparición que acaba en la letra número {fin}.' },
	'apariciones.pasa': { t: '{estado} también enlaza con {hasta}, pero se separó de otro y no marca ningún sitio. Miramos quién enlaza con él.' },
	'apariciones.fin': { t: 'No quedan más estados que mirar. Veces que aparece {trozo}: {cuantas}.' },

	// ---- Contar trozos ----
	'trozos.ejemplo': {
		t: 'Un estado puede guardar varios trozos. En {estado}: {trozos}. Los finales más cortos ya los guarda el estado al que enlaza.',
		porque: 'El enlace va {aEnlace}. De ahí para abajo, los trozos se cuentan en otro estado, y así ninguno se cuenta dos veces.'
	},
	'trozos.unoCadaUno': {
		t: 'En este texto cada estado guarda un solo trozo. En {estado}, solo {trozos}: los finales más cortos ya los guarda el estado al que enlaza.',
		porque: 'El enlace va {aEnlace}, que tiene justo una letra menos. No queda sitio para ningún otro trozo entre los dos.'
	},
	'trozos.todos': { t: 'Apuntamos cuántos guarda cada uno: las letras de su nombre menos las del estado al que enlaza.' },
	'trozos.fin': {
		t: 'La suma da los trozos distintos del texto: {total}. Hay {posibles} {posibles|manera|maneras} de cortar uno, y {repetidos} {repetidos|repite|repiten} un trozo ya contado.',
		porque: 'Con pocos estados se guardan muchísimos trozos. Sin contar el inicio, los estados nunca llegan al doble de las letras; los trozos pueden crecer con el cuadrado.'
	}
};
