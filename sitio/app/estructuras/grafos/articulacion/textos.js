import { textosGrafo } from '../../_comun/grafo.js';

const BAJA_EL_ALCANCE = { t: 'Una arista lleva de {v} a {w}, que ya tiene el número {numero}. El alcance de {v} es {antes}. ¿Qué pasa con él?', opciones: ['Baja a {numero}', 'Se queda en {antes}'] };
const SIN_EL = { t: '{w} termina con alcance {alcance}, y {v} es el {numero}. Si {v} falla, ¿qué pasa con {w}?', opciones: ['Pierde el camino a los de antes', 'Sigue teniendo camino'] };
const SIN_ELLA = { t: '{w} termina con alcance {alcance}, y {v} es el {numero}. Si se corta la arista {arista}, ¿queda otro camino entre los dos?', opciones: ['Sí, queda otro', 'No, ninguno'] };
const COMO_QUEDAN = { t: 'Sin {v}, ¿cómo quedan los que tenían camino hasta él?', opciones: ['Partidos en varios trozos', 'Unidos entre sí'] };
const HAY_RODEO = { t: 'Sin la arista {arista}, ¿se puede ir de {de} a {a}?', opciones: ['Sí, por otro camino', 'No, no hay camino'] };

export default {
	...textosGrafo,

	// ---- El recorrido

	'inicio': {
		t: 'Empezamos en {v}, el número {numero}. Al lado apuntamos también su alcance: el número más bajo al que sabe volver. De momento, el suyo.',
		porque: 'Recorremos el grafo en profundidad: siempre hacia alguien nuevo, y atrás cuando no queda nadie. El número dice en qué orden se llegó. El alcance dirá quién tiene otro camino de vuelta, y eso es lo que hace falta para saber qué ocurre cuando algo falla.'
	},
	'otro': {
		t: 'Quedan vértices a los que no llega ningún camino desde los anteriores. Empezamos otra vez en {v}, el número {numero}.'
	},
	'baja': {
		t: 'De {v} pasamos a {w}, que es nuevo: número {numero}. Su alcance empieza siendo {numero}, porque aún no conocemos otra forma de volver.',
		porque: 'La arista por la que se acaba de llegar no cuenta para volver. Lo que se quiere saber es si hay otro camino cuando esa falla.'
	},
	'vuelta': {
		t: 'Otra arista lleva de {v} a {w}, que ya tiene el número {numero}. Es un camino de vuelta: el alcance de {v} baja de {antes} a {numero}.',
		pregunta: BAJA_EL_ALCANCE,
		porque: 'El recorrido no necesita esta arista: por eso se dibuja a trazos, como rodeo. Se apunta el número de {w}, no su alcance, porque el salto termina en {w}: para ir más atrás habría que pasar por él, y si es {w} quien falla, ese camino ya no sirve.'
	},
	'vuelta.igual': {
		t: 'Otra arista lleva de {v} a {w}, el número {numero}. El alcance de {v} ya era {antes}: no mejora.',
		pregunta: BAJA_EL_ALCANCE
	},
	'vuelta.doble': {
		t: 'Hay una segunda arista entre {v} y {w}. Sirve para volver si falla la otra: el alcance de {v} baja de {antes} a {numero}.',
		porque: 'Solo se descarta la arista por la que se llegó, no el vértice. Si se descartara a {w} entero, esta segunda arista no se vería.'
	},

	// ---- Vértices

	'pasa': {
		t: '{w} termina y alcanza el {alcance}, anterior a {v}, que es el {numero}: sabe volver sin él. Y pasando por {w}, {v} también alcanza el {alcance}.',
		caso: 'Hay otro camino',
		pregunta: SIN_EL,
		porque: 'Si {v} falla, por este lado nadie queda separado: hay una arista que lo rodea. El alcance se hereda porque de {v} se puede bajar a {w} y volver por ella.'
	},
	'pasa.igual': {
		t: '{w} termina y alcanza el {alcance}, anterior a {v}, que es el {numero}: sabe volver sin él. El alcance de {v} ya era {antes} y no cambia.',
		caso: 'Hay otro camino',
		pregunta: SIN_EL
	},
	'corta.nada': {
		t: '{w} termina y solo se alcanza a sí mismo. Si {v} falla, {colgados} {n|queda separado|quedan separados} del resto: {v} es un punto de articulación.',
		caso: 'No hay otro camino',
		pregunta: SIN_EL,
		porque: 'Punto de articulación es el vértice que, si falla, parte el grafo. Se reconoce al volver a él: el alcance del que termina no es menor que el número de {v}.'
	},
	'corta.justo': {
		t: '{w} termina y alcanza el {alcance}: justo hasta {v}, no más atrás. Si {v} falla, {colgados} {n|queda separado|quedan separados} del resto: {v} es un punto de articulación.',
		caso: 'Vuelve justo hasta él',
		pregunta: SIN_EL,
		porque: 'Punto de articulación es el vértice que, si falla, parte el grafo. Saber volver hasta {v} no ayuda si es {v} quien falta. Por eso basta con que el alcance sea igual a su número.'
	},
	'corta.otra': {
		t: '{w} termina, y su alcance, {alcance}, tampoco pasa de {v}. Sin {v}, también {colgados} {n|queda separado|quedan separados} del resto. {v} ya estaba señalado.',
		caso: 'Otra vez el mismo',
		porque: 'Un vértice puede separar varias partes a la vez. Se descubre una vez por cada una, pero es un solo punto de articulación.'
	},
	'raiz.primera': {
		t: '{w} termina y volvemos a {v}, donde empezamos. Aquí comparar no sirve, porque no se llegó a {v} desde ningún otro. Contamos sus ramas: una.',
		caso: 'El del principio',
		porque: 'Desde sus ramas no se puede alcanzar un número menor que el de {v}. Con la comparación de los demás, el del principio saldría siempre señalado, aunque no separara a nadie.'
	},
	'raiz.segunda': {
		t: '{w} termina: es la segunda rama que sale de {v}, donde empezamos. De una rama a otra solo se va por {v}: es un punto de articulación.',
		caso: 'El del principio',
		pregunta: { t: '{w} termina, y es la segunda rama que sale de {v}, donde empezamos. ¿Es {v} un punto de articulación?', opciones: ['Sí', 'No'] },
		porque: 'Si hubiera una arista entre las dos ramas, el recorrido habría pasado por ella antes de volver a {v}, y habría salido una sola rama.'
	},
	'raiz.otra': {
		t: '{w} termina: otra rama más que sale de {v}. {v} ya estaba señalado.',
		caso: 'El del principio'
	},
	'raiz.una': {
		t: 'De {v} ha salido una sola rama y no le quedan aristas por mirar. Si {v} falla, la rama sigue entera: no es un punto de articulación.',
		caso: 'El del principio',
		pregunta: { t: 'Hemos terminado con {v}, donde empezamos, y de él ha salido una sola rama. ¿Es un punto de articulación?', opciones: ['Sí', 'No'] }
	},
	'raiz.sola': { t: '{v} no tiene ninguna arista: no une a nadie, así que no es un punto de articulación.' },

	'fin.hay': {
		t: '{n|Punto|Puntos} de articulación: {lista}. Si falla {n|ese vértice|cualquiera de ellos}, el grafo se parte.',
		porque: 'Ha bastado un recorrido. Sin los dos números habría que quitar los vértices de uno en uno y recorrer el grafo entero cada vez.'
	},
	'fin.ninguno': {
		t: 'No hay puntos de articulación: falle el vértice que falle, los demás conservan los caminos que los unían.',
		porque: 'Un grafo de una sola pieza en el que ningún vértice es imprescindible se llama biconexo.'
	},
	'fin.sueltos': { t: 'En este grafo no hay aristas. Ningún vértice une a otros, así que no hay puntos de articulación.' },

	'falla.vertice': { t: 'Imaginamos que {v} falla. Con él {n|deja|dejan} de servir {n} {n|arista|aristas}.' },
	'falla.parte': {
		t: 'Los que tenían camino hasta {v} quedan en {n} trozos sin camino entre ellos: {trozos}. {v} es un punto de articulación.',
		caso: 'Se parte',
		pregunta: COMO_QUEDAN
	},
	'falla.aguanta': {
		t: 'Los que tenían camino hasta {v} siguen unidos entre sí: {trozos}. {v} no es un punto de articulación.',
		caso: 'Aguanta',
		pregunta: COMO_QUEDAN
	},
	'falla.queda': { t: '{v} solo estaba unido a {w}, y {w} a nadie más. No separa a nadie de nadie: {v} no es un punto de articulación.' },
	'falla.suelto': { t: '{v} no tiene ninguna arista. Si falla, a los demás no les cambia nada: no es un punto de articulación.' },

	// ---- Aristas

	'puente': {
		t: '{w} termina y solo se alcanza a sí mismo: para volver a {v} no hay más camino que la arista por la que se llegó. {arista} es un puente.',
		caso: 'No hay otro camino',
		pregunta: SIN_ELLA,
		porque: 'Puente es la arista que, si falla, parte el grafo. Se reconoce al volver por ella: el alcance del que termina, {alcance}, es mayor que el número de {v}, {numero}.'
	},
	'rodeo.justo': {
		t: '{w} termina y alcanza el {alcance}, que es {v}: se puede volver a él por otro camino. La arista {arista} no es un puente.',
		caso: 'Vuelve justo hasta él',
		pregunta: SIN_ELLA,
		porque: 'Aquí falla la arista, no el vértice: {v} sigue en su sitio, y llegar justo hasta él ya vale. Con los puntos de articulación no bastaría.'
	},
	'rodeo': {
		t: '{w} termina y alcanza el {alcance}, anterior a {v}, el {numero}: hay otro camino, y {arista} no es un puente. Pasando por {w}, {v} también alcanza el {alcance}.',
		caso: 'Hay otro camino',
		pregunta: SIN_ELLA,
		porque: 'Esa vuelta y la arista {arista} forman parte de un mismo ciclo. En un ciclo, si se corta una arista, siempre queda ir por el otro lado.'
	},
	'rodeo.igual': {
		t: '{w} termina y alcanza el {alcance}, anterior a {v}, el {numero}: hay otro camino, y {arista} no es un puente. El alcance de {v} sigue en {antes}.',
		caso: 'Hay otro camino',
		pregunta: SIN_ELLA
	},

	'fin.puentes': {
		t: '{n|Puente|Puentes}: {lista}. Si se corta {n|esa arista|cualquiera}, el grafo se parte.',
		porque: 'Las demás aristas están en algún ciclo: si se corta una, queda el rodeo por el resto del ciclo.'
	},
	'fin.todas': {
		t: '{n|La única arista es un puente|Todas las aristas son puentes}: {lista}. No hay ningún ciclo, así que no hay rodeos.',
		porque: 'Sin ciclos se usan las menos aristas posibles para unir los mismos vértices. A cambio, no se puede perder ninguna.'
	},
	'fin.sinPuentes': {
		t: 'No hay puentes: se corte la arista que se corte, siempre queda un rodeo.',
		porque: 'Todas las aristas están en algún ciclo.'
	},
	'fin.sinAristas': { t: 'En este grafo no hay aristas, así que tampoco hay puentes.' },

	'falla.noUnidos': { t: 'Entre {de} y {a} no hay ninguna arista que pueda fallar. Elige dos vértices que estén unidos.' },
	'falla.arista': { t: 'Imaginamos que falla la arista {arista}. Los vértices siguen en su sitio.' },
	'falla.rodeo': {
		t: 'Todavía se puede ir de {de} a {a}: {camino}. La arista {arista} no es un puente.',
		caso: 'Aguanta',
		pregunta: HAY_RODEO
	},
	'falla.doble': {
		t: 'Entre {de} y {a} queda la otra arista, y con ella basta. Ninguna de las dos es un puente.',
		caso: 'Aguanta',
		pregunta: HAY_RODEO
	},
	'falla.puente': {
		t: 'Ya no hay camino entre {de} y {a}. Lo que estaba unido queda en dos trozos: {trozos}. La arista {arista} es un puente.',
		caso: 'Se parte',
		pregunta: HAY_RODEO
	}
};
