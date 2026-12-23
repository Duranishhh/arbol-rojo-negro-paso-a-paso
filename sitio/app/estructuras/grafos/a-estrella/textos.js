import { textosGenerar, textosMover } from '../../_comun/rejilla.js';

const CUENTA = { t: 'Le toca hacer su cuenta a {vecina}. ¿Qué número tendrá?' };
const PRIMERA = { t: 'Las casillas nuevas que toca {actual} hacen su cuenta. ¿Cuál quedará la primera de la espera?' };

export default {
	// ---- Cambiar el plano
	'terreno.muro': { t: '{casilla} pasa a ser un muro: por ahí no se puede pasar.' },
	'terreno.arena': { t: '{casilla} se llena de arena. Se puede pisar, pero entrar cuesta {coste} en vez de 1.' },
	'terreno.libre': { t: '{casilla} queda libre: entrar cuesta {coste}.' },
	'terreno.ocupada': { t: 'En {casilla} está la {que}: ahí no se puede poner un muro.' },
	'plano.vacio': { t: 'Se quitan los muros y la arena. El plano queda vacío.' },
	...textosMover,
	...textosGenerar,

	// ---- Empezar
	'estimar': {
		t: 'Antes de salir, una estimación. De {salida} a {meta} {estimado|falta|faltan} {estimado}: {columnas} de lado y {filas} de alto, como si no hubiera nada en medio.',
		porque: 'Contar columnas y filas es inmediato. Los muros y la arena solo pueden encarecer el camino, así que la estimación nunca se pasa de lo que falta de verdad.'
	},
	'inicio.estrella': {
		t: '{vecina} queda en espera. Su número es una suma: lo recorrido desde la salida, {coste}, más lo estimado hasta la meta, {estimado}. En total, {numero}.',
		porque: 'La suma es lo que costaría, con suerte, el mejor camino que pasa por esa casilla. Por eso conviene probar antes las más bajas.'
	},
	'inicio.dijkstra': {
		t: '{salida} queda en espera con un 0. Aquí no se estima lo que falta: el número de cada casilla es solo lo que cuesta llegar desde la salida.',
		porque: 'Es el algoritmo de Dijkstra. No sabe dónde está la meta hasta que tropieza con ella.'
	},
	'inicio.voraz': {
		t: '{salida} queda en espera. Aquí solo cuenta lo que parece faltar hasta {meta}, que {estimado|es|son} {estimado}: {columnas} de lado y {filas} de alto.',
		porque: 'Se llama voraz porque se lanza hacia lo que parece mejor en cada momento, sin mirar cuánto lleva gastado.'
	},
	'inicio.exagerada': {
		t: '{salida} queda en espera. La estimación, {estimado}, se multiplica por 3 a propósito: {numero} en total. Acercarse pesa más que haber gastado poco.',
		porque: 'Se hace cuando interesa más encontrar un camino pronto que encontrar el mejor.'
	},

	// ---- Las cuentas
	'sale.primera': { t: 'Sale {actual}, la única que espera. Miramos las casillas que toca.' },
	'nueva.estrella': {
		t: '{vecina}: lo recorrido es {coste} y lo estimado, {estimado}. Queda en espera con un {numero}.', pregunta: CUENTA,
		porque: 'Lo recorrido es lo que llevaba la casilla de la que se viene más lo que cuesta entrar en esta: 1, o 3 si hay arena.'
	},
	'nueva.dijkstra': { t: '{vecina} está a {coste} de la salida. Queda en espera con ese número.', pregunta: CUENTA },
	'nueva.voraz': {
		t: '{vecina}: hasta la meta {estimado|parece faltar|parecen faltar} {estimado}. Queda en espera con ese número.', pregunta: CUENTA,
		porque: 'Lo recorrido no se apunta en ninguna parte. Un muro o la arena pueden hacer que falte mucho más de lo que parece.'
	},
	'nueva.exagerada': { t: '{vecina}: lo recorrido es {coste} y lo estimado, 3 veces {estimado}. Queda en espera con un {numero}.', pregunta: CUENTA },

	// ---- A quién le toca
	'sale': {
		t: 'Sale {actual}: su número, {numero}, es el más bajo de los que esperan.',
		porque: 'Siempre sale el número más bajo. Lo único que cambia de un algoritmo a otro es cómo se calcula ese número.'
	},
	'sale.empate': {
		t: 'Varias tienen un {numero}, el número más bajo. Sale {actual}, que es la que parece estar más cerca de la meta.',
		porque: 'Cualquiera valdría, pero así se avanza hacia la meta en vez de ensanchar la zona explorada.'
	},
	'sale.igual': { t: 'Varias empatan con un {numero}, el número más bajo. Cualquiera valdría: tomamos {actual}, la primera de la espera.' },
	'vecinas': {
		t: '{cuantas|La casilla nueva|Las casillas nuevas} que toca {actual} {cuantas|hace|hacen} su cuenta y {cuantas|queda|quedan} en espera: {nuevas}.', pregunta: PRIMERA
	},
	'vecinas.nada': { t: 'Alrededor de {actual} no hay ninguna casilla nueva.' },
	'mejora': {
		t: '{vecina} ya esperaba, con un camino que costaba {antes}. Pasando por {actual} cuesta {coste}: se corrigen sus números y su flecha.', caso: 'Camino mejor',
		porque: 'El primer camino que llega a una casilla no tiene por qué ser el más barato. Mientras espera, todavía puede aparecer otro mejor.'
	},
	'reabre': {
		t: '{vecina} ya había salido, con un camino que costaba {antes}. Por {actual} cuesta {coste}, así que vuelve a la espera.', caso: 'Vuelve a la espera',
		porque: 'Con la estimación sin exagerar esto no ocurre. Al exagerarla, algunas casillas salen antes de que llegue su mejor camino.'
	},

	// ---- Por grupos
	'grupo.igual': { t: '{cuantas|Sale otra que tiene|Siguen saliendo las que tienen} un {numero}: {salen}. Si {cuantas|toca|tocan} casillas nuevas, quedan en espera.' },
	'grupo.sube': {
		t: 'Ya no queda ninguna con un {antes}: si hay camino, costará más de lo que parecía. {cuantas|Sale la que tiene|Salen las que tienen} un {numero}: {salen}.', caso: 'Sube el número',
		porque: 'Como la estimación nunca se pasa, ningún camino puede costar menos que el número más bajo de la espera. Ahora sabemos que, si lo hay, costará {numero} como poco.'
	},
	'grupo.otraVez': {
		t: 'Se acaban las que tienen un {antes} y el número vuelve a subir. {cuantas|Sale la que tiene|Salen las que tienen} un {numero}: {salen}.', caso: 'Sube el número',
		porque: 'Cada subida es una mala noticia segura: si hay camino, costará {numero} como poco.'
	},
	'grupo.anillo': { t: '{cuantas|Sale la que está|Salen las que están} a {numero} de la salida: {salen}. Da igual si {cuantas|va|van} hacia la meta o en dirección contraria.' },
	'grupo.onda': {
		t: 'La búsqueda sigue creciendo por todos los lados a los que puede. Ya salen las que están a {numero}.',
		porque: 'Es la misma onda del recorrido en anchura. La arena la frena, porque entrar en ella cuesta más.'
	},
	'grupo.acerca': { t: '{cuantas|Sale otra casilla, aún|Siguen saliendo casillas, cada vez} más cerca de la meta: {salen}.' },
	'grupo.paso': { t: 'Por fin hay paso: volvemos a acercarnos a la meta. {cuantas|Sale|Salen} {salen}.' },
	'grupo.atasco': {
		t: 'Por ahí ya no hay forma de acercarse más. Mientras se busca un paso, {cuantas|sale otra que no acerca|salen otras que no acercan}: {salen}.', caso: 'Atasco',
		porque: 'La estimación no sabe que hay un muro. Por eso se entra de cabeza en los rincones y luego toca salir.'
	},
	'grupo.sigueAtasco': { t: 'Seguimos sin acercarnos. Es el turno de {salen}. Lo nuevo que hay alrededor queda en espera.' },

	// ---- Terminar
	'llega': {
		t: 'Sale {meta}, la meta, con un {coste}. Las que esperan tienen ese número o más, así que ninguna puede dar un camino más barato.',
		pregunta: { t: '{meta}, la meta, es la próxima en salir. ¿Qué pasará entonces?', opciones: ['Se termina: su camino ya no puede mejorar', 'Se sigue hasta que no espere nadie'] },
		porque: 'Lo que no vale es parar en cuanto la meta aparece en la espera. Hasta que le toca, otra casilla con un número más bajo podría darle un camino mejor.'
	},
	'llega.sola': { t: 'Sale {meta}, la meta, con un {coste}. No espera ninguna más, así que no puede aparecer un camino más barato.' },
	'llega.sinMas': { t: 'Sale {meta}, la meta. Ya tenemos un camino, y cuesta {coste}.' },
	'sinCamino': {
		t: 'No espera nadie y {meta}, la meta, no ha salido: no hay camino.',
		porque: 'Para estar seguros ha hecho falta sacar todas las casillas a las que se puede llegar. Cuando no hay camino, ninguna estimación ahorra trabajo.'
	},
	'camino': { t: 'Siguiendo las flechas desde la meta se vuelve a {salida}. Ese es el camino, y cuesta {coste}.' },
	'balance.estrella': {
		t: 'Han salido {mias} casillas. Dijkstra, que no estima, habría sacado {otras} para encontrar un camino igual de barato.',
		porque: 'Las casillas que se alejan de la meta tienen un número alto desde el principio, así que no les llega el turno.'
	},
	'balance.igual': {
		t: 'Han salido {mias} casillas, las mismas que con Dijkstra. Aquí la estimación no ha ahorrado nada.',
		porque: 'Una estimación que nunca se pasa no hace daño: en el peor de los casos se mira lo mismo que sin ella.'
	},
	'balance.dijkstra': {
		t: 'Han salido {mias} casillas, en todas direcciones. A*, con su estimación, habría sacado {otras} para encontrar un camino igual de barato.',
		porque: 'Dijkstra es lo que hace falta cuando se buscan los caminos a todas partes. Para una sola meta, la mayor parte del trabajo sobra.'
	},
	'balance.dijkstraIgual': {
		t: 'Han salido {mias} casillas, las mismas que con A*. Aquí la estimación no habría ahorrado nada.',
		porque: 'Pasa cuando la meta está muy cerca o cuando apenas hay por dónde elegir.'
	},
	'balance.largo': {
		t: 'Han hecho falta {mias} salidas, pero el camino no es el mejor: cuesta {coste}, y por las casillas señaladas costaría {corto}.',
		porque: 'El mejor camino solo está asegurado si se cuenta todo lo recorrido y la estimación nunca se pasa. Aquí falla una de las dos cosas.'
	},
	'balance.suerte': {
		t: 'Han hecho falta {mias} salidas y no hay ningún camino más barato. Esta vez ha ido bien, pero nada lo garantizaba.',
		porque: 'A* habría necesitado {otras}. La diferencia es que su camino es siempre de los más baratos.'
	}
};
