const CURSOR = 'Los cursores están en {x} y en {y}. ¿Cuál avanza?';

export default {
	'indexar.primero': {
		t: 'Llega el primer documento: «{texto}». Se le da el número {d}, y con ese número aparecerá en el índice.',
		porque: 'Apuntar un número ocupa mucho menos que copiar el texto, y dos números se comparan de un vistazo.'
	},
	'indexar.llega': {
		t: 'Llega otro documento: «{texto}». Se le da el siguiente número, {d}.',
		porque: 'Los números se reparten por orden de llegada, así que cada documento nuevo tiene el mayor de todos. Gracias a eso, las listas saldrán ordenadas solas.'
	},
	'palabra.nueva': {
		t: '«{palabra}» no estaba en el diccionario. Se le abre una fila y su lista empieza con el documento {d}.',
		caso: 'Palabra nueva'
	},
	'palabra.conocida': {
		t: '«{palabra}» ya tiene fila: basta con apuntar el {d} al final de su lista.',
		caso: 'Palabra conocida',
		porque: 'El {d} es el número más alto hasta ahora, así que su sitio es siempre el final. La lista sigue de menor a mayor sin tener que ordenarla.',
		pregunta: { t: '«{palabra}» ya tiene fila. ¿Dónde se apunta el {d}?', opciones: ['Al principio de su lista', 'Al final de su lista', 'En una fila nueva'] }
	},
	'palabra.repetida': {
		t: '«{palabra}» sale otra vez en el mismo documento. Su lista ya termina en {d}, así que no se apunta nada.',
		caso: 'Palabra repetida',
		porque: 'La lista dice en qué documentos está la palabra, no cuántas veces. Para saber si {d} ya está basta con mirar el último número.',
		pregunta: { t: '«{palabra}» aparece de nuevo en el documento {d}. ¿Se vuelve a apuntar?', opciones: ['Sí, una vez por aparición', 'No, ya está apuntado'] }
	},
	'indexar.fin': {
		t: 'El documento {d} ya está indexado: su número aparece en {n} {n|lista, la de su única palabra|listas, una por cada palabra distinta}.',
		porque: 'El trabajo se hace una vez, al llegar el documento. Después, cada búsqueda lo aprovecha.'
	},
	'indexar.lleno': { t: 'En este dibujo no caben más de {maximo} documentos, así que no se añade. Un índice de verdad puede tener millones.' },
	'indexar.sinFilas': { t: 'Este documento trae palabras nuevas y en el dibujo no caben más de {maximo} filas. No se añade.' },

	'buscar.fila': {
		t: 'Vamos directos a la fila de «{palabra}», sin abrir ningún documento.',
		porque: 'El diccionario es una tabla hash: una cuenta hecha con la palabra dice dónde está su fila. No hace falta repasar las demás.'
	},
	'buscar.si': {
		t: 'Su lista ya es la respuesta: «{palabra}» está en {n|el documento|los documentos} {lista}.',
		porque: 'Sin el índice habría que leer todos los documentos, de principio a fin, en cada búsqueda.'
	},
	'buscar.no': { t: '«{palabra}» no tiene fila en el diccionario, así que no aparece en ningún documento. Se sabe sin leer ninguno.' },

	'mezcla.misma': { t: 'Las dos palabras son la misma, «{palabra}». Es como buscar una sola.' },
	'mezcla.ningunaFila': { t: 'Ni «{una}» ni «{otra}» tienen fila en el diccionario: no hay ningún documento que enseñar.' },
	'mezcla.filas': { t: 'Las dos palabras tienen fila, así que vamos directos a la lista de «{una}» y a la de «{otra}».' },
	'mezcla.empieza': {
		t: 'Ponemos una lista debajo de la otra. En cada una, un cursor marca por qué número vamos: de momento, el primero.',
		porque: 'Las dos listas van de menor a mayor. Por eso basta con recorrerlas a la vez, una sola vez y sin volver atrás.'
	},

	'ambas.falta': {
		t: '«{falta}» no tiene fila: no está en ningún documento, así que ninguno tiene las dos palabras. La lista de «{otra}» ni se mira.',
		pregunta: { t: 'Se piden las dos palabras y «{falta}» no tiene fila. ¿Qué se hace?', opciones: ['Dar como respuesta la lista de «{otra}»', 'Terminar: ningún documento vale'] }
	},
	'ambas.igual': {
		t: 'Los dos cursores estaban en {d}: ese documento tiene las dos palabras. Va al resultado y avanzan los dos.',
		caso: 'Son iguales',
		pregunta: { t: CURSOR }
	},
	'ambas.menor': {
		t: '{menor} es menor que {mayor}, y en la lista de «{otra}» ya no queda nada menor que {mayor}. Se descarta el {menor} y avanza su cursor.',
		caso: 'Son distintos',
		porque: 'Avanzar el otro cursor sería un error: dejaríamos atrás el {mayor} sin haber comprobado si también está en la lista de «{suya}».',
		pregunta: { t: CURSOR }
	},
	'ambas.resto': {
		t: 'La lista de «{acabada}» se ha terminado. Lo que queda en la de «{otra}» ({resto}) no puede estar en las dos: se descarta sin compararlo.',
		pregunta: { t: 'La lista de «{acabada}» se ha terminado y en la de «{otra}» {n|queda|quedan} {resto}. Se piden las dos palabras: ¿qué se hace con ese resto?', opciones: ['Descartarlo', 'Añadirlo al resultado'] }
	},
	'ambas.fin': { t: 'El resultado es {lista}: {n|el único documento que tiene|los documentos que tienen} las dos palabras. No ha hecho falta leer ningún texto.' },
	'ambas.vacio': { t: 'El resultado está vacío: «{una}» y «{otra}» no aparecen juntas en ningún documento.' },

	'alguna.falta': {
		t: '«{falta}» no tiene fila, pero con una de las dos basta. La respuesta es la lista de «{otra}» entera: {lista}.',
		pregunta: { t: 'Vale cualquiera de las dos palabras y «{falta}» no tiene fila. ¿Qué se responde?', opciones: ['La lista de «{otra}» entera', 'Que no hay ningún documento'] }
	},
	'alguna.igual': {
		t: 'Los dos cursores estaban en {d}. Es el mismo documento, así que va al resultado una sola vez y avanzan los dos.',
		caso: 'Son iguales',
		pregunta: { t: 'Los dos cursores están en {d}. ¿Cuántas veces se apunta en el resultado?', opciones: ['Una', 'Dos'] }
	},
	'alguna.menor': {
		t: '{menor} es menor que {mayor}, así que le toca ir al resultado. Avanza su cursor, el de «{suya}».',
		caso: 'Son distintos',
		porque: 'Poniendo siempre el menor de los dos, el resultado también sale ordenado. El {mayor} espera su turno.',
		pregunta: { t: 'Los cursores están en {x} y en {y}. ¿Qué número va ahora al resultado?' }
	},
	'alguna.resto': {
		t: 'La lista de «{acabada}» se ha terminado. Lo que queda en la de «{otra}» ({resto}) se añade al final, sin comparar nada más.',
		porque: 'Lo que queda ya está en orden y es mayor que todo lo que hay en el resultado.',
		pregunta: { t: 'La lista de «{acabada}» se ha terminado y en la de «{otra}» {n|queda|quedan} {resto}. Vale cualquiera de las dos palabras: ¿qué se hace con ese resto?', opciones: ['Descartarlo', 'Añadirlo al resultado'] }
	},
	'alguna.fin': { t: 'El resultado es {lista}: {n|el único documento que tiene al menos una de las dos palabras|los documentos que tienen al menos una de las dos palabras, en orden y sin repetir}.' },

	vaciar: { t: 'Se borra todo: los documentos y el diccionario. El próximo documento volverá a ser el número 1.' },
	'vaciar.nada': { t: 'No hay nada que borrar: el índice ya está vacío.' }
};
