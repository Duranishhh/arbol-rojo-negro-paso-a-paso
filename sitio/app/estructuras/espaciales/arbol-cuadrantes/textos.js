const CUADRANTE = {
	t: 'El centro de este cuadro está en {centro}. ¿En qué cuadrante cae {nuevo}, que está en {sitio}?',
	opciones: ['Noroeste: arriba a la izquierda', 'Noreste: arriba a la derecha', 'Suroeste: abajo a la izquierda', 'Sureste: abajo a la derecha']
};
const EN_LINEA = {
	t: '{nuevo}, en {sitio}, cae justo en {linea} de este cuadro. Por norma, lo que está en una línea cuenta como derecha o como arriba. ¿A qué cuadrante va?',
	opciones: CUADRANTE.opciones
};
const LLEGA = { t: '{nuevo} ha llegado a su cuadro. Puntos que admite cada uno: {capacidad}. ¿Qué pasa ahora?', opciones: ['Entra sin más', 'Hay que partir el cuadro'] };
const FUNDIR = { t: 'Miramos este cuadro y sus tres hermanos. En un cuadro {capacidad|cabe|caben} {capacidad} {capacidad|punto|puntos}. ¿Qué pasa con los cuatro?', opciones: ['Se funden en uno solo', 'Siguen separados'] };
const FUNDIR_COLOR = { t: 'Miramos este cuadro y sus tres hermanos. ¿Qué pasa con los cuatro?', opciones: FUNDIR.opciones };
const QUE_HACER = { t: 'Le toca al cuadro {cuadro}. ¿Qué hacemos con él?', opciones: ['Descartarlo entero', 'Quedárnoslo entero', 'Mirar lo que tiene dentro'] };
const CUANTAS = { t: '¿Cuántas de sus cuatro partes mezclan los dos colores?', opciones: ['Ninguna', 'Una', 'Dos', 'Tres', 'Las cuatro'] };

