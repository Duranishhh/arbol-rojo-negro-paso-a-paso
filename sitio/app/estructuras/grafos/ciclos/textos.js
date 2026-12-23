import { textosGrafo } from '../../_comun/grafo.js';

// Aquí las aristas repetidas y los bucles se admiten, así que esas dos negativas no hacen falta.
const { 'grafo.bucle': _bucle, 'grafo.yaUnidos': _yaUnidos, 'grafo.arista': _arista, ...comunes } = textosGrafo;

const CIERRA_UN_CICLO = {
	t: 'Estamos en {actual} y toca mirar {arista}. Por {vecino} ya hemos pasado. ¿Cierra un ciclo esa arista?',
	opciones: ['Sí, cierra un ciclo', 'No, se sigue buscando']
};

export default {
	...comunes,
	'grafo.cortar': { t: 'Se corta una arista de {de} a {a}.' },
	'grafo.noUnidos': { t: 'No hay ninguna arista de {de} a {a} que cortar.' },

	// ---- Unir

	'bucle.nuevo': { t: 'Una arista sale de {de} y vuelve al mismo {de}. A eso se le llama bucle.' },
	'bucle.ya': { t: '{de} ya tiene un bucle: no se añade otro.' },
	'aristas.nueva': { t: 'Una arista une {de} con {a}: ahora son vecinos.' },
	'aristas.segunda': { t: 'Otra arista une {de} con {a}. Ya son dos: se puede ir por una y volver por la otra.' },
	'aristas.ya': { t: '{de} y {a} ya tienen dos aristas entre ellos: no se añade otra.' },
	'flechas.nueva': { t: 'Una flecha va de {de} a {a}. Solo se puede seguir en ese sentido.' },
	'flechas.ya': { t: 'Ya hay una flecha de {de} a {a}: no se añade otra.' },

	// ---- Lo común

	'vacio': { t: 'No hay vértices, así que tampoco hay ciclos.' },
	'otro': {
		t: '{quedan|Queda|Quedan} {quedan} {quedan|vértice|vértices} sin ver, y aún podría aparecer un ciclo. Empezamos otra vez, ahora por {v}.',
		porque: 'Desde un vértice no siempre se llega a todos los demás. Si se olvidan los que quedan, se puede dar por bueno un grafo que tiene un ciclo en otra parte.'
	},
	'ultimo': { t: '{actual} está terminado: no le queda ninguna arista por mirar. Por aquí no había ningún ciclo.' },
	'ciclo.entero': {
		t: 'El camino en curso, de {principio} a {final}, y la arista que lo cierra forman el ciclo: {ciclo}.',
		porque: 'Con un ciclo basta para responder, así que la búsqueda acaba aquí. En el grafo puede haber otros que no se han buscado.'
	},
	'ciclo.conCola': {
		t: 'El ciclo empieza en {principio}: {ciclo}. Del camino {cuantos|queda|quedan} fuera {antes}: solo {cuantos|sirvió|sirvieron} para llegar hasta él.',
		porque: 'Para sacarlo se recorre hacia atrás el camino en curso, hasta dar con el vértice al que vuelve la última arista. Lo anterior no forma parte del ciclo.'
	},
	'ciclo.bucle': {
		t: 'Hay una arista que sale de {v} y vuelve al mismo {v}. Es un ciclo ella sola, el más corto que existe.',
		caso: 'Bucle'
	},

	// ---- Sin flechas

	'aristas.inicio': {
		t: 'Buscamos un ciclo: un camino que vuelva a su punto de partida sin repetir ninguna arista. Empezamos por {v}.',
		porque: 'Avanzaremos mientras haya vértices nuevos y, cuando no los haya, volveremos atrás. Los vecinos se miran por orden alfabético.'
	},
	'aristas.avanza': {
		t: 'Desde {actual} seguimos por {arista} hasta {vecino}, que es nuevo. Recordamos que esa es su arista de llegada.'
	},
	'aristas.llegada': {
		t: '{arista} lleva a {vecino}, ya visitado, pero es la arista por la que acabamos de llegar. Ir y volver por ella no es un ciclo. En adelante, las de llegada las saltaremos.',
		caso: 'Arista de llegada',
		pregunta: CIERRA_UN_CICLO,
		porque: 'Sin flechas, cada arista se ve desde sus dos extremos. Si la de llegada contase, dos vértices unidos ya parecerían un ciclo.'
	},
	'aristas.cierra': {
		t: '{arista} lleva a {vecino}, ya visitado, y no es la arista por la que llegamos a {actual}. Hay otra forma de volver: es un ciclo.',
		caso: 'Cierra un ciclo',
		pregunta: CIERRA_UN_CICLO,
		porque: 'De {vecino} a {actual} ya se llegaba por el camino en curso. Con esta arista se vuelve a {vecino} sin desandar nada.'
	},
	'aristas.cierraPareja': {
		t: 'Entre {actual} y {vecino} hay otra arista, distinta de la que usamos para llegar. Se va por una y se vuelve por la otra: es un ciclo.',
		caso: 'Dos aristas',
		porque: 'Por eso se recuerda la arista de llegada, y no solo de qué vértice se viene. Mirando nada más el vértice, este ciclo se pasaría por alto.'
	},
	'aristas.vuelve': { t: '{actual} está terminado: aparte de la de llegada, no le quedan aristas por mirar. Volvemos a {padre}.' },
	'aristas.fin': {
		t: 'Todos los vértices están terminados y ninguna arista ha cerrado un camino: en este grafo no hay ciclos.',
		porque: 'Se puede comprobar contando. Sin ciclos, las aristas son siempre los vértices menos las partes separadas. Aquí, {vertices} − {partes} = {aristas}.'
	},

	// ---- Con flechas

	'flechas.inicio': {
		t: 'Buscamos un ciclo: un camino que siga las flechas y vuelva a su punto de partida. Entramos en {v}, que pasa a estar en curso.',
		porque: 'Cada vértice estará de una de estas tres maneras: sin ver; en curso, si hemos entrado y le quedan flechas por mirar; o terminado, si ya se han mirado todas.'
	},
	'flechas.avanza': { t: 'La flecha {arista} lleva a {vecino}, que está sin ver. Entramos, y ahora también {vecino} está en curso.' },
	'flechas.terminado': {
		t: '{vecino} ya está terminado: se miró todo lo que se alcanza desde él, y {actual} no estaba. {arista} no cierra ningún ciclo.',
		caso: 'Ya terminado',
		pregunta: CIERRA_UN_CICLO,
		porque: 'Un vértice solo se termina cuando está terminado todo lo que se alcanza desde él. Como {actual} sigue en curso, desde {vecino} no se puede volver a {actual}.'
	},
	'flechas.cierra': {
		t: '{vecino} sigue en curso: desde él hemos venido hasta {actual}. {arista} nos devuelve a {vecino} y cierra un ciclo.',
		caso: 'Sigue en curso',
		pregunta: CIERRA_UN_CICLO,
		porque: 'Los vértices en curso forman un camino que acaba en {actual}. Una flecha hacia cualquiera de ellos vuelve sobre ese camino.'
	},
	'flechas.vuelve': { t: '{actual} está terminado: no le quedan flechas por mirar. Volvemos a {padre}, que sigue en curso.' },
	'flechas.fin': {
		t: 'Todos los vértices están terminados y ninguna flecha ha vuelto a uno en curso: en este grafo no hay ciclos.',
		porque: 'Cuando no hay ciclos, los vértices se pueden poner en fila de modo que todas las flechas apunten hacia delante. Es lo que hace falta para ordenar tareas.'
	}
};
