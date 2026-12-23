import { textosArbol } from '../../_comun/arbol.js';

const PROFUNDIDAD = {
	t: 'Con {valor} dentro, el récord es {record} y el límite de profundidad, {limite}. ¿Cabe {valor} donde le toca?',
	opciones: ['Sí: no pasa del límite', 'No: queda demasiado abajo']
};
const CULPABLE = {
	t: 'En la rama de {nodo} hay {total} nodos, contándolo a él, y la de su hijo {hijo} se lleva {parte}. ¿Es {nodo} el culpable?',
	opciones: ['Sí: {hijo} se lleva más del {alfa} %', 'No: hay que seguir subiendo']
};
const CENTRO = {
	t: 'Los nodos están en fila, de menor a mayor. ¿Cuál conviene poner arriba?',
	opciones: ['El menor, {menor}', 'El de en medio, {centro}', 'El mayor, {mayor}']
};
const RECORD = {
	t: 'Quedan {nodos} nodos y el récord es {record}. Se exige al menos el {alfa} % del récord. ¿Hay que rehacer el árbol entero?',
	opciones: ['Sí: ya no se llega', 'No: todavía se llega']
};

const PORQUE_LIMITE = 'La profundidad son los enlaces que hay desde la raíz. Si cada rama se queda como mucho con el {alfa} % de los nodos de la de arriba, con {record} nodos no se puede bajar más de {limite} {limite|vez|veces}: ahí ya solo cabe uno. Quien esté más abajo delata que alguna rama se ha llevado demasiado.';
const PORQUE_CENTRO = 'Así quedan los mismos a cada lado, o uno más en uno de ellos. Si el número es par hay dos en el centro: aquí se toma el de la derecha, y el otro serviría igual.';

