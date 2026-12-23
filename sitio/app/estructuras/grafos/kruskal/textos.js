import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Con pesos, la frase de unir es la de textosPeso.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const DECIDIR = { t: 'Toca {arista}, de peso {peso}. ¿Qué hacemos con ella?', opciones: ['Elegirla', 'Descartarla'] };

export default {
	...deGrafo,
	...textosPeso,

	'nada.vacio': { t: 'No hay vértices, así que no hay nada que unir.' },
	'nada.unSolo': { t: 'Con un solo vértice ya está todo unido: no hace falta ninguna arista.' },
	'nada.sinAristas': { t: 'No hay ninguna arista que elegir: cada vértice se queda solo.' },
	'nada.demasiados': { t: 'Se piden {grupos} grupos y hay {vertices} vértices. Con cada uno por su lado no hay nada que unir: pide menos grupos que vértices.' },

	'lista.apunta': {
		t: 'Queremos unir todos los vértices gastando lo menos posible. Empezamos por apuntar todas las aristas con su peso: hay {cuantas}.',
		porque: 'El peso es lo que cuesta cada arista: metros de cable, dinero, tiempo. El peso total es la suma de las que elijamos.'
	},
	'lista.agrupa': {
		t: 'Queremos acabar con {grupos} grupos, cada uno con los vértices que salga más barato juntar. Empezamos por apuntar todas las aristas con su peso: hay {cuantas}.',
		porque: 'Se hace igual que para unirlos todos, pero parando antes. El peso puede ser lo lejos que están dos vértices, o lo poco que se parecen.'
	},
	'lista.ordena': {
		t: 'Las ordenamos de menor a mayor peso, para mirarlas empezando por la más barata.',
		porque: 'Si dos pesan lo mismo, da igual cuál vaya antes. Puede salir un árbol distinto, pero el peso total será el mismo.'
	},
	'lista.yaEstaba': {
		t: 'La lista ya está de menor a mayor peso: no hay que mover nada.',
		porque: 'Si dos pesan lo mismo, da igual cuál vaya antes. Puede salir un árbol distinto, pero el peso total será el mismo.'
	},
	'grupos.inicio': {
		t: 'Todavía no hemos elegido ninguna arista, así que cada vértice está solo. Grupos: {cuantos}.',
		porque: 'Dos vértices están en el mismo grupo cuando ya se puede ir de uno a otro por aristas elegidas. Cada arista que elijamos juntará dos grupos en uno.'
	},

	'mira': { t: 'Toca {arista}, de peso {peso}: no queda ninguna más barata. ¿Están {de} y {a} en el mismo grupo?' },
	'elige': {
		t: '{de} y {a} estaban en grupos distintos, así que elegimos {arista}. Los dos grupos se juntan en uno: {miembros}.',
		caso: 'Une dos grupos', pregunta: DECIDIR,
		porque: 'Con las aristas elegidas hasta ahora no se podía ir de {de} a {a}. De alguna manera habrá que conectar el grupo de {de} con los demás, y ninguna de las aristas que quedan es más barata que esta.'
	},
	'descarta': {
		t: '{de} y {a} están en el mismo grupo: ya se puede ir de uno a otro pasando por {medio}. {arista} cerraría un ciclo, así que se descarta.',
		caso: 'Cierra un ciclo', pregunta: DECIDIR,
		porque: 'Las aristas de ese camino se miraron antes, así que ninguna pesa más que esta. Añadirla costaría {peso} y no uniría a nadie nuevo.'
	},

	'fin.sobran': {
		t: 'Solo queda un grupo: ya está todo unido, con un peso total de {peso}. Es el árbol de expansión mínima. Aristas que no hace falta mirar: {quedan}.',
		pregunta: { t: 'Ya están todos en un solo grupo. Aristas que quedan sin mirar: {quedan}. ¿Qué hacemos?', opciones: ['Parar', 'Mirarlas, por si alguna mejora el total'] },
		porque: 'Cualquiera de las que quedan uniría a dos vértices que ya están juntos. Hay {vertices} vértices y hemos elegido {elegidas}: siempre basta con una arista menos que vértices.'
	},
	'fin.justas': {
		t: 'Solo queda un grupo: ya está todo unido, con un peso total de {peso}. Es el árbol de expansión mínima.',
		porque: 'Es un árbol porque une a todos sin formar ningún ciclo, y mínimo porque no hay otra forma de hacerlo gastando menos.'
	},
	'fin.partes': {
		t: 'Se ha acabado la lista y quedan {grupos} grupos: ninguna arista va de uno a otro. Sale un árbol por cada parte. Peso total: {peso}.',
		porque: 'Es lo mejor que se puede hacer: cada parte queda unida al menor coste. A un conjunto de árboles separados se le llama bosque.'
	},
	'fin.grupos': {
		t: 'Quedan {grupos} grupos, los que habíamos pedido, y paramos aquí. Las aristas que van de un grupo a otro no son más baratas que las elegidas.',
		porque: 'Si el peso mide lo lejos que están dos cosas, cada grupo reúne las que están cerca. Sirve para juntar cosas parecidas sin decir antes cómo es cada grupo.'
	}
};
