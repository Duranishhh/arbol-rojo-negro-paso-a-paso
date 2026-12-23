import { textosGrafo } from '../../_comun/grafo.js';

const VECINO = {
	t: 'Desde {actual}, que es {color}, miramos a {vecino}. ¿Qué toca?',
	opciones: ['Pintarlo del color contrario', 'Nada: los colores ya son distintos', 'Parar: los dos tienen el mismo color']
};
const COLA_VACIA = {
	t: 'La cola se ha quedado vacía. ¿Qué toca?',
	opciones: ['Terminar: dos colores bastan', 'Terminar: dos colores no bastan', 'Seguir por un vértice sin pintar']
};

export default {
	...textosGrafo,
	'grafo.bucle': {
		t: 'Una arista sale de {vertice} y vuelve a {vertice}. Se llama bucle.',
		porque: 'Con un bucle, {vertice} es vecino de sí mismo. Comprueba ahora si bastan dos colores.'
	},
	'bucle.ya': { t: '{vertice} ya tenía un bucle: no se añade otro.' },
	'bucle.noHay': { t: '{vertice} no tiene ninguna arista consigo mismo que cortar.' },
	'bucle.cortar': { t: 'Se corta el bucle de {vertice}.' },

	'inicio': {
		t: 'Queremos pintar con dos colores sin que ninguna arista una dos iguales. Empezamos por {origen}: lo pintamos de azul y entra en la cola.',
		porque: 'El primer color da igual: si un reparto sirve, el mismo con los colores cambiados también. En la cola esperan los vértices pintados cuyos vecinos aún no hemos mirado.'
	},
	'sale': {
		t: 'Sale {actual} de la cola. Es {color}, así que sus vecinos tienen que ser {contrarios}. {n|Queda|Quedan} {n} {n|arista suya|aristas suyas} por comprobar.',
		porque: 'Cada arista une dos vértices y basta con mirarla una vez, desde el que salga antes de la cola.'
	},
	'sale.nada': { t: 'Sale {actual} de la cola. Sus aristas ya se comprobaron desde el otro extremo: no queda nada que mirar.' },
	'sale.solo': { t: 'Sale {actual} de la cola. No tiene vecinos, así que cualquier color le vale.' },
	'vecino.nuevo': {
		t: '{vecino} está sin pintar: le toca {contrario}, el color contrario al de {actual}, y entra en la cola.', pregunta: VECINO,
		porque: 'No hay elección: una vez pintado el primero, los demás colores de su parte del grafo vienen obligados.'
	},
	'vecino.bien': {
		t: '{vecino} ya estaba pintado de {contrario} y {actual} es {color}. Son distintos: la arista cumple.', pregunta: VECINO
	},
	'vecino.choca': {
		t: '{vecino} ya estaba pintado de {color}, igual que {actual}. La arista une dos iguales: dos colores no bastan.', pregunta: VECINO,
		porque: 'Repintar no sirve: los dos colores venían obligados desde el primer vértice de esta parte. Ahora buscamos la causa.'
	},
	'vecino.bucle': {
		t: '{actual} es vecino de sí mismo. Necesitaría un color distinto del suyo, y eso es imposible.', caso: 'Bucle'
	},
	'fin.bucle': {
		t: 'El grafo no es bipartito: un solo bucle basta para impedirlo.',
		porque: 'Bipartito quiere decir que los vértices se pueden repartir en dos grupos y que toda arista va de un grupo al otro. Un bucle nunca sale de su grupo.'
	},

	'ciclo.sube': { t: 'Buscamos la causa volviendo atrás: {a} recibió su color desde {desdeA}, y {b}, desde {desdeB}.' },
	'ciclo.sigue': { t: 'Seguimos hacia atrás: {a} recibió su color desde {desdeA}, y {b}, desde {desdeB}.' },
	'ciclo.junta': { t: '{a} y {b} recibieron su color del mismo vértice, {desdeA}. Ahí se juntan los dos caminos.' },
	'ciclo.impar': {
		t: 'Con la arista entre {a} y {b} se cierra un ciclo, un camino que vuelve a su inicio. Tiene {n} vértices, un número impar.',
		porque: 'Al recorrerlo, los colores se alternan. Con un número impar de vértices, el último repite el color del primero, y los dos son vecinos.'
	},
	'fin.no': {
		t: 'El grafo no es bipartito: en un ciclo impar, dos vecinos acaban siempre con el mismo color.',
		porque: 'Bipartito quiere decir que los vértices se reparten en dos grupos y toda arista va de un grupo al otro. Un solo ciclo impar lo impide, así que no hace falta mirar el resto.'
	},

	'otra.parte': {
		t: 'La cola está vacía, pero {n|queda|quedan} sin pintar {faltan}. No hay camino hasta {nuevo}: lo pintamos de azul y empezamos otra vez desde él.', pregunta: COLA_VACIA,
		porque: 'Ninguna arista une esta parte con las anteriores. Por eso su primer color también se puede elegir libremente.'
	},
	'fin.si': {
		t: 'La cola está vacía y no queda nadie sin pintar. Ninguna arista une dos iguales: el grafo es bipartito.', pregunta: COLA_VACIA,
		porque: 'Bipartito quiere decir que los vértices se reparten en dos grupos y toda arista va de un grupo al otro. Los grupos son los dos colores.'
	},
	'columnas': { t: 'Ponemos cada color en su columna. Es el mismo grafo, y {n|su única arista cruza|todas sus aristas cruzan} de un lado al otro.' },
	'columnas.sueltos': { t: 'Ponemos cada color en su columna. No hay aristas, así que cualquier reparto valdría.' }
};
