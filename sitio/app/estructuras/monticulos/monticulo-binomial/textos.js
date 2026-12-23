const SUBE = { t: '{valor} tiene encima a {padre}. ¿Qué toca?', opciones: ['Cambian de sitio', '{valor} se queda donde está'] };

export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún valor que mirar ni que sacar.' },
	'vaciar': { t: 'Se quitan todos los árboles. El tamaño vuelve a ser 0.' },
	'lleno': { t: 'No caben más: este dibujo admite {maximo} valores. Saca alguno antes de seguir.' },
	'lleno.unir': { t: 'No caben todos: aquí hay {hay} y {llegan|llega|llegan} {llegan} más, pero este dibujo admite {maximo} valores. No se une nada.' },
	'noEsta': { t: '{valor} no está en el montículo: no hay nada que cambiar.' },

	'insertar.llega': {
		t: 'Llega {valor}, un árbol de un solo nodo. Insertar es sumar 1 al tamaño, cifra a cifra.',
		porque: 'El orden de un árbol es el número de hijos de su raíz. Uno de orden 0 tiene 1 nodo; el de orden 1, 2; el de orden 2, 4: siempre el doble. Son las mismas cantidades que valen las cifras de un número en binario.'
	},
	'unir.llega': {
		t: 'Llega otro montículo de tamaño {cuantos}, {binario} en binario. Unirlos es sumar los dos tamaños, empezando por la columna de orden 0.',
		porque: 'En cada columna cabe un solo árbol, igual que en cada posición de un número binario cabe una sola cifra, 0 o 1.'
	},

	'choque.dos': {
		t: 'En la columna de orden {orden} hay dos árboles y solo cabe uno. Se unen, y arriba queda la raíz menor: {arriba}.',
		caso: '1 + 1',
		porque: 'Comparar las dos raíces es suficiente: cada una es ya la menor de su árbol.',
		pregunta: { t: 'Hay dos árboles de orden {orden}, con raíces {uno} y {dos}. Al unirlos, ¿quién queda arriba?', opciones: ['{uno}', '{dos}'] }
	},
	'choque.empate': {
		t: 'En la columna de orden {orden} hay dos árboles y sus raíces valen lo mismo, {arriba}. Se unen, y da igual cuál quede arriba.',
		caso: '1 + 1',
		porque: 'La regla pide que un padre no sea mayor que sus hijos, y con dos iguales se cumple de las dos maneras.'
	},
	'choque.tres': {
		t: 'En la columna de orden {orden} hay tres árboles. El que nos llevábamos, {queda}, se queda; se unen los otros dos, con {arriba} arriba.',
		caso: '1 + 1 + 1',
		porque: 'En binario, 1 + 1 + 1 son 11: se escribe un 1 y se lleva otro. El que se escribe es el árbol que se queda.',
		pregunta: { t: '¿Qué se hace con tres árboles de orden {orden}?', opciones: ['Uno se queda y los otros dos se unen', 'Los tres se unen en uno solo', 'Se quedan los tres'] }
	},
	'choque.une': {
		t: '{abajo} se cuelga de {arriba}. Dos árboles de orden {orden} hacen uno de orden {siguiente}, que nos llevamos a su columna.',
		caso: 'Me llevo una',
		porque: 'La raíz gana un hijo, así que su orden sube uno, y el número de nodos se duplica. Basta con colgar una raíz de la otra: cuesta lo mismo por grandes que sean los árboles.'
	},
	'suma.llevada': { t: 'En la columna de orden {orden} no había ninguno más: el árbol de {raiz} se queda ahí.', caso: '1 + 0' },
	'suma.sinChoque': { t: 'En la columna de orden {ordenes} no coinciden dos árboles: no hay nada que unir.', caso: 'Sin choque' },
	'suma.sinChoques': { t: 'En las columnas de orden {ordenes} no coinciden dos árboles: no hay nada que unir.', caso: 'Sin choque' },
	'suma.fin': {
		t: 'Suma terminada: {total}, que en binario es {binario}. Hay un árbol por cada 1.',
		porque: 'Un número tiene muy pocas cifras comparado con lo que vale: mil valores caben en diez columnas. Por eso sumar es rápido aunque haya muchos.'
	},

	'minimo.unico': { t: 'Solo hay un árbol, así que el mínimo es su raíz: {raiz}.' },
	'minimo.empieza': {
		t: 'El mínimo es una de las raíces, pero no se sabe cuál. Empezamos por {raiz}.',
		porque: 'Dentro de cada árbol nadie es menor que su raíz. Entre un árbol y otro no hay ningún orden.'
	},
	'minimo.gana': { t: '{raiz} es menor que {candidato}: de momento, el mínimo es {raiz}.' },
	'minimo.sigue': { t: '{raiz} no es menor que {candidato}: el mínimo sigue siendo {candidato}.' },
	'consultar.fin': { t: 'Ya se han mirado todas las raíces: el mínimo es {raiz}. Comparaciones: {veces}.' },

	'extraer.sale': { t: 'Sale {raiz}, la raíz del árbol de orden {orden}.' },
	'quitar.hijos': {
		t: 'Los hijos de {sale} eran árboles de orden {hijos}: ya forman otro montículo. Falta sumarlo con el resto.',
		porque: 'Un árbol de orden 3 nació de unir uno de orden 2, otro de orden 1 y otro de orden 0 a la misma raíz. Al quitarla, vuelven a aparecer.'
	},
	'quitar.unHijo': { t: '{sale} tenía un solo hijo, un árbol de orden 0: ya es otro montículo. Falta sumarlo con el resto.' },
	'quitar.soloHijos': { t: 'No había más árboles: lo que colgaba de {sale} queda suelto y es ahora todo el montículo. No hay nada que sumar.' },
	'quitar.sinHijos': { t: '{sale} no tenía hijos: su columna queda vacía y los demás árboles no cambian.' },
	'quitar.ultimo': { t: '{sale} era el único valor: el montículo queda vacío.' },

	'disminuir.noMenor': {
		t: '{nuevo} no es menor que {valor}. Aquí solo se puede bajar un valor, así que no se cambia nada.',
		porque: 'Un valor que baja solo puede chocar con los que tiene encima, que son muy pocos. Uno que sube podría chocar con todos los que tiene debajo.'
	},
	'disminuir.cambia': {
		t: '{antes} pasa a ser {valor}. Ahora podría ser menor que su padre: hay que mirar hacia arriba.',
		porque: 'Quien pide el cambio ya sabe en qué nodo está el valor. Buscarlo sería lento, porque un montículo no dice por dónde ir.'
	},
	'disminuir.enRaiz': {
		t: '{antes} pasa a ser {valor}. Ya era la raíz de su árbol: no tiene a nadie encima, así que no se mueve.',
		porque: 'Bajar una raíz nunca rompe nada: sigue siendo menor que todos los que tiene debajo.'
	},
	'subir.gana': { t: '{valor} es menor que su padre, {padre}: tiene que subir.', pregunta: SUBE },
	'subir.para': { t: '{valor} no es menor que su padre, {padre}: se queda aquí.', pregunta: SUBE },
	'subir.cambio': {
		t: '{valor} y {padre} cambian de sitio. El árbol conserva su forma.',
		porque: 'Se mueven los valores y no los nodos. Si alguien apuntaba al nodo de {valor}, ahora encontrará ahí a {padre}: hay que avisarle.'
	},
	'subir.raiz': { t: '{valor} es la raíz de su árbol: no tiene a nadie encima y se queda aquí.' },

	'eliminar.infinito': {
		t: 'Para eliminar {valor} lo cambiamos por {infinito}, menor que cualquier otro: así subirá hasta la raíz.',
		porque: 'Quitar un nodo de en medio rompería la forma del árbol. Quitar una raíz ya sabemos hacerlo.'
	},
	'eliminar.raiz': { t: '{valor} ya es la raíz del árbol de orden {orden}: no tiene que subir y sale directamente.' },
	'eliminar.sube': { t: '{infinito} es menor que {padre}: cambian de sitio.' },
	'eliminar.sale': { t: '{infinito} ya es la raíz del árbol de orden {orden}. Sale, y con él desaparece el {valor} que queríamos eliminar.' }
};
