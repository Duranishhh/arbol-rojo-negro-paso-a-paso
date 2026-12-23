import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Con pesos, la frase de unir es la de textosPeso.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const ELEGIR = { t: 'Le toca al grupo de {grupo}. ¿Qué arista elige?' };
const CORTE = 'De alguna manera habrá que conectar este grupo con los demás, y ninguna otra salida va antes que esta. Por eso seguro que cabe en un árbol de peso mínimo.';
const DESEMPATE = 'Pesando lo mismo, cualquiera serviría. Lo importante es que todos los grupos desempaten con la misma regla, para que entre todos no cierren un ciclo.';
const REPETIDA = 'Es normal: una arista tiene dos extremos y puede ser la mejor salida de los dos lados. En cada ronda pasa al menos una vez.';
const CUENTAS = 'Todo grupo que elige se junta al menos con otro. Por eso, de los grupos que eligen en una ronda queda como mucho la mitad.';

export default {
	...deGrafo,
	...textosPeso,

	'nada.vacio': { t: 'No hay vértices, así que no hay nada que unir.' },
	'nada.unSolo': { t: 'Con un solo vértice ya está todo unido: no hace falta ninguna arista.' },
	'nada.sinAristas': { t: 'No hay ninguna arista que elegir: cada vértice se queda solo.' },
	'nada.terminado': { t: 'Ya no se puede unir nada más, así que no hace falta otra ronda. Grupos: {grupos}.' },

	'grupos.inicio': {
		t: 'Queremos unir todos los vértices gastando lo menos posible. De momento cada uno está solo y forma su propio grupo: hay {cuantos}.',
		porque: 'El peso es lo que cuesta cada arista: metros de cable, dinero, tiempo. Dos vértices están en el mismo grupo cuando ya se puede ir de uno a otro por aristas del árbol.'
	},
	'regla.empates': {
		t: 'Hay pesos repetidos, así que fijamos una regla para los empates: se elige la arista cuyo nombre va antes por orden alfabético.',
		porque: 'Con un triángulo de pesos iguales, si cada vértice desempata a su manera, el primero puede elegir hacia el segundo, el segundo hacia el tercero y el tercero hacia el primero. Saldrían tres aristas y un ciclo: un camino que vuelve al punto de partida.'
	},

	'ronda.primera': {
		t: 'Ronda {ronda}. Cada grupo busca su salida más barata. Una arista sale de un grupo si solo tiene un extremo dentro. Grupos que eligen: {grupos}.',
		porque: 'Los miramos uno a uno para poder seguirlos, pero ninguno espera a otro: nada se une hasta que todos hayan elegido. Por eso el trabajo se puede repartir entre varios ordenadores.'
	},
	'ronda.otra': {
		t: 'Ronda {ronda}. Se repite lo mismo con los grupos de ahora: cada uno busca su salida más barata. Grupos que eligen: {grupos}.',
		porque: 'Al crecer los grupos, algunas aristas que antes salían han quedado dentro. Hay que volver a mirar cuáles salen.'
	},

	'elige.barata': {
		t: 'Del grupo de {grupo} salen {salen} aristas. La más barata es {arista}, de peso {peso}: esa elige.',
		caso: 'La más barata', pregunta: ELEGIR, porque: CORTE
	},
	'elige.barata.repetida': {
		t: 'Del grupo de {grupo} salen {salen} aristas. La más barata es {arista}, de peso {peso}, que ya había elegido otro grupo.',
		caso: 'Elegida por los dos lados', porque: REPETIDA
	},
	'elige.empate': {
		t: 'Del grupo de {grupo} salen {salen} aristas. Hay {empatadas} empatadas con el menor peso, {peso}: por orden alfabético, elige {arista}.',
		caso: 'Empate', pregunta: ELEGIR, porque: DESEMPATE
	},
	'elige.empate.repetida': {
		t: 'Del grupo de {grupo} salen {salen} aristas. Hay {empatadas} empatadas con el menor peso, {peso}: por orden alfabético, elige {arista}, igual que otro grupo.',
		caso: 'Empate', porque: DESEMPATE
	},
	'elige.unica': {
		t: 'Del grupo de {grupo} solo sale {arista}, de peso {peso}. No hay otra que elegir.',
		caso: 'Una sola salida', porque: 'Sin esa arista el grupo se quedaría aislado, pese lo que pese.'
	},
	'elige.unica.repetida': {
		t: 'Del grupo de {grupo} solo sale {arista}, de peso {peso}. La elige, aunque ya la había elegido otro grupo.',
		caso: 'Una sola salida', porque: REPETIDA
	},

	'anade': {
		t: 'Han elegido {grupos} grupos y han salido {cuantas} aristas distintas: {aristas}. Entran en el árbol todas a la vez.',
		porque: 'La arista que han elegido dos grupos es la misma vista desde cada lado, así que se añade y se paga una sola vez.'
	},
	'anade.misma': {
		t: 'Los {grupos} grupos han elegido la misma arista, {aristas}. Entra en el árbol una sola vez.',
		porque: 'Es la misma arista vista desde cada lado, así que solo se paga una vez.'
	},
	'funde': {
		t: 'Cada arista añadida junta los grupos de sus dos extremos. Había {antes} grupos y ahora hay {grupos}.',
		pregunta: { t: 'Las aristas nuevas van a juntar grupos. Había {antes}. ¿Cuántos quedarán?' },
		porque: CUENTAS
	},
	'funde.todos': {
		t: 'Cada arista añadida junta los grupos de sus dos extremos. Había {antes} grupos y ahora solo queda uno.',
		pregunta: { t: 'Las aristas nuevas van a juntar grupos. Había {antes}. ¿Cuántos quedarán?' },
		porque: CUENTAS
	},
	'descarta': {
		t: '{aristas} {cuantas|tiene|tienen} ahora los dos extremos en un mismo grupo. {cuantas|Se descarta|Se descartan}: solo {cuantas|serviría|servirían} para cerrar un ciclo.',
		porque: 'Un ciclo es un camino que vuelve al punto de partida. Sería pagar por unir dos vértices que ya están unidos.'
	},
	'sinSalida': {
		t: 'Del grupo de {grupo} no sale ninguna arista: no puede unirse a nadie más y ya no volverá a elegir.',
		porque: 'El grafo tiene partes que no se tocan, y esta ya está completa.'
	},
	'sinSalida.varios': {
		t: 'Hay {cuantos} grupos de los que no sale ninguna arista: no pueden unirse a nadie más y ya no volverán a elegir.',
		porque: 'El grafo tiene partes que no se tocan, y estas ya están completas.'
	},

	'fin.sobran': {
		t: 'Todo está unido con un peso total de {peso}: es el árbol de expansión mínima. Rondas: {rondas}. En total {sobran|sobra|sobran} {sobran} {sobran|arista|aristas}.',
		porque: 'Hay {vertices} vértices y el árbol tiene {elegidas} aristas: siempre basta con una menos que vértices. Cualquier otra uniría a dos que ya están juntos.'
	},
	'fin.justas': {
		t: 'Todo está unido con un peso total de {peso}: es el árbol de expansión mínima. Rondas: {rondas}. No sobra ninguna arista.',
		porque: 'Es un árbol porque une a todos sin formar ningún ciclo, y mínimo porque no había otro posible: si falta cualquiera de estas aristas, algún vértice queda separado.'
	},
	'fin.partes': {
		t: 'Nadie puede elegir ya, y quedan {grupos} grupos. Sale un árbol por cada parte del grafo. Peso total: {peso}. Rondas: {rondas}.',
		porque: 'Es lo mejor que se puede hacer: cada parte queda unida al menor coste. A un conjunto de árboles separados se le llama bosque.'
	}
};
