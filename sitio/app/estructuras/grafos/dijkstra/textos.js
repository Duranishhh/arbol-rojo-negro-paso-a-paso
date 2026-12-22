import { textosGrafo } from '../../_comun/grafo.js';

// Al unir dos vértices ya unidos aquí se cambia el peso, y se cuenta de otra forma.
const { 'grafo.yaUnidos': _, ...deGrafo } = textosGrafo;

const DECIDIR = { t: 'Hasta ahora se llegaba a {vecino} con {antes}. Por {actual} serían {total}. ¿Qué toca?', opciones: ['Apuntar el camino nuevo', 'Dejarlo como estaba'] };

export default {
	...deGrafo,
	'peso.cambia': { t: '{de} y {a} ya estaban unidos: su arista pasa de pesar {antes} a pesar {peso}.' },
	'peso.igual': { t: '{de} y {a} ya estaban unidos por una arista de peso {peso}. No cambia nada.' },

	'inicio': {
		t: 'Salimos de {origen}: su distancia es 0 y entra en la cola. A los demás todavía no sabemos llegar: su distancia es infinita (∞).',
		porque: 'La distancia de un vértice es la suma de los pesos de las aristas por las que se pasa. Empieza en infinito para que cualquier camino que aparezca sea mejor.'
	},
	'sale.origen': {
		t: 'Sale {actual}, el único que esperaba. Su distancia, {distancia}, ya es definitiva: a partir de aquí no se vuelve a tocar.',
		porque: 'Al origen se llega sin recorrer nada, porque ya estamos en él. Si ningún peso es negativo, eso no se puede mejorar.'
	},
	'sale': {
		t: 'Sale {actual} con distancia {distancia}: nadie en la cola está más cerca del origen. Esa distancia ya es definitiva.',
		porque: 'Cualquier camino hasta {actual} que no se haya probado pasa antes por alguien que sigue esperando, y todos están a {distancia} o más. Si ningún peso es negativo, seguir desde ahí nunca sale más barato.',
		pregunta: { t: '¿Quién sale ahora de la cola y se queda para siempre con la distancia que tiene?' }
	},
	'sale.empate': {
		t: 'Sale {actual} con distancia {distancia}, que ya es definitiva. Hay empate con {iguales}: cualquiera podía salir ahora.',
		porque: 'Si ningún peso es negativo, el orden no cambia el resultado: llegar a {actual} dando un rodeo por un empatado costaría {distancia} más el peso de otra arista.'
	},
	'sale.ultimo': {
		t: 'Sale {actual}, el único que esperaba. Su distancia, {distancia}, ya es definitiva.',
		porque: 'Los caminos que pasan por los vértices definitivos ya se han probado, y no queda nadie más por el que llegar. Si ningún peso es negativo, no puede aparecer uno mejor.'
	},
	'sinVecinos': { t: 'De {actual} no sale ninguna arista, así que por él no se llega a nadie más.' },
	'saltar': { t: 'Vecinos de {actual} que ya son definitivos: {vecinos}. No hay nada que mirar, su distancia no puede bajar.' },
	'saltar.confiado': {
		t: 'Vecinos de {actual} que ya son definitivos: {vecinos}. Dijkstra los salta, porque da por hecho que su distancia no puede bajar.',
		porque: 'Eso solo es seguro cuando ningún peso es negativo. Aquí puede haberlos, así que se está fiando de algo que quizá no se cumpla.'
	},
	'descubrir': {
		t: 'Por {actual} se llega a {vecino} con {cuenta}. Es su primer camino: se apunta en la tabla y {vecino} entra en la cola.',
		porque: 'Se suman lo que ya cuesta llegar a {actual} y el peso de la arista que lo une con {vecino}.'
	},
	'comparar': {
		t: 'Ya sabíamos llegar a {vecino} con {antes}. Pasando por {actual} serían {cuenta}.',
		porque: 'La distancia de {vecino} es solo la mejor encontrada hasta ahora. Mientras espere, cada vértice que sale puede ofrecerle un camino mejor.'
	},
	'mejora': {
		t: '{total} es menos que {antes}: {vecino} se queda con {total}, ahora viene de {actual} y su ficha de la cola se corrige.',
		caso: 'Camino mejor', pregunta: DECIDIR,
		porque: 'Solo interesa el camino más corto hasta {vecino}, y ahora es el que pasa por {actual}. El de antes se olvida: a nadie le servirá.'
	},
	'mejora.copia': {
		t: '{total} es menos que {antes}: {vecino} viene ahora de {actual}. Entra otra ficha con {total}, y la de {antes} se queda en la cola, ya vieja.',
		caso: 'Camino mejor', pregunta: DECIDIR,
		porque: 'Buscar una ficha en medio de la cola para moverla es incómodo. Sale más fácil añadir otra: como la buena tiene menos distancia, saldrá antes que la vieja.'
	},
	'peor': {
		t: '{total} no es menos que {antes}: {vecino} se queda como estaba, viniendo de {previo}.',
		caso: 'No mejora', pregunta: DECIDIR,
		porque: 'Solo interesa el camino más barato. Los demás ni se guardan.'
	},
	'empate': {
		t: 'Empate a {total}: los dos caminos valen lo mismo, así que nos quedamos con el de antes, por {previo}.',
		caso: 'Empate', pregunta: DECIDIR,
		porque: 'Cambiar no estaría mal, pero tampoco ganaría nada. Por eso solo se cambia cuando la distancia baja.'
	},
	'sale.vieja': {
		t: 'La ficha de {vertice} con {vieja} es vieja: {vertice} ya salió con {buena}. Se tira sin mirar nada.',
		caso: 'Ficha vieja',
		pregunta: { t: 'Le toca a la ficha de {vertice} con {vieja}. ¿Qué se hace?', opciones: ['Mirar los vecinos de {vertice}', 'Tirarla'] },
		porque: 'Se reconoce porque su distancia es mayor que la de la tabla. Mirar otra vez los vecinos no daría nada nuevo: solo caminos más caros.'
	},
	'aunNo': {
		t: 'Ya sabemos llegar a {destino} con {distancia}, pero todavía no paramos: mientras siga en la cola podría aparecer un camino más barato.',
		pregunta: { t: 'Acaba de aparecer un camino hasta {destino}, nuestro destino. ¿Hemos terminado?', opciones: ['Sí, ya sabemos llegar', 'No, hay que esperar a que salga'] },
		porque: 'El primer camino que se encuentra no tiene por qué ser el más corto. Solo es seguro cuando {destino} sale de la cola, porque entonces nadie que espere está más cerca.'
	},
	'llega': {
		t: 'Ha salido {destino}, nuestro destino. Su distancia, {distancia}, ya no puede bajar: podemos parar aquí.',
		porque: 'Los que siguen esperando están igual de lejos o más. Terminar con ellos no cambiaría el camino hasta {destino}.'
	},
	'sinCamino': { t: 'La cola se ha vaciado y {destino} no ha salido. Desde {origen} no hay ningún camino hasta allí.' },
	'fin.todos': {
		t: 'No queda nadie esperando: la tabla tiene la distancia más corta desde {origen} a cada vértice. Las aristas marcadas son esos caminos.',
		porque: 'Basta con apuntar de quién viene cada uno. Siguiendo esa columna hacia atrás se saca el camino a cualquiera.'
	},
	'fin.faltan': {
		t: 'La cola está vacía. Vértices a los que no se llega desde {origen}: {faltan}. Su distancia se queda en infinito.',
		porque: 'Un vértice solo entra en la cola cuando aparece un camino hasta él. Si se vacía sin que haya entrado, ese camino no existe.'
	},
	'fin.solo': { t: 'No queda nadie esperando. {origen} es el único vértice del grafo, así que no hay más distancias que buscar.' },

	'camino.empieza': {
		t: 'El camino se lee al revés: empezamos en {destino} y miramos en la tabla de quién viene.',
		porque: 'Desde {origen} no sabríamos qué arista tomar. En cambio, de cada vértice sí está apuntado cuál es el anterior.'
	},
	'camino.atras': {
		t: 'En la tabla, {v} viene de {previo}: la arista que los une es parte del camino.',
		pregunta: { t: 'Vamos por {v}, de atrás hacia delante. ¿Qué vértice va justo antes en el camino?' }
	},
	'camino.fin': { t: 'Hemos vuelto a {origen}. El camino más corto hasta {destino} es {camino}, y mide {distancia}.' },
	'camino.mismo': { t: '{origen} es el propio origen: ya estamos allí y la distancia es 0.' },
	'menosAristas': {
		t: 'Hay un camino con menos aristas, {corto}, pero mide {coste} en vez de {distancia}. Aquí cuenta el peso, no cuántas aristas son.',
		porque: 'Ese es el que encontraría un recorrido en anchura, que trata igual a todas las aristas.'
	},
	'leer.sinTabla': { t: 'Para leer el camino hasta {destino} hace falta la tabla completa. Recorre antes el grafo desde algún origen.' },
	'leer.infinita': { t: 'En la tabla, {destino} tiene distancia infinita: desde {origen} no se puede llegar.' },

	'tarde': {
		t: 'Por {actual} se llega a {vecino} con {cuenta}, menos que {antes}. Pero {vecino} ya es definitivo: nadie lo corrige.',
		caso: 'Demasiado tarde',
		pregunta: { t: '{vecino} ya es definitivo con {antes}, y ahora por {actual} saldría a {total}. ¿Qué hace Dijkstra?', opciones: ['Corrige la distancia de {vecino}', 'La deja como está'] },
		porque: 'Dijkstra da por hecho que alargar un camino nunca lo abarata. Un peso negativo rompe justo eso: {actual} ha salido después y aun así ofrece un camino mejor.'
	},
	'negativo.falso': {
		t: 'No queda nadie esperando, pero hay distancias equivocadas: {falsas}. Al lado está lo que miden en realidad.',
		porque: 'Cuando una distancia definitiva es falsa, también lo son las que se calcularon a partir de ella. Con pesos negativos se usa Bellman-Ford, que no da nada por definitivo hasta el final.'
	},
	'negativo.sinFin': {
		t: 'Hay una vuelta que suma menos de cero: cada vez que se recorre, el camino se abarata. No existe el camino más corto hasta: {falsas}.',
		porque: 'Dando más y más vueltas la distancia baja sin límite. No es que Dijkstra falle: la pregunta no tiene respuesta.'
	},
	'negativo.suerte': {
		t: 'Esta vez las distancias desde {origen} son correctas, pero por suerte: ningún peso negativo ha abaratado un vértice que ya era definitivo.',
		porque: 'Con pesos negativos el resultado puede salir bien o mal, y Dijkstra no se entera de la diferencia. Por eso no se debe usar.'
	}
};
