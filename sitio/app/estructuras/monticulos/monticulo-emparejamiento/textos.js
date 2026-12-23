export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún valor que mirar ni que sacar.' },
	'vaciar': { t: 'Se quita el árbol entero. El montículo queda vacío.' },
	'lleno': { t: 'No caben más: este dibujo admite {maximo} valores. Saca alguno antes de seguir.' },
	'lleno.unir': { t: 'No caben todos: aquí hay {hay} y {llegan|llega|llegan} {llegan} más, pero este dibujo admite {maximo} valores. No se une nada.' },
	'noEsta': { t: '{valor} no está en el montículo: no hay nada que cambiar.' },
	'consultar': {
		t: 'El mínimo es la raíz, {raiz}. Basta con mirarla.',
		porque: 'Ningún padre es mayor que sus hijos. Bajando desde la raíz los valores nunca disminuyen, así que no puede haber uno menor más abajo.'
	},

	'insertar.primero': { t: 'Llega {valor}. No había nadie más: es la raíz del árbol.' },
	'insertar.llega': {
		t: 'Llega {valor}, un árbol de un solo nodo. Ahora hay dos árboles, y hay que unirlos para volver a tener uno.',
		porque: 'Un valor suelto ya es un montículo. Por eso insertar es lo mismo que unir dos montículos.'
	},
	'unir.llega': {
		t: 'Llega otro montículo, con {raiz} en la raíz. Unirlos cuesta lo mismo que insertar un solo valor.',
		porque: 'Solo cuentan las dos raíces: cada una es ya la menor de su árbol. Lo que cuelga de ellas no se toca.'
	},
	'unir.enVacio': { t: 'Aquí no había nada: el montículo que llega se queda tal cual, con {raiz} en la raíz.' },

	'union.compara': {
		t: 'Comparamos las dos raíces, {uno} y {dos}. {gana} es menor, así que queda arriba.',
		porque: 'La raíz tiene que ser el menor de todos, y el menor de todos es una de estas dos.',
		pregunta: { t: 'Hay que unir dos árboles, con raíces {uno} y {dos}. ¿Cuál queda arriba?', opciones: ['{uno}', '{dos}'] }
	},
	'union.empate': {
		t: 'Comparamos las dos raíces y valen lo mismo, {gana}. Da igual cuál quede arriba: dejamos la que ya estaba.',
		caso: 'Empate',
		porque: 'La regla pide que un padre no sea mayor que sus hijos, y con dos iguales se cumple de las dos maneras.'
	},
	'union.cuelga': {
		t: '{pierde} se cuelga de {gana}, como primer hijo. Vuelve a haber un solo árbol.',
		porque: 'Desde un nodo solo se llega directamente a su primer hijo, y de cada hijo se pasa al hermano siguiente. Ponerse el primero no obliga a recorrer a los demás.'
	},
	'union.cuelgaCon': {
		t: '{pierde} se cuelga de {gana}, como primer hijo, con todo lo que tenía debajo. Vuelve a haber un solo árbol.',
		porque: 'Un árbol entero se mueve cambiando solo los enlaces de su raíz, por muchos nodos que tenga.'
	},

	'extraer.sale': { t: 'El mínimo siempre está en la raíz: sale {raiz}.' },
	'quitar.ultimo': { t: '{sale} era el único valor: el montículo queda vacío.' },
	'quitar.unHijo': { t: '{sale} tenía un solo hijo, {hijo}: pasa a ser la raíz. No hay nada que comparar.', caso: 'Un hijo' },
	'quitar.hijos': {
		t: 'Se va {sale} y sus {cuantos} hijos quedan sueltos, cada uno con su árbol. Hay que volver a juntarlos en uno solo.',
		porque: 'El menor de los que colgaban de {sale} es una de estas raíces, pero no se sabe cuál. Al juntar los árboles acabará arriba.'
	},
	'primera.compara': {
		t: 'Los dos primeros que esperaban, {uno} y {dos}, forman pareja. {gana} es menor: queda arriba.',
		caso: 'Primera pasada',
		porque: 'Uniendo por parejas queda más o menos la mitad de árboles, y ningún nodo gana en esta pasada más de un hijo.'
	},
	'primera.empate': { t: 'Los dos primeros que esperaban forman pareja. Valen lo mismo, {gana}: da igual cuál quede arriba.', caso: 'Primera pasada' },
	'primera.cuelga': { t: '{pierde} pasa a ser el primer hijo de {gana}. Esta pareja ya es un solo árbol.', caso: 'Primera pasada' },
	'primera.impar': {
		t: '{solo} no tiene con quién emparejarse. Se queda como está hasta la segunda pasada.',
		caso: 'Número impar',
		pregunta: { t: 'Se acaban los árboles y {solo} no tiene pareja. ¿Qué se hace con él?', opciones: ['Se deja como está para la segunda pasada', 'Se une a la pareja anterior', 'Pasa a ser la raíz'] }
	},
	'segunda.empieza': {
		t: 'Quedan {cuantos} árboles. La segunda pasada va de derecha a izquierda: empezamos por el último, {ultimo}, y le uniremos {resto|el otro|los demás}.',
		caso: 'Segunda pasada',
		porque: 'Sin las parejas de antes, una sola raíz podría volver a quedarse con casi todos los hijos y la próxima extracción sería igual de lenta. Ahora ganará, como mucho, más o menos la mitad.',
		pregunta: { t: 'La primera pasada fue de izquierda a derecha y ha dejado {cuantos} árboles. ¿Por cuál empieza la segunda?', opciones: ['Por el último, {ultimo}', 'Por el primero, {primero}'] }
	},
	'segunda.compara': { t: 'Al acumulado, {dos}, le toca con su vecino de la izquierda, {uno}. {gana} es menor: queda arriba.', caso: 'Segunda pasada' },
	'segunda.empate': { t: 'Al acumulado le toca con su vecino de la izquierda. Valen lo mismo, {gana}: da igual cuál quede arriba.', caso: 'Segunda pasada' },
	'segunda.cuelga': { t: '{pierde} pasa a ser el primer hijo de {gana}, que queda como raíz del acumulado.', caso: 'Segunda pasada' },
	'extraer.fin': {
		t: 'Vuelve a haber un solo árbol y su raíz, {raiz}, es el nuevo mínimo. Juntar {cuantos} árboles ha costado {uniones} {uniones|comparación|comparaciones}.',
		porque: 'Cada comparación deja un árbol menos. Una extracción es lenta cuando la raíz tiene muchos hijos, y después de una lenta el árbol queda mejor repartido.'
	},

	'disminuir.noMenor': {
		t: '{nuevo} no es menor que {valor}. Aquí solo se puede bajar un valor, así que no se cambia nada.',
		porque: 'Un valor que baja sigue siendo menor que todo lo que tiene debajo. Uno que sube podría dejar de serlo, y habría que rehacer su árbol.'
	},
	'disminuir.enRaiz': { t: '{antes} pasa a ser {valor}. Ya era la raíz y sigue siendo el menor: no hay que mover nada.' },
	'disminuir.cambia': {
		t: '{antes} pasa a ser {valor}. Hacia abajo nada se rompe, pero ahora podría ser menor que su padre.',
		porque: 'Quien pide el cambio ya sabe en qué nodo está el valor. Buscarlo sería lento, porque un montículo no dice por dónde ir.'
	},
	'disminuir.corta': {
		t: 'Cortamos el enlace que une {valor} con {padre}. {valor} queda aparte, con todo lo que tiene debajo.',
		porque: 'Se corta siempre, sin mirar si hacía falta. Un nodo no guarda quién es su padre, y averiguarlo podría obligar a recorrer a sus hermanos.',
		pregunta: { t: '{valor} acaba de bajar y puede ser menor que su padre. ¿Cómo se arregla?', opciones: ['Se corta con todo lo que tiene debajo', 'Cambia de sitio con su padre', 'Se corta él solo y sus hijos pasan a su padre'] }
	},
	'disminuir.cortaSolo': {
		t: 'Cortamos el enlace que une {valor} con {padre}. {valor} queda aparte, como un árbol de un solo nodo.',
		porque: 'Se corta siempre, sin mirar si hacía falta. Un nodo no guarda quién es su padre, y averiguarlo podría obligar a recorrer a sus hermanos.',
		pregunta: { t: '{valor} acaba de bajar y puede ser menor que su padre. ¿Cómo se arregla?', opciones: ['Se corta y queda aparte', 'Cambia de sitio con su padre'] }
	},

	'eliminar.esRaiz': { t: '{valor} es la raíz: eliminarlo es lo mismo que sacar el mínimo.' },
	'eliminar.corta': {
		t: 'Para eliminar {valor}, primero cortamos el enlace que lo une con {padre}. Ahora es la raíz de su propio árbol.',
		porque: 'Así basta con quitar la raíz de un árbol, igual que al sacar el mínimo. El resto del montículo no se toca mientras tanto.'
	},
	'eliminar.sinHijos': { t: 'Se va {sale}. No tenía nada debajo: el resto del montículo sigue igual.' },
	'eliminar.unHijo': { t: 'Se va {sale}. Solo tenía un hijo, {hijo}, que queda suelto. Falta unirlo con el montículo.' },
	'eliminar.vuelve': { t: 'Lo que colgaba ya es un solo árbol, con {queda} arriba. Falta unirlo con el montículo, cuya raíz es {raiz}.' }
};
