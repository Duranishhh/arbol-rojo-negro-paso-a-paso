export default {
	idea: 'Un árbol de búsqueda que no vigila nada hasta que alguien queda demasiado abajo. Entonces busca un culpable y rehace su rama entera.',
	analogia: 'Como una estantería: los libros se van metiendo donde caben, sin más. El día que una balda es un lío, se vacía solo esa, se ponen sus libros en orden y se vuelven a colocar.',
	partes: [
		['Rama', 'Un nodo con todo lo que cuelga de él. Su tamaño es el número de nodos que tiene, contándolo a él.'],
		['Profundidad', 'Los enlaces que hay que bajar desde la raíz hasta un nodo. La de la raíz es 0.'],
		['Tolerancia', 'El porcentaje de nodos que una rama puede tener dentro de la rama de su padre. En los libros se llama alfa y está entre la mitad y uno: 0,6 es el 60 %.'],
		['Récord', 'El máximo de nodos que ha habido desde la última vez que se rehízo el árbol entero.'],
		['Límite', 'Lo más abajo que se deja estar a un nodo. Sale del récord y de la tolerancia, y es la raya que cruza el dibujo.'],
		['Chivo expiatorio', 'El primer nodo, subiendo desde el que ha quedado demasiado abajo, que tiene una rama con más nodos de los permitidos.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Nadie pasa del límite de profundidad, así que el camino siempre es corto.' },
		{ operacion: 'Insertar', medio: 'log n amortizado', peor: 'n', porque: 'Casi siempre solo hay que bajar. De vez en cuando toca rehacer una rama, y puede ser el árbol entero.' },
		{ operacion: 'Eliminar', medio: 'log n amortizado', peor: 'n', porque: 'Rehacerlo todo cuesta mucho, pero antes ha tenido que haber muchos borrados baratos.' }
	],
	memoria: 'nada en los nodos: solo dos números para todo el árbol, los nodos que hay y el récord.',
	usos: [
		'Cuando no se puede añadir ni un dato a cada nodo.',
		'Árboles que no se pueden girar, como los que reparten puntos del plano: rehacer una rama sí funciona en ellos.',
		'Para entender qué es un coste amortizado: muchas operaciones baratas pagan una cara.'
	],
	evitar: [
		'Si ninguna operación puede tardar de más: aquí una inserción suelta puede mover todos los nodos. Un AVL o un rojo-negro no dan esos sustos.',
		'Si se inserta y se elimina sin parar en árboles grandes: rehacer ramas acaba costando más que girar.'
	],
	errores: [
		'Creer que el culpable es el padre del nodo nuevo, o la raíz. Es el primero que, subiendo, tiene una rama con demasiados nodos, y puede estar en cualquier punto del camino.',
		'Guardar el tamaño en cada nodo. No hace falta: se cuenta al subir, y solo si alguien ha quedado demasiado abajo.',
		'Olvidar el récord al eliminar. Sin él, el árbol puede quedarse muy alto con muy pocos nodos y nadie lo nota.',
		'Pensar que siempre cuesta poco. El coste bajo es de media: alguna operación suelta es lenta.',
		'Confundir esta regla con la del AVL. Aquí se comparan nodos y no niveles, y una rama puede estar torcida sin que nadie la toque mientras no pase del límite.'
	]
};
