import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Con pesos, la frase de unir es la de textosPeso.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const HAY_ATAJO = { t: 'Por el árbol, ir de {de} a {a} cuesta {peso}. ¿Habrá un camino más barato si se usan también las aristas que se quedaron fuera?', opciones: ['No', 'Sí'] };

export default {
	...deGrafo,
	...textosPeso,

	'inicio': {
		t: 'Queremos unir todos los vértices gastando lo menos posible: el peso de cada arista es lo que cuesta. Lo que ya está unido es el árbol, y al principio solo tiene a {origen}.',
		porque: 'El coste pueden ser metros de cable, dinero o tiempo. Se puede empezar por cualquier vértice, porque el gasto total acaba siendo el mismo.'
	},
	'frontera.primera': {
		t: 'La frontera son las aristas que salen del árbol: un extremo dentro y el otro fuera. De momento tiene lo que sale de {nuevo}: {aristas}.',
		porque: 'Para que el árbol llegue a alguien nuevo tiene que usar una de ellas. Las demás todavía no lo tocan.'
	},
	'frontera.crece': { t: 'Ahora también se puede seguir desde {nuevo}. Entra en la frontera lo que lleva de {nuevo} a alguien de fuera: {aristas}.' },

	'elige': {
		t: 'La más barata de la frontera es {arista}, con peso {peso}. Entra en el árbol, y {nuevo} con ella.',
		pregunta: { t: '¿Qué arista entra ahora en el árbol?' },
		porque: 'El árbol tiene que unirse con los de fuera por alguna arista de la frontera, y ninguna cuesta menos que esta. Solo cuenta su peso, no lo lejos que quede de {origen}: sumar distancias es cosa de Dijkstra.'
	},
	'elige.empate': {
		t: 'En la frontera empatan a peso {peso}: {iguales}. Vale cualquiera. Tomamos {arista}, y con ella entra {nuevo}.',
		caso: 'Empate',
		porque: 'Con otra elección puede salir un árbol distinto, pero el peso total será el mismo.'
	},
	'elige.unica': {
		t: 'En la frontera solo está {arista}, de peso {peso}. No hay otra forma de seguir: entra en el árbol, y {nuevo} con ella.',
		caso: 'Sin elección'
	},

	'sobra': {
		t: '{arista} ya no sale del árbol: sus dos extremos están dentro. Cerraría un ciclo, una vuelta que no une a nadie nuevo, así que se quita de la frontera.',
		caso: 'Cierra un ciclo',
		pregunta: { t: 'Acaba de entrar {nuevo}. ¿Cuál de estas ya no sirve?' },
		porque: 'De un extremo al otro ya se puede ir por el árbol. Un ciclo es dar la vuelta y volver al mismo sitio: gasta una arista de más.'
	},
	'sobran': {
		t: 'Estas ya no salen del árbol, porque ahora tienen dentro sus dos extremos: {aristas}. Cerrarían ciclos, así que se quitan de la frontera.',
		caso: 'Cierran ciclos',
		porque: 'De un extremo al otro ya se puede ir por el árbol. Un ciclo es dar la vuelta y volver al mismo sitio: gasta una arista de más.'
	},

	'fin.todos': {
		t: 'Ya están todos dentro. Aristas del árbol: {cuantas}, una menos que vértices. Peso total: {peso}, y no hay forma de unirlos por menos.',
		porque: 'Se llama árbol de expansión mínima: une a todos sin ningún ciclo y no hay otro que pese menos. Kruskal llega al mismo peso total mirando las aristas de todo el grafo en vez de crecer desde un punto.'
	},
	'fin.faltan': {
		t: 'La frontera está vacía y no hemos llegado a {faltan}: ninguna arista lleva del árbol hasta ahí. Lo unido desde {origen} pesa {peso}.',
		caso: 'Grafo en varias partes',
		porque: 'Prim solo llega a donde se puede ir desde el vértice de partida. Para unir a los demás habría que empezar otro árbol en uno de ellos.'
	},
	'fin.aislado': { t: 'De {origen} no sale ninguna arista: la frontera está vacía desde el principio y el árbol se queda en un solo vértice.' },
	'fin.unSolo': { t: '{origen} es el único vértice del grafo: no hay nadie más a quien unir y no se gasta nada.' },

	'ir.sinArbol': { t: 'Todavía no hay ningún árbol. Constrúyelo antes y después podrás ir de un vértice a otro por él.' },
	'ir.fuera': { t: '{falta} no está en el árbol, así que por él no se puede llegar.' },
	'ir.mismo': { t: 'Ya estamos en {v}: no hay que recorrer nada.' },
	'ir.camino': {
		t: 'Por el árbol, de {de} a {a} se va así: {camino}. En total cuesta {peso}.',
		porque: 'En un árbol no hay ciclos, así que entre dos vértices existe un solo camino.'
	},
	'ir.igual': {
		t: 'Usando cualquier arista del grafo tampoco se puede ir por menos de {peso}. Esta vez el árbol da el camino más barato, pero no siempre ocurre.',
		pregunta: HAY_ATAJO
	},
	'ir.rodeo': {
		t: 'Con las aristas que se quedaron fuera hay un camino mejor: {mejor} cuesta {pesoMejor} en vez de {peso}. El árbol abarata unirlos a todos, no cada viaje.',
		pregunta: HAY_ATAJO,
		porque: 'Son dos problemas distintos. Prim busca gastar lo mínimo en total, aunque alguien tenga que dar un rodeo. Para el camino más barato entre dos vértices está Dijkstra.'
	}
};
