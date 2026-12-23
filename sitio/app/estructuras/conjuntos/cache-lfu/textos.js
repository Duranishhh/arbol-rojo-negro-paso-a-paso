const QUIEN_SALE = { t: 'La caché está llena y hay que echar una clave. ¿Cuál sale?' };
const QUIEN_SALDRIA = { t: 'Si hubiera que echar una clave ahora mismo, ¿cuál saldría?' };
const UNICA = '{ficha} es la única clave del primer grupo, el de menos usos: lleva {usos} {usos|uso|usos}. Le toca salir.';
const EMPATE = 'En el primer grupo empatan {n} claves, a {usos} {usos|uso|usos}. Sale {ficha}: de ellas, es la que lleva más tiempo sin usarse.';
const POR_USOS = 'Se supone que lo que se ha usado poco se seguirá usando poco. Como los grupos están en orden, no hay que recorrerlos: basta con mirar el primero.';
const NO_LRU = 'Una caché LRU solo mira cuándo se usó cada clave por última vez, y habría echado a {otra}. Aquí {otra} se salva porque se ha usado más veces.';
const NO_LRU_EMPATE = 'Una caché LRU habría echado a {otra}, que lleva aún más tiempo sin usarse. Aquí la antigüedad solo decide entre claves con los mismos usos.';
const DESEMPATE = 'El desempate es una decisión de diseño: hay cachés LFU que lo resuelven de otra forma. Aquí basta con sacar la primera del grupo, porque las que se usan entran siempre por el final.';

const DESTINO = {
	t: '{ficha} estaba en el grupo de {usos} {usos|uso|usos} y ya suma {nuevos}. ¿Qué toca?',
	opciones: ['Pasa al principio del grupo de {nuevos}', 'Pasa al final del grupo de {nuevos}', 'Se queda en su grupo']
};
const sale = detalle => ({ t: `{ficha} sale del grupo de {usos} {usos|uso|usos}. ${detalle}`, pregunta: DESTINO });

