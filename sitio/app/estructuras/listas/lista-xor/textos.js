export default {
	'vacia': { t: 'La lista está vacía: la cabeza y la cola guardan un 0, que no es la dirección de ningún nodo.' },
	'vaciar': { t: 'La cabeza y la cola pasan a valer 0 y se liberan todas las direcciones.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. Para insertar otro hay que quitar alguno.' },

	'insertar.reserva': {
		t: 'Se reserva un nodo para {valor}. Le toca la dirección {dir}, que en binario es {bits}. Su campo de vecinos empieza a 0.',
		porque: 'La dirección es el número del lugar de la memoria donde está el nodo. No tiene por qué seguir ningún orden.'
	},
	'insertar.unico': { t: '{valor} no tiene vecinos, así que su campo se queda a 0. La cabeza y la cola guardan su dirección.', caso: 'Lista vacía' },
	'insertar.suCampo': {
		t: 'El campo de {valor} combina las direcciones de sus dos vecinos. Solo tiene uno, {vecino}, en la dirección {dir}; al otro lado cuenta un 0. Queda {bits}.',
		porque: 'Combinar es hacer el O exclusivo, o XOR: se comparan los dos números cifra a cifra (cada cifra binaria es un bit) y sale 1 donde son distintos y 0 donde son iguales. Con un 0, el otro número queda como estaba.'
	},
	'insertar.vecino': {
		t: '{vecino} tiene un vecino más. Combinamos su campo, {antes}, con la dirección de {valor}, {dir}: pasa a ser {bits}.',
		porque: 'En ese lado no había nadie, o sea, un 0. Combinar el campo con la dirección nueva equivale a cambiar aquel 0 por ella.',
		pregunta: { t: 'El campo de {vecino} es {antes} y la dirección de {valor} es {dir}. ¿Qué campo tendrá ahora {vecino}?', opciones: ['{uno}', '{dos}', '{tres}'] }
	},
	'insertar.extremo': { t: 'La {extremo} pasa a guardar la dirección {dir}: {valor} ya forma parte de la lista.' },

	'recorrer.sale': {
		t: 'Salimos de la {extremo}, {actual}. Como no venimos de ningún nodo, la dirección anterior cuenta como 0.',
		porque: 'Ningún nodo guarda la dirección de otro tal cual. Para moverse hay que recordar siempre dos: la del nodo actual y la del anterior.'
	},
	'recorrer.calcula': {
		t: 'Combinamos la dirección anterior, {previa}, con el campo de {actual}, {campo}. Sale {bits}, la dirección {dir}: allí está {destino}.',
		porque: 'Combinar es hacer el O exclusivo, o XOR: cifra a cifra, sale 1 donde los dos números son distintos y 0 donde son iguales. El campo mezcla así las direcciones de los dos vecinos. Al combinarlo con una de ellas, esa se anula y queda la otra.',
		pregunta: { t: 'Estamos en {actual} y queremos seguir. ¿Cómo se averigua la dirección del siguiente nodo?', opciones: ['Leyendo el campo de {actual}, sin más', 'Combinando su campo con la dirección anterior', 'Combinando su campo con su propia dirección'] }
	},
	'recorrer.avanza': { t: 'Damos el paso: {actual} es ahora el nodo actual y {previo}, el anterior.' },
	'recorrer.fin': { t: 'En {ultimo}, la dirección anterior y el campo son iguales: sale 0 y no hay más nodos. Recorrido: {valores}.' },

	'buscar.distinto': { t: '{actual} no es {valor}. Combinamos la dirección anterior con su campo: toca la dirección {dir}, donde está {destino}.' },
	'buscar.igual': { t: '{actual} es el que buscamos. Al llegar recorriendo, sabemos también de qué dirección venimos.' },
	'buscar.no': { t: '{actual} no es {valor} y la cuenta da 0: no hay más nodos. {valor} no está en la lista.' },

	'eliminar.elegido': { t: 'Vamos a quitar {nodo}: la {extremo} guarda su dirección, la {dir}.' },
	'eliminar.unico': { t: '{nodo} era el único: la cabeza y la cola pasan a valer 0.', caso: 'Queda vacía' },
	'eliminar.suVecino': {
		t: '{nodo} está en un extremo, así que su campo es la dirección de su único vecino. {bits} es la {dir}: allí está {vecino}.',
		porque: 'En un extremo, el vecino que falta cuenta como 0, y combinar con 0 no cambia nada.'
	},
	'eliminar.descuenta': {
		t: 'Combinamos el campo de {vecino} con {dir}, la dirección de {nodo}. Así desaparece de la mezcla y queda {bits}.',
		porque: 'Combinar dos veces con el mismo número deja las cosas como estaban: la segunda vez deshace la primera.'
	},
	'eliminar.extremo': { t: 'La {extremo} pasa a guardar la dirección {dir}, la de {vecino}. {nodo} ya está fuera de la lista.' },
	'eliminar.vecinos': { t: 'Los vecinos de {nodo} son {a}, de donde venimos, y {b}: la cuenta da su dirección, la {dir}.', caso: 'En medio' },
	'eliminar.cambia': {
		t: 'En el campo de {vecino} sale la dirección de {nodo} y entra la de {otro}. Queda {bits}.',
		porque: 'La dirección que sale ya estaba en la mezcla, y al combinarla otra vez se anula. La que entra se combina por primera vez.'
	},
	'eliminar.fin': { t: 'Se libera la dirección {dir}, donde estaba {nodo}. {tamano|Queda|Quedan} {tamano} {tamano|nodo|nodos}.' },

	'ciegas.noEsta': { t: '{valor} no está en la lista: no hay ninguna dirección con la que probar.' },
	'ciegas.empieza': { t: 'Imagina que solo conocemos la dirección de {nodo}, la {dir}, sin haber recorrido la lista. Para quitarlo hay que cambiar el campo de sus vecinos.' },
	'ciegas.extremo': {
		t: 'Esa dirección es la que guarda la {extremo}: {nodo} está en un extremo. Por ese lado cuenta un 0, así que su campo basta y sí se podría quitar.', caso: 'Un extremo'
	},
	'ciegas.parejas': {
		t: 'El campo de {nodo} es {campo}, y {cuantas} parejas de direcciones podrían dar eso. No se sabe cuál es la buena: no se puede quitar.',
		porque: 'Hay que llegar recorriendo desde un extremo, para conocer la dirección anterior. En una lista doble bastaría con tener el nodo.',
		pregunta: { t: 'Solo tenemos la dirección de {nodo}, y su campo es {campo}. ¿Se puede saber quiénes son sus vecinos?', opciones: ['Sí, el campo lo dice', 'No, falta conocer a uno de ellos', 'Solo se puede saber el siguiente'] },
		caso: 'En medio'
	},

	'invertir.trivial': { t: 'Con menos de dos nodos, la lista es igual al derecho y al revés.' },
	'invertir.extremos': {
		t: 'La cabeza y la cola intercambian sus direcciones: ahora la cabeza es {cabeza} y la cola, {cola}. Ningún campo cambia.',
		porque: 'El campo mezcla a los dos vecinos sin decir cuál va delante, y mezclarlos en otro orden da lo mismo.',
		pregunta: { t: 'Queremos leer la lista al revés. ¿Cuántos campos de los nodos hay que cambiar?', opciones: ['Todos', 'Solo los de los extremos', 'Ninguno'] }
	},
	'invertir.fin': { t: 'Leída desde la nueva cabeza, la lista es {valores}. Cambia el orden del dibujo, pero cada nodo sigue en su dirección.' }
};
