import { textosGrafo } from '../../_comun/grafo.js';

const QUE_CLASE = { t: 'En {vecino} ya habíamos entrado. Estamos en {actual} y toca la arista {arista}. ¿De qué clase es?' };

export default {
	...textosGrafo,
	'vacio': { t: 'No hay vértices, así que no hay nada que recorrer.' },

	// ---- Recursivo

	'inicio': {
		t: 'Entramos en {v}: es el momento {momento}. Lo apuntamos en la pila, donde están los que siguen a medias. Miraremos sus vecinos por orden alfabético.',
		porque: 'Cada entrada y cada salida gastan un momento del reloj. Junto a cada vértice se apunta cuándo se entró y cuándo se salió: así se sabe después qué ocurrió dentro de qué.'
	},
	'baja': {
		t: 'Desde {actual} entramos en {vecino}, que es nuevo: momento {momento}. {actual} se queda en la pila, a medias.',
		porque: 'Los demás vecinos de {actual}, si los hay, tendrán que esperar. Siempre continúa el último en el que se entró, y por eso se llega tan hondo tan deprisa.',
		pregunta: { t: 'Estamos en {actual}. ¿En qué vértice se entra ahora?' }
	},
	'conocidos': {
		t: '{actual} mira a {vistos}. Ahí ya se ha entrado, así que se pasa de largo.',
		porque: 'Sin apuntar en cuáles se ha entrado, bastaría un ciclo para dar vueltas sin fin.'
	},
	'sale': {
		t: 'A {actual} no le queda ningún vecino por mirar: salimos, momento {momento}. Volvemos a {padre}, que sigue donde se quedó.',
		porque: 'La pila sabe a quién hay que volver: al que está justo debajo, que es quien nos trajo hasta aquí. También recuerda qué vecinos le faltan por mirar.',
		pregunta: { t: 'Estamos en {actual} y no le queda ningún vecino nuevo. ¿Qué toca?' }
	},
	'sale.ultimo': { t: 'A {actual} no le queda ningún vecino por mirar: salimos, momento {momento}. La pila se ha quedado vacía.' },
	'otro': {
		t: 'Quedan vértices en los que no se ha entrado. Empezamos otra vez desde uno de ellos, {v}: momento {momento}.',
		pregunta: { t: 'La pila está vacía, pero quedan vértices sin visitar. ¿Qué toca?' }
	},

	'fin.todos': {
		t: 'No queda nada en la pila y se ha pasado por todos los vértices. Las aristas marcadas forman un árbol que sale de {origen}.',
		porque: 'Cada arista marcada lleva de un vértice ya visitado a uno nuevo. Como en cada uno se entra una sola vez, ninguna puede cerrar un ciclo: es un árbol.'
	},
	'fin.solo': { t: 'No queda nada en la pila. {origen} es el único vértice: no había a dónde ir.' },
	'fin.faltan': { t: 'No queda nada en la pila. Sin visitar: {faltan}. Desde {origen} no hay ningún camino que lleve hasta ahí.' },
	'fin.bosque': {
		t: 'Ya se ha entrado y salido de todos los vértices. Hubo que empezar {arboles} veces, y cada una deja su propio árbol.',
		porque: 'A varios árboles juntos se les llama bosque. Si el grafo no es dirigido, sale uno por cada parte separada.'
	},

	// ---- Con una pila

	'pila.inicio': { t: 'Apilamos {origen}. Mientras quede algo en la pila, sacaremos siempre el de arriba.' },
	'pila.visita': {
		t: 'Sacamos el de arriba, {actual}. No se había visitado: lo visitamos ahora.',
		porque: 'De una pila sale primero el último que entró. Ese es el más reciente, así que el recorrido se aleja todo lo que puede antes de volver a los que esperan debajo.',
		pregunta: { t: 'En la pila hay vértices que esperan turno. ¿Cuál se visita ahora?' }
	},
	'pila.apila': {
		t: 'Apilamos los vecinos de {actual} sin visitar: {apilados}. Apilar todavía no es visitar: es apuntar que se puede ir desde {actual}.',
		porque: 'Los que ya esperaban quedan debajo. Lo último que se ha descubierto será lo primero en salir.'
	},
	'pila.otraVez': {
		t: 'Apilamos los vecinos de {actual} sin visitar: {apilados}. {cuantos|Queda repetido, porque ya esperaba|Quedan repetidos, porque ya esperaban} más abajo: {repetidos}.',
		caso: 'Repetido',
		porque: 'Estar apilado no es estar visitado, así que se vuelve a apilar. Si se quedase solo donde estaba, más abajo, le tocaría tarde y el recorrido dejaría de ir en profundidad.'
	},
	'pila.nada': { t: '{actual} no tiene vecinos sin visitar: no se apila nada. Seguimos con lo que queda en la pila.' },
	'pila.nadaMas': { t: '{actual} no tiene vecinos sin visitar: no se apila nada. Y en la pila ya no espera nadie.' },
	'pila.sobra': {
		t: 'Arriba está {sobran}, pero ya se visitó por otro camino. Sobra: se saca y se descarta.',
		caso: 'Ya visitado',
		pregunta: { t: 'El de arriba es {sobran}. ¿Qué hacemos con él?', opciones: ['Visitarlo', 'Descartarlo'] }
	},
	'pila.sobran': { t: 'Los {cuantos} de arriba sobran, porque ya se visitaron por otro camino: {sobran}. Se sacan uno tras otro y se descartan.', caso: 'Ya visitados' },

	// ---- Tipos de arista

	'clase.inicio': {
		t: 'Entramos en {v}, momento {momento}. A cada arista que miremos le pondremos nombre según cómo esté el vértice al que lleva.',
		porque: 'Un vértice puede estar de tres maneras: nuevo, si no se ha entrado en él; abierto, si se ha entrado pero no se ha salido; terminado, si ya se ha salido.'
	},
	'clase.arbol': {
		t: '{vecino} es nuevo: {arista} es una arista de árbol, porque por ella entramos en {vecino}. Momento {momento}.',
		caso: 'De árbol'
	},
	'clase.atras': {
		t: '{vecino} sigue abierto: hemos bajado desde él hasta {actual}. {arista} vuelve hacia atrás y cierra un ciclo.',
		caso: 'Hacia atrás', pregunta: QUE_CLASE,
		porque: 'De {vecino} a {actual} se llega por aristas de árbol. Con esta se puede volver, así que hay un ciclo. Es la forma habitual de descubrirlos.'
	},
	'clase.delante': {
		t: 'De {vecino} ya salimos, y entramos en él después que en {actual}: colgaba de {actual}. {arista} es un atajo hacia delante.',
		caso: 'Hacia delante', pregunta: QUE_CLASE,
		porque: 'Se entró en {actual} en el momento {momentoActual} y en {vecino} en el {momentoVecino}. La barra de {vecino} queda entera dentro de la de {actual}: ya se había llegado a él dando un rodeo.'
	},
	'clase.cruzada': {
		t: 'De {vecino} salimos antes de entrar en {actual}: ninguno cuelga del otro. {arista} es una arista cruzada.',
		caso: 'Cruzada', pregunta: QUE_CLASE,
		porque: 'Se entró en {vecino} en el momento {momentoVecino} y en {actual} en el {momentoActual}. Sus barras no se tocan: están en ramas distintas, o en árboles distintos.'
	},
	'clase.sale': { t: 'No quedan aristas por mirar desde {actual}: salimos, momento {momento}. Volvemos a {padre}.' },
	'clase.saleSinFlechas': {
		t: 'No quedan aristas por mirar desde {actual}: salimos, momento {momento}. Volvemos a {padre}.',
		porque: 'Sin flechas, cada arista aparece dos veces, una desde cada extremo, y el nombre se lo pone la primera. Por eso la de {padre} a {actual}, por la que se llegó, no cuenta como vuelta atrás.'
	},
	'clase.ultimo': { t: 'No quedan aristas por mirar desde {actual}: salimos, momento {momento}. No queda nadie abierto.' },
	'clase.otro': { t: 'En {v} no se ha entrado todavía: empezamos otra vez desde ahí, momento {momento}. Será otro árbol.' },
	'clase.finCiclo': {
		t: 'Todas las aristas tienen nombre. {atras|Va|Van} hacia atrás: {atrasadas}. Eso quiere decir que en el grafo hay algún ciclo.',
		porque: 'Los nombres dependen de por dónde se empiece y del orden en que se miren los vecinos. Lo que no cambia es si hay alguna hacia atrás: la hay siempre que el grafo tenga un ciclo.'
	},
	'clase.finSinAristas': { t: 'Ya hemos salido de todos los vértices. No había ninguna arista a la que poner nombre, así que tampoco hay ciclos.' },
	'clase.finLimpio': {
		t: 'Todas las aristas tienen nombre y ninguna va hacia atrás: en este grafo no hay ciclos.',
		porque: 'Si hubiera un ciclo, al recorrerlo se llegaría a algún vértice todavía abierto, y esa arista iría hacia atrás.'
	}
};
