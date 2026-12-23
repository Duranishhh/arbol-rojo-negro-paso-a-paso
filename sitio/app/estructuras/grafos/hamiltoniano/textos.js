import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

const SEGUIR = { t: 'Llevamos {llevamos}. De lo que queda por probar desde {actual}, lo más barato es ir a {vecino}, que cuesta {peso}. La mejor ruta conocida cuesta {mejor}. ¿Qué toca?', opciones: ['Ir a {vecino}', 'Dejarlo y volver atrás'] };
const HASTA_DONDE = { t: 'Hay que volver atrás deshaciendo lo menos posible. ¿Hasta qué vértice?' };

export default {
	...textosGrafo,
	...textosPeso,
	'vacio': { t: 'No hay vértices, así que no hay nada que buscar.' },
	'pocos': { t: 'Con {n} {n|vértice|vértices} no hay ciclo posible: hacen falta al menos tres para salir y volver sin repetir arista.' },

	// ---- Antes de buscar

	'imposible.grado': {
		t: '{v} {grado|tiene una sola arista|no tiene ninguna arista}. En un ciclo se entra en cada vértice por una arista y se sale por otra. Aquí no hay ciclo, y no hace falta buscar.',
		caso: 'Imposible a simple vista',
		porque: 'Que cada vértice tenga dos aristas es necesario, pero no basta: hay grafos en los que todos tienen tres y tampoco hay ciclo que pase por todos.'
	},
	'imposible.separado': {
		t: 'Desde {origen} no se puede llegar a {lejos}, ni dando rodeos. Es imposible pasar por todos, y no hace falta buscar.',
		caso: 'Imposible a simple vista'
	},

	// ---- La búsqueda

	'inicio.ciclo': {
		t: 'Buscamos un ciclo que pase una sola vez por cada vértice. Empezamos el camino en {origen}, y al final habrá que volver aquí.',
		porque: 'Da igual por dónde se empiece: si existe un ciclo que pasa por todos, también pasa por {origen}.'
	},
	'inicio.camino': {
		t: 'Buscamos un camino que pase una sola vez por cada vértice. Empieza en {origen} y puede acabar en cualquiera: no hay que volver.'
	},
	'avanza': {
		t: 'De {actual} pasamos a {vecino}, el primero de sus vecinos que no está en el camino.',
		porque: 'No sabemos si es buena elección. Se prueba por orden alfabético y, si sale mal, se deshará.'
	},
	'avanza.otro': { t: 'Probamos otra salida desde {actual}: pasamos a {vecino}, el siguiente vecino que no está en el camino.' },
	'callejon': {
		t: 'Todos los vecinos de {actual} están ya en el camino, pero {n|falta|faltan} {faltan}. Es un callejón sin salida.',
		caso: 'Callejón'
	},
	'noCierra': {
		t: 'El camino ya pasa por todos, pero de {actual} no hay arista a {origen}. No se puede cerrar el ciclo: este intento no vale.',
		caso: 'No se cierra'
	},
	'vuelve': {
		t: 'Vuelta atrás hasta {actual}, el último del camino al que le queda un vecino por probar. Salen del camino: {quitados}.',
		porque: 'Se deshace lo menos posible. Todo lo que empieza como el camino que queda, y sigue por lo ya probado, está descartado.',
		pregunta: HASTA_DONDE
	},
	'deprisa.llega': { t: 'Seguimos igual, sin parar en cada intento. Tras {vueltas} vueltas atrás más, el camino pasa por todos los vértices y acaba en {fin}.' },
	'deprisa.nada': { t: 'Seguimos igual, sin parar en cada intento: {vueltas} vueltas atrás más, hasta que no queda nada por probar.' },
	'deprisa.ruta': { t: 'Seguimos igual, sin parar en cada intento: {vueltas} vueltas atrás más. La mejor ruta que queda apuntada cuesta {coste}.' },

	'fin.ciclo': {
		t: 'El camino ya pasa por todos y {fin} tiene una arista a {origen}: el ciclo se cierra. Vueltas atrás que ha costado: {total}.',
		porque: 'A un ciclo que pasa una sola vez por cada vértice se le llama hamiltoniano. Encontrarlo puede costar mucho, pero comprobar que vale es seguirlo con el dedo.'
	},
	'fin.camino': { t: 'El camino sale de {origen}, acaba en {fin} y pasa una sola vez por cada vértice. Vueltas atrás que ha costado: {total}.' },
	'fin.solo': { t: '{origen} es el único vértice y ya está en el camino, así que no hay nada más que visitar.' },
	'fin.sin.ciclo': {
		t: 'Hemos vuelto hasta {origen} y tampoco le queda nada por probar. No hay ningún ciclo que pase por todos. Vueltas atrás: {total}.',
		porque: 'Para decir que sí basta con enseñar un ciclo. Para decir que no, este método tiene que agotar todas las posibilidades.'
	},
	'fin.sin.camino': { t: 'Está todo probado: ningún camino que empiece en {origen} pasa por todos los vértices. Quizá sí lo haya empezando en otro. Vueltas atrás: {total}.' },
	'fin.agotado': {
		t: 'Tras {total} vueltas atrás lo dejamos sin respuesta: quedan demasiadas posibilidades. Puede que haya solución y puede que no.',
		porque: 'Con {n} vértices puede haber millones de posibilidades. Cada vértice que se añade las multiplica.'
	},

	// ---- El vecino más cercano

	'cerca.inicio': {
		t: 'Cada vértice es una ciudad, y cada peso, lo que cuesta el viaje. Salimos de {origen} con una regla sencilla: ir siempre a la más barata sin visitar.',
		porque: 'Al terminar habrá que volver a {origen}. Decidir mirando solo el próximo viaje es rápido, pero no garantiza la ruta más barata.'
	},
	'cerca.va': {
		t: 'De las que faltan, la más barata desde {actual} es {vecino}: cuesta {peso}. Vamos, y ya llevamos {coste}.',
		pregunta: { t: 'Estamos en {actual} y vamos siempre a la ciudad sin visitar más barata. ¿Cuál toca?' }
	},
	'cerca.empate': { t: 'Desde {actual} empatan {iguales}, a {peso}. Elegimos {vecino} por orden alfabético. Llevamos {coste}.', caso: 'Empate' },
	'cerca.unica': {
		t: 'Desde {actual} solo se puede ir a una ciudad sin visitar, {vecino}. Cuesta {peso}, y no hay elección. Llevamos {coste}.',
		porque: 'Es el punto débil de esta regla: lo barato se gasta al principio y al final queda lo que quede.'
	},
	'cerca.vuelve': {
		t: 'Ya están todas. Volver de {actual} a {origen} cuesta {peso}, y no se puede evitar. La ruta completa sale por {coste}.',
		porque: 'La vuelta nunca se tuvo en cuenta al elegir. Para saber si había una ruta más barata hay que buscar la mejor.'
	},
	'cerca.atascado': { t: 'De {actual} no sale ninguna arista a {n|la que falta|las que faltan}: {faltan}. Esta regla no rectifica, así que se queda sin ruta.', caso: 'Atascado' },
	'cerca.noVuelve': { t: 'Ya están todas, pero de {actual} no hay arista a {origen}. Esta regla no rectifica, así que se queda sin ruta.', caso: 'Sin vuelta' },

	// ---- La mejor ruta

	'ruta.referencia': {
		t: 'Primero, una ruta de referencia: yendo siempre a la ciudad más barata sale una por {coste}. A partir de ahora solo interesa lo que cueste menos.',
		porque: 'Tener pronto una ruta, aunque no sea la mejor, permite abandonar las que ya cuestan tanto como ella.'
	},
	'ruta.sinReferencia': { t: 'Saliendo de {origen} y yendo siempre a la ciudad más barata, la ruta no se completa. Buscamos sin referencia: cualquiera que se cierre servirá para empezar.' },
	'ruta.inicio': { t: 'Empezamos en {origen}. Iremos alargando el camino y, desde cada ciudad, probaremos primero los viajes más baratos.' },
	'ruta.avanza': {
		t: 'De {actual} vamos a {vecino}, el viaje más barato de los que quedan por probar. Llevamos {coste}, todavía menos que {mejor}, así que seguimos.',
		pregunta: SEGUIR
	},
	'ruta.avanzaLibre': { t: 'De {actual} vamos a {vecino}, el viaje más barato de los que quedan por probar. Llevamos {coste}.' },
	'ruta.poda': {
		t: 'De las que faltan, la más barata desde {actual} es {vecino}, y ya serían {seria}. La mejor ruta cuesta {mejor}: por aquí no se puede mejorar.',
		caso: 'Se abandona',
		porque: 'Cada viaje suma, nunca resta. Y si con el más barato ya no se mejora, con los demás tampoco. A abandonar así una rama entera se le llama podar.',
		pregunta: SEGUIR
	},
	'ruta.noVuelve': { t: 'Están todas, pero de {actual} no hay arista a {origen}. No se puede cerrar la ruta.', caso: 'No se cierra' },
	'ruta.primera': { t: 'Están todas y la vuelta de {actual} a {origen} cuesta {peso}. Ya tenemos una primera ruta, por {coste}.', caso: 'Primera ruta' },
	'ruta.gana': {
		t: 'Están todas y la vuelta de {actual} a {origen} cuesta {peso}. Total: {coste}, menos que {antes}. Es la nueva mejor ruta.',
		caso: 'Mejora',
		porque: 'No se puede parar aquí: quizá haya otra más barata todavía. Pero ahora se abandonará antes, porque hay que bajar de {coste}.'
	},
	'ruta.pierde': { t: 'Están todas y la vuelta de {actual} a {origen} cuesta {peso}. Total: {coste}, que no baja de {antes}. No nos sirve.', caso: 'No mejora' },
	'ruta.vuelve': {
		t: 'Vuelta atrás hasta {actual}: desde ahí aún hay un viaje sin probar con el que no se llega a {mejor}. Salen del camino: {quitados}.',
		pregunta: HASTA_DONDE
	},

	'fin.mejora': {
		t: 'No queda nada que baje de {coste}: ninguna ruta es más barata. Yendo siempre a la ciudad más cercana costaba {referencia}.',
		porque: 'Lo mejor en cada momento no siempre es lo mejor en conjunto. A veces conviene un viaje más caro ahora para evitar otro peor después.'
	},
	'fin.igual': { t: 'No queda nada que baje de {coste}. La ruta de referencia ya era de las más baratas, pero hasta ahora no lo sabíamos.' },
	'fin.ruta': { t: 'No queda nada que baje de {coste}. La ruta más barata que hemos encontrado es {ruta}.' },
	'fin.sinRuta': { t: 'Está todo probado y ninguna ruta pasa una sola vez por cada ciudad y vuelve al principio.' },
	'fin.agotadoRuta': {
		t: 'Tras {total} vueltas atrás lo dejamos: quedan demasiadas posibilidades. La mejor ruta que conocemos cuesta {coste}, pero puede haber otra más barata.',
		porque: 'Con {n} ciudades puede haber millones de rutas. En la práctica muchas veces basta con una buena, aunque no sea la mejor.'
	}
};
