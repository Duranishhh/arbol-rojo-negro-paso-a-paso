import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Todas las flechas llevan peso, así que la frase de unir sin peso no se usa.
const { 'grafo.arista': _sinPeso, ...comunes } = textosGrafo;

const CAMBIA = {
	t: 'De {v} a {escala} hay {ida}, y de {escala} a {w}, {resto}. En la casilla de {v} a {w} pone {antes}. ¿Cambia?',
	opciones: ['Sí, pasa a {total}', 'No, se queda en {antes}']
};
const SIRVE = {
	t: 'Toca probar {escala} como escala. ¿Puede ser una parada en medio de algún viaje?',
	opciones: ['Sí: a {escala} se llega, y de {escala} se sigue', 'No: a {escala} no llega ningún otro', 'No: de {escala} no se sale hacia ningún otro']
};

export default {
	...comunes,
	...textosPeso,
	// Aquí todas las aristas tienen un solo sentido, y conviene que la frase lo diga.
	'grafo.aristaPeso': { t: 'Una flecha nueva va de {de} a {a} y pesa {peso}. El grafo ha cambiado: la tabla queda vacía hasta que se calcule.' },
	'grafo.pesoCambia': { t: 'La flecha de {de} a {a} pasa de pesar {antes} a pesar {peso}. El grafo ha cambiado: la tabla queda vacía hasta que se calcule.' },
	'grafo.yaUnidos': { t: 'Ya hay una flecha de {de} a {a} con ese peso: no se añade otra.' },
	'grafo.noUnidos': { t: 'No hay ninguna flecha de {de} a {a} que cortar.' },
	'grafo.cortar': { t: 'Se corta la flecha que va de {de} a {a}.' },
	'grafo.cortada': { t: 'Flechas que quedan: {aristas}. La tabla queda vacía hasta que se calcule.' },
	'grafo.quitar': { t: 'Quitamos {vertice} y todas las flechas que entran o salen de él: {cuantas}.' },
	'grafo.quitado': { t: '{vertice} ya no está. Vértices que quedan: {vertices}. Flechas: {aristas}.' },
	'grafo.bucle': { t: 'Aquí no se dibujan flechas de un vértice a sí mismo, y {vertice} está elegido dos veces. Elige dos vértices distintos.' },

	'vacio': { t: 'No hay ningún vértice, así que no hay distancias que calcular.' },

	// ---- Calcular ----
	'inicio': {
		t: 'Empezamos por lo que dice el grafo: el peso de cada flecha va a su casilla de la tabla. Flechas: {flechas}.',
		porque: 'La fila dice de dónde se sale y la columna, adónde se llega. El peso es lo que cuesta recorrer la flecha: metros, minutos o dinero.'
	},
	'inicio.resto': {
		t: 'Quedarse donde uno está cuesta 0: esa es la diagonal. Donde aún no se conoce ningún camino, ponemos ∞.',
		porque: 'El símbolo ∞ se lee «infinito». Cualquier camino que aparezca medirá menos, así que lo sustituirá.'
	},
	'escala': {
		t: 'Probamos {escala} como escala, una parada en medio del viaje. Por ahora llegan a {escala}: {llegan}. Y desde {escala} se llega a: {salen}.',
		porque: 'Todo lo que hace falta está en la fila y la columna de {escala}. Ninguna de las dos cambia mientras se prueba: parar en {escala} no ayuda a llegar a {escala} ni a salir de ahí.',
		pregunta: SIRVE
	},
	'escala.sinEntrada': {
		t: 'Probamos {escala} como escala, pero ningún otro vértice llega a {escala}. No puede estar en medio de ningún viaje.',
		caso: 'No sirve de escala', pregunta: SIRVE
	},
	'escala.sinSalida': {
		t: 'Probamos {escala} como escala, pero desde {escala} no se llega a ningún otro vértice. Puede ser el final de un viaje, nunca el medio.',
		caso: 'No sirve de escala', pregunta: SIRVE
	},
	'mejora': {
		t: 'De {v} a {escala} hay {ida}, y de {escala} a {w}, {resto}. En total, {total}: menos que {antes}, así que lo sustituye.',
		caso: 'Más corto por la escala', pregunta: CAMBIA,
		porque: 'Cada mitad es ya la mejor que se conoce, con sus propias escalas si las tiene. También se apunta {previo}, la última parada antes de {w}: servirá para recuperar el camino.'
	},
	'mejora.primera': {
		t: 'De {v} a {escala} hay {ida}, y de {escala} a {w}, {resto}. En total, {total}: es el primer camino que encontramos de {v} a {w}.',
		caso: 'Primer camino', pregunta: CAMBIA,
		porque: 'Puede que otra escala lo mejore después. También se apunta {previo}, la última parada antes de {w}: servirá para recuperar el camino.'
	},
	'igual': {
		t: 'De {v} a {escala} hay {ida}, y de {escala} a {w}, {resto}. En total, {total}: más que {antes}, así que la casilla no cambia.',
		caso: 'El rodeo no compensa', pregunta: CAMBIA
	},
	'empate': {
		t: 'De {v} a {w} pasando por {escala} también hay {total}. Es un empate: nos quedamos con el camino que ya estaba.',
		caso: 'Empate',
		porque: 'Solo se cambia si se gana algo. Los dos caminos miden lo mismo, y con apuntar uno basta.'
	},
	'iguales': {
		t: 'Salimos de {v}. Pasar por {escala} no acorta el viaje a {destinos}: lo que ya había es igual o mejor.',
		caso: 'El rodeo no compensa'
	},
	'soloVuelta': {
		t: 'De {v} se va a {escala}, pero desde ahí solo se sigue a {v}. Ir y volver suma {total}, y no moverse cuesta 0: nada cambia.',
		caso: 'Ida y vuelta'
	},
	'vuelta.resta': {
		t: 'De {v} a {escala} hay {ida}, y de {escala} a {v}, {resto}. En total, {total}: ¡dar la vuelta cuesta menos que no moverse!',
		caso: 'Una vuelta que resta', pregunta: CAMBIA
	},
	'vuelta.fin': {
		t: 'Cada vez que se repite esa vuelta, el total baja más. Hay viajes que nunca tendrían una distancia mínima, así que paramos aquí.',
		porque: 'La vuelta es {camino}. Se llama ciclo negativo, y se descubre porque en la diagonal aparece un número menor que 0.'
	},
	'diagonal': {
		t: 'Hay pesos negativos, pero la diagonal sigue en 0: ninguna vuelta resta. Las distancias valen.',
		porque: 'Si alguna vuelta restase, en la casilla de uno de sus vértices consigo mismo habría salido un número negativo.'
	},
	'fin': {
		t: 'Ya se han probado todas las escalas. Cada casilla tiene la distancia más corta de su viaje.',
		porque: 'Después de cada escala, la tabla tiene los mejores caminos que solo paran en las ya probadas. Cuando están todas, no queda ningún camino por considerar.'
	},
	'fin.sinCamino': {
		t: 'Ya se han probado todas las escalas. Viajes con distancia: {con}. {sin|Queda|Quedan} {sin} con ∞: ahí no hay camino.',
		porque: 'Mientras faltaban escalas, ∞ era un «todavía no». Al acabar es un «no» definitivo.'
	},
	'fin.sinFlechas': { t: 'Ya está. Sin flechas no se puede ir a ningún otro vértice: en la tabla no hay más números que los de la diagonal.' },

	// ---- Recuperar un camino ----
	'consulta.sinTabla': { t: 'Para saber cómo ir de {de} a {a} hace falta la tabla completa. Calcula primero.' },
	'consulta.resta': { t: 'La tabla se quedó a medias porque hay una vuelta que resta: no se puede contestar cómo ir de {de} a {a}.' },
	'consulta.propio': { t: 'La salida y la llegada son {de}: no hay que moverse, y la distancia es 0.' },
	'consulta.no': { t: 'Fila de {de}, columna de {a}: ∞. No hay ningún camino de {de} a {a}.' },
	'consulta.distancia': {
		t: 'Fila de {de}, columna de {a}: la distancia es {total}. Para saber por dónde se va, tiramos del hilo desde el final.',
		porque: 'La letra pequeña de cada casilla es la parada anterior a la llegada. Con eso basta: no hace falta guardar el camino entero.'
	},
	'consulta.previo': {
		t: 'La letra pequeña dice que antes de {actual} se pasa por {previo}. Ahora toca mirar cómo se llega de {de} a {previo}, en la misma fila.',
		porque: 'Si el mejor camino pasa por {previo}, su primer trozo es también el mejor camino hasta {previo}.'
	},
	'consulta.camino': {
		t: 'Antes de {actual} se está en {previo}, que es la salida. Camino completo: {camino}. Mide {total}.'
	}
};
