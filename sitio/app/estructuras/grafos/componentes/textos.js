import { textosGrafo } from '../../_comun/grafo.js';

const PREGUNTA_NUMEROS = {
	t: 'Las componentes ya están buscadas. ¿En qué hay que fijarse para saber si hay camino de {v} a {w}?',
	opciones: ['Si sus números son iguales', 'Si los une una arista']
};
const PREGUNTA_RAICES = {
	t: 'Las componentes ya están buscadas. ¿En qué hay que fijarse para saber si hay camino de {v} a {w}?',
	opciones: ['Si sus raíces son la misma', 'Si uno señala al otro']
};

export default {
	...textosGrafo,
	'vacio': { t: 'No hay vértices, así que tampoco hay componentes.' },

	// ---- Con un recorrido

	'repaso.inicio': {
		t: 'Repasaremos los vértices por orden alfabético. El que encontremos sin número estrena uno y se lo pasa a todos los que alcance.',
		porque: 'Una componente es un grupo de vértices entre los que se puede ir y venir, junto con todos los que se alcanzan desde ellos. Llevar el mismo número querrá decir estar en la misma.'
	},
	'estrena.primera': { t: '{v} no tiene número. Con él empieza la componente {numero}.' },
	'estrena': {
		t: 'El repaso se salta a los que ya tienen número. El primero que no lo tiene es {v}: con él empieza la componente {numero}.',
		porque: 'Si hubiera un camino hasta {v} desde alguna de las componentes anteriores, ya le habría llegado su número. Como no lo tiene, es de otra.',
		pregunta: { t: 'La componente {anterior} está completa y el repaso continúa. ¿Desde qué vértice se empieza la siguiente?' }
	},
	'sola': {
		t: '{v} es el primero que queda sin número, y no tiene vecinos: él solo es la componente {numero}.',
		caso: 'Vértice suelto',
		pregunta: { t: 'La componente {anterior} está completa y el repaso continúa. ¿Desde qué vértice se empieza la siguiente?' }
	},
	'pinta': {
		t: '{actual} pasa el {numero} a sus vecinos sin número: {nuevos}. Después habrá que seguir desde ahí.',
		porque: 'Si se puede ir de {actual} a su vecino, y del vecino al suyo, están todos en la misma componente. Por eso el número va pasando de unos a otros hasta que no queda a quién dárselo.'
	},
	'sinNada': { t: 'Miramos los vecinos de {cuales}: todos tienen ya número. No hay a quién pasárselo.' },
	'completa': {
		t: 'Todos los que tienen el {numero} han mirado ya a sus vecinos: la componente {numero} está completa. Son {miembros}.',
		porque: 'Los vecinos de todos ellos llevan también este número. Siguiendo aristas no hay manera de salir del grupo.'
	},
	'fin.varias': {
		t: 'El repaso ha llegado al final y todos tienen número. Componentes: {cuantas}, tantas como números se han estrenado.',
		porque: 'Cada vértice recibe número una sola vez y cada arista se mira desde sus dos extremos. Por eso el trabajo crece igual que el grafo, haya una componente o cien.'
	},
	'fin.una': { t: 'Todos tienen el 1: hay una sola componente. De un grafo así se dice que es conexo, porque desde cualquier vértice se llega a los demás.' },

	'fin.unico': { t: 'Solo hay un vértice, así que hay una sola componente: la suya.' },

	// ---- Con uniones

	'une.inicio': {
		t: 'Antes de mirar las aristas, cada vértice forma un grupo él solo: un árbol de un único nodo. Componentes: {cuantas}.',
		porque: 'Cada grupo se guarda como un árbol, y su raíz representa a todos. Cada arista que una dos grupos juntará sus árboles.'
	},
	'une.mira': { t: 'Toca la arista {arista}. Buscamos quién representa a cada extremo: la raíz de {v} es {raizV} y la de {w} es {raizW}.' },
	'une.junta': {
		t: 'Son raíces distintas, así que se juntan los dos grupos: {hija} pasa a señalar a {madre}. Componentes: {cuantas}.',
		caso: 'Junta dos componentes',
		pregunta: { t: 'La raíz de {v} es {raizV} y la de {w} es {raizW}. ¿Qué pasa con el número de componentes?', opciones: ['Baja uno', 'Se queda igual'] },
		porque: 'Se cuelga la raíz del grupo con menos vértices; si empatan, da igual cuál. Así los árboles apenas crecen hacia arriba y la raíz queda siempre a pocos saltos.'
	},
	'une.sobra': {
		t: 'Es la misma raíz: ya se podía ir de {v} a {w} por otro camino. Esta arista no junta nada. Componentes: {cuantas}.',
		caso: 'Ya estaban juntos',
		pregunta: { t: 'La raíz de {v} es {raizV} y la de {w} es {raizW}. ¿Qué pasa con el número de componentes?', opciones: ['Baja uno', 'Se queda igual'] }
	},
	'une.resto': {
		t: 'Ya queda un solo grupo con todos los vértices: no hay nada más que juntar. Aristas que no hace falta mirar: {cuantas}.',
		caso: 'Todo unido'
	},
	'une.fin': {
		t: 'No quedan aristas. Vértices: {vertices}. Uniones: {uniones}. Cada unión deja un grupo menos, así que las componentes son la resta: {cuantas}.',
		porque: 'Solo cuentan las aristas que juntan dos grupos, que se marcan en verde. Con ellas basta para mantener unida cada componente.'
	},
	'une.finUna': { t: 'Hemos terminado. Vértices: {vertices}. Uniones: {uniones}. Queda una sola componente: el grafo es de una pieza, o sea, conexo.' },

	// ---- Preguntar

	'juntos.mismo': { t: 'Es el mismo vértice: {v} siempre está en su propia componente. Elige dos distintos.' },
	'juntos.sinCuenta': { t: 'Todavía no se han buscado las componentes. Búscalas primero: después, saber si hay camino de {v} a {w} será inmediato.' },
	'juntos.si': {
		t: '{v} y {w} tienen el mismo número, el {uno}: hay camino de uno a otro.',
		pregunta: PREGUNTA_NUMEROS,
		porque: 'No hace falta buscar el camino para saber que existe. Eso sí: el número no dice por dónde va.'
	},
	'juntos.no': {
		t: '{v} tiene el {uno} y {w} tiene el {otro}: no hay ningún camino entre ellos.',
		pregunta: PREGUNTA_NUMEROS
	},
	'juntos.raizSi': {
		t: 'La raíz de {v} es {raizV} y la de {w}, también: hay camino de uno a otro.',
		pregunta: PREGUNTA_RAICES
	},
	'juntos.raizNo': {
		t: 'La raíz de {v} es {raizV} y la de {w} es {raizW}. Son árboles distintos: no hay ningún camino entre ellos.',
		pregunta: PREGUNTA_RAICES
	},

	// ---- Qué le pasa a la cuenta al cambiar el grafo

	'cuenta.unaMas': { t: '{nuevo} está solo, así que forma su propia componente: hay una más. Componentes: {cuantas}.' },
	'cuenta.unaMenos': { t: '{vertice} formaba una componente él solo: hay una menos. Componentes: {cuantas}.' },
	'cuenta.caducaQuitar': {
		t: '{vertice} tenía varios vecinos, y sin él puede que ya no haya camino entre ellos. Los números se borran: hay que volver a buscar.'
	},
	'cuenta.quitarExtremo': {
		t: '{vertice} solo tenía un vecino, {vecino}: entre los demás hay los mismos caminos que antes. La cuenta no cambia. Componentes: {cuantas}.',
		porque: 'Para pasar por un vértice hay que entrar por una arista y salir por otra. {vertice} solo tenía una.'
	},
	'cuenta.igual': { t: '{v} y {w} ya tenían el mismo número, el {uno}. La arista les da otro camino, pero la cuenta no cambia.' },
	'cuenta.caducaUnir': {
		t: '{v} tenía el {uno} y {w}, el {otro}: ahora son la misma componente. Los números ya no valen y se borran. Hay que volver a buscar.',
		porque: 'También se podría repasar la tabla y cambiar todos los {otro} por {uno}. Si las aristas llegan de una en una, es mejor la otra versión, la de las uniones.'
	},
	'cuenta.caducaCortar': {
		t: 'No sabemos si queda otro camino entre {v} y {w}. Los números ya no son de fiar y se borran: hay que volver a buscar.',
		porque: 'Si queda otro camino, todo sigue igual. Si no lo hay, la componente se ha partido en dos. Mirando solo los números no se puede distinguir.'
	},
	'une.cortarSobrante': {
		t: '{arista} no había juntado nada: las demás aristas mantienen unida la componente. La cuenta no cambia. Componentes: {cuantas}.',
		caso: 'Sobraba'
	},
	'une.caducaQuitar': {
		t: 'Otros vértices podían depender de {vertice} para llegar a su raíz. Se olvida la cuenta: hay que volver a empezar.',
		porque: 'Los conjuntos disjuntos saben unir muy deprisa, pero no saben quitar a nadie de su árbol.'
	},
	'une.caducaCortar': {
		t: 'Por {arista} se juntaron dos grupos, y ya no sabemos separarlos. Se olvida la cuenta: hay que volver a empezar.',
		caso: 'Hacía falta',
		porque: 'Al juntar dos árboles no se apunta quién venía de cada uno. Los conjuntos disjuntos saben unir muy deprisa, pero no saben deshacer.'
	}
};
