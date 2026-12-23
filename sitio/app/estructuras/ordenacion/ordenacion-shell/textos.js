import { deDatos } from '../ordenacion-simple/textos.js';

const PRIMERA = { t: '{otro} y {valor} son del mismo grupo y están a {distancia}. ¿Qué toca?', opciones: ['{otro} salta a la casilla de {valor}', 'Se quedan como están'] };
const SIGUIENTE = { t: 'En alto está {valor}, y el anterior de su grupo es {otro}. ¿Qué toca?', opciones: ['{otro} salta al hueco', '{valor} baja al hueco'] };

export default {
	...deDatos,
	// Sin hablar de barras, porque la vista en columnas no las tiene.
	'cargar': { t: 'Estos son los valores que hay que ordenar: {valores}.' },
	'generar.azar': { t: 'Valores al azar: {valores}.' },

	'empieza.mitades': {
		t: 'Son {n} valores. Los compararemos a distancia, con saltos cada vez más cortos: la mitad de {n}, la mitad de eso, y así hasta 1. Saltos: {saltos}.',
		porque: 'Es la idea original de Donald Shell, de 1959. Los decimales no cuentan: la mitad de 5 es 2. No es la mejor serie. Con 8 valores, por ejemplo, las posiciones pares y las impares no se comparan entre sí hasta el último salto.'
	},
	'empieza.knuth': {
		t: 'Son {n} valores. Los compararemos a distancia, con saltos cada vez más cortos. En la serie de Knuth, cada uno es el triple más uno del siguiente. Saltos: {saltos}.',
		porque: 'Leída desde el final, la serie es 1, 4, 13, 40… Aquí se empieza por el primero que llega a la tercera parte de los valores, sin contar decimales. Suele ir mejor que las mitades porque, de un salto al siguiente, los grupos se mezclan más.'
	},

	'salto.grupos': {
		t: 'Salto de {salto}: solo se comparan los que están a {salto} casillas. Salen {salto} grupos ({letras}), y cada uno se ordena por su cuenta.',
		porque: 'Un valor muy mal colocado avanza así varias casillas de una vez, en lugar de ir de una en una. Recorremos el arreglo de izquierda a derecha, así que los grupos se van turnando.',
		pregunta: { t: 'Ahora el salto es de {salto}. ¿Con quién se comparará primero {valor}, el de la posición {salto}?', opciones: ['Con {vecino}, su vecino', 'Con {otro}, que está {salto} casillas antes'] }
	},
	'salto.uno': {
		t: 'Salto de 1: ahora todos forman un solo grupo. Es la inserción normal, de casilla en casilla.',
		porque: 'Este salto es el que asegura que todo acabe ordenado. Los anteriores sirven para que aquí quede poco que mover.'
	},
	'salto.fin': {
		t: 'Fin del salto de {salto}: cada grupo está ordenado. Parejas con el mayor delante en todo el arreglo: al principio, {habia}; ahora, {quedan}.',
		porque: 'Se cuentan todas las parejas, también las de valores que no son vecinos. Cuando no quede ninguna, estará todo ordenado. La inserción normal las arregla de una en una; un salto largo puede arreglar varias de golpe.'
	},

	'grupo.quieto': { t: '{otro} y {valor} están a {distancia} y ya van en orden: no se mueven.', pregunta: PRIMERA },
	'grupo.saca': {
		t: '{otro} va {distancia} antes que {valor} y es mayor. Levantamos {valor}, y {otro} salta a la casilla libre.',
		pregunta: PRIMERA
	},
	'grupo.corre': { t: 'Seguimos por el mismo grupo: {otro} también es mayor que {valor}, así que salta al hueco.', pregunta: SIGUIENTE },
	'grupo.coloca': {
		t: 'El anterior del grupo es {otro}, que ya no es mayor: {valor} baja al hueco.',
		porque: 'No hace falta seguir: lo que ya hemos recorrido de este grupo está ordenado, así que los de más atrás tampoco son mayores que {valor}.',
		pregunta: SIGUIENTE
	},
	'grupo.primero': { t: 'Delante ya no queda nadie de su grupo: {valor} baja al hueco.', caso: 'El primero del grupo' },

	'fin': {
		t: 'Todo está ordenado. Veces que se ha corrido un valor: {corridos}. Con la inserción normal, siempre de casilla en casilla: {alReves}.',
		porque: 'Un salto largo hace de una vez el trabajo de varios cortos. A cambio, si los valores ya llegaban casi ordenados, los saltos largos solo añaden comparaciones. Cuantos más valores hay, más se gana: con miles, la diferencia es enorme.'
	},
	'repetidos.cambian': {
		t: 'Fíjate en los repetidos: {delante} ha acabado delante de {detras}, que había llegado antes.',
		porque: 'Dos valores iguales pueden caer en grupos distintos. Entonces cada uno se mueve por su lado y se adelantan sin llegar a compararse. A una ordenación que puede desordenar a los iguales se la llama inestable.'
	},
	'repetidos.conservan': {
		t: 'Los repetidos siguen como llegaron: {repetidos}. Con tan pocos valores solo ha habido un salto, el de 1.',
		porque: 'De casilla en casilla nadie adelanta a un igual, porque solo se corre a los que son mayores. El peligro está en los saltos largos.'
	},
	'repetidos.suerte': {
		t: 'Los repetidos han quedado como llegaron: {repetidos}. Esta vez ha sido suerte.',
		porque: 'Si caen en grupos distintos, uno puede adelantar al otro sin que se comparen. A una ordenación que no garantiza el orden de los iguales se la llama inestable.'
	}
};
