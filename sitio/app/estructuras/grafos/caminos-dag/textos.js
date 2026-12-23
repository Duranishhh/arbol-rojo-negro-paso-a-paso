import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

const CAMBIA = { t: '{vecino} tiene ahora {antes}. {actual} está a {base} y su flecha pesa {peso}. ¿Qué se hace con {vecino}?', opciones: ['Se apunta el camino nuevo', 'Se queda como estaba'] };
const HACE_FALTA_ESPERAR = { t: '¿Tiene que moverse alguna otra tarea por este retraso?', opciones: ['Sí', 'No'] };

// Con pesos, la frase de unir es la de textosPeso.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

export default {
	...deGrafo,
	...textosPeso,
	// Aquí todas las aristas tienen un solo sentido, y conviene que la frase lo diga.
	'grafo.aristaPeso': { t: 'Una flecha de peso {peso} va de {de} a {a}. El orden puede cambiar: se saca de nuevo al calcular.' },
	'grafo.pesoCambia': { t: 'La flecha de {de} a {a} pasa de pesar {antes} a pesar {peso}.' },
	'grafo.yaUnidos': { t: 'Ya hay una flecha de {de} a {a} con ese peso. No cambia nada.' },
	'grafo.bucle': { t: 'Una flecha de {vertice} a sí mismo ya sería un ciclo. Elige dos vértices distintos.' },
	'grafo.quitar': { t: 'Quitamos {vertice}. Flechas que desaparecen con él: {cuantas}.' },
	'grafo.quitado': { t: '{vertice} ya no está. Vértices que quedan: {vertices}. Flechas: {aristas}.' },
	'grafo.noUnidos': { t: 'No hay ninguna flecha de {de} a {a} que cortar.' },
	'grafo.cortar': { t: 'Se corta la flecha que va de {de} a {a}.' },
	'grafo.cortada': { t: 'Los vértices siguen en su sitio. Flechas que quedan: {aristas}.' },

	// ---- Primera parte: el orden ----
	'orden.empieza': {
		t: 'Primero, el orden. El número junto a cada vértice dice cuántas flechas le llegan. El que tiene un 0 no espera a nadie y ya se puede colocar.',
		porque: 'Buscamos una fila en la que cada vértice vaya después de todos los que tienen una flecha hacia él. Se llama orden topológico.'
	},
	'orden.sigue': {
		t: '{v} tiene un 0: va en el puesto {puesto}. Sus flechas dejan de contar para: {vecinos}.',
		porque: 'Quien espera a {v} ya lo tiene colocado delante. Por eso le queda uno menos por esperar.'
	},
	'orden.sigueSinFlechas': { t: '{v} tiene un 0: va en el puesto {puesto}. De él no sale ninguna flecha, así que nadie lo esperaba.' },
	'orden.ciclo': {
		t: 'Quedan vértices sin colocar y ninguno tiene un 0. La culpa es de un ciclo: {ciclo}. No hay orden posible, y sin orden no podemos seguir.',
		porque: 'En un ciclo todos van antes que el siguiente, y el último antes que el primero. Este método solo sirve para grafos sin ciclos.'
	},
	'orden.fila': {
		t: 'Ponemos los vértices en fila, en ese orden. Ahora todas las flechas van hacia la derecha: nunca se puede volver atrás.',
		porque: 'Es lo que hace fácil el resto. Recorriendo la fila una vez, al llegar a un vértice ya se han visto todos los caminos que acaban en él.'
	},
	'orden.filaSinFlechas': { t: '{n|Este vértice forma él solo la fila|Ponemos los vértices en fila, en ese orden}. No hay ninguna flecha, así que de un vértice no se puede ir a otro.' },
	'orden.yaEsta': { t: 'La fila de antes sigue valiendo: el orden depende de las flechas, no de dónde se empiece.' },

	// ---- Segunda parte: los caminos ----
	'inicio': {
		t: 'Salimos de {origen}: su distancia es 0. A los demás todavía no sabemos llegar, y se apunta {infinito}.',
		porque: 'La distancia es la suma de los pesos de las flechas por las que se pasa. Empezar en {infinito} hace que cualquier camino que aparezca sea mejor.'
	},
	'inicio.solo': { t: 'Salimos de {origen}: su distancia es 0. No hay ningún otro vértice al que llegar.' },
	'antes': {
		t: '{n|Va|Van} antes que {origen} en la fila: {antes}. Como ninguna flecha vuelve hacia la izquierda, desde {origen} no se llega nunca ahí. {n|Se salta|Se saltan}.'
	},
	'turno': {
		t: 'Le toca a {actual}. Todas las flechas que le llegan ya se han mirado: su distancia, {distancia}, es definitiva.',
		porque: 'A {actual} solo se llega desde su izquierda, y esa parte de la fila está terminada. Por eso aquí no importa que haya pesos negativos.'
	},
	'turno.sinFlechas': { t: 'Le toca a {actual}. Su distancia, {distancia}, es definitiva. De él no sale ninguna flecha: no hay nada más que mirar.' },
	'salta': {
		t: 'Le toca a {actual}, pero sigue en {infinito}: no hay forma de llegar a él. Sus flechas no se miran.',
		caso: 'Sin camino',
		pregunta: { t: 'Le toca a {actual}, que sigue en {infinito}. ¿Se miran sus flechas?', opciones: ['Sí, pueden mejorar a otros', 'No, hasta él no se llega'] },
		porque: 'Un camino que pase por {actual} tendría que llegar antes a {actual}, y no existe.'
	},
	'salta.sinFlechas': { t: 'Le toca a {actual}, pero sigue en {infinito}: no hay forma de llegar a él. Tampoco sale de él ninguna flecha.', caso: 'Sin camino' },
	'primera': {
		t: 'Por {actual} se llega a {vecino} con {cuenta}. Es su primer camino, así que se apunta.',
		porque: 'Se suman lo que cuesta llegar a {actual} y el peso de la flecha que va hasta {vecino}.'
	},
	'mejora': {
		t: 'Por {actual}, {vecino} saldría a {cuenta}. Es menos que {antes}: se apunta y ahora viene de {actual}.',
		caso: 'Camino mejor', pregunta: CAMBIA
	},
	'mejora.largo': {
		t: 'Por {actual}, {vecino} saldría a {cuenta}. Es más que {antes}: se apunta y ahora viene de {actual}.',
		caso: 'Camino más largo', pregunta: CAMBIA,
		porque: 'Todo es igual que buscando el más corto, salvo esta comparación: ahora gana el que suma más.'
	},
	'peor': {
		t: 'Por {actual}, {vecino} saldría a {cuenta}. No es menos que {antes}: se queda como estaba, viniendo de {previo}.',
		caso: 'No mejora', pregunta: CAMBIA
	},
	'peor.largo': {
		t: 'Por {actual}, {vecino} saldría a {cuenta}. No es más que {antes}: se queda como estaba, viniendo de {previo}.',
		caso: 'No es más largo', pregunta: CAMBIA
	},
	'empate': {
		t: 'Por {actual}, {vecino} saldría a {cuenta}, lo mismo que tenía. Nos quedamos con el camino de antes, por {previo}.',
		caso: 'Empate',
		porque: 'Los dos caminos miden igual, así que valdría cualquiera. Lo habitual es cambiar solo cuando se mejora.'
	},
	'faltan': { t: 'Hemos llegado al final de la fila y no hay camino desde {origen} hasta: {faltan}.' },
	'fin': {
		t: 'Fin de la fila. {flechas|Se ha mirado|Se han mirado} {flechas} {flechas|flecha|flechas}, sin repetir ninguna. En verde quedan los caminos más cortos desde {origen}.',
		porque: 'Bellman-Ford, que también admite pesos negativos, puede tener que repasar todas las flechas muchas veces. Dijkstra tiene que buscar en cada turno el vértice más cercano, y con pesos negativos puede fallar. Aquí basta una pasada, gracias al orden.'
	},
	'fin.sinFlechas': { t: 'Fin de la fila. Desde {origen} no sale ninguna flecha: solo se llega a él mismo.' },
	'fin.largo': {
		t: 'Fin de la fila. {flechas|Se ha mirado|Se han mirado} {flechas} {flechas|flecha|flechas}, sin repetir ninguna. En verde quedan los caminos más largos desde {origen}.',
		porque: 'Esto solo funciona porque no hay ciclos. En un grafo cualquiera, encontrar el camino más largo sin repetir vértices es dificilísimo: no se conoce ningún método rápido.'
	},

	// ---- Leer un camino ----
	'leer.sinTabla': { t: 'Para leer el camino hasta {destino} hace falta la tabla. Calcula antes las distancias desde algún origen.' },
	'leer.noSeLlega': { t: 'En la tabla, {destino} no tiene camino: desde {origen} no se puede llegar.' },
	'camino.empieza': {
		t: 'El camino se lee de atrás hacia delante. Empezamos en {v}: en la tabla, viene de {previo}.',
		porque: 'De cada vértice está apuntado cuál es el anterior. Siguiendo esa columna se vuelve hasta el origen.'
	},
	'camino.atras': { t: 'Un paso más hacia atrás: {v} viene de {previo}.' },
	'camino.fin': { t: 'Hemos vuelto a {origen}. El camino más corto hasta {destino} es {camino}, y mide {distancia}.' },
	'camino.fin.largo': { t: 'Hemos vuelto a {origen}. El camino más largo hasta {destino} es {camino}, y mide {distancia}.' },
	'camino.mismo': { t: '{origen} es el propio origen: ya estamos allí, a distancia {distancia}.' },

	// ---- Ruta crítica: editar el proyecto ----
	'tareas.lleno': { t: 'Con {maximo} tareas el dibujo ya está lleno.' },
	'tareas.vertice': { t: 'Se añade la tarea {vertice}, que dura 1 día y no espera a nadie.' },
	'tareas.noEsta': { t: 'La tarea {vertice} no está en el proyecto.' },
	'tareas.quitar': { t: 'Quitamos la tarea {vertice}. Flechas que desaparecen con ella: {cuantas}.' },
	'tareas.quitado': { t: '{vertice} ya no está. Tareas que quedan: {vertices}. Flechas: {aristas}.' },
	'tareas.arista': { t: 'Una flecha de {de} a {a}: ahora {a} no puede empezar hasta que acabe {de}.' },
	'tareas.yaUnidos': { t: '{a} ya tenía que esperar a {de}: no se añade otra flecha.' },
	'tareas.bucle': { t: '{vertice} no puede esperarse a sí misma. Elige dos tareas distintas.' },
	'tareas.cortar': { t: '{a} deja de esperar a {de}: se quita la flecha.' },
	'tareas.cortada': { t: 'Flechas que quedan: {aristas}. El plan puede cambiar.' },
	'tareas.noUnidos': { t: 'No hay ninguna flecha de {de} a {a} que quitar.' },
	'duracion.cambia': { t: '{tarea} pasa de durar {antes} a durar {dias}. El plan de antes ya no vale: hay que volver a calcular.' },
	'duracion.cambiaSinPlan': { t: '{tarea} pasa de durar {antes} a durar {dias}. Se tendrá en cuenta al calcular el plan.' },
	'duracion.igual': { t: '{tarea} ya duraba {dias}. No cambia nada.' },

	// ---- Ruta crítica: calcular ----
	'sinTareas': { t: 'No hay ninguna tarea que planificar.' },
	'orden.tareas': {
		t: 'Ponemos las tareas en orden, cada una detrás de las que necesita: {orden}.',
		porque: 'Es un orden topológico. Así, al llegar a una tarea, ya sabemos cuándo acaban todas las que tiene que esperar.'
	},
	'orden.imposible': {
		t: 'Este proyecto es imposible: estas tareas se esperan unas a otras en círculo, {ciclo}. Ninguna podrá empezar jamás.',
		porque: 'Para hacer un plan hace falta un grafo sin ciclos. Quitar una de esas flechas rompe este círculo.'
	},
	'pronto.libre': {
		t: '{tarea} no espera a nadie: puede empezar el día 0. Como dura {dura}, acaba el día {fin}.',
		porque: 'El día 0 es el arranque del proyecto. Una tarea que acaba el día 3 deja libre ese mismo día 3 para que empiece la siguiente.'
	},
	'pronto.una': { t: '{tarea} solo espera a {previas}, que acaba el día {dia}. Empieza ese día y acaba el {fin}.' },
	'pronto.varias': {
		t: '{tarea} espera a {previas}. Hasta que no acaben todas no puede empezar, y lo último que acaba {n|es|son} {ultimas}, el día {dia}. Así acaba el {fin}.',
		caso: 'Espera a la última',
		pregunta: { t: '{tarea} espera a {listado}. ¿Qué día puede empezar, como pronto?' },
		porque: 'Se hacen a la vez, así que sus días no se suman. Y no basta con que acabe la primera: hacen falta todas.'
	},
	'total': {
		t: 'Lo último que acaba {n|es|son} {ultimas}, el día {total}. El proyecto no puede durar menos, por mucha gente que haya.',
		porque: 'Es la cadena de tareas más larga de todo el grafo. Como unas esperan a otras, añadir manos no la acorta.'
	},
	'tarde.empieza': {
		t: 'Ahora, de la última tarea a la primera: ¿cuál es el último día en que puede empezar cada una sin mover el final?',
		porque: 'No todas tienen la misma prisa. Lo que hay entre empezar pronto y empezar tarde es el margen de cada tarea.'
	},
	'tarde.final': { t: 'Nadie espera a {tarea}: basta con que acabe el día {total}. Como dura {dura}, tiene que empezar como tarde el {dia}.' },
	'tarde.una': { t: '{siguientes} espera a {tarea} y empieza como tarde el día {limite}. Como {tarea} dura {dura}, tiene que empezar como tarde el {dia}.' },
	'tarde.varias': {
		t: 'Esperan a {tarea}: {siguientes}. La fecha más apretada es el día {limite}, la de {primeras}. Restando lo que dura {tarea}, {dura}, sale el día {dia}.',
		caso: 'Manda la que más prisa tiene',
		pregunta: { t: 'Esperan a {tarea}: {listado}. ¿Qué día tiene que haber acabado {tarea}, como muy tarde?' },
		porque: 'Si {tarea} acabase después, esa tarea empezaría fuera de plazo, aunque a las demás les diera igual.'
	},
	'holgura': {
		t: 'Restando los dos comienzos sale la holgura: los días que una tarea se puede retrasar sin mover el final.',
		porque: 'En el diagrama es el hueco que le queda a la barra dentro de su recuadro de rayas.'
	},
	'critica.una': {
		t: 'Las tareas sin holgura forman la ruta crítica: {ruta}. Si una se retrasa un día, el proyecto entero también.',
		porque: 'Es el camino más largo del grafo. Para acabar antes hay que acortar alguna de estas tareas: tocar las demás no sirve.'
	},
	'critica.varias': {
		t: 'Hay más de una ruta crítica, todas igual de largas: {rutas}. Acortar solo una no adelanta el final.',
		porque: 'Mientras quede una ruta sin acortar, el proyecto sigue durando lo mismo. Una tarea que esté en todas sí lo adelanta.'
	},

	// ---- Ruta crítica: retrasar ----
	'retraso.sinPlan': { t: 'Para saber qué pasa si se retrasa {tarea} hace falta un plan. Calcula primero.' },
	'retraso.deshace': { t: 'Antes de probar otro retraso, quitamos el anterior: cada tarea vuelve a empezar lo más pronto posible.' },
	'retraso.empieza': { t: '{tarea} no empieza el día {antes}, sino el {dia}. Días de retraso: {dias}. Su holgura: {holgura}.' },
	'retraso.empuja': {
		t: '{culpable} aún no ha acabado cuando le tocaba a {tarea}: pasa de empezar el día {antes} a empezar el {dia}.',
		pregunta: HACE_FALTA_ESPERAR
	},
	'retraso.cabe': {
		t: 'El proyecto acaba igual, el día {total}: el retraso de {tarea} cabía en su holgura.',
		caso: 'Nadie lo nota', pregunta: HACE_FALTA_ESPERAR,
		porque: 'La holgura se comparte. Si {tarea} la gasta, las que vienen detrás pueden quedarse sin la suya.'
	},
	'retraso.alarga': {
		t: 'El retraso no cabía en la holgura de {tarea}. El proyecto acaba el día {nuevo} en vez del {total}.',
		caso: 'Se retrasa todo', pregunta: HACE_FALTA_ESPERAR
	}
};
