export default {
	'vaciar': { t: 'Quitamos todas las palabras: solo queda la raíz.' },

	// ---- Las palabras ----
	'agregar.lleno': { t: 'En el dibujo caben {maximo} palabras. Vacía para empezar con otras.' },
	'agregar.repetida': { t: '{palabra} ya está guardada: su nodo tiene el contorno doble. No cambia nada.' },
	'agregar.caducan': {
		t: 'El trie va a cambiar, así que quitamos todos los enlaces de fallo y de salida. Después habrá que volver a ponerlos.',
		porque: 'Con una palabra más puede aparecer un destino mejor para un enlace que ya estaba puesto.'
	},
	'agregar.desdeCero': { t: 'Guardamos {palabra}. Ninguna otra palabra empieza por la misma letra, así que su camino nace en la raíz.' },
	'agregar.comparte': {
		t: 'Guardamos {palabra}. El camino hasta {nodo} ya existe por otra palabra: lo aprovechamos.',
		porque: 'Es un trie: cada rama es una letra y las palabras que empiezan igual comparten camino.'
	},
	'agregar.yaHayCamino': { t: 'Guardamos {palabra}. Su camino ya existe entero, porque otra palabra más larga empieza así.' },
	'agregar.crea': { t: 'De {padre} no sale ninguna rama con la {letra}. La creamos y llegamos a {nodo}.' },
	'agregar.marca': { t: 'Aquí termina la palabra: ponemos a {nodo} el contorno doble.' },

	// ---- Los enlaces ----
	'enlazar.vacio': { t: 'Solo está la raíz. Hace falta alguna palabra antes de poner enlaces.' },
	'enlazar.yaEstan': { t: 'Los enlaces ya están puestos y no ha entrado ninguna palabra nueva: no hay nada que hacer.' },
	'enlazar.inicio': {
		t: 'Cada nodo, menos la raíz, tendrá un enlace de fallo. Lleva al final más largo de su texto que también esté en el trie, sin contar el texto entero.',
		porque: 'Será el plan B al leer: si desde un nodo no se puede seguir, el enlace dice qué parte de lo leído todavía puede ser el principio de una palabra.'
	},
	'enlazar.unaLetra': {
		t: '{nodos} {cuantos|tiene|tienen} una sola letra: no hay un final más corto, salvo el texto vacío. Su enlace va a la raíz y, para no llenar el dibujo de líneas, lo escribimos a su lado.'
	},
	'enlazar.cola': {
		t: '{nodos} {cuantos|espera|esperan} en la cola para que miremos a sus hijos. Se atiende por orden de llegada.',
		porque: 'Con una cola salen antes los nodos cortos que los largos. Hace falta ese orden: el enlace de un nodo se calcula a partir de enlaces de nodos más cortos.'
	},
	'enlazar.saca': { t: 'Sale {nodo} de la cola y {cuantos|entra su hijo|entran sus hijos}, {hijos}. Ahora {cuantos|le|les} buscamos enlace de fallo.' },
	'enlazar.hoja': { t: 'Sale {nodo} de la cola. No tiene hijos, así que no hay nada que enlazar.' },
	'enlazar.sinHijos': { t: '{cuantos|Queda|Quedan} en la cola {nodos}, sin hijos: {cuantos|sale|salen} sin que haya nada que enlazar.' },
	'enlazar.desde': {
		t: '¿A dónde irá el enlace de {nodo}? Miramos primero el de su padre, {padre}: lleva a {prueba}. ¿Sale de ahí una rama con la {letra}?',
		porque: 'Un final de {nodo} es un final de {padre} con la {letra} detrás. Y el final más largo de {padre} ya lo sabemos: es su enlace.'
	},
	'enlazar.salta': {
		t: 'De {anterior} no sale rama con la {letra}. Seguimos su enlace de fallo, que lleva a {prueba}, y miramos ahí.',
		porque: 'El enlace de {anterior} lleva al siguiente final más largo que podría servir. Así no nos saltamos ninguno.',
		pregunta: { t: 'De {anterior} no sale rama con la {letra}. ¿Qué hacemos para enlazar {nodo}?', opciones: ['Crear la rama que falta', 'Seguir el enlace de fallo de {anterior} y mirar ahí', 'Volver a {padre} y dejarlo sin enlace'] }
	},
	'enlazar.pone': {
		t: 'De {prueba} sale una rama con la {letra} hasta {destino}: es el final más largo de {nodo} que está en el trie. Ponemos el enlace de fallo, una flecha discontinua.',
		pregunta: { t: '¿A dónde llevará el enlace de fallo de {nodo}?' }
	},
	'enlazar.aRaiz': {
		t: 'De la raíz no sale ninguna rama con la {letra}. Ningún final más corto de {nodo} está en el trie, así que su enlace de fallo va a la raíz.',
		pregunta: { t: '¿A dónde llevará el enlace de fallo de {nodo}?' }
	},
	'enlazar.salida': {
		t: '{salida} es una palabra y {nodo} termina en ella. Ponemos un enlace de salida, una flecha continua, para no olvidarla al pasar por {nodo}.',
		porque: 'Cuando la lectura llegue a {nodo}, también habrá aparecido {salida}. Sin este enlace no nos daríamos cuenta.'
	},
	'enlazar.salidaHeredada': {
		t: '{fallo} no es una palabra, pero su enlace de salida lleva a {salida}. {nodo} también termina en esa palabra, así que su enlace de salida va directo a ella.'
	},
	'enlazar.fin': {
		t: 'La cola está vacía. Todos los nodos, menos la raíz, tienen ya su enlace de fallo: se puede leer cualquier texto.'
	},

	// ---- Leer un texto ----
	'buscar.sinPalabras': { t: 'No hay ninguna palabra guardada que buscar. Añade alguna primero.' },
	'buscar.sinEnlaces': { t: 'Todavía faltan los enlaces de fallo. Sin ellos no sabríamos a dónde ir cuando una letra no encaje: hay que ponerlos antes de leer.' },
	'buscar.inicio': {
		t: 'Leemos {texto} letra a letra desde la raíz. En el texto irán en color las letras que forman el nodo en el que estamos.',
		porque: 'El nodo en el que estamos es siempre el final más largo de lo leído que puede ser el principio de una palabra.'
	},
	'buscar.avanza': { t: 'Leemos la {letra}. De {anterior} sale una rama con ella: pasamos a {nodo}.' },
	'buscar.nada': { t: 'De la raíz no sale ninguna rama con la {letra}: ninguna palabra empieza así. Seguimos en la raíz y pasamos de letra.' },
	'buscar.falla': {
		t: 'De {nodo} no sale rama con la {letra}. Seguimos su enlace de fallo hasta {destino} y no pasamos de letra: hay que volver a probarla.',
		porque: 'El enlace lleva al final más largo de lo leído que aún puede ser el principio de una palabra; si lleva a la raíz, es que no hay ninguno. Por eso no hace falta volver atrás en el texto.',
		pregunta: { t: 'Estamos en {nodo} y de ahí no sale rama con la {letra}. ¿Qué toca?' }
	},
	'buscar.propia': { t: '{nodo} tiene el contorno doble: es una palabra guardada, y acaba de aparecer. La apuntamos debajo de sus letras.' },
	'buscar.salida': { t: 'El enlace de salida de {desde} lleva a {salida}, que también termina en la letra {puesto}. La apuntamos sin movernos de {nodo}.' },
	'buscar.soloSalida': {
		t: '{nodo} no es una palabra, pero su enlace de salida lleva a {salida}, que termina en esta misma letra. La apuntamos sin movernos.',
		caso: 'Una palabra dentro de otra',
		porque: 'Si solo se miraran los contornos dobles del camino, esta aparición se perdería.',
		pregunta: { t: 'Hemos llegado a {nodo}. ¿Hay que apuntar algo?' }
	},
	'buscar.fin': {
		t: 'Texto terminado: {total|ha salido|han salido} {total} {total|aparición|apariciones}. Cada letra se ha leído una sola vez.',
		porque: 'Los enlaces de fallo cambian de nodo, pero nunca hacen retroceder en el texto. Por eso el trabajo casi no depende de cuántas palabras se busquen.'
	},
	'buscar.ninguna': { t: 'Texto terminado: no ha aparecido ninguna de las palabras guardadas.' }
};
