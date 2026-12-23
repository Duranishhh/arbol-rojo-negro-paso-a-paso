export default {
	idea: 'Un árbol reparte los puntos según su x, y cada nodo guarda además los suyos ordenados por la otra coordenada, la y. El árbol resuelve el ancho del rectángulo; las listas, el alto.',
	analogia: 'Como una biblioteca con un catálogo por sala, por planta y por edificio, cada uno ordenado por año. Para «las salas 3 a 9, de 1980 a 1990» se abren unos pocos catálogos, no se mira libro a libro.',
	partes: [
		['Hoja', 'Un punto. Están ordenadas por x, de izquierda a derecha.'],
		['Nodo', 'El número de arriba es la x en la que separa: la del último punto de su mitad izquierda.'],
		['Lista del nodo', 'Todos los puntos que cuelgan de él, ordenados por y. Debajo de cada uno se lee su y.'],
		['Franja', 'Lo que hay entre los dos lados del rectángulo, de arriba abajo del plano.'],
		['Trozo', 'Un nodo cuyos puntos caen todos en la franja. Se toma entero y ya no se baja por él.'],
		['Donde se separan', 'El nodo en el que el borde izquierdo se va por un lado y el derecho por el otro. Lo que queda entre los dos caminos está dentro.']
	],
	costes: [
		{ operacion: 'Consultar un rectángulo', mejor: 'log n', medio: 'log² n', peor: 'log² n', porque: 'Como mucho dos trozos por nivel, y una búsqueda binaria en la lista de cada uno. Con enlaces de cada lista a las de sus hijos se ahorra esa búsqueda y baja a log n.' },
		{ operacion: 'Leer los puntos que salen', medio: 'k', peor: 'k', porque: 'Uno a uno. Se suma a lo anterior.' },
		{ operacion: 'Construir', medio: 'n log n', peor: 'n log n', porque: 'Ordenar por x y después mezclar las listas, nivel a nivel.' }
	],
	memoria: 'cada punto se apunta una vez por nivel: con 1000 puntos, unos 11 000 apuntes.',
	usos: [
		'Consultas del tipo «clientes de 30 a 40 años que gastan entre 100 y 200»: cada dato es un punto, y la pregunta, un rectángulo.',
		'Contar en vez de listar: en cada lista basta con restar dos posiciones, sin leer los puntos.',
		'Bibliotecas de geometría, como CGAL, para datos que se cargan una vez y se consultan muchas.'
	],
	evitar: [
		'Si los puntos cambian a menudo: hay que rehacer listas en todos los niveles.',
		'Si la memoria importa: un árbol k-d guarda cada punto una sola vez, aunque en el peor caso tarda más.',
		'Si lo que se guarda tiene tamaño, como calles o edificios: para eso está el árbol R.'
	],
	errores: [
		'Buscar en el árbol primero los de la x y después mirar uno a uno su y. Si la franja está llena de puntos, no se gana nada.',
		'Olvidar comprobar las dos hojas en las que acaban los caminos.',
		'No pensar qué pasa con dos puntos de la misma x: pueden quedar cada uno en una mitad.',
		'Confundirlo con el árbol de segmentos, que resume tramos de un arreglo, o con el de intervalos, que guarda intervalos y no puntos.'
	]
};