export default {
	'vaciar': { t: 'La caché queda vacía: sin claves, sin grupos y con los aciertos y los fallos a cero.' },

	// ---- Obtener ----
	'obtener.no': {
		t: 'La clave {clave} no está en el índice: es un fallo. La caché se queda como estaba.', caso: 'Fallo',
		porque: 'Una caché guarda copias a mano de datos que viven en un sitio más lento. Tras un fallo hay que ir a ese sitio y, normalmente, poner el dato en la caché para la próxima vez.'
	},
	'obtener.si': {
		t: 'El índice lleva directo a la ficha de la clave {ficha}: su valor es {valor}. Es un acierto, y con este ya suma {usos} usos.', caso: 'Acierto',
		porque: 'Sin el índice habría que buscar la clave grupo por grupo. Con él se llega de un salto, haya las que haya.'
	},

	// ---- Cambiar de grupo ----
	'subir.crearEnMedio': {
		t: 'No hay grupo de {usos} usos para {ficha}. Se crea entre el de {viejos} y el de {siguiente}.', caso: 'Grupo nuevo',
		porque: 'Un uso suma siempre uno, así que el sitio del grupo nuevo es justo detrás del que se deja. No hay que buscarlo.',
		pregunta: { t: '{ficha} estaba en el grupo de {viejos} {viejos|uso|usos} y ya suma {usos}. ¿Qué toca?', opciones: ['Crear un grupo de {usos} usos', 'Pasarla al grupo siguiente, el de {siguiente} usos', 'Dejarla en su grupo'] }
	},
	'subir.crearAlFinal': {
		t: 'No hay grupo de {usos} usos para {ficha}. Se crea detrás del de {viejos}, que era el último.', caso: 'Grupo nuevo',
		porque: 'Un uso suma siempre uno, así que el sitio del grupo nuevo es justo detrás del que se deja. No hay que buscarlo.',
		pregunta: { t: '{ficha} estaba en el último grupo, el de {viejos} {viejos|uso|usos}, y ya suma {usos}. ¿Qué toca?', opciones: ['Crear un grupo de {usos} usos', 'Dejarla en el último grupo'] }
	},
	'subir.sale.sola': sale('Era la única, así que el grupo queda vacío.'),
	'subir.sale.primera': sale('{b}, que iba detrás, pasa a ser la primera.'),
	'subir.sale.ultima': sale('{a}, que iba delante, pasa a ser la última.'),
	'subir.sale.enMedio': sale('Sus vecinas, {a} y {b}, se enlazan entre sí.'),
	'subir.entra.sola': { t: '{ficha} entra en el grupo de {usos} usos. De momento es la única.' },
	'subir.entra.detras': {
		t: '{ficha} entra en el grupo de {usos} usos por el final, detrás de {a}, porque es la que se acaba de usar.',
		porque: 'Si cada clave entra por el final, el grupo se ordena solo: arriba queda siempre la que lleva más tiempo sin usarse.'
	},
	'grupo.fuera.primero': {
		t: 'El grupo de {usos} {usos|uso|usos} está vacío: se quita. Ahora el primero es el de {menos} usos.', caso: 'Grupo vacío',
		porque: 'Si se dejara, al buscar a quién echar se miraría un grupo sin nadie. Quitarlo mantiene la regla: en el primer grupo siempre están las menos usadas.'
	},
	'grupo.fuera.enMedio': {
		t: 'El grupo de {usos} usos está vacío: se quita. El de {antes} {antes|uso|usos} se enlaza con el que venía detrás.', caso: 'Grupo vacío',
		porque: 'El primer grupo sigue siendo el mismo, así que la próxima en salir no cambia.'
	},
	'grupo.fuera.unico': { t: 'El grupo de {usos} usos está vacío: se quita. Por un momento no queda ninguno.', caso: 'Grupo vacío' },

	// ---- Poner ----
	'poner.cambia': {
		t: 'La clave {ficha} ya estaba: su valor pasa de {viejo} a {valor}. Cambiarlo también es usarla, y ya suma {usos} usos.', caso: 'Ya estaba',
		porque: 'No ocupa un sitio más: es la misma ficha con otro valor. Por eso no hay que echar a nadie, aunque la caché esté llena.'
	},
	'poner.igual': { t: 'La clave {ficha} ya estaba, y con el mismo valor: {valor}. Aun así cuenta como uso, y ya suma {usos}.', caso: 'Ya estaba' },
	'poner.sinSitio': { t: 'En esta caché no cabe ninguna clave: {clave} no se guarda.', caso: 'Sin capacidad' },
	'poner.hay': { t: 'La clave {clave} no está en el índice, y queda sitio: {tamano} de {caben} {caben|ocupado|ocupados}. Se puede guardar sin echar a nadie.', caso: 'Hay sitio' },
	'poner.llena': {
		t: 'La clave {clave} no está en el índice, y la caché está llena: {caben} de {caben}. Antes de guardarla hay que echar una.', caso: 'Llena',
		porque: 'La caché es pequeña a propósito: la memoria rápida es cara. Lo que distingue a unas cachés de otras es cómo eligen a quién echar.'
	},
	'alta.primerGrupo': { t: 'Una clave nueva empieza con 1 uso. No hay ningún grupo, así que se crea el de 1 uso para {clave}.' },
	'alta.grupo': {
		t: 'Una clave nueva empieza con 1 uso. No hay grupo de 1 uso, así que se crea para {clave}, el primero de todos.', caso: 'Grupo nuevo',
		pregunta: { t: '{clave} es nueva y el primer grupo es el de {menos} usos. ¿Dónde entrará?', opciones: ['En ese, que es el de menos usos', 'En uno nuevo, de 1 uso'] }
	},
	'alta.sola': {
		t: '{ficha} se apunta en el índice y entra en el grupo de 1 uso. Es la única.',
		porque: 'Es la más nueva y, a la vez, la primera en peligro: si hiciera falta sitio ahora mismo, saldría ella.'
	},
	'alta.detras': { t: '{ficha} se apunta en el índice y entra en el grupo de 1 uso por el final, detrás de {a}.' },

	// ---- Expulsar ----
	'expulsar.unica': { t: UNICA, caso: 'La menos usada', porque: POR_USOS, pregunta: QUIEN_SALE },
	'expulsar.unica.noLru': { t: UNICA, caso: 'La menos usada', porque: NO_LRU, pregunta: QUIEN_SALE },
	'expulsar.empate': { t: EMPATE, caso: 'Empate', porque: DESEMPATE, pregunta: QUIEN_SALE },
	'expulsar.empate.noLru': { t: EMPATE, caso: 'Empate', porque: NO_LRU_EMPATE, pregunta: QUIEN_SALE },
	'expulsar.fuera.quedan': {
		t: '{ficha} sale de su grupo y se borra del índice. Ahora la primera del grupo es {sigue}.',
		porque: 'Hay que borrarla de los dos sitios. Si siguiera en el índice, se encontraría una clave que ya no está guardada.'
	},
	'expulsar.fuera.sola': {
		t: '{ficha} sale de su grupo y se borra del índice. El grupo de {usos} {usos|uso|usos} queda vacío.',
		porque: 'La caché olvida también cuántas veces se usó. Si {ficha} vuelve más adelante, empezará otra vez con 1 uso.'
	},

	// ---- Quién saldría ----
	'minima.vacia': { t: 'La caché está vacía: no hay a quién echar.' },
	'minima.unica': { t: 'Si hubiera que echar una, saldría {ficha}: es la única del primer grupo. Lleva {usos} {usos|uso|usos}, y ninguna tiene menos.', pregunta: QUIEN_SALDRIA },
	'minima.empate': {
		t: 'Si hubiera que echar una, saldría {ficha}. Empatan {n} claves a {usos} {usos|uso|usos}, y esa es la que lleva más tiempo sin usarse.', porque: DESEMPATE, pregunta: QUIEN_SALDRIA
	}
};
