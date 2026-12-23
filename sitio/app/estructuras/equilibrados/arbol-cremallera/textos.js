import { textosArbol } from '../../_comun/arbol.js';

const MANDA = '¿Cuál de los dos tiene que quedar por encima?';
const AL_BAJAR = { t: `{actual} tiene rango {suyo} y {valor}, rango {rango}. ${MANDA}`, opciones: ['{actual}', '{valor}'] };
const AL_CERRAR = { t: `Toca elegir entre {izq} y {der}. ${MANDA}`, opciones: ['{izq}', '{der}'] };
const CRUZAR = { t: 'El siguiente del camino es {nodo}, que cuelga de {de}. ¿Hay que moverlo?', opciones: ['No: ya está en su lado', 'Sí: pasa al otro lado'] };

const PORQUE_EMPATE = 'Los rangos son números pequeños y se repiten mucho. Con esta regla de desempate nunca hay dudas sobre quién va arriba.';
const PORQUE_IGUALES = 'Con esta regla, los repetidos tienen siempre un orden claro entre ellos: el de llegada.';
const PORQUE_RAMA = 'Una rama se mueve entera al cambiar un solo enlace: el que la une a su padre. Por eso aquí no hacen falta giros.';
const PORQUE_SUELTA = 'Las dos ramas ya estaban ordenadas por rango de arriba abajo. Basta con elegir cada vez entre los dos primeros que quedan.';

const entra = (cual, lado, otros) => ({
	t: `{valor} ocupa el sitio de {nodo}. Como {nodo} es ${cual}, pasa a su ${lado}, con toda su rama. Ahora buscamos en ella ${otros} que {valor}, para sacarlos.`,
	porque: 'Toda esa rama tiene que quedar por debajo de {valor}, pero puede mezclar menores y mayores. Se separa bajando por un solo camino, el que se acerca a {valor}: es la cremallera que se abre.'
});
const cruza = cual => ({
	t: `{nodo} es ${cual} que {valor}, pero cuelga de {de}: está en el lado equivocado. Se suelta y pasa a la {lado} de {a}, con toda su rama.`,
	pregunta: CRUZAR, porque: PORQUE_RAMA
});

const porRango = (final, porque) => ({ t: `{gana} tiene rango {rango} y {pierde}, rango {otro}: ${final}`, pregunta: AL_CERRAR, porque });
const porEmpate = (final, porque) => ({ t: `{gana} y {pierde} empatan a rango {rango}, y va arriba el del lado de los menores: ${final}`, pregunta: AL_CERRAR, porque });
const PRIMERO = '{gana} ocupa el hueco. {pierde} sigue suelto.';
const SIGUE = '{gana} se queda donde está, colgado de {padre}. {pierde} sigue suelto.';
const CRUZA = '{gana} le quita el sitio, colgado de {padre}, y {pierde} queda suelto.';

