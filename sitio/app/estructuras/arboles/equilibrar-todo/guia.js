export default {
	idea: 'Un árbol de búsqueda torcido se endereza entero de una vez: primero se estira en una columna y luego se comprime a base de giros.',
	analogia: 'Como rehacer un nudo mal hecho: en vez de ir arreglándolo por partes, se estira la cuerda del todo y se vuelve a hacer bien desde el principio.',
	partes: [
		['Giro', 'Un hijo sube al sitio de su padre y el padre baja al otro lado. Cambia la forma, nunca el orden.'],
		['Columna', 'Los nodos a los que se llega desde la raíz bajando siempre por la derecha. Tras la primera fase están todos en ella.'],
		['Primera fase', 'Se baja por la columna. Mientras un nodo tenga hijo izquierdo, se gira hacia la derecha para meter a ese hijo en la columna.'],
		['Pasada', 'Un recorrido por la columna, de arriba abajo, girando hacia la izquierda un nodo sí y otro no.'],
		['Pasada previa', 'Solo hace falta si el último nivel no se llena. Lleva tantos giros como nodos sobran.'],
		['Las demás pasadas', 'Cada una deja la columna en menos de la mitad y, por debajo, una rama terminada que ya no se toca. Se acaba cuando por encima de lo terminado solo queda la raíz.']
	],
	costes: [
		{ operacion: 'Equilibrar', medio: 'n', peor: 'n', porque: 'La primera fase hace menos giros que nodos hay, y la segunda también. Cada giro cuesta siempre lo mismo.' },
		{ operacion: 'Buscar, ya equilibrado', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una comparación por nivel, y no puede haber menos niveles.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n', peor: 'n', porque: 'No arregla nada al insertar. Si los datos llegan en orden, el árbol se vuelve a torcer.' }
	],
	memoria: 'nada extra, por muchos nodos que haya: ni un arreglo ni una pila auxiliar.',
	usos: [
		'Un índice que se construye una vez y después solo se consulta: se equilibra al terminar de cargarlo.',
		'Un árbol que recibe muchos datos de golpe por la noche y muchas búsquedas durante el día.',
		'Cuando no hay sitio para copiar los valores aparte y rehacer el árbol desde cero.'
	],
	evitar: [
		'Si se inserta y se busca a la vez todo el tiempo: equilibrar entero en cada cambio sale carísimo. Un AVL o un rojo-negro arreglan solo lo que se tuerce.',
		'Si sobra memoria y se busca sencillez: copiar los valores en orden y reconstruir empezando por el de en medio tarda parecido y es más fácil de entender.'
	],
	errores: [
		'Creer que después el árbol se mantiene equilibrado. Las siguientes inserciones pueden volver a torcerlo.',
		'Saltarse la pasada previa cuando los nodos no llenan justo todos los niveles: el árbol queda más alto de lo necesario o mal repartido.',
		'Girar todos los nodos seguidos en una pasada, sin saltar ninguno: la columna solo cambia de lado.',
		'Bajar en cuanto se hace un giro en la primera fase. El hijo que ha subido puede tener también un hijo izquierdo: hay que volver a mirar.',
		'Equilibrar sin comprobar antes la altura. Un árbol que ya estaba bien también se deshace y se vuelve a hacer.'
	]
};
