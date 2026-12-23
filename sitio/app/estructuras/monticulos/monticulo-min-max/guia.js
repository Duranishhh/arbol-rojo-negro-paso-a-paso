export default {
	idea: 'Un montículo que tiene a mano los dos extremos, el menor y el mayor, y puede sacar cualquiera de los dos.',
	analogia: 'Como una clasificación deportiva en la que solo importan el primero y el último: a los de en medio no hace falta ordenarlos.',
	partes: [
		['Nivel de mínimos', 'En el mín-máx, los niveles azules. Cada valor es menor o igual que todos los que tiene debajo.'],
		['Nivel de máximos', 'En el mín-máx, los niveles amarillos. Cada valor es mayor o igual que todos los que tiene debajo.'],
		['Abuelo', 'En el mín-máx, el padre del padre. Es el siguiente nodo del mismo tipo, por eso los valores suben y bajan de dos en dos niveles.'],
		['Intervalo', 'En el de intervalos, los dos valores de un nodo: el menor a la izquierda y el mayor a la derecha.'],
		['Dentro del padre', 'En el de intervalos, los dos valores de cada nodo caben entre los dos de su padre.']
	],
	costes: [
		{ operacion: 'Ver el menor o el mayor', medio: '1', peor: '1', porque: 'Los dos están en las primeras posiciones del arreglo.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1', peor: 'log n', porque: 'Se sube por un solo tipo de niveles o por un solo lado, y casi siempre se para pronto.' },
		{ operacion: 'Sacar el menor o el mayor', medio: 'log n', peor: 'log n', porque: 'El que tapa el hueco viene del final y suele tener que volver abajo.' },
		{ operacion: 'Construirlo de una vez', medio: 'n', peor: 'n', porque: 'La mayoría de los valores están abajo y apenas tienen sitio para bajar.' }
	],
	memoria: 'Solo el arreglo, como en un montículo normal. Dos montículos por separado gastarían el doble y habría que mantenerlos de acuerdo.',
	usos: [
		'Quedarse con los mejores resultados de una búsqueda larga: entra uno bueno, se echa al peor y el mejor sigue a mano.',
		'Colas con aforo limitado: se atiende al más urgente y, si se llenan, se descarta al menos urgente.',
		'Ordenar datos que no caben en memoria, guardando en el centro lo que aún no se sabe a qué lado va.'
	],
	evitar: [
		'Si solo hace falta uno de los dos extremos: un montículo normal es más sencillo y más rápido.',
		'Buscar un valor cualquiera o recorrerlos en orden: para eso está el árbol de búsqueda.'
	],
	errores: [
		'En el mín-máx, buscar el mayor en la raíz. Está en uno de sus dos hijos.',
		'Al bajar a un nieto, no mirar al padre que ha quedado en medio. A veces hace falta un cambio más.',
		'Mirar solo a los nietos. Cerca del final puede no haberlos, y entonces el que sube es un hijo.',
		'En el de intervalos, olvidar que el último nodo puede tener un solo valor, que hace de mínimo y de máximo.'
	]
};
