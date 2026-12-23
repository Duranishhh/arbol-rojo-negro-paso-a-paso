import { textosGrafo } from '../../_comun/grafo.js';

const CUANTOS = { t: 'Es el turno de {actual}. ¿Cuántos colores le prohíben sus vecinos?' };
const COLOR = { t: '{actual} puede elegir entre varios colores. ¿Con cuál se pinta?' };
const ENTRA = { t: 'Llegamos a {v}. ¿Puede llevar el color {color}?', opciones: ['Sí, se pinta', 'No, tiene que esperar'] };
const TURNO = { t: 'Manda la saturación más alta y, si empatan, quien tenga más vecinos sin pintar. ¿A quién le toca?' };

export default {
	...textosGrafo,
	'grafo.bucle': { t: 'Una arista de {vertice} a sí mismo haría imposible pintarlo: tendría que llevar un color distinto del suyo. Elige dos vértices distintos.' },
	'vacio': { t: 'No hay vértices que pintar. Añade alguno.' },

	'voraz.inicio': {
		t: 'Dos vecinos no pueden llevar el mismo color. Atendemos a los vértices en el orden de la fila, y cada uno recibe el color libre de número más bajo.',
		porque: 'Este método se llama voraz: decide con lo que ve en cada momento y no vuelve atrás. Los colores llevan número para poder decir cuál es el menor.'
	},
	'mira.nadie': { t: 'Le toca a {actual}. No tiene al lado ningún vértice pintado, así que nada está prohibido.', pregunta: CUANTOS },
	'mira.prohibidos': {
		t: 'Le toca a {actual}. Miramos a {n|su vecino pintado|sus vecinos pintados}, {vecinos}: {k|queda prohibido el color|quedan prohibidos los colores} {prohibidos}.', pregunta: CUANTOS,
		porque: 'Bajo cada color prohibido está escrito qué vecinos lo llevan. Si varios llevan el mismo, solo prohíben uno. Los vecinos sin pintar no prohíben nada: serán ellos quienes se adapten.'
	},
	'pinta.primero': { t: 'Aún no hay ningún color abierto. Abrimos el {color} y pintamos {actual}.' },
	'pinta.libre': {
		t: 'El {color} es el color más bajo que {actual} puede llevar. Se pinta con él y no hace falta abrir otro.', pregunta: COLOR,
		porque: 'Repetir un color ya abierto sale gratis. Lo caro es abrir uno nuevo.'
	},
	'pinta.nuevo': {
		t: 'Todos los colores abiertos están prohibidos para {actual}. No queda más remedio que abrir uno nuevo, el {color}.', caso: 'Color nuevo'
	},
	'orden.todo': { t: 'Los vértices se atenderán en este orden: {fila}. Vuelve a colorear para ver cuántos colores salen.' },
	'orden.parte': { t: '{n|Pasa|Pasan} delante {delante}. {k|El que no has nombrado va detrás|Los que no has nombrado van detrás, por orden alfabético}. La fila queda así: {fila}.' },

	'grado.inicio': {
		t: 'Dos vecinos no pueden llevar el mismo color. Debajo de cada letra de la fila está escrito cuántos vecinos tiene ese vértice: es su grado.'
	},
	'grado.orden': {
		t: 'Ordenamos la fila de más a menos vecinos. Si dos empatan, va antes el primero por orden alfabético.',
		porque: 'Quien tiene muchos vecinos es el más difícil de contentar. Conviene atenderlo pronto, cuando aún hay pocos colores prohibidos.'
	},
	'color.abre': {
		t: 'Abrimos el color {color}. Se lo lleva {v}, el primero de la fila sin pintar. Ahora buscamos quién más puede compartirlo.',
		porque: 'Antes de abrir otro color se aprovecha este todo lo posible: se repasa la fila entera.'
	},
	'color.ultimo': { t: 'Solo falta {v}, que no pudo llevar ninguno de los anteriores. Abrimos para él el color {color}.' },
	'color.unico': { t: 'Abrimos el color {color} para {v}, el único vértice del grafo.' },
	'color.entra': { t: '{v} no es vecino de nadie que lleve el {color}: lo comparte.', pregunta: ENTRA },
	'color.choca': { t: '{v} es vecino de {vecino}, que ya lleva el {color}. Se queda esperando otro color.', pregunta: ENTRA },

	'sat.inicio': {
		t: 'Dos vecinos no pueden llevar el mismo color. Apuntamos cuántos colores distintos hay ya junto a cada vértice: es su saturación. Al empezar, todas valen 0.',
		porque: 'Una saturación alta avisa de que quedan pocos colores posibles. A ese vértice hay que atenderlo antes de que se quede sin ninguno.'
	},
	'elige.primero': {
		t: 'No hay nada pintado y todos empatan a 0. Decide quién tiene más vecinos sin pintar: {v}, con {libres}.',
		porque: 'Si varios empataran también en eso, iría primero la letra que esté antes en el alfabeto.'
	},
	'elige.primeroIgual': {
		t: 'No hay nada pintado y todos empatan a 0. {finalistas} empatan también en vecinos sin pintar, {libres}. Tomamos {v}, el primero por orden alfabético.', caso: 'Empate total'
	},
	'elige.saturacion': { t: 'Le toca a {v}: junto a él hay {sat} {sat|color|colores distintos}. Ningún otro de los que faltan tiene tantos.', caso: 'Mayor saturación', pregunta: TURNO },
	'elige.desempate': {
		t: '{empatados} empatan con saturación {sat}. Entre ellos, {v} es quien tiene más vecinos sin pintar: {libres}. Le toca.', caso: 'Desempate', pregunta: TURNO,
		porque: 'Pintar a {v} cambia la situación de más vértices que pintar a cualquiera de los otros.'
	},
	'elige.igual': { t: '{finalistas} empatan en saturación, {sat}, y en vecinos sin pintar, {libres}. Tomamos {v}, el primero por orden alfabético.', caso: 'Empate total' },
	'elige.ultimo': { t: 'Solo queda {v}, con saturación {sat}. Le toca.' },
	'satura.sube': {
		t: 'Actualizamos la tabla. Para {suben}, el {color} es un color nuevo alrededor: {n|sube su saturación|suben sus saturaciones}. Además, {vecinos} {k|tiene|tienen} un vecino sin pintar menos.',
		porque: 'Pintar a {v} solo afecta a sus vecinos. Las demás columnas no cambian.'
	},
	'satura.igual': {
		t: 'Actualizamos la tabla. {vecinos} ya {k|tenía|tenían} al lado otro vértice con el {color}: {k|su saturación no sube|sus saturaciones no suben}. Solo baja la cuenta de vecinos sin pintar.'
	},

	'fin.justo': {
		t: 'Todos pintados con {n} {n|color|colores}, sin vecinos del mismo color. Con menos es imposible.',
		porque: 'Lo sabemos porque en un grafo tan pequeño se pueden probar todos los repartos. En uno grande tardaría demasiado, y por eso se usan estos métodos rápidos.'
	},
	'fin.sobran': {
		t: 'Todos pintados con {n} colores, sin vecinos del mismo color. El reparto vale, pero no es el mejor: bastaban {minimo}.',
		porque: 'Cada color se decidió sin saber lo que venía después. Atendiendo a los vértices en otro orden se habría llegado al mínimo, pero nadie sabe encontrar siempre ese orden deprisa.'
	}
};
