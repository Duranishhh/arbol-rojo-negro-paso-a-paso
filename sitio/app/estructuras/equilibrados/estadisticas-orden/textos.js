import { textosArbol } from '../../_comun/arbol.js';
import { textosAvlAnotado } from '../../_comun/avl-anotado.js';

const DONDE = {
	t: 'Miramos {nodo}. Dentro de su rama buscamos el puesto {k}. ¿Dónde está?',
	opciones: ['En su rama izquierda', 'Es el propio {nodo}', 'En su rama derecha']
};
const DESCUENTO = { t: 'Pasamos a la rama derecha de {nodo} en busca del puesto {k}. ¿Qué puesto es dentro de esa rama?' };
const CUANTOS = {
	t: 'Buscamos {valor} y estamos en {nodo}. ¿Quiénes se suman a los que van por delante de {valor}?',
	opciones: ['Nadie', 'Solo {nodo}', '{nodo} y toda su rama izquierda']
};
const QUIEN_SUMA = { t: '¿Qué nodos cambian de tamaño?', opciones: ['Solo su padre, {padre}', 'Los del camino hasta la raíz', 'Todos los del árbol'] };
const QUIEN_RESTA = { t: '¿Desde dónde hay que restar 1, hasta llegar a la raíz?', opciones: ['Desde {copiado}, donde está la copia', 'Desde {padre}, de donde colgaba el que se ha ido'] };

const SUYO = '{nodo} tiene {izq} a su izquierda, así que ocupa el puesto {suyo} de su rama';
const PORQUE_SUYO = 'Todos los de su izquierda son menores, y los de su derecha, mayores. Su puesto es uno más que los que hay a su izquierda: el tamaño de su hijo izquierdo, o 0 si no tiene.';
const PORQUE_TAMANO = 'El tamaño de un nodo es cuántos hay en su rama, contándose a sí mismo. Es el número pequeño que lleva al lado.';
const PORQUE_GIRO = 'Los dos tienen hijos nuevos, así que sus tamaños ya no valen. Los demás siguen teniendo debajo a los mismos de antes.';
const GIRO = 'Giro hacia la {lado}: {sube} ocupa el sitio de {baja}, que baja a su {lado}.';

const { 'vacio': vacio, 'vaciar': vaciar, 'lleno': lleno, 'bajar.izq': porIzquierda, 'bajar.der': porDerecha, 'buscar.no': noEsta } = textosArbol;

