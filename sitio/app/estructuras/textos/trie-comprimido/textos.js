import { textosDePalabras } from '../../_comun/palabras.js';

const COMPARAR = {
	t: 'Estamos en {nodo} y queda por leer {resto}. ¿Qué rama encontramos?',
	opciones: ['Una que coincide entera', 'Una que empieza igual y luego se separa', 'Una más larga: la palabra se acaba a la mitad', 'Ninguna empieza por esa letra']
};
const YA_ESTABA = { t: 'No quedan letras de {palabra}. ¿Estaba ya guardada?', opciones: ['No: a su nodo le falta la marca de fin', 'Sí: su nodo tiene la marca de fin'] };
const GUARDADA = { t: 'No quedan letras de {palabra}. ¿Está guardada?', opciones: ['Sí: su nodo tiene la marca de fin', 'No: a su nodo le falta la marca de fin'] };
const QUE_PASA = {
	t: '¿Qué pasa ahora con {nodo}?',
	opciones: ['Se borra: ya no lleva a ninguna palabra', 'Se quita: la rama que llega y la que sale se unen en una', 'Se queda como está']
};

export default {
	...textosDePalabras,

	// ---- Seguir una palabra ----
	'seguir': { t: 'De {nodo} sale una rama con {trozo}, justo lo que toca leer ahora. La recorremos entera y llegamos a {siguiente}.', pregunta: COMPARAR },

	// ---- Insertar ----
	'insertar.inicio': {
		t: 'Vamos a guardar {palabra}. Salimos de la raíz y seguimos las ramas que coinciden con sus letras.',
		porque: 'Aquí una rama puede llevar varias letras. Aparte de la raíz, solo se ponen nodos donde termina una palabra o donde varias se separan.'
	},
	'insertar.cuelga': {
		t: 'De {nodo} no sale ninguna rama que empiece por {letra}. Creamos una sola, con todo lo que falta: {resto}.',
		caso: 'Rama nueva',
		porque: 'Aunque falten muchas letras, basta una rama y un nodo final con su marca. En un trie normal haría falta un nodo por letra.',
		pregunta: COMPARAR
	},
	'insertar.separa': {
		t: 'La rama {trozo} coincide en {iguales}. Después, la palabra sigue con la {letra} y la rama, con la {otra}.',
		caso: 'Se separan',
		pregunta: COMPARAR
	},
	'insertar.corta': {
		t: 'La rama {trozo} coincide en {iguales} y ahí la palabra se acaba, a mitad de la rama.',
		caso: 'Se acaba a la mitad',
		pregunta: COMPARAR
	},
	'insertar.parte': {
		t: 'Partimos {trozo} en dos, {primera} y {segunda}, y ponemos un nodo nuevo en el corte: {nodo}.',
		porque: 'Una palabra solo puede terminar o separarse de otra en un nodo. Si ese punto cae a mitad de una rama, hay que crear el nodo.'
	},
	'insertar.otraRama': { t: 'Del nodo nuevo, {nodo}, sale otra rama con lo que falta de la palabra: {resto}. Su último nodo lleva la marca de fin.', caso: 'Se separan' },
	'insertar.marcaMedio': { t: 'La palabra termina justo en el nodo nuevo, {nodo}. Le ponemos la marca de fin y no hay que crear nada más.', caso: 'Se acaba a la mitad' },
	'insertar.soloMarca': {
		t: 'No quedan letras y {nodo} ya existía, porque ahí se separaban otras palabras. Solo hay que ponerle la marca de fin.',
		caso: 'Sin nodos nuevos',
		pregunta: YA_ESTABA
	},
	'insertar.repetida': { t: 'No quedan letras y {nodo} ya tiene la marca de fin: la palabra estaba guardada. No cambia nada.', caso: 'Ya estaba', pregunta: YA_ESTABA },

	// ---- Buscar ----
	'buscar.inicio': { t: 'Buscamos {palabra}. Salimos de la raíz y seguimos las ramas que coinciden con sus letras.' },
	'buscar.falta': {
		t: 'De {nodo} no sale ninguna rama que empiece por {letra}: {palabra} no está.',
		caso: 'Falta una rama',
		pregunta: COMPARAR
	},
	'buscar.separa': {
		t: 'La rama {trozo} coincide en {iguales}, pero luego tiene una {otra} y la palabra pide una {letra}. No está.',
		caso: 'Se separan',
		porque: 'De un nodo no salen dos ramas que empiecen igual. Si esta no sirve, no hay otra que probar.',
		pregunta: COMPARAR
	},
	'buscar.corta': {
		t: 'La palabra se acaba en {iguales}, a mitad de la rama {trozo}. Ahí no hay ningún nodo, así que no está guardada.',
		caso: 'Se acaba a la mitad',
		porque: 'Es solo un prefijo, el principio de alguna palabra más larga. Si estuviera guardada, tendría su nodo con la marca de fin.',
		pregunta: COMPARAR
	},
	'buscar.sinMarca': {
		t: 'No quedan letras, pero {nodo} no tiene marca de fin: solo es el punto donde se separan otras palabras.',
		caso: 'Solo un prefijo',
		pregunta: GUARDADA
	},
	'buscar.si': {
		t: 'No quedan letras y {nodo} tiene la marca de fin: está guardada. Letras leídas: {letras}.',
		caso: 'Encontrada',
		porque: 'Se leen las mismas letras que en un trie normal. Lo que se ahorra es pasar por tantos nodos.',
		pregunta: GUARDADA
	},

	// ---- Autocompletar ----
	'completar.inicio': { t: '¿Qué palabras empiezan por {palabra}? Primero seguimos esas letras desde la raíz.' },
	'completar.falta': {
		t: 'De {nodo} no sale ninguna rama que empiece por {letra}: ninguna palabra guardada empieza por {palabra}.',
		caso: 'Falta una rama',
		pregunta: COMPARAR
	},
	'completar.separa': {
		t: 'La rama {trozo} coincide en {iguales}, pero luego tiene una {otra} en vez de una {letra}. Ninguna palabra empieza por {palabra}.',
		caso: 'Se separan',
		pregunta: COMPARAR
	},
	'completar.corta': {
		t: 'El prefijo se acaba a mitad de la rama {trozo}. No importa: todas las palabras que empiezan así pasan por ella y llegan a {siguiente}.',
		caso: 'Se acaba a la mitad',
		pregunta: COMPARAR
	},

	// ---- Eliminar ----
	'eliminar.inicio': { t: 'Vamos a eliminar {palabra}. Primero hay que llegar hasta su nodo.' },
	'eliminar.hoja': {
		t: 'De {nodo} no sale ninguna rama: ya no lleva a ninguna palabra. Lo borramos junto con su rama, {trozo}.',
		pregunta: QUE_PASA
	},
	'eliminar.une': {
		t: '{nodo} no tiene marca y de él solo sale una rama: ya no separa nada. Al quitarlo, {primera} y {segunda} se unen en {trozo}.',
		caso: 'Unir',
		porque: 'El nodo anterior conserva el mismo número de ramas. Por eso el arreglo termina aquí y no hay que seguir hacia atrás.',
		pregunta: QUE_PASA
	},
	'eliminar.masRamas': {
		t: 'De {nodo} sale más de una rama: ahí se separan otras palabras. Se queda como está.',
		pregunta: QUE_PASA
	},
	'eliminar.otroFin': { t: '{nodo} tiene marca de fin: ahí termina otra palabra. Se queda como está.', pregunta: QUE_PASA },
	'eliminar.raiz': { t: 'Hemos vuelto a la raíz, que nunca se quita. No queda ni rastro de {palabra}.' },

	'vaciar.nada': { t: 'Ya estaba vacío: solo está la raíz, que nunca se quita.' },

	// ---- Comparar con el trie normal ----
	'desplegar.inicio': { t: 'Palabras guardadas: {palabras}. Nodos que hacen falta aquí, con la raíz: {nodos}.' },
	'desplegar.abre': {
		t: 'Un trie normal lleva una sola letra en cada rama: necesitaría {total} nodos. {ahorro|El|Los} de trazo discontinuo solo {ahorro|está|están} de paso.',
		porque: 'En un nodo de paso no termina ninguna palabra ni se separan dos. Quien llega a él solo puede seguir hacia delante.'
	},
	'desplegar.cierra': {
		t: 'Sin nodos de paso, las letras seguidas se juntan en una sola rama y se leen las mismas palabras. Nodos que nos ahorramos: {ahorro}.',
		porque: 'Por largas que sean las palabras, sin contar la raíz siempre hay menos nodos que el doble de palabras.'
	},
	'desplegar.igual': { t: 'Todas las ramas llevan una sola letra. Un trie normal sería idéntico, también con {total} nodos.' }
};
