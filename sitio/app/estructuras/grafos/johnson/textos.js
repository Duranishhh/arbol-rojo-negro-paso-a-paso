import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Aquí todas las aristas tienen peso, y al unir se cuenta con él.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

export default {
	...deGrafo,
	...textosPeso,
	'vacio': { t: 'No hay vértices, así que no hay distancias que buscar.' },

	// ---- Los potenciales

	'inicio': {
		t: 'Queremos la distancia de cada vértice a todos los demás, pero {n|hay un peso negativo|hay pesos negativos}: {negativas}. Con {n|él|ellos}, Dijkstra puede equivocarse.',
		porque: 'El plan es cambiar los pesos por otros que no sean negativos, sin que cambie cuál es el mejor camino entre dos vértices. Después ya se podrá usar Dijkstra, una vez desde cada uno.'
	},
	'inicio.positivos': {
		t: 'Queremos la distancia de cada vértice a todos los demás. Aquí no hay pesos negativos, pero Johnson lo comprueba igualmente.',
		porque: 'Con pesos negativos Dijkstra puede equivocarse. Si no los hay, los pesos se quedarán como están y solo se habrá perdido un poco de tiempo.'
	},
	'auxiliar': {
		t: 'Añadimos un vértice auxiliar, {auxiliar}, con una flecha de peso 0 hacia cada uno. Así tenemos un punto de partida que llega a todos.',
		porque: 'Ninguna flecha entra en {auxiliar}, así que no crea caminos nuevos entre los demás. Salir de un vértice del grafo sería arriesgado: puede que no llegue a todos.'
	},
	'auxiliar.necesario': {
		t: 'Necesitamos salir de alguien que llegue a todos, y aquí no hay ninguno. Añadimos uno, {auxiliar}, con una flecha de peso 0 hacia cada vértice.',
		porque: 'Ninguna flecha entra en {auxiliar}, así que no crea caminos nuevos entre los demás.'
	},
	'potencial.cero': {
		t: 'Vamos a medir lo que cuesta ir de {auxiliar} a cada vértice: de entrada, 0. A ese número lo llamaremos el potencial del vértice.',
		porque: 'Nunca subirá de 0, porque la flecha de {auxiliar} siempre está ahí. Solo baja si algún camino resta: un potencial de −3 dice que el camino más barato que acaba en ese vértice suma −3.'
	},
	'potencial.baja': {
		t: 'Vuelta {vuelta}. El potencial de {de} más el peso de su flecha a {a}: {cuenta}. Es menos que {antes}, así que {a} baja a {total}.',
		porque: 'Es el algoritmo de Bellman-Ford: se repasan todas las flechas, una vuelta tras otra, y se apunta cada camino más barato. Con pesos negativos no se equivoca, porque no da nada por definitivo hasta que una vuelta entera no cambia nada.'
	},
	'potencial.vuelta': { t: 'Vuelta {vuelta}: todavía baja algún potencial. {bajan}.' },
	'potencial.listo': {
		t: 'Vuelta {vuelta}: ninguna flecha baja el potencial de nadie. Ya son los definitivos.',
		porque: 'Si una vuelta entera no cambia nada, las siguientes tampoco cambiarían nada.'
	},
	'potencial.ceros': {
		t: 'Ninguna flecha baja a nadie de 0: todos los potenciales se quedan en 0 y los pesos no van a cambiar.',
		porque: 'Un potencial solo baja de 0 si algún camino resta. Sin pesos negativos eso no puede pasar.'
	},
	'ciclo': {
		t: 'Vuelta {vuelta} y todavía baja {v}. La culpa es de un ciclo que resta: {ciclo} suma {suma}.',
		caso: 'Ciclo que resta',
		pregunta: { t: 'Ya se han probado todos los caminos que no repiten ningún vértice, y {v} vuelve a bajar. ¿Qué significa?', opciones: ['Que hace falta alguna vuelta más', 'Que hay un ciclo que resta'] },
		porque: 'Con {n} vértices, un camino que no repite ninguno tiene menos de {n} flechas, y a la vuelta número {vueltas} ya están todos probados. Si después aún se abarata, es pasando otra vez por un ciclo, y cada vez que se pase se abaratará más.'
	},
	'ciclo.fin': {
		t: 'Johnson se detiene aquí. Dando vueltas a ese ciclo se puede bajar sin fin, así que la distancia más corta no existe.',
		porque: 'No es un defecto del algoritmo: la pregunta no tiene respuesta. Los potenciales se descartan, porque nunca dejarían de bajar.'
	},

	// ---- Los pesos nuevos

	'repesar.regla': {
		t: 'Ahora cambiamos los pesos. A cada flecha se le suma el potencial del vértice del que sale y se le resta el del vértice al que llega.',
		porque: 'En un camino de varias flechas, cada vértice de en medio resta su potencial al llegar y lo suma al salir: se anula. Todos los caminos entre dos vértices cambian lo mismo, así que el mejor sigue siendo el mejor.'
	},
	'repesar.iguales': { t: 'Entre extremos con el mismo potencial, lo que se suma se resta. {n|Se queda como estaba|Se quedan como estaban}: {flechas}.' },
	'repesar.flecha': {
		t: '{flecha} pesaba {peso}. Más el potencial de {de}, {sale}, y menos el de {a}, {llega}: ahora pesa {nuevo}.',
		pregunta: { t: '{flecha} pesa {peso}. El potencial de {de} es {sale} y el de {a} es {llega}. ¿Cuánto pasa a pesar?' },
		porque: 'Nunca sale negativo. Si saliera, por {de} se llegaría a {a} con menos que su potencial, y ya hemos comprobado que ninguna flecha los puede bajar más. Ojo: restar un número negativo es sumarlo.'
	},
	'repesar.listo': {
		t: 'Repasamos: ninguna flecha pesa menos de 0. {auxiliar} ya ha hecho su trabajo y se quita.',
		porque: 'De {auxiliar} solo hacían falta los potenciales. Como nadie llega a él, quitarlo no cambia ningún camino.'
	},

	// ---- Un Dijkstra por vértice

	'dijkstra.empieza': {
		t: 'Con estos pesos Dijkstra ya es de fiar. Llenamos la fila de {origen}: salimos de él, a distancia 0, y llegamos a {n|este|estos}: {mejoran}.',
		porque: 'Dijkstra da por hecho que alargar un camino nunca lo abarata. Eso es cierto en cuanto ningún peso es negativo.'
	},
	'dijkstra.sale': {
		t: '{v} es el más cercano de los que esperan: {distancia} es su distancia definitiva. Por él se llega mejor a {n|este|estos}: {mejoran}.',
		pregunta: { t: 'De los que esperan, ¿quién se queda ya con su distancia?' }
	},
	'dijkstra.nada': {
		t: '{v} es el más cercano de los que esperan: {distancia} es su distancia definitiva. Por él no se llega mejor a nadie.',
		pregunta: { t: 'De los que esperan, ¿quién se queda ya con su distancia?' }
	},
	'deshacer': {
		t: 'Esas distancias están en los pesos nuevos. Para volver a los de verdad, a cada una se le resta el potencial de {origen}, {potencial}, y se le suma el del destino.',
		pregunta: { t: 'Con los pesos nuevos, de {origen} a {destino} hay {nuevo}. El potencial de {origen} es {potencial} y el de {destino} es {potencialDestino}. ¿Cuánto hay con los pesos de verdad?' },
		porque: 'Es la cuenta de antes, al revés. Los caminos que salen de {origen} habían sumado su potencial y restado el del vértice donde acaban; lo de en medio ya se había anulado solo.'
	},
	'fila.nuevos': { t: 'Otra fila y otro Dijkstra, esta vez desde {origen} y con los mismos pesos nuevos. No hay que volver a calcularlos.' },
	'fila.corrige': { t: 'Y se deshace el cambio en la fila de {origen}: menos su potencial, {potencial}, y más el del destino.' },
	'fila.entera': { t: 'Lo mismo desde {origen}: un Dijkstra con los pesos nuevos y, después, se deshace el cambio.' },
	'fila.resto': { t: 'Con los que faltan se hace exactamente lo mismo, un Dijkstra por fila: {resto}.' },
	'fila.directa': { t: 'Un Dijkstra desde {origen}. Como los pesos no han cambiado, no hay nada que deshacer.' },
	'fila.sola': { t: 'De {origen} no sale ninguna flecha: está a 0 de sí mismo{n|, y no hay nadie más| y a distancia infinita (∞) de los demás}.' },
	'fin': {
		t: 'La tabla está completa. En total, un Bellman-Ford para los potenciales y un Dijkstra por cada vértice: {n}.',
		porque: 'La alternativa es Floyd-Warshall, que prueba cada vértice como escala entre cada pareja, haya las flechas que haya. En un grafo grande con pocas flechas, Johnson hace mucho menos trabajo.'
	},

	// ---- Un camino con los dos pesos

	'consulta.sinTabla': { t: 'Para ver un camino hace falta la tabla de distancias. Calcula primero.' },
	'consulta.mismo': { t: 'De {de} a {a} no hay que moverse: la distancia es 0.' },
	'consulta.no': { t: 'De {de} a {a} no hay ningún camino: en la tabla pone infinito (∞).' },
	'consulta.camino': {
		t: 'El mejor camino de {de} a {a} es {camino}. Con los pesos de verdad mide {real}; con los nuevos, {nuevo}.',
		porque: 'El camino es el mismo con unos pesos y con otros. Lo que puede cambiar es el número, y por eso hay que deshacer el cambio en la tabla.'
	},
	'consulta.anula': {
		t: 'Los potenciales de en medio se anulan: cada vértice resta el suyo al llegar y lo suma al salir. Solo cuentan el de {de} y el de {a}: {diferencia}.',
		porque: 'Es lo que hace que Johnson funcione: lo que se añade no depende de por dónde se vaya, solo de dónde se empieza y dónde se acaba.'
	},
	'consulta.otro': {
		t: 'Otro camino, {otro}, pasa de medir {antes} a medir {despues}. También cambia en {diferencia}: el orden entre los dos no se altera.',
		porque: 'Todos los caminos que empiezan y acaban en los mismos vértices cambian en la misma cantidad. Por eso Dijkstra, con los pesos nuevos, encuentra el que ya era mejor.'
	},

	'consulta.otroIgual': {
		t: 'Otro camino, {otro}, mide {antes} con los pesos de verdad y con los nuevos. El primero tampoco había cambiado: el orden entre los dos no se altera.',
		porque: 'Todos los caminos que empiezan y acaban en los mismos vértices cambian en la misma cantidad. Entre estos dos vértices, esa cantidad es 0.'
	},

	// ---- Sumar lo mismo a todas

	'truco.sobra': { t: 'Aquí ninguna flecha pesa menos de 0: no hay nada que arreglar.' },
	'truco.ciclo': { t: 'Hay un ciclo que resta: {ciclo}. No hay distancias que buscar, ni con este truco ni con ningún otro.' },
	'truco.suma': { t: 'Parece más fácil así: la flecha más negativa pesa {minimo}, de modo que sumamos {suma} a todas y se acabaron los negativos.' },
	'truco.antes': { t: 'Lo probamos de {de} a {a}. Con los pesos de verdad, el mejor camino es {bueno}: mide {real}.' },
	'truco.falla': {
		t: 'Sumando {suma} por flecha, {bueno} mide {totalBueno} y {malo}, {totalMalo}. Ahora gana el que no es.',
		caso: 'El truco falla',
		pregunta: { t: '{bueno} mide {real} y tiene {flechasBueno} flechas. {malo} mide {realMalo} y tiene {flechasMalo}. Si cada flecha pesa {suma} más, ¿cuál gana?', opciones: ['{bueno}', '{malo}'] },
		porque: 'Cada flecha suma {suma}, así que los caminos con más flechas salen perjudicados. Johnson no tiene ese problema: lo que añade a un camino solo depende de dónde empieza y dónde acaba.'
	},
	'truco.suerte': {
		t: 'En este grafo, sumar {suma} a todas no cambia el mejor camino entre nadie. Pero es suerte, no una garantía.',
		porque: 'El truco perjudica a los caminos con más flechas. Aquí ninguno de los buenos tenía un rival con menos flechas y casi igual de barato.'
	}
};
