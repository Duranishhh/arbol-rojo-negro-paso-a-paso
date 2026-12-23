export default {
	idea: 'Un árbol con dos órdenes a la vez: hacia la derecha, el sitio que ocupa cada valor en la fila; hacia abajo, cuál es mayor.',
	analogia: 'Como partir una cordillera por su valle más hondo: queda un trozo a cada lado, y cada trozo se parte a su vez por el suyo. El primer valle es la raíz.',
	partes: [
		['Posición', 'El lugar de cada valor en la fila. Todo lo que está antes que un nodo queda a su izquierda; lo que está después, a su derecha.'],
		['Valor', 'Ningún padre es mayor que sus hijos, así que la raíz es el menor de todos.'],
		['Rama derecha', 'La raíz, su hijo derecho, el hijo derecho de este y así hasta el último valor de la fila.'],
		['Pila', 'Guarda la rama derecha mientras se construye: es lo único que puede cambiar cuando llega un valor nuevo.'],
		['Ancestro común más bajo', 'El nodo más bajo del que cuelgan otros dos. Si uno cuelga del otro, es el de arriba. En este árbol es el menor de los valores que van del uno al otro en la fila, los dos incluidos.']
	],
	costes: [
		{ operacion: 'Construirlo', medio: 'n', peor: 'n', porque: 'Cada valor entra en la pila una vez y sale, como mucho, otra.' },
		{ operacion: 'Añadir al final', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Uno solo puede sacar a muchos de la pila, pero los que salen ya no dan más trabajo.' },
		{ operacion: 'El menor de un tramo', mejor: '1', medio: 'log n', peor: 'n', porque: 'Se baja desde la raíz. Si los valores vienen casi ordenados, el árbol parece una lista y se pasa por muchos. Con una tabla preparada antes, la respuesta es inmediata.' }
	],
	memoria: 'dos enlaces por valor y una pila mientras se construye.',
	usos: [
		'Responder muchas veces cuál es el menor de un tramo sin volver a mirarlo entero.',
		'Encontrar el rectángulo más grande que cabe bajo una serie de barras.',
		'Es la idea del treap: un árbol de búsqueda que reparte bien los nodos dando a cada uno una prioridad al azar.'
	],
	evitar: [
		'Buscar un valor cualquiera: por valor solo se sabe quién está encima de quién, no a qué lado.',
		'Si los valores cambian a menudo: un solo cambio puede rehacer medio árbol. Para eso va mejor un árbol de segmentos.'
	],
	errores: [
		'Tomarlo por un árbol de búsqueda. A la izquierda no están los menores, sino los que venían antes en la fila.',
		'Tomarlo por un montículo binario. Los dos ponen el menor arriba, pero este no llena los niveles ni cabe en un arreglo sin enlaces.',
		'Enganchar a la izquierda el primero que sale de la pila: hay que enganchar el último, del que cuelgan los demás.',
		'No decidir qué pasa en los empates. Aquí el que estaba antes queda por encima.',
		'Creer que construirlo es caro porque hay un bucle dentro de otro. Nadie sale de la pila dos veces.'
	]
};