export default {
	...textosArbol,

	'rango.nace': {
		t: 'Nace el nodo de {valor}, con rango 0. Una moneda decidirá su rango: cada cara lo sube uno, y la primera cruz lo deja fijo.',
		porque: 'El rango dice quién va arriba: cuanto mayor, más cerca de la raíz. Como lo decide el azar, da igual en qué orden lleguen los valores.'
	},
	'rango.cara': { t: 'Sale cara: {valor} sube al rango {rango}.' },
	'rango.cruz': {
		t: 'Sale cruz: {valor} se queda con rango {rango}. Ahora le buscamos sitio, empezando por la raíz.',
		porque: 'La mitad de los nodos se queda en el rango 0, la cuarta parte en el 1, la octava parte en el 2… Pocos nodos llegan alto, como en un árbol bien repartido.'
	},
	'rango.tope': { t: 'Con {rango} caras seguidas, {valor} llega al rango máximo de este dibujo. No se tira más. Ahora le buscamos sitio, empezando por la raíz.' },
	'rango.elegido': {
		t: '{valor} entra con rango {rango}, elegido a mano. Cuanto mayor es el rango, más arriba va el nodo. Le buscamos sitio, empezando por la raíz.',
		porque: 'Lo normal es sortear el rango con una moneda: vale tantas caras como salgan antes de la primera cruz. Elegirlo a mano sirve para probar un caso concreto.'
	},

	'baja.izq': { t: '{actual} tiene rango {suyo}, mayor que {rango}: sigue por encima de {valor}. Como {valor} es menor que {actual}, bajamos por la izquierda.', pregunta: AL_BAJAR },
	'baja.der': { t: '{actual} tiene rango {suyo}, mayor que {rango}: sigue por encima de {valor}. Como {valor} no es menor que {actual}, bajamos por la derecha.', pregunta: AL_BAJAR },
	'baja.empate': {
		t: '{actual} y {valor} empatan a rango {rango}. En un empate va arriba el menor: manda {actual}. Bajamos por su derecha.',
		pregunta: AL_BAJAR, porque: PORQUE_EMPATE
	},
	'baja.igual': { t: 'Ya había un {actual} con rango {rango}. Entre iguales manda el que llegó antes: bajamos por su derecha.' },
	'para.rango': { t: '{actual} tiene rango {suyo}, menor que {rango}: tiene que quedar por debajo de {valor}. Dejamos de bajar.', pregunta: AL_BAJAR },
	'para.empate': { t: '{actual} y {valor} empatan a rango {rango}. En un empate va arriba el menor: {valor} pasa delante y dejamos de bajar.', pregunta: AL_BAJAR, porque: PORQUE_EMPATE },

	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz.' },
	'insertar.hoja': { t: 'A la {lado} de {padre} no hay nadie: {valor} se cuelga ahí. No hay ninguna rama que repartir.' },

	'abre.mayores': entra('mayor', 'derecha', 'menores'),
	'abre.menores': entra('menor', 'izquierda', 'mayores'),
	'abre.igual': {
		t: '{valor} ocupa el sitio de {nodo}. Son iguales, y el que llegó antes cuenta como menor: pasa a su izquierda, con toda su rama. Ahora buscamos en ella mayores que {valor}.',
		porque: PORQUE_IGUALES
	},
	'abre.sigue.mayores': {
		t: '{nodo} también es mayor que {valor}: se queda colgado de {de}. Si quedan menores, están a su izquierda.',
		pregunta: CRUZAR
	},
	'abre.sigue.menores': {
		t: '{nodo} tampoco es mayor que {valor}: se queda colgado de {de}. Si quedan mayores, están a su derecha.',
		pregunta: CRUZAR
	},
	'abre.cruza.mayores': cruza('mayor'),
	'abre.cruza.menores': cruza('menor'),
	'abre.cruza.igual': {
		t: 'Este {nodo} es igual, pero llegó antes: cuenta como menor y no puede colgar de {de}. Se suelta y pasa a la {lado} de {a}, con toda su rama.',
		pregunta: CRUZAR, porque: PORQUE_IGUALES
	},
	'abre.fin': {
		t: 'No queda nadie más en el camino: la cremallera está abierta. Lo que cuelga de {valor} ya está en su lado: menores a la izquierda y mayores a la derecha.',
		porque: 'Los nodos que no estaban en ese camino ni se han mirado: ya estaban en el lado bueno, colgados de alguien del camino.'
	},

	'eliminar.facil': { t: 'Encontrado: {nodo}. No tiene ramas a los dos lados, así que se puede quitar sin juntar nada.' },
	'eliminar.hoja': { t: '{nodo} no tenía hijos: se quita y ya está.' },
	'eliminar.unHijo': {
		t: '{hijo}, su único hijo, ocupa el sitio de {nodo}.',
		porque: 'El rango de {hijo} no supera al de {nodo}, así que tampoco al de quien esté por encima.'
	},
	'eliminar.vacio': { t: '{nodo} era el único nodo: el árbol queda vacío.' },
	'eliminar.dosRamas': {
		t: 'Encontrado: {nodo}. Debajo tiene dos ramas: la de {izq}, a la izquierda, y la de {der}, a la derecha. Al quitarlo habrá que unirlas.',
		porque: 'Es insertar al revés: allí un camino se abría en dos, y aquí dos caminos se cierran en uno.'
	},
	'eliminar.quita': { t: '{nodo} se va y deja un hueco. Sus dos ramas quedan sueltas, y se irán uniendo de arriba abajo, siempre con el mayor rango primero.' },

	'cierra.primero.rango': porRango(PRIMERO, PORQUE_SUELTA),
	'cierra.primero.empate': porEmpate(PRIMERO, PORQUE_EMPATE),
	'cierra.sigue.rango': porRango(SIGUE, PORQUE_SUELTA),
	'cierra.sigue.empate': porEmpate(SIGUE, PORQUE_EMPATE),
	'cierra.cruza.rango': porRango(CRUZA, PORQUE_RAMA),
	'cierra.cruza.empate': porEmpate(CRUZA, PORQUE_EMPATE),
	'cierra.ultimo': { t: 'A la {lado} de {padre} ya no hay nadie con quien comparar: ahí se cuelga {nodo}, con toda su rama.' },
	'cierra.fin': {
		t: 'La cremallera está cerrada. El árbol queda igual que si {nodo} nunca hubiera entrado.',
		porque: 'Los valores y sus rangos deciden la forma del árbol: solo hay una posible. No importa en qué orden se inserte o se elimine.'
	}
};
