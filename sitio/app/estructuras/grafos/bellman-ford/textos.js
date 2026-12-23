import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Aquí toda arista tiene peso, así que se cuenta siempre con él.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const DECIDIR = { t: 'Hasta ahora se llegaba a {a} con {antes}. Por {arista} serían {total}. ¿Qué toca?', opciones: ['Apuntar el camino nuevo', 'Dejarlo como estaba'] };

export default {
	...deGrafo,
	...textosPeso,

	'inicio': {
		t: 'Salimos de {origen}: su distancia es 0. La de todos los demás empieza en infinito (∞), porque aún no hemos encontrado cómo llegar.',
		porque: 'La distancia de un vértice es la suma de los pesos de las aristas por las que se pasa. Empieza en infinito para que cualquier camino que aparezca sea mejor.'
	},
	'pasada.primera': {
		t: 'Vamos a repasar todas las aristas en el orden de la lista. Cada repaso completo es una pasada, y {maximo|hará|harán} falta {maximo} como mucho.',
		porque: 'Hay {vertices} vértices. Un camino que no repite ninguno tiene {maximo} {maximo|arista|aristas} como mucho, y cada pasada asegura al menos una arista más de cada camino. Si después algo siguiera bajando, habría un ciclo que resta, y eso también se comprueba.'
	},
	'saltar': {
		t: 'Aún no sabemos llegar a {origenes}. {n|Esta arista sale|Estas aristas salen} de ahí, así que de momento no {n|sirve|sirven}: {aristas}.',
		caso: 'Todavía no se llega',
		pregunta: { t: 'Toca {primera}, pero la distancia de {de} es infinita. ¿Qué se hace?', opciones: ['Saltarla de momento', 'Apuntar su peso como distancia de {a}'] },
		porque: 'Un camino que empieza por un sitio al que no se llega no existe. Si más tarde aparece la forma de llegar, la siguiente pasada lo aprovechará.'
	},
	'saltar.muchas': {
		t: 'Las {n} aristas siguientes salen de vértices a los que aún no sabemos llegar, así que de momento no sirven.',
		caso: 'Todavía no se llega',
		pregunta: { t: 'Toca {primera}, pero la distancia de {de} es infinita. ¿Qué se hace?', opciones: ['Saltarla de momento', 'Apuntar su peso como distancia de {a}'] },
		porque: 'Un camino que empieza por un sitio al que no se llega no existe. Si más tarde aparece la forma de llegar, la siguiente pasada lo aprovechará.'
	},
	'descubrir': {
		t: 'Por {arista} se llega a {a} con {cuenta}. Es el primer camino que encontramos hasta {a}, así que se apunta.',
		caso: 'Primer camino',
		porque: 'Se suman lo que ya cuesta llegar a {de} y el peso de la arista. Esta distancia puede bajar más adelante: aquí nada es definitivo hasta el final.'
	},
	'mejora': {
		t: 'Por {arista} se llega a {a} con {cuenta}, menos que {antes}. Su distancia baja y ahora viene de {de}.',
		caso: 'Camino mejor', pregunta: DECIDIR,
		porque: 'Si {a} ya había servido para calcular otras distancias, esas se han quedado anticuadas. Las corregirán las aristas que quedan o la siguiente pasada.'
	},
	'peor': {
		t: 'Por {arista} se llegaría a {a} con {cuenta}. No es menos que {antes}, así que nada cambia.',
		caso: 'No mejora', pregunta: DECIDIR,
		porque: 'Solo se cambia cuando la distancia baja. Con un empate tampoco se ganaría nada.'
	},
	'noMejoran': {
		t: 'Repasamos {aristas}: por ninguna se llega a su destino con menos de lo que ya está apuntado.',
		caso: 'No mejoran',
		porque: 'Hay que mirarlas otra vez aunque ya lo hiciéramos en la pasada anterior: la distancia de su vértice de salida podría haber bajado desde entonces.'
	},
	'noMejoran.muchas': {
		t: 'Repasamos las {n} aristas siguientes: por ninguna se llega a su destino con menos de lo que ya está apuntado.',
		caso: 'No mejoran',
		porque: 'Hay que mirarlas otra vez aunque ya lo hiciéramos en la pasada anterior: la distancia de su vértice de salida podría haber bajado desde entonces.'
	},
	'pasada.otra': {
		t: 'En la pasada {pasada} {n|ha bajado|han bajado} {bajan}, y eso puede abaratar otros caminos. Volvemos al principio de la lista: pasada {siguiente}.',
		pregunta: { t: 'La pasada {pasada} ha terminado y {n|ha bajado|han bajado} {bajan}. ¿Podemos parar?', opciones: ['Sí, ya se han mirado todas las aristas', 'No, hay que repasarlas otra vez'] },
		porque: 'Una arista que se miró pronto pudo usar una distancia que bajó después. Lo que sí es seguro es que ya están bien los caminos más cortos de hasta {pasada} {pasada|arista|aristas}, si no hay ciclos que resten.'
	},
	'pasada.deUnaVez': {
		t: 'Pasada {pasada}, contada de una vez: {n|baja|bajan} {bajan}. Mientras algo cambie, no podemos parar.',
		porque: 'Se hace igual que en las anteriores: arista por arista, en el orden de la lista.'
	},
	'pasada.quieta': {
		t: 'En la pasada {pasada} no ha bajado ninguna distancia. Repetirla daría lo mismo, así que paramos.',
		pregunta: { t: 'La pasada {pasada} recorre toda la lista y ninguna distancia baja. ¿Qué toca?', opciones: ['Dar otra pasada, por si acaso', 'Parar'] },
		porque: 'La siguiente pasada haría exactamente las mismas sumas con los mismos números. Parar aquí ahorra trabajo cuando no hacen falta todas.'
	},
	'comprobar': {
		t: '{maximo|Ya va|Ya van} {maximo} {maximo|pasada|pasadas}, {maximo|la que basta|las que bastan} para cualquier camino sin vértices repetidos. Damos una más solo para comprobar.',
		porque: 'Si algo bajase todavía, sería por un camino que repite algún vértice, es decir, que da una vuelta. Y dar una vuelta solo abarata si sus pesos suman menos de cero.'
	},
	'comprobar.bien': {
		t: 'La comprobación recorre toda la lista y nada baja. Las distancias son las buenas: desde el origen no se llega a ningún ciclo que reste.',
		pregunta: { t: 'En la comprobación no baja ninguna distancia. ¿Qué significa?', opciones: ['Que las distancias son definitivas', 'Que hay una vuelta que resta'] }
	},
	'comprobar.baja': {
		t: 'Por {arista}, la distancia de {a} baja de {antes} a {total}. A estas alturas eso solo puede deberse a un ciclo que resta.',
		caso: 'Ciclo negativo',
		pregunta: { t: 'Estamos comprobando y, por {arista}, {a} bajaría de {antes} a {total}. ¿Qué significa?', opciones: ['Que faltaba una pasada', 'Que hay una vuelta que resta'] },
		porque: 'Un ciclo es un camino que vuelve a su punto de partida. Si sus pesos suman menos de cero, cada vuelta abarata el camino, y por eso las distancias no dejan nunca de bajar.'
	},
	'ciclo.empieza': {
		t: 'Para encontrar el ciclo, vamos hacia atrás con la tabla: {v} viene de {previo}. Pararemos al repetir un vértice.',
		porque: 'La última arista que bajó puede no estar en el ciclo, pero el camino que la trajo hasta aquí sí pasa por él.'
	},
	'ciclo.atras': { t: 'Seguimos hacia atrás: {v} viene de {previo}. Por {previo} aún no habíamos pasado.' },
	'ciclo.cerrado': {
		t: '{v} viene de {repetido}, por donde ya habíamos pasado. Este es el ciclo: {ciclo}. Sus pesos suman {cuenta}.',
		caso: 'Ciclo negativo'
	},
	'ciclo.fuera': {
		t: 'En la búsqueda pasamos también por {fuera}, que no {n|está|están} en el ciclo: solo se {n|abarata|abaratan} porque su camino viene de él.'
	},
	'ciclo.sinFin': {
		t: 'Con cada vuelta al ciclo, el camino cuesta menos. Por eso no hay un camino más corto hasta {sinFin}: la distancia baja sin fin (−∞).',
		porque: 'No es un fallo del algoritmo: la pregunta no tiene respuesta para los vértices del ciclo ni para los que se alcanzan desde él.'
	},
	'ciclo.hayOtro': {
		t: 'Fuera de esos vértices, todavía hay alguna distancia que bajaría: hay otro ciclo que resta. Tampoco tiene camino más corto quien se alcanza desde él: {otros}.'
	},
	'ciclo.buenas': {
		t: 'Desde los vértices que bajan sin fin no se llega a {buenas}, así que {n|su distancia sí es la buena|sus distancias sí son las buenas}.'
	},
	'fin.todos': {
		t: 'La tabla tiene la distancia más corta desde {origen} a cada vértice. Las aristas marcadas forman esos caminos.',
		porque: 'De cada vértice está apuntado de quién viene. Siguiendo esa columna hacia atrás se saca el camino a cualquiera.'
	},
	'fin.faltan': {
		t: 'Ya están las distancias más cortas desde {origen}. No hay camino hasta {faltan}: {n|su distancia se queda|sus distancias se quedan} en infinito.'
	},
	'fin.cicloAparte': {
		t: 'Entre los vértices a los que no se llega hay un ciclo que resta. No se ha detectado, y tampoco molesta: desde {origen} no se puede entrar en él.',
		caso: 'Ciclo inalcanzable',
		porque: 'Las aristas que salen de una distancia infinita se saltan siempre. Para encontrar cualquier ciclo, esté donde esté, habría que empezar con todas las distancias a 0.'
	},
	'fin.solo': { t: '{origen} es el único vértice del grafo: su distancia es 0 y no hay nada más que calcular.' },
	'fin.sinAristas': { t: 'El grafo no tiene aristas: no hay nada que repasar. Desde {origen} no se llega a ningún otro vértice.' },

	'camino.empieza': {
		t: 'El camino se lee al revés: empezamos en {destino} y miramos en la tabla de quién viene.',
		porque: 'Desde {origen} no sabríamos qué arista tomar. En cambio, de cada vértice sí está apuntado cuál es el anterior.'
	},
	'camino.atras': { t: 'En la tabla, {v} viene de {previo}: la arista de {previo} a {v} es parte del camino.' },
	'camino.fin': { t: 'Hemos vuelto a {origen}. El camino más corto hasta {destino} es {camino}, y sus pesos suman {distancia}.' },
	'camino.mismo': { t: '{origen} es el propio origen: ya estamos allí y la distancia es 0.' },
	'leer.sinTabla': { t: 'Para leer el camino hasta {destino} hace falta la tabla completa. Calcula antes las distancias desde algún origen.' },
	'leer.infinita': { t: 'En la tabla, {destino} tiene distancia infinita: desde {origen} no se puede llegar.' },
	'leer.sinFin': { t: 'No hay un camino más corto hasta {destino}: antes de llegar siempre se puede dar otra vuelta al ciclo y gastar menos.' }
};