export default {
	// ==== Puntos ====
	'vacio': { t: 'Todavía no hay ningún punto en el plano. Inserta alguno para empezar.' },
	'vaciar': { t: 'El plano queda vacío: un solo cuadro, sin ninguna división.' },
	'lleno': { t: 'El dibujo admite {maximo} puntos. Elimina alguno para seguir.' },
	'noEsta': { t: 'El punto {punto} no está en el plano.' },

	// ---- Insertar
	'insertar.empieza': { t: 'Llega {nuevo}, en {sitio}. Hay que encontrar el cuadro que le toca, empezando por el más grande: el plano entero.' },
	'insertar.entero': { t: 'Llega {nuevo}, en {sitio}. El plano no tiene divisiones: es un solo cuadro, y ese es el que le toca.' },
	'bajar': { t: 'El centro de este cuadro está en {centro}. {nuevo}, en {sitio}, queda {donde}: va al cuadrante {cuadro}.', pregunta: CUADRANTE },
	'bajar.linea': {
		t: '{nuevo}, en {sitio}, cae justo en {linea}. Por norma, eso cuenta como derecha o como arriba: va al cuadrante {cuadro}.',
		caso: 'Sobre la línea', pregunta: EN_LINEA,
		porque: 'Cada punto tiene que estar en un solo cuadro. Sin una norma fija, uno podría guardarse a un lado de la línea y buscarse luego en el otro.'
	},
	'entra.vacio': { t: 'Ese cuadro estaba vacío: {nuevo} se queda ahí.', pregunta: LLEGA },
	'entra.caben': { t: 'En ese cuadro ya hay puntos: {otros}. Caben hasta {capacidad}, así que {nuevo} entra y no se parte nada.', pregunta: LLEGA },
	'noCabe': { t: 'Con {nuevo} sobra un punto en ese cuadro. Ya tenía a {otros}, y el límite es {capacidad}.', caso: 'No cabe', pregunta: LLEGA },
	'partir': {
		t: 'El cuadro se parte en cuatro iguales y cada punto va al suyo: {reparto}.', caso: 'Se parte',
		porque: 'Las líneas van siempre por la mitad, sin mirar dónde están los puntos. En eso se distingue del árbol k-d, que corta justo por ellos.'
	},
	'partir.juntos': {
		t: 'El cuadro se parte en cuatro, pero {lista} van a parar otra vez al mismo, el {cuadro}. Siguen sin caber.', caso: 'Otra vez juntos',
		porque: 'Las veces que hay que partir no dependen de cuántos puntos haya, sino de lo juntos que estén. Bastan dos muy próximos para llegar muy hondo.'
	},
	'tope': {
		t: 'Este cuadro mide {lado} de lado, que es el mínimo. Ya no se parte más y se queda con todos: {lista}.', caso: 'Tamaño mínimo',
		porque: 'Hace falta poner un tope. Si no, dos puntos casi pegados obligarían a partir una y otra vez, y dos en el mismo sitio, para siempre.'
	},
	'insertar.repetido': { t: 'En ese sitio ya está {punto}. No se añade otro encima.', caso: 'Repetido' },

	// ---- Eliminar
	'eliminar.elegido': { t: 'Vamos a quitar {punto}, que está en este cuadro.' },
	'eliminar.sale': { t: '{punto} ya no está. Falta ver si las divisiones de alrededor siguen haciendo falta.' },
	'eliminar.entero': { t: '{punto} ya no está. El plano no tiene ninguna división, así que no hay nada más que hacer.' },
	'fundir': {
		t: 'Puntos que quedan entre los cuatro hermanos: {lista}. Caben en un solo cuadro, así que la división se deshace.', caso: 'Se funden', pregunta: FUNDIR,
		porque: 'Es lo contrario de partir. Así el árbol queda igual que si el punto quitado no hubiera existido nunca.'
	},
	'fundir.otra': { t: 'Un nivel más arriba pasa lo mismo. Puntos entre los cuatro hermanos: {lista}. También se funden.', caso: 'En cascada', pregunta: FUNDIR },
	'fundir.no': { t: 'Puntos entre estos cuatro hermanos: {lista}. En un solo cuadro no caben, así que la división se queda.', caso: 'No se funden', pregunta: FUNDIR },

	// ---- Rectángulo
	'rango.empieza': { t: 'Queremos los puntos de este rectángulo: x de {x1} a {x2}, y de {y1} a {y2}. Se mira cuadro a cuadro, empezando por los más grandes y saltando los vacíos.' },
	'rango.fuera': { t: 'El cuadro {cuadro} queda fuera del rectángulo. Se descarta entero, sin mirar los puntos que tiene: {lista}.', caso: 'Fuera', pregunta: QUE_HACER },
	'rango.entero': {
		t: 'El cuadro {cuadro} cabe entero en el rectángulo. Valen todos sus puntos sin mirarlos uno a uno: {lista}.', caso: 'Dentro', pregunta: QUE_HACER,
		porque: 'Un cuadro así puede tener miles de puntos y se resuelve con una sola comprobación.'
	},
	'rango.medio': { t: 'El cuadro {cuadro} entra solo en parte. Está partido, así que se miran sus cuatro cuadrantes.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.hojaSi': { t: 'El cuadro {cuadro} entra solo en parte y no está partido: hay que mirar sus puntos. Dentro del rectángulo: {lista}.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.hojaNo': { t: 'El cuadro {cuadro} entra solo en parte y no está partido: hay que mirar sus puntos. De {suyos}, ninguno está en el rectángulo.', caso: 'A medias', pregunta: QUE_HACER },
	'rango.fin': { t: 'Puntos dentro del rectángulo: {lista}. Mirados uno a uno: {mirados} de {total}.' },
	'rango.nadie': { t: 'Dentro del rectángulo no hay ningún punto. Mirados uno a uno: {mirados} de {total}.' },

	// ==== Imagen ====
	'vaciar.imagen': { t: 'Todo queda en blanco. Para guardarlo basta con un solo cuadro.' },

	// ---- Comprimir
	'comprimir.empieza': { t: 'Este dibujo tiene 64 píxeles, unos con tinta y otros en blanco. Se empieza con un solo cuadro que lo abarca entero.' },
	'comprimir.raiz': {
		t: 'Mezcla los dos colores, así que se parte en cuatro. Partes de un solo color: {lisos}. Mezcladas: {mezcladas}.', pregunta: CUANTAS,
		porque: 'Una parte de un solo color no hay que mirarla más. Basta con guardar su color, tenga cuatro píxeles o cuatro millones.'
	},
	'comprimir.parte': { t: 'Este cuadro de {lado} por {lado} también mezcla los dos colores: se parte. De un solo color: {lisos}. Mezcladas: {mezcladas}.', pregunta: CUANTAS },
	'comprimir.todos': { t: 'Cuadros de {lado} por {lado} que mezclan los dos colores: {cuantos}. Se parten todos, y no sale ni una sola parte lisa.' },
	'comprimir.pixeles': { t: 'Cuadros de 2 por 2 que siguen mezclados: {cuantos}. Se parten en píxeles sueltos y ahí se acaba, porque un píxel no puede mezclar colores.' },
	'comprimir.fin': { t: 'El dibujo ha quedado en {hojas} cuadros de un solo color, en vez de {pixeles} píxeles. Los {dePaso} que llevan una cruz solo sirven para llegar a ellos.' },
	'comprimir.peor': {
		t: 'No se ha podido juntar nada. Hay {hojas} cuadros de un píxel, y otros {dePaso} para llegar a ellos: ocupa más que el dibujo suelto.', caso: 'El peor dibujo',
		porque: 'Este árbol aprovecha las zonas lisas. En un tablero de ajedrez no hay ninguna, y en una foto con mucho grano, tampoco.'
	},

	// ---- Cambiar un píxel
	'pintar.liso': { t: 'El píxel de la fila {fila}, columna {columna}, está dentro de un cuadro de {lado} por {lado}, todo {color}.' },
	'pintar.suelto': { t: 'El píxel de la fila {fila}, columna {columna}, ya tiene su propio cuadro. Ahora mismo está {color}.' },
	'pintar.parte': {
		t: 'Un cuadro no puede guardar dos colores. Se parte en cuatro, por ahora iguales, y se sigue por el {cuadro}.', caso: 'Se parte',
		porque: 'Es la única manera de cambiar un píxel sin tocar a sus vecinos: ir partiendo hasta que se quede solo.'
	},
	'pintar.cambia': { t: 'El cuadro ya es de un solo píxel y se puede cambiar: ahora queda {color}.' },
	'pintar.funde': { t: 'Los cuatro hermanos han quedado iguales, {color}. Se funden en un solo cuadro de {lado} por {lado}.', caso: 'Se funden', pregunta: FUNDIR_COLOR },
	'pintar.queda': { t: 'Los cuatro hermanos no son todos del mismo color, así que siguen separados.', caso: 'No se funden', pregunta: FUNDIR_COLOR },

	// ---- Contar la tinta
	'tinta.tamano': { t: 'Cuadros con tinta de {lado} por {lado}: {cuantos}. Cada uno vale {vale} píxeles de una vez. Suman ya {total}.' },
	'tinta.pixeles': { t: 'Cuadros con tinta de un solo píxel: {cuantos}. Suman ya {total}.' },
	'tinta.fin': { t: 'Hay {total} {total|píxel|píxeles} con tinta. Ha bastado con sumar {hojas} {hojas|cuadro|cuadros}. De píxel en píxel, {total|habría sido|habrían sido} {total} {total|suma|sumas}.' },
	'tinta.nada': { t: 'No hay tinta por ninguna parte: el dibujo es un solo cuadro en blanco.' }
};
