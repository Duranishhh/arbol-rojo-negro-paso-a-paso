import { textosGrafo } from '../../_comun/grafo.js';

const QUE_CABE = { t: 'Mira los números que hay junto a los vértices. ¿Qué recorrido permiten?', opciones: ['Un circuito: acaba donde empezó', 'Un camino: acaba en otro vértice', 'Ninguno'] };
const ESTA_ENTERO = { t: 'Los números valen, pero el dibujo no es de una sola pieza. ¿Se puede hacer el recorrido?', opciones: ['Sí: en lo que queda aparte no hay aristas', 'No: hay aristas a las que no se llega'] };
const QUE_HACER_CON_LA_CIMA = { t: 'Hemos retrocedido y la cima es {v}. ¿Qué toca?', opciones: ['Sacarlo también de la pila', 'Salir de él por una arista sin usar'] };
const SE_CRUZA = { t: 'Estamos en {v}, que tiene varias aristas sin usar. ¿Se puede cruzar ahora la que va a {destino}?', opciones: ['Sí: después aún se podría volver a {v}', 'No: después no se podría volver a {v}'] };

export default {
	...textosGrafo,
	'grafo.bucle': { t: 'Aquí no se dibujan aristas de {vertice} a sí mismo. Elige dos vértices distintos.' },
	'grafo.segunda': { t: 'Otra arista entre {de} y {a}: ahora hay dos, y habrá que pasar por las dos.' },
	'grafo.yaUnidos': { t: 'No cabe otra arista de {de} a {a} en el dibujo.' },
	'grafo.noUnidos': { t: 'No hay ninguna arista de {de} a {a} que se pueda quitar.' },
	'grafo.cortar': { t: 'Se quita una arista entre {de} y {a}.' },

	// ---- ¿Hay recorrido?

	'vacio': { t: 'No hay vértices, así que no hay nada que recorrer.' },
	'sinAristas': { t: 'No hay ninguna arista, así que no hay nada que recorrer.' },
	'grados': {
		t: 'Contamos las aristas de cada vértice: ese número es su grado. Cada vez que se pasa por un vértice se gastan dos: una al entrar y otra al salir.',
		porque: 'Antes de buscar el recorrido se comprueba si existe. Con los grados casi se sabe ya, sin probar ningún camino.'
	},
	'grados.pares': {
		t: 'Todos los grados son pares: a cada entrada en un vértice le corresponde una salida. Los grados permiten un circuito, que acaba donde empezó.',
		porque: 'La salida también tiene grado par: la arista por la que se empieza hace pareja con la que se usa para volver al final.',
		pregunta: QUE_CABE
	},
	'grados.dos': {
		t: 'Solo {p} y {q} tienen grado impar. Uno será el principio y el otro, el final: los grados permiten un camino, pero no un circuito.',
		porque: 'En el primer vértice hay una salida sin su entrada, y en el último, una entrada sin su salida. Por eso les sobra una arista.',
		pregunta: QUE_CABE
	},
	'grados.impares': {
		t: 'Hay {n} vértices de grado impar: {cuales}. Solo pueden serlo el primero y el último del recorrido, así que es imposible.',
		porque: 'En un vértice de grado impar siempre sobra una arista sin pareja: o se empieza por ella o se acaba en ella. No hay sitio para más de dos.',
		pregunta: QUE_CABE
	},
	'flechas': {
		t: 'Contamos las flechas que entran en cada vértice y las que salen. Cada vez que se pasa por uno se gasta una de cada clase.',
		porque: 'Antes de buscar el recorrido se comprueba si existe. Con estos números casi se sabe ya, sin probar ningún camino.'
	},
	'flechas.iguales': {
		t: 'En todos entran tantas flechas como salen. Los números permiten un circuito: un recorrido que acaba donde empezó.',
		pregunta: QUE_CABE
	},
	'flechas.dos': {
		t: 'De {p} sale una flecha de más y en {q} entra una de más. Los números permiten un camino que empiece en {p} y acabe en {q}.',
		porque: 'Al empezar se sale de un vértice sin haber entrado, y al acabar se entra en otro sin volver a salir. En los demás todo va por parejas.',
		pregunta: QUE_CABE
	},
	'flechas.mal': {
		t: 'En {cuales} no entran tantas flechas como salen. Solo puede sobrar una salida al empezar y una entrada al acabar: es imposible.',
		pregunta: QUE_CABE
	},
	'piezas.una': {
		t: 'Falta mirar si alguna arista queda aparte. No: todas están unidas en una sola pieza, así que el {tipo} existe.',
		porque: 'Con los números bien y todas las aristas en una sola pieza, el recorrido existe siempre. La regla de los grados es de Euler, de 1736; que con las dos cosas basta lo demostró Hierholzer, y se publicó en 1873.'
	},
	'piezas.sueltos': {
		t: '{sueltos} {n|queda|quedan} aparte, pero sin aristas: ahí no hay nada que recorrer. Todas las aristas forman una sola pieza, así que el {tipo} existe.',
		porque: 'Se trata de pasar por todas las aristas, no por todos los vértices.',
		pregunta: ESTA_ENTERO
	},
	'piezas.separadas': {
		t: 'Las aristas están en piezas separadas: desde {v} no hay forma de llegar a {lejos}. Aunque los números valgan, es imposible.',
		porque: 'Cada pieza podría recorrerse por su cuenta, pero para pasar de una a otra habría que levantar el lápiz.',
		pregunta: ESTA_ENTERO
	},
	'salida.par': { t: 'En {origen} no se puede empezar: su grado es par. El camino tiene que empezar en un vértice de grado impar, así que salimos de {inicio}.' },
	'salida.flecha': { t: 'En {origen} no se puede empezar. El camino solo puede salir de {inicio}, que es de donde sale una flecha de más.' },
	'salida.suelta': { t: '{origen} no tiene aristas, así que desde ahí no se llega a ninguna. Salimos de {inicio}.' },

	// ---- Hierholzer

	'pila.empieza': {
		t: 'Apilamos {v}, la salida. Avanzaremos por aristas sin usar mientras se pueda, y la pila recordará por dónde hemos venido.',
		porque: 'Si hay varias aristas para elegir, tomamos la que lleva al primer vértice por orden alfabético. Cualquier otra también valdría.'
	},
	'pila.avanza': { t: 'De {v} sale una arista sin usar que va a {destino}. La cruzamos y apilamos {destino}.' },
	'pila.atasco': {
		t: 'En {v} no quedan aristas sin usar, pero {n|falta|faltan} {n} en otra parte. Sacamos {v} de la pila, que pasa al último hueco libre del recorrido, y retrocedemos a {u}.',
		porque: 'El recorrido se escribe del final al principio. De {v} ya no se puede salir, así que todo lo que falta por cruzar tiene que ir antes. La arista de {u} a {v} será la número {puesto}.',
		caso: 'Atasco',
		pregunta: { t: 'No hay forma de seguir desde donde estamos, y quedan aristas sin usar. ¿Qué toca?' }
	},
	'pila.saca': {
		t: 'En {v} tampoco quedan aristas sin usar. Sale de la pila y se escribe delante de lo que ya había en el recorrido.',
		porque: 'La arista de {u} a {v} ya tiene su sitio definitivo: será la número {puesto}.',
		pregunta: QUE_HACER_CON_LA_CIMA
	},
	'pila.rodeo': {
		t: 'A {v} aún le quedan aristas sin usar, así que no se saca todavía. Empieza un rodeo: cruzamos hacia {destino} y lo apilamos.',
		porque: 'Este rodeo acabará volviendo a {v}. Como lo de después ya está escrito, quedará intercalado justo en su sitio, sin rehacer nada.',
		caso: 'Rodeo',
		pregunta: QUE_HACER_CON_LA_CIMA
	},
	'pila.vacia': {
		t: 'Ya no quedan aristas sin usar. Lo que hay en la pila va saliendo, de la cima a la base, y llena los huecos que faltaban en el recorrido.',
		porque: 'Lo que hay en la pila es un camino seguido desde la salida. Va justo delante de lo que ya estaba escrito.'
	},

	// ---- Fleury

	'trazo.empieza': {
		t: 'Empezamos en {v}. Antes de cruzar una arista miraremos si es un puente, es decir, si después de cruzarla ya no habría forma de volver.',
		porque: 'Este método nunca vuelve atrás. Por eso tiene que asegurarse, antes de cada paso, de no dejar aristas a las que después no pueda llegar.'
	},
	'trazo.puente': {
		t: 'La arista a {destino} es un puente: tras cruzarla no se podría volver a {v}, que tiene más aristas sin usar. La dejamos para luego.',
		porque: 'Un puente solo se cruza cuando no queda otra salida: entonces ya no se deja nada atrás.',
		caso: 'Puente',
		pregunta: SE_CRUZA
	},
	'trazo.cruza': {
		t: 'La arista a {destino} no es un puente: sin ella se sigue pudiendo volver de {destino} a {v} por aristas sin usar. La cruzamos.',
		pregunta: SE_CRUZA
	},
	'trazo.unica': {
		t: 'En {v} solo queda una arista sin usar, la que va a {destino}. La cruzamos sin comprobar nada.',
		porque: 'Sea puente o no, en {v} no queda nada pendiente, así que no hará falta volver.',
		caso: 'Única salida'
	},

	// ---- Final

	'fin.circuito': { t: 'Circuito completo: empieza en {inicio}, vuelve a {final} y pasa una sola vez por cada arista. Los números dicen en qué orden.' },
	'fin.camino': { t: 'Camino completo: va de {inicio} a {final} y pasa una sola vez por cada arista. Los números dicen en qué orden.' }
};
