import { textosGrafo } from '../../_comun/grafo.js';

const GANA = { t: '{v} llega a {escala}. ¿Gana algún destino nuevo haciendo escala ahí?', opciones: ['Sí, al menos uno', 'No, ninguno'] };
const SIRVE = {
	t: 'Toca probar {escala} como escala. ¿Puede ser una parada en medio de algún viaje?',
	opciones: ['Sí: a {escala} se llega, y de {escala} se sigue', 'No: a {escala} no llega ningún otro', 'No: de {escala} no se sale hacia ningún otro']
};
const ALGUIEN = { t: 'Vamos a seguir las flechas de {actual}. ¿Llevan a alguien que aún no tenga su sí en la fila de {origen}?', opciones: ['Sí', 'No'] };

export default {
	...textosGrafo,
	// Aquí todas las aristas tienen un solo sentido, y conviene que la frase lo diga.
	'grafo.arista': { t: 'Una flecha nueva va de {de} a {a}. La tabla cuenta solo las flechas hasta que se calcule.' },
	'grafo.yaUnidos': { t: 'Ya hay una flecha de {de} a {a}: no se añade otra.' },
	'grafo.noUnidos': { t: 'No hay ninguna flecha de {de} a {a} que cortar.' },
	'grafo.cortar': { t: 'Se corta la flecha que va de {de} a {a}.' },
	'grafo.cortada': { t: 'Flechas que quedan: {aristas}. Algunos caminos pueden haberse roto, así que la tabla vuelve a contar solo las flechas.' },
	'grafo.quitar': { t: 'Quitamos {vertice} y todas las flechas que entran o salen de él: {cuantas}.' },
	'grafo.quitado': { t: '{vertice} ya no está. Vértices que quedan: {vertices}. Flechas: {aristas}.' },
	'grafo.bucle': { t: 'Aquí no se dibujan flechas de un vértice a sí mismo, y {vertice} está elegido dos veces. Elige dos vértices distintos.' },

	'vacio': { t: 'No hay ningún vértice, así que no hay parejas por las que preguntar.' },

	// ---- Warshall ----
	'inicio': {
		t: 'La tabla empieza con lo que se ve en el dibujo: un sí por cada flecha. Flechas: {flechas}.',
		porque: 'La fila dice de dónde se sale y la columna, adónde se llega. Faltan los viajes con escalas: salir de un vértice, pasar por otros y acabar en un tercero.'
	},
	'diagonal.propia': {
		t: 'La diagonal se llena de sí: cada vértice llega a sí mismo sin moverse.',
		porque: 'Es una decisión, no un cálculo. Hay libros que cuentan ese viaje de cero flechas y libros que no. A esta versión se la llama cierre reflexivo y transitivo.'
	},
	'escala': {
		t: 'Probamos {escala} como escala. Por ahora llegan a {escala}: {llegan}. Desde {escala} se llega a: {salen}.',
		porque: 'Quien llega a {escala} puede seguir hasta cualquiera de sus destinos. Es «por ahora» porque puede haber caminos que pasen por escalas aún sin probar: aparecerán cuando les toque.',
		pregunta: SIRVE
	},
	'escala.sinEntrada': {
		t: 'Probamos {escala} como escala, pero a {escala} no llega ningún otro vértice. No puede estar en medio de ningún viaje.',
		caso: 'No sirve de escala', pregunta: SIRVE
	},
	'escala.sinSalida': {
		t: 'Probamos {escala} como escala, pero desde {escala} no se llega a ningún otro vértice: puede ser el final de un viaje, nunca el medio.',
		caso: 'No sirve de escala', pregunta: SIRVE
	},
	'atajo': {
		t: '{v} llega a {escala}, y {escala} llega a {w}. Entonces {v} llega a {w}: un sí nuevo.',
		caso: 'Sí nuevo', pregunta: GANA,
		porque: 'No importa cuántas flechas haya en cada mitad del viaje. Si las dos mitades existen, el viaje entero también.'
	},
	'atajo.vuelta': {
		t: '{v} llega a {escala}, y {escala} llega a {v}. Entonces {v} puede salir y volver: sí en su casilla de la diagonal.',
		caso: 'Ida y vuelta', pregunta: GANA,
		porque: 'La diagonal es donde la fila y la columna son el mismo vértice. Un sí ahí significa que está en un ciclo.'
	},
	'fila.igual': {
		t: '{v} llega a {escala}, pero con eso no gana nada: ya llegaba a {alcanza}. Su fila no cambia.',
		caso: 'Nada nuevo', pregunta: GANA,
		porque: 'Aquí solo se pregunta si hay camino, no cuántos hay ni cuál es el más corto. Encontrar otro no cambia un sí.'
	},

	// ---- Un recorrido desde cada vértice ----
	'rec.inicio': {
		t: 'La tabla empieza en blanco. Desde un vértice seguimos flechas hasta no encontrar a nadie nuevo y con eso rellenamos su fila. Después, el siguiente.',
		porque: 'La fila dice de dónde se sale y la columna, adónde se llega. Seguir flechas desde un vértice da justo una fila.'
	},
	'rec.sale': {
		t: 'Empieza la fila de {origen}. Con una sola flecha llega a: {nuevos}. {cuantos|Queda|Quedan} en espera hasta que miremos sus flechas.',
		porque: 'Quedan en espera los que ya tienen su sí pero cuyas flechas no se han mirado. En qué orden se miren no cambia el resultado.'
	},
	'rec.filaVacia': { t: 'De {origen} no sale ninguna flecha: no llega a nadie y toda su fila dice no.' },
	'rec.nuevos': {
		t: 'Seguimos por {actual}. Sus flechas descubren a {nuevos}: {origen} también llega ahí, pasando por {actual}.',
		pregunta: ALGUIEN
	},
	'rec.vuelta': {
		t: 'Seguimos por {actual}. Sus flechas dan sí nuevos en la fila de {origen}: {nuevos}. Se ha vuelto a la salida, así que {origen} está en un ciclo.',
		caso: 'Ida y vuelta', pregunta: ALGUIEN,
		porque: 'La casilla donde la fila y la columna son el mismo vértice solo dice sí cuando se puede salir de él y regresar.'
	},
	'rec.conocidos': {
		t: 'Seguimos por {actual}. Sus flechas llevan a {vecinos}, y la fila de {origen} ya tenía ese sí. Nada que apuntar.',
		pregunta: ALGUIEN,
		porque: 'No volver a esperar por los conocidos es lo que evita dar vueltas sin fin cuando hay un ciclo.'
	},
	'rec.sinFlechas': { t: 'Seguimos por {actual}, pero de ahí no sale ninguna flecha.' },
	'rec.filaCompleta': {
		t: 'No queda nadie en espera: la fila de {origen} está completa. Lo que seguía en blanco es un no: {faltan}.',
		porque: 'Se han seguido todas las flechas de todos los vértices alcanzados. Si alguno no ha aparecido, no hay camino hasta él.'
	},
	'rec.filaLlena': { t: 'No queda nadie en espera y no hay casillas en blanco: {origen} llega a todos, también a sí mismo.' },

	// ---- Al terminar ----
	'diagonal.ciclos': {
		t: 'La diagonal delata los ciclos. Tienen sí: {ciclos}. De ahí se puede salir y volver.',
		porque: 'Nadie ha puesto esos sí a mano: han salido porque hay un camino que regresa.'
	},
	'diagonal.limpia': {
		t: 'En la diagonal no hay ningún sí: nadie puede volver a su punto de partida. El grafo no tiene ciclos.',
		porque: 'Es una forma de detectar ciclos, aunque hay otras mucho más rápidas si solo interesa eso.'
	},
	'fin': {
		t: 'La tabla está completa. Parejas con camino: {total}. De ellas, deducidas: {nuevas}.',
		porque: 'Con las flechas deducidas dibujadas, ya no hace falta hacer escalas: si hay camino, hay flecha directa. A ese grafo se le llama cierre transitivo.'
	},
	'fin.reflexivo': {
		t: 'La tabla está completa. Parejas con camino: {total}, contando a cada uno consigo mismo. De ellas, deducidas: {nuevas}.',
		porque: 'Es lo mismo que sale sin contarse a sí mismo, con toda la diagonal en sí. A cambio, la diagonal ya no dice nada de los ciclos.'
	},
	'fin.nada': {
		t: 'La tabla está completa y no ha habido nada que deducir: siempre que hay camino de un vértice a otro, hay también una flecha directa.',
		porque: 'Cuando esto pasa se dice que la relación es transitiva: si uno llega a otro y ese a un tercero, el primero ya estaba unido con el último.'
	},
	'fin.sinFlechas': { t: 'La tabla está completa. Sin flechas no hay viajes de un vértice a otro, así que no se deduce nada.' },
	'fin.todos': {
		t: 'La tabla está completa y todo dice sí: desde cualquier vértice se puede ir a cualquier otro.',
		porque: 'Un grafo así se llama fuertemente conexo.'
	},

	// ---- Consultar ----
	'consulta.sinTabla': { t: 'Para saber si {de} llega a {a} hace falta la tabla completa, y de momento solo cuenta las flechas. Calcula primero.' },
	'consulta.si': {
		t: 'Fila de {de}, columna de {a}: sí, hay camino. Basta con mirar una casilla.',
		porque: 'Para eso sirve calcularlo todo una vez: después cada pregunta se contesta al momento.'
	},
	'consulta.no': { t: 'Fila de {de}, columna de {a}: no. Por muchas flechas que se sigan desde {de}, a {a} no se llega nunca.' },
	'consulta.directo': { t: 'No hace falta ninguna escala: hay una flecha de {de} a {a}.' },
	'consulta.propio': { t: 'Es el mismo vértice: {de} ya está en su destino.' },
	'consulta.camino': {
		t: 'Este es uno de los caminos de {de} a {a}: {camino}.',
		porque: 'Se saca sin buscar en el grafo. Junto a cada sí deducido se apuntó por dónde se pasaba, y eso parte el viaje en dos mitades más cortas, una y otra vez.'
	}
};