export default {
	...textosArbol,

	'insertar.raiz': { t: 'El árbol estaba vacío: {valor} es la raíz. Hay un nodo, y ese es también el récord, que guarda el máximo de nodos.' },
	'insertar.cabe': {
		t: '{valor} se cuelga de {padre}. Su profundidad, que son los enlaces desde la raíz hasta él, es {profundidad}. El límite es {limite}: no hay nada que arreglar.',
		pregunta: PROFUNDIDAD, porque: PORQUE_LIMITE
	},
	'insertar.pasa': {
		t: '{valor} se cuelga de {padre}, a {profundidad} enlaces de la raíz: esa es su profundidad. El límite es {limite}, así que está demasiado abajo. Subimos a buscar al culpable.',
		caso: 'Demasiado abajo', pregunta: PROFUNDIDAD, porque: PORQUE_LIMITE
	},

	'subir.bien': {
		t: 'En la rama de {nodo} hay {total} nodos y la de su hijo {hijo} se lleva {parte}, el {porcentaje} %. No pasa del {alfa} %, así que {nodo} no es el culpable.',
		pregunta: CULPABLE, porque: 'Ningún nodo tiene apuntado cuántos hay en su rama: se cuentan ahora, recorriéndola. Solo se hace cuando alguien ha quedado demasiado abajo.'
	},
	'subir.culpable': {
		t: 'En la rama de {nodo} hay {total} nodos y la de su hijo {hijo} se lleva {parte}, el {porcentaje} %. Pasa del {alfa} %: {nodo} es el chivo expiatorio.',
		caso: 'El culpable', pregunta: CULPABLE,
		porque: 'Siempre aparece uno. Si todos repartieran bien, no se habría podido llegar tan abajo. Puede haber más culpables por encima, pero basta con arreglar el primero.'
	},

	'rehacer.fila': {
		t: '{nodo} carga con la culpa y se rehace su rama entera. Se leen sus nodos de izquierda a derecha y se dejan en una fila, que sale ya ordenada. Son {cuantos}.',
		porque: 'En un árbol de búsqueda, a la izquierda están los menores y a la derecha los mayores. Leerlo en ese orden ordena los valores sin comparar nada.'
	},
	'rehacer.filaEntera': {
		t: 'Se rehace el árbol entero. Se leen sus nodos de izquierda a derecha y se dejan en una fila, que sale ya ordenada. Son {cuantos}.',
		porque: 'En un árbol de búsqueda, a la izquierda están los menores y a la derecha los mayores. Leerlo en ese orden ordena los valores sin comparar nada.'
	},
	'rehacer.centro': { t: 'El del centro de la fila, {centro}, se cuelga de {padre}, donde empezaba la rama. {trozos|En la fila solo queda un trozo|La fila queda partida en dos trozos}.', pregunta: CENTRO, porque: PORQUE_CENTRO },
	'rehacer.centroRaiz': { t: 'El del centro de la fila, {centro}, es la nueva raíz. {trozos|En la fila solo queda un trozo|La fila queda partida en dos trozos}.', pregunta: CENTRO, porque: PORQUE_CENTRO },
	'rehacer.trozos': {
		t: 'En cada trozo que queda se hace lo mismo: el del centro se cuelga del nodo que partió la fila. Ahora: {centros}.',
		porque: 'El trozo de la izquierda tiene a los menores, así que cuelga a la izquierda. El otro, a la derecha. El orden del árbol no se pierde.'
	},
	'rehacer.fin': {
		t: 'Rama rehecha, y lo demás no se ha tocado. {valor} queda a profundidad {profundidad}, y el límite es {limite}.',
		porque: 'Rehacer una rama cuesta tanto como nodos tenga, pero ocurre pocas veces: cuanto mayor es la rama, más inserciones hacen falta para volver a torcerla.'
	},
	'rehacer.finEntero': {
		t: 'El culpable era la raíz y se ha rehecho todo. Niveles del árbol: antes, {antes}; ahora, {ahora}. {valor} ya no pasa del límite, y el récord vuelve a empezar en {record}.',
		porque: 'Es lo más caro que puede pasar al insertar: hay que mover todos los nodos. A cambio, el árbol queda lo más bajo posible y tarda en volver a torcerse.'
	},

	'eliminar.elegido': { t: 'Encontrado: {nodo}. Como no tiene dos hijos, se puede quitar directamente.' },
	'eliminar.dosHijos': {
		t: 'Encontrado: {nodo}. Tiene dos hijos: al quitarlo quedarían dos ramas sueltas. En su sitio se pondrá el mayor de su rama izquierda.', caso: 'Dos hijos',
		porque: 'El mayor de la rama izquierda puede ocupar ese sitio sin desordenar el árbol. Y nunca tiene dos hijos, así que quitarlo de abajo es fácil.'
	},
	'eliminar.relevo': { t: 'El mayor de la rama izquierda de {nodo} es {relevo}: un paso a la izquierda y después siempre a la derecha, mientras se pueda.', caso: 'Dos hijos' },
	'eliminar.copia': { t: '{valor} se copia en el sitio de {viejo}. Ahora sobra el {valor} de abajo, y ese es el nodo que se quita.', caso: 'Dos hijos' },
	'eliminar.hoja': { t: 'Se quita {quien}, que no tenía hijos. Hay un nodo menos, pero el récord, que guarda el máximo, de momento no baja.' },
	'eliminar.unHijo': { t: 'Se quita {quien}, y su único hijo, {hijo}, ocupa el sitio. Hay un nodo menos, pero el récord, que guarda el máximo, de momento no baja.' },
	'eliminar.vacio': { t: 'Era el único nodo: el árbol queda vacío y el récord vuelve a 0.' },

	'record.llega': {
		t: 'Quedan {nodos} nodos. El récord es {record}, y su {alfa} % son {tope}: todavía se llega, y no se toca nada más.',
		pregunta: RECORD, porque: 'Quitar nodos no hace más hondo el árbol. Lo que puede pasar es que quede demasiado alto para los pocos que guarda, y eso se arregla de vez en cuando, no en cada borrado.'
	},
	'record.noLlega': {
		t: 'Quedan {nodos} nodos. El récord es {record}, y su {alfa} % son {tope}: ya no se llega. Toca rehacer el árbol entero.',
		caso: 'Muchos borrados', pregunta: RECORD,
		porque: 'El límite de profundidad sale del récord. Si se queda viejo, deja pasar árboles demasiado altos para los nodos que quedan.'
	},
	'record.nuevo': { t: 'Árbol rehecho. Niveles: antes, {antes}; ahora, {ahora}, los mínimos posibles. El récord vuelve a empezar en {nodos}.' },
	'record.unoSolo': { t: 'Solo queda {nodo}: no hay nada que enderezar. El récord vuelve a empezar en 1.' }
};
