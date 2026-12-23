import { textosGrafo } from '../../_comun/grafo.js';

// Con capacidades, la frase de unir es otra.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const QUEDA = { t: '¿Queda algún camino de {fuente} a {sumidero} por el que quepa algo más?', opciones: ['Sí', 'No'] };
const CUANTO = { t: 'El camino es {camino}. ¿Cuánto se puede empujar por él?' };
const ESTRECHO = 'El agua que pasa por un camino pasa por todos sus tramos. Empujar más de {cuanto} desbordaría el más estrecho, y empujar menos dejaría sitio sin usar.';

export default {
	...deGrafo,
	'grafo.aristaPeso': { t: 'Una arista nueva va de {de} a {a}. Como mucho deja pasar {peso}.' },
	'grafo.pesoCambia': { t: 'La capacidad de la arista de {de} a {a} pasa de {antes} a {peso}.' },

	'extremos.listos': { t: 'Ahora el agua entra por {fuente} y tiene que llegar a {sumidero}. Se empieza de nuevo, sin nada en las aristas.' },
	'extremos.iguales': { t: 'No puede entrar y salir todo por {v}: la fuente y el sumidero tienen que ser dos vértices distintos.' },
	'extremos.faltan': { t: 'Falta {que}. Elige por dónde entra el agua y por dónde sale antes de empezar.' },

	'inicio': {
		t: 'Queremos llevar toda el agua posible de {fuente}, la fuente, a {sumidero}, el sumidero. Cada arista indica cuánta lleva y cuánta cabe: por ahora no lleva nada.',
		porque: 'Lo que cabe en una arista es su capacidad, y lo que lleva, su flujo. En los vértices de en medio no se guarda nada: todo lo que entra tiene que salir. En vez de agua pueden ser coches, camiones o datos.'
	},

	// ---- Buscar en profundidad ----
	'avanza.primero': {
		t: 'Buscamos un camino hasta el sumidero por donde quepa algo. De {v} a {w} {cabe|cabe|caben} {cabe}: avanzamos hasta {w}.',
		porque: 'Por ahora solo se mira por dónde ir. El agua no se mueve hasta tener el camino entero.'
	},
	'avanza': { t: 'De {v} a {w} {cabe|cabe|caben} {cabe}: avanzamos hasta {w}.' },
	'avanza.vuelta': {
		t: 'Hacia {w} se puede avanzar marcha atrás: de {w} a {v} {cabe|pasa|pasan} {cabe}, y se {cabe|puede|pueden} devolver.',
		caso: 'Marcha atrás',
		porque: 'Devolver es cambiar de idea: {w} deja de mandar esa agua a {v} y la envía por otro lado. A {v} no le falta, porque la recibe por el camino nuevo.'
	},
	'avanza.llega': { t: 'De {v} a {w} {cabe|cabe|caben} {cabe}. Hemos llegado al sumidero: ya hay un camino completo.' },
	'vuelve': { t: 'Desde {muerto} no se llega a nadie nuevo. Volvemos a {v} para probar por otro lado.', caso: 'Sin salida' },
	'camino': {
		t: 'Buscamos otro camino, solo por donde aún quepa algo. Encontramos {camino}.',
		pregunta: QUEDA
	},
	'camino.rodeo': {
		t: 'Buscamos otro camino. Antes probamos también por {muertos}, sin éxito. Al final sale {camino}.',
		pregunta: QUEDA,
		porque: 'Lo que se descarta, se descarta solo en esta búsqueda. En la siguiente vuelve a contar, porque el agua ya se reparte de otra manera.'
	},
	'repetidos': {
		t: 'Los dos mismos caminos se siguen turnando, de {cuanto} en {cuanto}. {veces|Hace|Hacen} falta {veces} {veces|vuelta|vueltas} más para llegar a {total}.',
		caso: 'Siempre lo mismo',
		porque: 'El método acierta igual, pero tarda según lo grandes que sean las capacidades, no según el tamaño de la red. Eligiendo mejor los caminos suelen bastar unos pocos.'
	},

	// ---- Buscar en anchura ----
	'ola.inicio': {
		t: 'Buscamos el camino con menos aristas: un recorrido en anchura desde {fuente}, pasando solo por donde quepa algo.',
		porque: 'Se llega antes a los vértices que están a una arista, luego a los que están a dos, y así. La cola guarda a los que esperan su turno.'
	},
	'ola': { t: 'Sale {v} de la cola y miramos hacia dónde cabe algo. {cuantos|Vértice nuevo, que se pone|Vértices nuevos, que se ponen} a esperar: {nuevos}.' },
	'ola.nada': { t: 'Sale {v} de la cola. Desde ahí no se llega a nadie nuevo.' },
	'ola.llega': {
		t: 'Sale {v}, y desde ahí se alcanza {sumidero}. Volviendo sobre los pasos queda el camino {camino}.',
		porque: 'La anchura avanza por distancias. Si hubiera un camino con menos aristas, habría llegado antes por él.'
	},
	'corto': {
		t: 'Otra búsqueda en anchura, solo por donde aún quepa algo. El camino más corto que queda es {camino}, con {n} {n|arista|aristas}.',
		pregunta: QUEDA,
		porque: 'De una búsqueda a otra los caminos nunca se acortan. Por eso el número de vueltas depende del tamaño de la red y no de lo grandes que sean las capacidades.'
	},

	// ---- Buscar por niveles ----
	'nivel.uno': { t: 'Medimos a qué distancia de {fuente} está cada vértice, pasando solo por donde quepa algo. Nivel 1, a una arista: {nuevos}.' },
	'nivel.directo': { t: 'Medimos a qué distancia de {fuente} está cada vértice, pasando solo por donde quepa algo. Nivel 1, a una arista: {nuevos}. Ya está el sumidero: no hay que medir más.' },
	'nivel': { t: 'Nivel {n}: {nuevos}. Se llega desde el nivel {antes}.' },
	'nivel.llega': { t: 'Nivel {n}: {nuevos}. Ya ha aparecido el sumidero, así que no hace falta medir más.' },
	'apagar': {
		t: 'En esta fase solo se baja de un nivel al siguiente. {cuantas|Esta arista no lo hace y se apaga|Estas aristas no lo hacen y se apagan}: {aristas}.',
		porque: 'Bajando siempre un nivel se va por los caminos más cortos, y es imposible dar vueltas. Las apagadas pueden servir en otra fase.'
	},
	'apagar.ninguna': {
		t: 'En esta fase solo se baja de un nivel al siguiente. Aquí no hace falta apagar ninguna arista.',
		porque: 'Bajando siempre un nivel se va por los caminos más cortos, y es imposible dar vueltas.'
	},
	'niveles.otra': {
		t: 'Medimos otra vez los niveles con el sitio que queda. {sumidero} estaba en el {antes} y ahora está en el {n}. Empieza otra fase.',
		pregunta: QUEDA,
		porque: 'Los caminos del nivel {antes} se agotaron, así que los que quedan son más largos. En cada fase el sumidero queda más lejos: por eso hay menos fases que vértices.'
	},
	'baja': { t: 'Bajamos de nivel en nivel y sale un camino: {camino}.' },
	'baja.rodeo': {
		t: 'Desde {apagados} ya no se puede bajar, y en esta fase no se vuelve a probar. Queda el camino {camino}.',
		porque: 'Lo que falla una vez no vuelve a funcionar en la misma fase. Apagarlo evita probarlo de nuevo en cada camino.'
	},
	'fase.fin': {
		t: 'Con estos niveles ya no se puede bajar hasta {sumidero}: en todo camino de {n} {n|arista|aristas} hay ya algún tramo por el que no cabe nada. Termina la fase.',
		porque: 'Eso no quiere decir que el flujo sea el máximo. Puede quedar un camino más largo, quizá devolviendo agua, y para verlo hay que medir otra vez.'
	},

	// ---- Empujar ----
	'vuelta': {
		t: 'El tramo de {de} a {a} va marcha atrás por la arista {arista}. Por ella {cabe|pasa|pasan} {cabe}, y se {cabe|puede|pueden} devolver.',
		caso: 'Marcha atrás',
		porque: 'Devolver es cambiar de idea: {a} deja de mandar esa agua a {de} y la envía por otro lado. A {de} no le falta, porque la recibe por el camino nuevo.'
	},
	'cuello': { t: 'El tramo más estrecho es {tramos}, con sitio para {cuanto}. Es el cuello de botella: por este camino no puede pasar más.', pregunta: CUANTO, porque: ESTRECHO },
	'cuello.empate': { t: 'Los tramos más estrechos empatan, con sitio para {cuanto}: {tramos}. Son el cuello de botella: por este camino no puede pasar más.', pregunta: CUANTO, porque: ESTRECHO },
	'cuello.igual': { t: 'En todos los tramos del camino cabe lo mismo, {cuanto}. Eso es lo que se puede empujar.', pregunta: CUANTO, porque: ESTRECHO },
	'empujar': {
		t: 'Empujamos {cuanto} por todo el camino. A {sumidero} {total|llega|llegan} ya {total}. {cuantas|Se llena|Se llenan}: {llenas}.',
		porque: 'Cada arista del camino lleva {cuanto} más que antes. En los vértices de en medio entra más, pero sale otro tanto.'
	},
	'empujar.vuelta': {
		t: 'Empujamos {cuanto}. En los tramos a favor pasa más agua; en {deVuelta}, que {cuantas|iba|iban} marcha atrás, pasa menos. A {sumidero} {total|llega|llegan} ya {total}.',
		porque: 'El agua que se devuelve no se pierde: se va por la arista nueva del camino. En los vértices de en medio sigue saliendo tanto como entra.'
	},

	// ---- El final ----
	'sinCamino': {
		t: 'Buscamos un camino y no lo hay. Desde {fuente} solo se llega a {lado}, y de ahí no se puede pasar.',
		pregunta: QUEDA
	},
	'sinCamino.aislada': {
		t: 'Buscamos un camino y no lo hay: ni siquiera se puede salir de {fuente}.',
		pregunta: QUEDA
	},
	'corte': {
		t: '{cuantas|La única arista que sale de ahí está llena|Las aristas que salen de ahí están llenas}: {aristas}. {cuantas|Su capacidad es|Sus capacidades suman} {total}, justo lo que llega a {sumidero}. Es el máximo.',
		caso: 'Corte mínimo',
		porque: 'Para ir de {fuente} a {sumidero} hay que pasar a la fuerza por ahí, así que no puede llegar más de {total}. Se llama corte mínimo: es la frontera más estrecha de la red. Para que llegue más agua hay que ampliar el corte.'
	},
	'corte.nada': { t: 'Ninguna arista sale de ahí: no hay forma de llegar a {sumidero}, así que el flujo máximo es 0.', caso: 'Sin conexión' }
};
