export default {
	idea: 'Un solo árbol con el menor arriba. Para unir dos árboles se comparan sus raíces y la mayor se cuelga de la menor: con eso se hace todo.',
	analogia: 'Como un torneo: quien pierde se pone detrás de quien le ganó. Si el campeón se retira, solo vuelven a jugar los que perdieron directamente contra él.',
	partes: [
		['Raíz', 'El menor de todos. Está siempre a la vista.'],
		['Hijos', 'Cada nodo puede tener los que sea. El último en llegar se pone el primero, a la izquierda.'],
		['Enlaces', 'Cada nodo guarda su primer hijo y su hermano siguiente, y otro enlace hacia atrás que permite cortarlo. Los dos primeros se ven en la vista «Primer hijo y hermano».'],
		['Primera pasada', 'Al sacar la raíz, sus hijos se unen de dos en dos, de izquierda a derecha. Si son impares, el último se queda solo.'],
		['Segunda pasada', 'De derecha a izquierda, los árboles que quedan se unen en uno: el acumulado.']
	],
	costes: [
		{ operacion: 'Insertar', medio: '1', peor: '1', porque: 'Una comparación y un enlace, haya los valores que haya.' },
		{ operacion: 'Unir dos montículos', medio: '1', peor: '1', porque: 'Solo se comparan las dos raíces.' },
		{ operacion: 'Consultar el mínimo', medio: '1', peor: '1', porque: 'Es la raíz.' },
		{ operacion: 'Sacar el mínimo', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Una unión menos que hijos tenga la raíz, y pueden ser todos los demás nodos. Después de una extracción lenta el árbol queda más repartido y las siguientes salen baratas.' },
		{ operacion: 'Disminuir un valor', medio: 'log n amortizado', peor: 'log n amortizado', porque: 'Sabiendo en qué nodo está, solo es un corte y una comparación, pero puede hacer más lentas las extracciones que vengan después. Repartiendo ese gasto, está demostrado que no pasa de log n y que es más que constante. El valor exacto sigue sin conocerse.' },
		{ operacion: 'Eliminar uno cualquiera', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Sabiendo en qué nodo está: un corte y las dos pasadas con sus hijos.' }
	],
	memoria: 'un nodo por valor, con tres enlaces: al primer hijo, al hermano siguiente y al anterior (o al padre, si es el primero).',
	usos: ['Colas de prioridad en las que los valores bajan mientras esperan, como en el camino más corto de Dijkstra.', 'Bibliotecas de C++ como Boost y las extensiones de GNU, que lo ofrecen ya hecho.'],
	evitar: ['Si no hay que unir montículos ni bajar valores, el binario ocupa menos y suele ser más rápido.', 'Cuando ninguna operación puede retrasarse: una extracción suelta puede ser lenta.', 'Buscar un valor cualquiera: hay que mirarlos todos.'],
	errores: [
		'Hacer una sola pasada, uniendo los hijos uno tras otro. El resultado es un montículo correcto, pero la raíz puede volver a quedarse con casi todos los hijos y las extracciones podrían ser lentas una tras otra.',
		'Hacer la segunda pasada también de izquierda a derecha. Tampoco rompe nada, pero la demostración clásica de que es rápido cuenta con que vaya al revés.',
		'Olvidar el último árbol cuando los hijos son impares: se perderían todos sus valores.',
		'Al bajar un valor, cortar solo su nodo. Se corta con todo lo que cuelga de él.',
		'Creer que los hijos están ordenados de menor a mayor. Solo se sabe que ninguno es menor que su padre.'
	]
};
