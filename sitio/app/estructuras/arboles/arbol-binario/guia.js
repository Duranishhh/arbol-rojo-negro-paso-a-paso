export default {
	idea: 'Un árbol en el que cada nodo tiene, como mucho, dos hijos: uno a la izquierda y otro a la derecha.',
	analogia: 'Como un camino que se va bifurcando: en cada cruce se puede ir a la izquierda, a la derecha o encontrarse con que por ese lado no hay paso.',
	partes: [
		['Izquierda y derecha', 'Son dos sitios distintos. Un hijo único a la izquierda no es lo mismo que un hijo único a la derecha.'],
		['Lleno', 'Cada nodo tiene dos hijos o ninguno. También se dice estricto.'],
		['Completo', 'Ningún nivel tiene huecos, salvo quizá el último, que se ocupa de izquierda a derecha.'],
		['Perfecto', 'Ningún nivel tiene huecos, tampoco el último. En muchos libros se le llama completo.'],
		['Degenerado', 'Ningún nodo tiene dos hijos. Parece una lista y se comporta como ella.'],
		['Altura', 'Cuántos niveles tiene. Aquí una hoja mide 1; en algunos libros, 0.']
	],
	usos: [
		'Árboles de búsqueda, para encontrar valores deprisa.',
		'Montículos, que son árboles completos guardados en un arreglo.',
		'Cuentas y fórmulas: cada operación con lo que lleva a cada lado.',
		'Decidir con preguntas de sí o no.'
	],
	evitar: ['Si un nodo puede tener más de dos hijos, como en las carpetas de un disco: ahí hace falta un árbol general.', 'Un arreglo para un árbol muy torcido: casi todas las casillas quedarían vacías.'],
	errores: [
		'Creer que lleno y completo es lo mismo. Puede ser una cosa sin la otra.',
		'Leer «completo» en un libro sin mirar cómo lo define: a veces quiere decir perfecto.',
		'Olvidar que las cuentas de las posiciones cambian si la raíz está en la 1. Entonces los hijos van en el doble y en el doble más 1.',
		'Quitar un nodo que tiene hijos sin poner nada en su sitio: sus hijos se pierden.',
		'Pensar que un árbol binario ya está ordenado. El orden lo añade el árbol de búsqueda.'
	]
};
