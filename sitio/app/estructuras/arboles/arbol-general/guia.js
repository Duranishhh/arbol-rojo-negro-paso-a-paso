export default {
	idea: 'Un nodo de partida del que cuelgan otros, y de cada uno de ellos, todos los que haga falta.',
	analogia: 'Es como las carpetas de un disco: cada una está dentro de otra, y dentro puede haber una, muchas o ninguna. Solo la de arriba del todo no está dentro de nadie.',
	partes: [
		['Raíz', 'El nodo de arriba. Es el único que no tiene padre.'],
		['Padre, hijos y hermanos', 'Si un nodo cuelga de otro, es su hijo. Los hijos del mismo padre son hermanos, y tienen un orden.'],
		['Hoja', 'Un nodo sin hijos.'],
		['Rama', 'Un nodo con todo lo que cuelga de él. También se llama subárbol, porque es un árbol más pequeño.'],
		['Nivel', 'La fila en la que está un nodo. La raíz está en el nivel 1.'],
		['Altura', 'Cuántos niveles hay desde un nodo hasta el más hondo de los que cuelgan de él. Aquí una hoja mide 1; en algunos libros, 0.'],
		['Grado', 'Cuántos hijos tiene un nodo. El grado del árbol es el mayor de todos.'],
		['Bosque', 'Varios árboles sueltos, uno al lado de otro.']
	],
	usos: [
		'Las carpetas de un disco.',
		'Las páginas web: el navegador guarda cada página como un árbol, con enlaces al primer hijo y al siguiente hermano.',
		'Organigramas, menús y capítulos con sus apartados.',
		'Por dentro de otras estructuras, como el montículo binomial, que usa primer hijo y siguiente hermano.'
	],
	evitar: ['Para buscar un valor: no hay orden, así que habría que mirar todos los nodos.', 'Si algo puede colgar de dos sitios a la vez: eso ya no es un árbol, es un grafo.'],
	errores: [
		'Quitar un nodo y olvidar lo que cuelga de él: esos nodos siguen en la memoria, pero ya no se puede llegar a ellos.',
		'Con primer hijo y siguiente hermano, creer que todo lo que se alcanza desde un nodo son hijos suyos. Por el enlace de hermano se sale de su rama.',
		'Confundir la altura del árbol con la del binario que lo representa.',
		'Buscar su inorden. Con más de dos hijos no hay un «en medio» donde visitar el nodo.',
		'Creer que un árbol con dos hijos como mucho ya es un árbol binario. En uno binario, además, importa si un hijo único está a la izquierda o a la derecha.'
	]
};
