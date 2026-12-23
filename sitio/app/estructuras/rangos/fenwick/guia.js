export default {
	idea: 'Un arreglo de sumas en el que unas casillas suman poco y otras mucho. Así, sumar un trozo o cambiar un valor toca solo unas pocas.',
	analogia: 'Como pagar con monedas de 1, 2, 4 y 8: cualquier cantidad se junta con unas pocas piezas, sin repetir ninguna. Aquí las piezas son trozos del arreglo ya sumados.',
	partes: [
		['Casilla', 'Guarda la suma de un tramo que acaba en su misma posición.'],
		['En binario', 'Un número escrito solo con unos y ceros, donde cada cifra vale el doble que la de su derecha: 110 es 4 + 2, o sea 6.'],
		['Cuánto abarca', 'Lo que vale el último 1 de su posición en binario. Las impares abarcan una; la 2 y la 6, dos; la 4, cuatro; la 8, ocho.'],
		['Salto hacia atrás', 'Restarle a la posición lo que abarca. Lleva al trozo anterior, y sirve para sumar.'],
		['Salto hacia delante', 'Sumárselo. Lleva a la siguiente casilla que la cubre, y sirve para cambiar un valor.'],
		['El árbol', 'No se guarda en ningún sitio: son los saltos. Si cada casilla cuelga de aquella a la que salta, sale un árbol; uno para los saltos hacia atrás y otro distinto para los de delante.']
	],
	costes: [
		{ operacion: 'Sumar desde el principio', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Un salto por cada 1 que tenga la posición en binario.' },
		{ operacion: 'Sumar un tramo', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Dos sumas desde el principio y una resta.' },
		{ operacion: 'Cambiar un valor', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Cada salto lleva a una casilla que abarca al menos el doble.' },
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Cada casilla suma una sola vez en otra.' },
		{ operacion: 'Buscar por suma', medio: 'log n', peor: 'log n', porque: 'Cada prueba parte por la mitad lo que queda.' }
	],
	memoria: 'una casilla por valor, y ni un solo enlace.',
	usos: [
		'Contar cuántas veces ha salido cada letra mientras se comprime un archivo. Para eso lo publicó Peter Fenwick en 1994.',
		'Saber en qué puesto queda una puntuación mientras siguen llegando otras.',
		'Contar cuántas parejas de una lista están desordenadas.',
		'Rifas con papeletas: quien tiene más, sale más, y las cantidades cambian sobre la marcha.'
	],
	evitar: [
		'Si los valores no cambian nunca: con sumas prefijas basta una resta.',
		'Para el mínimo o el máximo de un tramo cualquiera: no se pueden restar. Eso lo hace el árbol de segmentos.'
	],
	errores: [
		'Usar la posición 0. No abarca nada, y al sumarle lo que abarca se queda en el sitio para siempre.',
		'Creer que cada casilla guarda el valor de su posición. Eso solo pasa en las impares: las pares guardan la suma de varios.',
		'Para poner un valor nuevo, escribirlo en las casillas. Lo que hay que sumarles es la diferencia con el que había.',
		'Confundir los dos saltos: hacia atrás para sumar, hacia delante para cambiar.',
		'Al sumar un tramo, quitar también su primera posición. Se resta hasta la anterior.'
	]
};