export default {
	vacio, vaciar, lleno, 'bajar.izq': porIzquierda, 'buscar.no': noEsta,
	// Aquí no hay repetidos: si no es menor, es mayor.
	'bajar.der': { ...porDerecha, t: '{valor} es mayor que {actual}: seguimos por la derecha.' },
	...textosAvlAnotado,

	'insertar.repetido': { t: '{valor} ya está en el árbol. Aquí no se repiten, para que cada valor tenga un puesto y solo uno.' },
	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz. Su tamaño es 1, porque en su rama solo está él.', porque: PORQUE_TAMANO },
	'insertar.hoja': { t: '{valor} se cuelga de {padre}. Su tamaño es 1, porque en su rama solo está él.', porque: PORQUE_TAMANO },
	'insertar.suma': {
		t: '{veces|El nodo por el que se ha bajado tiene|Todos los nodos por los que se ha bajado tienen} ahora uno más en su rama. Se suma 1 a su tamaño: {camino}.',
		pregunta: QUIEN_SUMA, porque: 'El nuevo está en la rama de todos los que quedan por encima de él, y en la de nadie más.'
	},

	'giro': { t: `${GIRO} Hay que rehacer los tamaños de los dos.`, porque: PORQUE_GIRO },
	'giro.medio': { t: `${GIRO} La rama de {medio} cambia de lado: ahora cuelga de {baja}. Hay que rehacer los tamaños de {sube} y {baja}.`, porque: PORQUE_GIRO },
	'giro.sube': {
		t: '{sube} encabeza ahora la misma rama que antes encabezaba {baja}, con los mismos nodos. Hereda su tamaño: {antes}.',
		pregunta: { t: '{sube} ha subido al sitio de {baja}. ¿Qué tamaño le toca?', opciones: ['El que tenía {baja}: {antes}', 'El que ya tenía él: {suya}'] },
		porque: 'El giro recoloca los nodos de esta rama, pero no mete ni saca a nadie. El que queda arriba los tiene a todos debajo.'
	},
	'giro.baja': {
		t: '{baja} se vuelve a contar con sus hijos de ahora: {izq} a la izquierda, {der} a la derecha y él mismo. Su tamaño es {nota}.',
		pregunta: { t: '{baja} tenía tamaño {antes} y ahora está más abajo, con otros hijos. ¿Qué tamaño le toca?' },
		porque: 'Se suman los tamaños de sus dos hijos de ahora y él mismo. Con cambiar dos números basta, tenga el árbol diez nodos o diez millones.'
	},

	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el mayor de los menores.', caso: 'Dos hijos',
		porque: 'El mayor de los menores es justo el del puesto anterior: puede ocupar ese sitio sin desordenar nada. Y nunca tiene dos hijos, así que quitarlo de abajo es fácil.'
	},
	'eliminar.relevo': { t: 'El mayor de los menores que {nodo} es {relevo}: un paso a la izquierda y después siempre a la derecha, mientras se pueda.', caso: 'Dos hijos' },
	'eliminar.resta': { t: 'Hay un nodo menos en la rama {veces|del único que estaba|de todos los que estaban} por encima. Se resta 1 a su tamaño: {camino}.' },
	'eliminar.resta.abajo': {
		t: 'El hueco se ha abierto debajo de {padre}{veces|, que es la raíz|}. {veces|Tiene|De ahí a la raíz, todos tienen} un nodo menos en su rama. Se resta 1 a su tamaño: {camino}.', caso: 'Dos hijos',
		pregunta: QUIEN_RESTA, porque: 'Lo que cuenta es dónde se ha quitado un nodo de verdad. Los que están entre la copia y el hueco también han perdido a uno de los suyos.'
	},

	'elegir.fuera': { t: 'No hay puesto {puesto}. El tamaño de la raíz dice cuántos nodos hay en total: {total}.' },
	'elegir.inicio': {
		t: 'Buscamos quién ocupa el puesto {puesto}, contando desde el menor. El número junto a la raíz es su tamaño: en el árbol hay {total} {total|nodo|nodos}, así que ese puesto existe.',
		porque: 'El tamaño de un nodo es cuántos hay en su rama: él y todo lo que cuelga de él. También se podría recorrer el árbol en orden e ir contando, pero habría que pasar por todos los anteriores. Con los tamaños se saltan ramas enteras.'
	},
	'mediana.impar': { t: 'La mediana es el valor que queda justo en medio. Con {total} {total|nodo|nodos}, es el del puesto {puesto}: hay los mismos a cada lado.' },
	'mediana.par': { t: 'La mediana es el valor de en medio. Con {total} nodos hay dos en medio, los de los puestos {puesto} y {otro}. Nos quedamos con el primero.', porque: 'Hay quien se queda con el segundo o hace la media de los dos. Lo importante es decidirlo y hacerlo siempre igual.' },
	'elegir.izq': { t: `${SUYO}. Buscamos el puesto {k}, que va antes: seguimos por la izquierda.`, pregunta: DONDE, porque: PORQUE_SUYO },
	'elegir.der': { t: `${SUYO}. Buscamos el puesto {k}, que va después: seguimos por la derecha.`, pregunta: DONDE, porque: PORQUE_SUYO },
	'elegir.descuenta': {
		t: 'Dejamos atrás {nodo}{suyo|, que no tiene rama izquierda| y su rama izquierda}: {suyo} en total. En la rama de {hijo} buscamos entonces el puesto {k} − {suyo} = {resto}.',
		pregunta: DESCUENTO, porque: 'La rama de {hijo} empieza a contar desde uno, pero por delante de ella ya van {suyo}. Por eso se descuentan. Al ir a la izquierda no se deja a nadie atrás, y el puesto no cambia.'
	},
	'elegir.es': {
		t: `${SUYO}, justo el que buscábamos. El puesto {puesto} del árbol es de {nodo}. Nodos mirados: {vistos} de {total}.`,
		pregunta: DONDE, porque: PORQUE_SUYO
	},
	'mediana.es': {
		t: `${SUYO}, justo el que buscábamos. La mediana es {nodo}. Nodos mirados: {vistos} de {total}.`,
		pregunta: DONDE, porque: PORQUE_SUYO
	},

	'puesto.inicio': {
		t: 'Bajamos como en cualquier búsqueda, contando cuántos quedan por delante de {valor}, es decir, cuántos son menores. De momento, ninguno.',
		porque: 'El puesto de un valor es uno más que los que van por delante.'
	},
	'puesto.mayor': {
		t: '{valor} es mayor que {nodo}. Por delante {suma|va|van} {nodo}{suma|, que no tiene rama izquierda| y toda su rama izquierda}: {suma|se suma|se suman} {suma} y la cuenta llega a {delante}. Seguimos por la derecha.',
		pregunta: CUANTOS, porque: '{nodo} es menor que {valor}, y los de su izquierda lo son todavía más. No hace falta visitarlos: el tamaño dice cuántos son.'
	},
	'puesto.menor': {
		t: '{valor} es menor que {nodo}. Ni él ni su rama derecha van por delante: la cuenta sigue en {delante}. Seguimos por la izquierda.',
		pregunta: CUANTOS, porque: '{nodo} va detrás de {valor}. A su izquierda puede haber de todo, así que esos todavía no se cuentan.'
	},
	'puesto.es': {
		t: 'Aquí está {valor}. Por delante {antes|iba|iban} {antes}, y a su izquierda hay {izq} más: {delante|es|son} {delante} en total. Ocupa el puesto {puesto}.',
		pregunta: { t: 'Hemos llegado a {valor} con {antes} por delante, y a su izquierda hay {izq}. ¿Qué puesto ocupa?' },
		porque: 'Su puesto es uno más que los que van por delante: {delante} + 1 = {puesto}. Algunos libros empiezan a contar en 0 y no suman ese uno.'
	},
	'puesto.no': {
		t: 'Aquí ya no hay nadie: {valor} no está en el árbol. Aun así, sabemos cuántos son menores que él: {delante}. Si entrara, ocuparía el puesto {puesto}.'
	},

	'entre.inicio': {
		t: '¿Cuántos hay entre {a} y {b}, contándolos a ellos si están? En vez de buscarlos, empezamos con {total|el único que hay|todos} y apartamos a los que sobran por cada lado.',
		porque: 'Los que buscamos pueden ser muchísimos y estar repartidos por varias ramas. Los que sobran se apartan por ramas enteras, en dos bajadas.'
	},
	'entre.antes.fuera': { t: '{nodo} es menor que {a}: se aparta {suma|solo, porque no tiene rama izquierda|con toda su rama izquierda}. {suma|Queda|Quedan} {suma} menos. Si sobra alguno más, está a su derecha.' },
	'entre.antes.sigue': { t: '{nodo} no es menor que {a}, así que no se aparta. Si falta por apartar alguno menor que {a}, está a su izquierda.' },
	'entre.antes.justo': { t: 'Aquí está {a}, que sí cuenta. Los de su izquierda no: {izq|se aparta|se apartan} {izq}. A su derecha ya no hay ninguno menor.' },
	'entre.vuelta': { t: 'Por delante de {a} {delante|sobra|sobran} {delante}. Volvemos a la raíz para apartar a los mayores que {b}.' },
	'entre.despues.fuera': { t: '{nodo} es mayor que {b}: se aparta {suma|solo, porque no tiene rama derecha|con toda su rama derecha}. {suma|Queda|Quedan} {suma} menos. Si sobra alguno más, está a su izquierda.' },
	'entre.despues.sigue': { t: '{nodo} no es mayor que {b}, así que no se aparta. Si falta por apartar alguno mayor que {b}, está a su derecha.' },
	'entre.despues.justo': { t: 'Aquí está {b}, que sí cuenta. Los de su derecha no: {der|se aparta|se apartan} {der}. A su izquierda ya no hay ninguno mayor.' },
	'entre.fin': {
		t: 'De {total} {total|nodo|nodos}, {delante|sobra|sobran} {delante} por delante y {detras} por detrás: entre {a} y {b} {quedan|queda|quedan} {quedan}.',
		porque: 'También sale restando: los que hay hasta {b}, con él incluido, menos los que van por delante de {a}. A los que quedan no ha hecho falta visitarlos uno a uno.'
	},
	'entre.nadie': { t: 'De {total} {total|nodo|nodos}, {delante|sobra|sobran} {delante} por delante y {detras} por detrás: entre {a} y {b} no queda nadie.' }
};
