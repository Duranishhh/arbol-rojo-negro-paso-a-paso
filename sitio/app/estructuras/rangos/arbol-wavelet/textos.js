const POR_DONDE = { t: 'Buscamos el lugar {k}. ¿Por dónde seguimos?', opciones: ['Por la izquierda, con los ceros', 'Por la derecha, con los unos'] };
const QUE_CEROS = { t: 'Contamos los menores que {valor}, y aquí el corte es {corte}. ¿Qué hacemos con los que tienen un 0?', opciones: ['Contarlos ya todos', 'Seguir bajando con ellos'] };
const QUE_ES_UN_CERO = 'En cada nodo que reparte, un 0 señala los valores de su mitad pequeña, que van a la izquierda. Un 1 señala los de la grande, que van a la derecha. El corte es el mayor valor de la mitad pequeña.';
const SIN_RECORRER = 'Cada nodo guarda ya contado cuántos ceros hay antes de cada posición, y los unos salen restando. Así no hay que recorrer los bits. Puedes ver esas cuentas en los ajustes.';

export default {
	// ---- Construir
	'construir.unico': { t: 'Todos los valores son {valor}. No hay nada que separar: el árbol es un solo nodo.' },
	'construir.valores': {
		t: 'Arriba van los valores en su orden, con su posición encima. Los distintos, de menor a mayor, son {distintos}. Vamos a partirlos en dos mitades.',
		porque: 'Se parte la lista de valores distintos, no el arreglo. Si son impares, la mitad pequeña se queda con uno más.'
	},
	'construir.bits': {
		t: 'La mitad pequeña llega hasta {corte}, que será el corte. Cada valor apunta debajo un 0 si no pasa de {corte}, y un 1 si pasa.',
		porque: 'La mitad pequeña es {pequenos}. Un 0 o un 1 es lo mínimo que se puede guardar, un bit, y basta para saber a qué lado va cada valor.'
	},
	'construir.reparte': {
		t: 'Los que tienen un 0 bajan a la izquierda y los que tienen un 1, a la derecha. Cada grupo conserva el orden que traía.',
		porque: 'No se ordenan. Gracias a eso, contando bits se sabe a qué posición ha ido a parar cada uno.',
		pregunta: { t: 'Los que tienen un 0 van a bajar a la izquierda. ¿En qué orden quedarán?' }
	},
	'construir.nivelBits': { t: 'En el nivel siguiente {cuantos|queda|quedan} {cuantos} {cuantos|nodo|nodos} con valores distintos. Ahí se hace lo mismo: un 0 para su mitad pequeña y un 1 para la grande.' },
	'construir.nivelReparte': { t: 'Y otra vez se reparten: los ceros a la izquierda, los unos a la derecha, sin cambiar el orden.' },
	'construir.fin': {
		t: 'Ya no queda nada que separar. Hay {hojas} nodos sin hijos, las hojas, y cada una tiene un único valor, repetido o no.',
		porque: 'Los valores se dibujan en todos los nodos para poder seguirlos. En la memoria bastan los bits: el camino hasta cada hoja ya dice cuánto vale.'
	},

	// ---- Bajar al hijo
	'bajar.izq': {
		t: 'Bajamos a la izquierda. Antes del tramo había {antes} {antes|cero|ceros}, así que aquí empieza en la posición {antes}. Dentro había {dentro}: ocupa {dentro} {dentro|casilla|casillas}.',
		caso: 'Traducir las posiciones',
		porque: SIN_RECORRER,
		pregunta: { t: 'Aquí el tramo empieza en la posición {desde}. ¿Dónde empezará en el hijo izquierdo?' }
	},
	'bajar.der': {
		t: 'Bajamos a la derecha. Antes del tramo había {antes} {antes|uno|unos}, así que aquí empieza en la posición {antes}. Dentro había {dentro}: ocupa {dentro} {dentro|casilla|casillas}.',
		caso: 'Traducir las posiciones',
		porque: SIN_RECORRER,
		pregunta: { t: 'Aquí el tramo empieza en la posición {desde}. ¿Dónde empezará en el hijo derecho?' }
	},

	// ---- El que ocupa un lugar al ordenar
	'kesimo.pasa': { t: 'Pedimos el lugar {k}, pero el tramo solo tiene {largo} {largo|valor|valores}. No hay respuesta.' },
	'kesimo.pide': {
		t: 'Tomamos {tramo}. Si ordenáramos ese tramo de menor a mayor, ¿qué valor quedaría en el lugar {k}? Basta contar ceros: señalan los valores de la mitad pequeña.',
		porque: QUE_ES_UN_CERO
	},
	'kesimo.unico': { t: 'Tomamos {tramo} y buscamos qué valor quedaría en el lugar {k} al ordenar. El árbol es un solo nodo: no hay que bajar.' },
	'kesimo.izq': {
		t: 'El tramo tiene {ceros} {ceros|cero|ceros}: {ceros|es su valor más pequeño y no pasa|son sus valores más pequeños y no pasan} de {corte}. El lugar {k} {ceros|es el suyo|cae entre ellos}, así que seguimos por la izquierda.',
		caso: 'Está entre los ceros',
		porque: 'Todos los ceros valen menos que cualquiera de los unos. Al ordenar, irían delante.',
		pregunta: POR_DONDE
	},
	'kesimo.der': {
		t: 'El tramo tiene {ceros} {ceros|cero|ceros}, que {ceros|ocuparía el primer lugar|ocuparían los primeros lugares}. El lugar {k} cae más allá, entre los unos. Contando solo los unos, es el {k} − {ceros} = {queda}.',
		caso: 'Está entre los unos',
		porque: 'Al ir a la derecha dejamos atrás valores más pequeños. Hay que descontarlos, o buscaríamos demasiado lejos.',
		pregunta: POR_DONDE
	},
	'kesimo.sinCeros': {
		t: 'En el tramo no hay ningún 0: todos sus valores pasan de {corte}. Seguimos por la derecha, y el lugar sigue siendo el {k}.',
		caso: 'Está entre los unos',
		pregunta: POR_DONDE
	},
	'kesimo.hoja': {
		t: 'Estamos en una hoja, un nodo sin hijos donde todos valen lo mismo. Al ordenar el tramo, que tiene {largo} {largo|valor|valores}, en el lugar {k} quedaría {valor}.',
		porque: 'En cada nivel se descarta más o menos la mitad de los valores distintos. Se tarda lo mismo con un tramo corto que con uno enorme.'
	},

	// ---- Contar los menores
	'menores.pide': { t: 'Tomamos {tramo}. ¿Cuántos de esos valores son menores que {valor}? Empezamos con la cuenta a 0.', porque: QUE_ES_UN_CERO },
	'menores.izq': {
		t: 'Buscamos menores que {valor}, que no pasa del corte, {corte}. Los unos son mayores que el corte y no cuentan. Entre los ceros puede haber alguno: seguimos por la izquierda.',
		caso: 'Los unos no cuentan',
		pregunta: QUE_CEROS
	},
	'menores.der': {
		t: 'El corte es {corte} y {valor} lo supera. {ceros|El del 0 no pasa|Los del 0 no pasan} de {corte}, así que {ceros|es menor|son todos menores} que {valor}: {ceros|contamos|contamos de golpe} {ceros}. Quedan por mirar los unos, a la derecha.',
		caso: 'Los ceros cuentan todos',
		porque: 'Aquí está el ahorro: un grupo entero se cuenta sin mirar cuánto vale cada uno.',
		pregunta: QUE_CEROS
	},
	'menores.sinCeros': { t: 'El corte es {corte} y {valor} lo supera: los ceros contarían todos, pero en el tramo no hay ninguno. Quedan por mirar los unos, a la derecha.', caso: 'Los ceros cuentan todos' },
	'menores.soloCeros': {
		t: 'El corte es {corte} y {valor} lo supera. En el tramo {ceros|solo hay un valor y tiene un 0|todos tienen un 0}, así que {ceros|es menor|son menores}: contamos {ceros}.',
		caso: 'Los ceros cuentan todos',
		pregunta: QUE_CEROS
	},
	'menores.soloUnos': { t: 'Buscamos menores que {valor}, que no pasa del corte, {corte}. En el tramo {unos|solo hay un valor y tiene un 1|todos tienen un 1}, así que {unos|supera|superan} el corte: no cuenta ninguno.', caso: 'Los unos no cuentan' },
	'menores.vacio': { t: 'No queda ningún valor del tramo por mirar, así que hemos terminado antes de llegar abajo. Menores que {valor}: {total}.' },
	'menores.hojaSi': { t: 'En esta hoja solo hay valores {este}, menores que {valor}. Del tramo {quedan|queda|quedan} {quedan}, y {quedan|se cuenta|se cuentan}. Menores que {valor}, en total: {total}.' },
	'menores.hojaNo': { t: 'En esta hoja solo hay valores {este}, que no son menores que {valor}: no se cuentan. Menores que {valor}, en total: {total}.' },

	// ---- Leer una posición
	'leer.pide': { t: '¿Qué valor hay en la posición {posicion}? Tapamos los valores de los nodos que reparten: vamos a averiguarlo solo con sus ceros y unos.', porque: QUE_ES_UN_CERO },
	'leer.unico': { t: '¿Qué valor hay en la posición {posicion}? El árbol es un solo nodo: no hay que bajar.' },
	'leer.izq': {
		t: 'En la posición {posicion} había un 0: no pasa de {corte} y bajamos a la izquierda. Antes que él había {antes} {antes|cero|ceros}, así que aquí está en la posición {antes}.',
		porque: SIN_RECORRER,
		pregunta: { t: 'En la posición {posicion} hay un 0, así que baja a la izquierda. ¿En qué posición estará allí?' }
	},
	'leer.der': {
		t: 'En la posición {posicion} había un 1: pasa de {corte} y bajamos a la derecha. Antes que él había {antes} {antes|uno|unos}, así que aquí está en la posición {antes}.',
		porque: SIN_RECORRER,
		pregunta: { t: 'En la posición {posicion} hay un 1, así que baja a la derecha. ¿En qué posición estará allí?' }
	},
	'leer.hoja': { t: 'Es una hoja, un nodo sin hijos, y todo lo que llega a ella vale {valor}. Ese es el valor de la posición {posicion} del arreglo.' }
};
