import { textosDePalabras } from '../../_comun/palabras.js';

const HAY_RAMA = { t: 'Estamos en {nodo} y toca la {letra}. ¿Se puede seguir?', opciones: ['Sí, hay una rama con esa letra', 'No, falta esa rama'] };
const CREAR = { t: 'Estamos en {nodo} y toca la {letra}. ¿Qué hacemos?', opciones: ['Seguir por la rama que ya existe', 'Crear una rama nueva'] };
const QUE_PASA = { t: '¿Qué pasa ahora con {nodo}?', opciones: ['Se borra: ya no lleva a ninguna palabra', 'Se queda: aún sale alguna rama', 'Se queda: ahí termina otra palabra'] };
const YA_ESTABA = { t: 'No quedan letras de {palabra}. ¿Estaba ya guardada?', opciones: ['No: a su nodo le falta la marca de fin', 'Sí: su nodo tiene la marca de fin'] };
const GUARDADA = { t: 'No quedan letras de {palabra}. ¿Está guardada?', opciones: ['Sí: su nodo tiene la marca de fin', 'No: a su nodo le falta la marca de fin'] };

export default {
	...textosDePalabras,

	// ---- Insertar ----
	'insertar.inicio': {
		t: 'Vamos a guardar {palabra}. Salimos de la raíz y seguimos, letra a letra, la rama que le toca a cada una.',
		porque: 'Cada rama añade una letra. Por eso el camino desde la raíz hasta un nodo se lee como un texto, y la raíz es el texto sin ninguna letra.'
	},
	'insertar.sigue': {
		t: 'De {nodo} ya sale una rama con la {letra}. La aprovechamos y llegamos a {siguiente} sin crear nada.',
		porque: 'Las palabras que empiezan igual comparten esa parte del camino. Es lo que ahorra sitio en un trie.',
		pregunta: CREAR
	},
	'insertar.crea': {
		t: 'De {nodo} no sale ninguna rama con la {letra}. La creamos, con un nodo nuevo al final: {siguiente}.',
		porque: 'De un nodo sale, como mucho, una rama por letra. Solo se crea si falta; si ya existiera, se compartiría.',
		pregunta: CREAR
	},
	'insertar.resto': { t: '{nodo} acaba de nacer y no tiene ramas, así que la de la {letra} también hay que crearla.' },
	'insertar.marca': {
		t: 'No quedan letras. A {nodo} le ponemos la marca de fin, el contorno doble: ahí termina una palabra.',
		porque: 'Sin la marca no habría forma de saber si {palabra} está guardada o si es solo el principio de otra más larga.'
	},
	'insertar.soloMarca': {
		t: 'No quedan letras y el camino ya existía entero. Solo hay que poner en {nodo} la marca de fin, el contorno doble.',
		caso: 'Sin nodos nuevos',
		porque: 'Hasta ahora ese nodo solo era un lugar de paso hacia alguna palabra más larga. Con la marca es, además, el final de una palabra.',
		pregunta: YA_ESTABA
	},
	'insertar.repetida': {
		t: 'No quedan letras y {nodo} ya tiene la marca de fin: la palabra estaba guardada. No cambia nada.',
		caso: 'Ya estaba',
		pregunta: YA_ESTABA
	},

	// ---- Seguir una palabra ----
	'seguir': { t: 'De {nodo} sale una rama con la {letra}: llegamos a {siguiente}.', pregunta: HAY_RAMA },

	// ---- Buscar ----
	'buscar.inicio': { t: 'Buscamos {palabra}. Salimos de la raíz y seguimos la rama de cada letra.' },
	'buscar.falta': {
		t: 'De {nodo} no sale ninguna rama con la {letra}: {palabra} no está, y no hace falta mirar nada más.',
		caso: 'Falta una rama',
		porque: 'Al guardar una palabra se crean todas sus ramas. Si falta una sola, es que nunca se guardó.',
		pregunta: HAY_RAMA
	},
	'buscar.prefijo': {
		t: 'El camino existe, pero a {nodo} le falta la marca de fin, el contorno doble. Es solo un prefijo: el principio de alguna palabra más larga.',
		caso: 'Solo un prefijo',
		pregunta: GUARDADA
	},
	'buscar.si': {
		t: 'No quedan letras y {nodo} tiene la marca de fin, el contorno doble: está guardada. Letras leídas: {letras}.',
		caso: 'Encontrada',
		porque: 'El trabajo depende de lo larga que sea la palabra que se busca, no de cuántas haya guardadas.',
		pregunta: { t: 'No quedan letras y estamos en {nodo}. ¿Está guardada?', opciones: ['Sí: tiene la marca de fin', 'No: le falta la marca de fin'] }
	},

	// ---- Autocompletar ----
	'completar.inicio': { t: '¿Qué palabras empiezan por {palabra}? Primero seguimos esas letras desde la raíz.' },
	'completar.falta': {
		t: 'De {nodo} no sale ninguna rama con la {letra}: ninguna palabra guardada empieza por {palabra}.',
		caso: 'Falta una rama',
		pregunta: HAY_RAMA
	},

	// ---- Eliminar ----
	'eliminar.inicio': { t: 'Vamos a eliminar {palabra}. Primero hay que llegar hasta su último nodo.' },
	'eliminar.poda': {
		t: 'De {nodo} no sale ninguna rama y no tiene marca de fin: ya no lleva a ninguna palabra. Lo borramos y volvemos un nodo atrás.',
		pregunta: QUE_PASA
	},
	'eliminar.masRamas': {
		t: 'De {nodo} aún sale alguna rama, que lleva a otra palabra. Se queda, y también todo lo que hay antes.',
		porque: 'Si se borrara, esa otra palabra se quedaría sin camino desde la raíz.',
		pregunta: QUE_PASA
	},
	'eliminar.otroFin': {
		t: '{nodo} tiene marca de fin: ahí termina otra palabra. Se queda, y también todo lo que hay antes.',
		pregunta: QUE_PASA
	},
	'eliminar.raiz': { t: 'Hemos vuelto a la raíz, que nunca se borra. No queda ni rastro de {palabra}.' }
};
