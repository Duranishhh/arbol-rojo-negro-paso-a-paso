export default {
	idea: 'Un trie que solo pone nodos donde hacen falta: donde termina una palabra o donde varias se separan. Lo que hay entre medias va junto en una sola rama.',
	analogia: 'Es como un mapa de metro que solo dibuja las estaciones con transbordo. Entre dos de ellas el recorrido es el mismo, pero no hace falta pararse en cada una.',
	partes: [
		['Rama', 'Lleva una o varias letras seguidas. De un nodo nunca salen dos que empiecen igual.'],
		['Nodo', 'Un punto donde termina una palabra o donde se separan al menos dos. La raíz está siempre.'],
		['Marca de fin', 'El contorno doble. Dice que ahí termina una palabra guardada.'],
		['Partir', 'Cortar una rama en dos y poner un nodo en el corte. Se hace al insertar.'],
		['Unir', 'Lo contrario: quitar un nodo que ya no separa nada y juntar sus dos ramas. Se hace al eliminar.']
	],
	costes: [
		{ operacion: 'Buscar una palabra de n letras', mejor: '1', medio: 'n', peor: 'n', porque: 'Se comparan las mismas letras que en un trie normal, pasando por menos nodos.' },
		{ operacion: 'Insertar o eliminar una de n letras', medio: 'n', peor: 'n', porque: 'Tras recorrerla solo cambia un sitio: se parte una rama, como mucho, o se unen dos.' },
		{ operacion: 'Autocompletar, con n palabras que salen', medio: 'n', peor: 'n', porque: 'Aparte de leer el prefijo, se recorre lo que cuelga de él. Hay menos del doble de nodos que de palabras, así que apenas se pasa por nodos que no dan ninguna.' }
	],
	memoria: 'menos de dos nodos por palabra, sin contar la raíz, por largas que sean. En la práctica una rama no copia sus letras: apunta en qué palabra están, dónde empiezan y dónde acaban.',
	usos: [
		'Las tablas de los encaminadores de internet, que guardan principios de direcciones.',
		'Linux lo usa para encontrar en memoria las páginas de un archivo.',
		'Bases de datos que trabajan en memoria, para sus índices.'
	],
	evitar: [
		'Si las palabras son cortas y se parecen mucho: casi no hay nada que comprimir y el trie normal es más sencillo.',
		'Si solo se pregunta por palabras enteras: una tabla hash es más simple.'
	],
	errores: [
		'Olvidar que una palabra puede acabarse a mitad de una rama. También entonces hay que partirla.',
		'Al eliminar, dejar un nodo sin marca y con una sola rama: habría que unirlo.',
		'Quitar un nodo con una sola rama aunque tenga marca de fin: se perdería una palabra.',
		'Llamar PATRICIA a cualquier trie comprimido. Ese nombre es de una versión concreta, que compara los bits de las palabras en lugar de sus letras.'
	]
};
