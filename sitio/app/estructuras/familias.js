// Las familias y sus estructuras, en orden de estudio.
//
// nivel: 1 básica, 2 intermedia, 3 avanzada. antes: lo que conviene saber.
// alias: otros nombres con los que se busca, también en inglés.
// pendiente: aún no se enseña en la portada ni en el buscador.

export const FAMILIAS = [
	{
		id: 'fundamentos',
		titulo: 'Fundamentos',
		resumen: 'Las piezas con las que se construye todo lo demás.',
		estructuras: [
			{
				id: 'memoria', titulo: 'Memoria, nodos y punteros', nivel: 1, antes: [], pendiente: true,
				resumen: 'Qué es una casilla, qué es un enlace y qué pasa cuando se pierde.',
				alias: ['pointer', 'puntero', 'referencia', 'memoria dinámica', 'heap memory', 'apuntador']
			},
			{
				id: 'costes', titulo: 'Cuánto cuesta una operación', nivel: 1, antes: [], pendiente: true,
				resumen: 'El mismo problema con diez datos y con mil: qué crece y qué no.',
				alias: ['complejidad', 'big o', 'notación asintótica', 'eficiencia', 'O(n)']
			},
			{
				id: 'recursion', titulo: 'Recursión y pila de llamadas', nivel: 2, antes: ['pila'], pendiente: true,
				resumen: 'Una tarea que se encarga a sí misma una versión más pequeña.',
				alias: ['recursion', 'hanoi', 'torres de hanói', 'factorial', 'fibonacci', 'call stack']
			}
		]
	},
	{
		id: 'arreglos',
		titulo: 'Arreglos',
		resumen: 'Casillas seguidas a las que se llega de un salto.',
		estructuras: [
			{
				id: 'arreglo', titulo: 'Arreglo', nivel: 1, antes: ['memoria'], pendiente: true,
				resumen: 'Se llega a cualquier posición al instante; insertar en medio obliga a mover.',
				alias: ['array', 'vector', 'arreglo estático', 'lista secuencial']
			},
			{
				id: 'arreglo-ordenado', titulo: 'Búsqueda en un arreglo ordenado', nivel: 1, antes: ['arreglo'], pendiente: true,
				resumen: 'Si está ordenado, cada mirada descarta la mitad.',
				alias: ['binary search', 'búsqueda binaria', 'búsqueda lineal', 'interpolación', 'búsqueda exponencial', 'búsqueda por saltos']
			},
			{
				id: 'arreglo-dinamico', titulo: 'Arreglo dinámico', nivel: 2, antes: ['arreglo', 'costes'], pendiente: true,
				resumen: 'Cuando se llena, se muda a otro el doble de grande.',
				alias: ['dynamic array', 'vector', 'ArrayList', 'lista dinámica', 'redimensionar', 'amortizado']
			},
			{
				id: 'matriz', titulo: 'Matriz', nivel: 1, antes: ['arreglo'], pendiente: true,
				resumen: 'Filas y columnas guardadas en una sola fila de casillas.',
				alias: ['matrix', 'arreglo bidimensional', '2D array', 'orden por filas']
			},
			{
				id: 'sumas-prefijas', titulo: 'Sumas prefijas y diferencias', nivel: 2, antes: ['arreglo'], pendiente: true,
				resumen: 'Un poco de trabajo antes para responder cualquier suma después.',
				alias: ['prefix sum', 'suma acumulada', 'difference array']
			},
			{
				id: 'arreglo-bits', titulo: 'Arreglo de bits', nivel: 2, antes: ['arreglo'], pendiente: true,
				resumen: 'Un sí o un no por elemento, en el mínimo espacio.',
				alias: ['bitset', 'bitmap', 'bit array', 'mapa de bits', 'conjunto de bits']
			},
			{
				id: 'matriz-dispersa', titulo: 'Matriz dispersa', nivel: 2, antes: ['matriz'], pendiente: true,
				resumen: 'Si casi todo es cero, solo se guarda lo demás.',
				alias: ['sparse matrix', 'CSR', 'COO', 'listas cruzadas']
			},
			{
				id: 'editor-texto', titulo: 'Búfer de hueco y tabla de piezas', nivel: 3, antes: ['arreglo-dinamico'], pendiente: true,
				resumen: 'Cómo escribe un editor sin mover el documento entero.',
				alias: ['gap buffer', 'piece table', 'editor de texto']
			}
		]
	},
	{
		id: 'listas',
		titulo: 'Listas enlazadas',
		resumen: 'Nodos sueltos que se señalan unos a otros.',
		estructuras: [
			{
				id: 'lista-simple', titulo: 'Lista enlazada simple', nivel: 1, antes: ['memoria'], pendiente: true,
				resumen: 'Cada nodo sabe quién va después, y nada más.',
				alias: ['linked list', 'singly linked list', 'lista ligada']
			},
			{
				id: 'lista-doble', titulo: 'Lista doblemente enlazada', nivel: 1, antes: ['lista-simple'],
				resumen: 'Se puede andar en los dos sentidos.',
				alias: ['doubly linked list', 'lista doble']
			},
			{
				id: 'lista-circular', titulo: 'Lista circular', nivel: 2, antes: ['lista-simple', 'lista-doble'], pendiente: true,
				resumen: 'El último señala al primero: no hay final.',
				alias: ['circular linked list', 'anillo', 'josefo', 'josephus']
			},
			{
				id: 'lista-ordenada', titulo: 'Lista ordenada', nivel: 1, antes: ['lista-simple'], pendiente: true,
				resumen: 'Cada valor entra directamente en su sitio.',
				alias: ['sorted list', 'sorted linked list', 'mezclar listas']
			},
			{
				id: 'lista-cursores', titulo: 'Lista estática con cursores', nivel: 2, antes: ['lista-simple', 'arreglo'], pendiente: true,
				resumen: 'Una lista enlazada dentro de un arreglo, sin pedir memoria.',
				alias: ['cursor list', 'lista estática', 'free list', 'lista de libres']
			},
			{
				id: 'lista-autoorganizada', titulo: 'Lista autoorganizada', nivel: 2, antes: ['lista-simple'], pendiente: true,
				resumen: 'Lo que más se busca acaba delante.',
				alias: ['self-organizing list', 'move to front', 'mover al frente', 'transposición']
			},
			{
				id: 'lista-desenrollada', titulo: 'Lista desenrollada', nivel: 3, antes: ['lista-simple', 'arreglo'], pendiente: true,
				resumen: 'Cada nodo guarda varios valores seguidos.',
				alias: ['unrolled linked list']
			},
			{
				id: 'multilista', titulo: 'Multilista', nivel: 3, antes: ['lista-simple'], pendiente: true,
				resumen: 'Los mismos nodos en varias listas a la vez.',
				alias: ['multilist', 'lista multienlazada', 'lista ortogonal']
			},
			{
				id: 'lista-generalizada', titulo: 'Lista generalizada', nivel: 3, antes: ['lista-simple', 'recursion'], pendiente: true,
				resumen: 'Listas que contienen listas.',
				alias: ['generalized list', 'lista de listas', 'sublistas']
			},
			{
				id: 'lista-xor', titulo: 'Lista enlazada XOR', nivel: 3, antes: ['lista-doble'], pendiente: true,
				resumen: 'Dos direcciones guardadas en el sitio de una.',
				alias: ['xor linked list']
			},
			{
				id: 'lista-saltos', titulo: 'Lista por saltos', nivel: 3, antes: ['lista-ordenada'], pendiente: true,
				resumen: 'Carriles rápidos por encima de una lista ordenada.',
				alias: ['skip list', 'lista de saltos']
			}
		]
	},
	{
		id: 'pilas',
		titulo: 'Pilas',
		resumen: 'El último que entra es el primero que sale.',
		estructuras: [
			{
				id: 'pila', titulo: 'Pila', nivel: 1, antes: ['arreglo', 'lista-simple'], pendiente: true,
				resumen: 'Solo se toca la cima.',
				alias: ['stack', 'LIFO', 'apilar', 'desapilar', 'push', 'pop']
			},
			{
				id: 'simbolos-balanceados', titulo: 'Símbolos balanceados', nivel: 1, antes: ['pila'], pendiente: true,
				resumen: 'Cada cierre tiene que encontrar su apertura.',
				alias: ['balanced parentheses', 'paréntesis', 'delimitadores', 'corchetes']
			},
			{
				id: 'expresiones', titulo: 'Expresiones con una pila', nivel: 2, antes: ['pila'], pendiente: true,
				resumen: 'Cómo se calcula 3 + 4 × 2 sin equivocarse de orden.',
				alias: ['infix', 'postfix', 'prefix', 'notación polaca', 'postfija', 'infija', 'prefija', 'shunting yard']
			},
			{
				id: 'deshacer-rehacer', titulo: 'Deshacer y rehacer', nivel: 1, antes: ['pila'], pendiente: true,
				resumen: 'Dos pilas enfrentadas guardan lo hecho y lo deshecho.',
				alias: ['undo', 'redo', 'historial', 'atrás y adelante']
			},
			{
				id: 'pila-minimo', titulo: 'Pila con mínimo', nivel: 2, antes: ['pila'], pendiente: true,
				resumen: 'El menor de toda la pila, siempre a la vista.',
				alias: ['min stack', 'pila de mínimos']
			},
			{
				id: 'dos-pilas', titulo: 'Dos pilas en un arreglo', nivel: 2, antes: ['pila'], pendiente: true,
				resumen: 'Crecen una hacia la otra y comparten el hueco.',
				alias: ['two stacks', 'multiple stacks', 'varias pilas']
			},
			{
				id: 'pila-monotona', titulo: 'Pila y cola monótonas', nivel: 3, antes: ['pila', 'bicola'], pendiente: true,
				resumen: 'Se tira lo que ya nunca podrá ganar.',
				alias: ['monotonic stack', 'monotonic queue', 'siguiente mayor', 'máximo en ventana deslizante']
			}
		]
	},
	{
		id: 'colas',
		titulo: 'Colas',
		resumen: 'El primero que llega es el primero en salir.',
		estructuras: [
			{
				id: 'cola', titulo: 'Cola', nivel: 1, antes: ['arreglo', 'lista-simple'], pendiente: true,
				resumen: 'Se entra por el final y se sale por el frente.',
				alias: ['queue', 'FIFO', 'encolar', 'desencolar', 'cola circular', 'ring buffer', 'búfer circular', 'circular queue']
			},
			{
				id: 'bicola', titulo: 'Bicola', nivel: 2, antes: ['cola'], pendiente: true,
				resumen: 'Se entra y se sale por los dos extremos.',
				alias: ['deque', 'cola doble', 'double-ended queue']
			},
			{
				id: 'cola-dos-pilas', titulo: 'Cola con dos pilas', nivel: 2, antes: ['cola', 'pila'], pendiente: true,
				resumen: 'Una pila para entrar y otra para salir.',
				alias: ['queue using stacks', 'pila con dos colas']
			},
			{
				id: 'cola-prioridad', titulo: 'Cola de prioridad sencilla', nivel: 1, antes: ['cola'], pendiente: true,
				resumen: 'No sale el primero, sino el más urgente.',
				alias: ['priority queue', 'prioridad']
			},
			{
				id: 'turnos', titulo: 'Reparto por turnos', nivel: 2, antes: ['cola'], pendiente: true,
				resumen: 'Cada proceso usa un rato y vuelve al final.',
				alias: ['round robin', 'planificador', 'scheduler', 'simulación']
			}
		]
	},
	{
		id: 'ordenacion',
		titulo: 'Ordenación',
		resumen: 'Poner en fila lo que está revuelto.',
		estructuras: [
			{
				id: 'ordenacion-simple', titulo: 'Inserción, selección y burbuja', nivel: 1, antes: ['arreglo'], pendiente: true,
				resumen: 'Las tres formas más directas, comparadas.',
				alias: ['insertion sort', 'selection sort', 'bubble sort', 'inserción', 'selección', 'burbuja']
			},
			{
				id: 'ordenacion-shell', titulo: 'Ordenación de Shell', nivel: 2, antes: ['ordenacion-simple'], pendiente: true,
				resumen: 'Inserción a grandes saltos, cada vez más cortos.',
				alias: ['shellsort', 'shell sort']
			},
			{
				id: 'ordenacion-mezcla', titulo: 'Ordenación por mezcla', nivel: 2, antes: ['recursion', 'arreglo'], pendiente: true,
				resumen: 'Partir, ordenar las mitades y mezclarlas.',
				alias: ['merge sort', 'mergesort', 'mezcla']
			},
			{
				id: 'ordenacion-rapida', titulo: 'Ordenación rápida', nivel: 2, antes: ['recursion', 'arreglo'], pendiente: true,
				resumen: 'Un pivote separa los menores de los mayores.',
				alias: ['quicksort', 'quick sort', 'partición', 'Lomuto', 'Hoare']
			},
			{
				id: 'ordenacion-reparto', titulo: 'Conteo, cubetas y radix', nivel: 2, antes: ['arreglo'], pendiente: true,
				resumen: 'Ordenar sin comparar ni una vez.',
				alias: ['counting sort', 'radix sort', 'bucket sort', 'ordenación lineal']
			},
			{
				id: 'ordenacion-externa', titulo: 'Ordenación externa', nivel: 3, antes: ['ordenacion-mezcla'], pendiente: true,
				resumen: 'Cuando los datos no caben en memoria.',
				alias: ['external sort', 'mezcla de k vías', 'k-way merge']
			}
		]
	},
	{
		id: 'hash',
		titulo: 'Tablas hash',
		resumen: 'Un cálculo dice dónde está cada cosa.',
		estructuras: [
			{
				id: 'funciones-hash', titulo: 'Funciones hash', nivel: 1, antes: ['arreglo'], pendiente: true,
				resumen: 'De una clave cualquiera a un número de casilla.',
				alias: ['hash function', 'función de dispersión', 'módulo', 'direccionamiento directo']
			},
			{
				id: 'hash-encadenado', titulo: 'Tabla hash con encadenamiento', nivel: 1, antes: ['funciones-hash', 'lista-simple'], pendiente: true,
				resumen: 'Las que coinciden comparten cubeta en una lista.',
				alias: ['hash table', 'separate chaining', 'dispersión abierta', 'hash map', 'diccionario']
			},
			{
				id: 'hash-abierto', titulo: 'Tabla hash con sondeo', nivel: 2, antes: ['funciones-hash'], pendiente: true,
				resumen: 'Si la casilla está ocupada, se busca otra.',
				alias: ['open addressing', 'linear probing', 'quadratic probing', 'double hashing', 'sondeo lineal', 'cuadrático', 'doble hash']
			},
			{
				id: 'redispersion', titulo: 'Factor de carga y redispersión', nivel: 2, antes: ['hash-encadenado', 'arreglo-dinamico'], pendiente: true,
				resumen: 'Cuando se llena demasiado, toca mudarse.',
				alias: ['rehash', 'load factor', 'factor de carga', 'redimensionar']
			},
			{
				id: 'hash-cubetas', titulo: 'Cubetas con desbordamiento', nivel: 2, antes: ['hash-abierto'], pendiente: true,
				resumen: 'Varias plazas por casilla y una zona de sobra.',
				alias: ['bucket hashing', 'overflow area', 'zona de desbordamiento']
			},
			{
				id: 'hash-robin-hood', titulo: 'Hash Robin Hood', nivel: 3, antes: ['hash-abierto'], pendiente: true,
				resumen: 'Quien está lejos de casa le quita el sitio a quien está cerca.',
				alias: ['robin hood hashing']
			},
			{
				id: 'hash-cuckoo', titulo: 'Hash cuckoo', nivel: 3, antes: ['hash-abierto'], pendiente: true,
				resumen: 'Dos casas posibles y quien llega echa al que estaba.',
				alias: ['cuckoo hashing', 'hash del cuco']
			},
			{
				id: 'hash-rayuela', titulo: 'Hash rayuela', nivel: 3, antes: ['hash-abierto'], pendiente: true,
				resumen: 'Nadie vive lejos de su casilla.',
				alias: ['hopscotch hashing']
			},
			{
				id: 'hash-fusionado', titulo: 'Hash fusionado', nivel: 3, antes: ['hash-encadenado', 'hash-abierto'], pendiente: true,
				resumen: 'Cadenas que viven dentro de la propia tabla.',
				alias: ['coalesced hashing', 'encadenamiento fusionado']
			},
			{
				id: 'hash-swiss', titulo: 'Tabla Swiss', nivel: 3, antes: ['hash-abierto'], pendiente: true,
				resumen: 'Un resumen de cada casilla para mirar muchas de golpe.',
				alias: ['swiss table', 'abseil', 'flat hash map']
			},
			{
				id: 'hash-perfecto', titulo: 'Hash perfecto', nivel: 3, antes: ['hash-encadenado'], pendiente: true,
				resumen: 'Ni una colisión, si las claves se conocen antes.',
				alias: ['perfect hashing', 'FKS']
			},
			{
				id: 'hash-extensible', titulo: 'Hash extensible', nivel: 3, antes: ['hash-cubetas'], pendiente: true,
				resumen: 'La tabla crece dividiendo una sola página.',
				alias: ['extendible hashing', 'directorio']
			},
			{
				id: 'hash-lineal', titulo: 'Hash lineal de Litwin', nivel: 3, antes: ['hash-extensible'], pendiente: true,
				resumen: 'Crece cubeta a cubeta, por turno.',
				alias: ['linear hashing', 'Litwin']
			},
			{
				id: 'hash-consistente', titulo: 'Hash consistente', nivel: 3, antes: ['funciones-hash'], pendiente: true,
				resumen: 'Un anillo para repartir datos entre servidores.',
				alias: ['consistent hashing', 'anillo hash']
			}
		]
	},
	{
		id: 'conjuntos',
		titulo: 'Conjuntos, filtros y cachés',
		resumen: 'Saber si algo está, cuántos hay o qué conviene olvidar.',
		estructuras: [
			{
				id: 'conjunto', titulo: 'Conjunto', nivel: 1, antes: ['hash-encadenado', 'arreglo-ordenado'], pendiente: true,
				resumen: 'Sin repetidos: unir, cruzar y restar.',
				alias: ['set', 'unión', 'intersección', 'diferencia', 'multiconjunto']
			},
			{
				id: 'conjuntos-disjuntos', titulo: 'Conjuntos disjuntos', nivel: 2, antes: ['arbol-general'], pendiente: true,
				resumen: '¿Están estos dos en el mismo grupo?',
				alias: ['union-find', 'disjoint set', 'unir-buscar', 'compresión de caminos', 'DSU']
			},
			{
				id: 'mapa-ordenado', titulo: 'Mapa con orden de llegada', nivel: 2, antes: ['hash-encadenado', 'lista-doble'], pendiente: true,
				resumen: 'Busca como un hash y recuerda quién llegó antes.',
				alias: ['linked hash map', 'ordered dict', 'diccionario ordenado']
			},
			{
				id: 'conjunto-disperso', titulo: 'Conjunto disperso', nivel: 3, antes: ['arreglo'], pendiente: true,
				resumen: 'Vaciarlo no cuesta nada.',
				alias: ['sparse set']
			},
			{
				id: 'cache-lru', titulo: 'Caché LRU', nivel: 2, antes: ['hash-encadenado', 'lista-doble'], pendiente: true,
				resumen: 'Se olvida lo que hace más tiempo que no se usa.',
				alias: ['LRU cache', 'FIFO', 'reloj', 'segunda oportunidad', 'clock']
			},
			{
				id: 'cache-lfu', titulo: 'Caché LFU', nivel: 3, antes: ['cache-lru'], pendiente: true,
				resumen: 'Se olvida lo que menos veces se ha usado.',
				alias: ['LFU cache', 'frecuencia']
			},
			{
				id: 'filtro-bloom', titulo: 'Filtro de Bloom', nivel: 2, antes: ['funciones-hash', 'arreglo-bits'], pendiente: true,
				resumen: 'Dice «seguro que no» o «puede que sí».',
				alias: ['bloom filter', 'counting bloom']
			},
			{
				id: 'filtro-cuckoo', titulo: 'Filtro cuckoo', nivel: 3, antes: ['filtro-bloom', 'hash-cuckoo'], pendiente: true,
				resumen: 'Como un filtro de Bloom del que se puede borrar.',
				alias: ['cuckoo filter', 'filtro del cuco']
			},
			{
				id: 'filtro-cociente', titulo: 'Filtro de cociente', nivel: 3, antes: ['filtro-bloom', 'hash-abierto'], pendiente: true,
				resumen: 'Huellas repartidas en una sola tabla compacta.',
				alias: ['quotient filter']
			},
			{
				id: 'conteo-minimo', titulo: 'Conteo aproximado', nivel: 3, antes: ['filtro-bloom'], pendiente: true,
				resumen: 'Cuántas veces ha pasado algo, casi sin memoria.',
				alias: ['count-min sketch', 'bosquejo']
			},
			{
				id: 'mas-frecuentes', titulo: 'Los más frecuentes', nivel: 3, antes: ['hash-encadenado'], pendiente: true,
				resumen: 'Quién domina un flujo interminable con unos pocos contadores.',
				alias: ['misra-gries', 'space-saving', 'heavy hitters', 'boyer-moore majority']
			},
			{
				id: 'contar-distintos', titulo: 'Contar distintos', nivel: 3, antes: ['funciones-hash'], pendiente: true,
				resumen: 'Cuántos valores diferentes hay, mirando solo ceros.',
				alias: ['hyperloglog', 'cardinalidad']
			},
			{
				id: 'parecido-conjuntos', titulo: 'Parecido entre conjuntos', nivel: 3, antes: ['conjunto', 'funciones-hash'], pendiente: true,
				resumen: 'Comparar documentos con una firma corta.',
				alias: ['minhash', 'jaccard', 'similitud']
			},
			{
				id: 'indice-invertido', titulo: 'Índice invertido', nivel: 2, antes: ['hash-encadenado', 'lista-ordenada'], pendiente: true,
				resumen: 'De cada palabra a los textos que la contienen.',
				alias: ['inverted index', 'buscador']
			}
		]
	},
	{
		id: 'arboles',
		titulo: 'Árboles binarios',
		resumen: 'Un origen y ramas que se abren.',
		estructuras: [
			{
				id: 'arbol-general', titulo: 'Árbol general', nivel: 1, antes: ['lista-simple'], pendiente: true,
				resumen: 'Cada nodo puede tener los hijos que quiera.',
				alias: ['tree', 'general tree', 'n-ary tree', 'hijo izquierdo hermano derecho', 'bosque']
			},
			{
				id: 'arbol-binario', titulo: 'Árbol binario', nivel: 1, antes: ['arbol-general'], pendiente: true,
				resumen: 'Como mucho dos hijos, y formas con nombre propio.',
				alias: ['binary tree', 'completo', 'lleno', 'perfecto', 'degenerado']
			},
			{
				id: 'recorridos', titulo: 'Recorridos de un árbol', nivel: 1, antes: ['arbol-binario', 'recursion', 'cola'], pendiente: true,
				resumen: 'Los mismos nodos en cuatro órdenes distintos.',
				alias: ['tree traversal', 'preorden', 'inorden', 'postorden', 'por niveles', 'level order']
			},
			{
				id: 'abb', titulo: 'Árbol binario de búsqueda', nivel: 1, antes: ['arbol-binario', 'arreglo-ordenado'], pendiente: true,
				resumen: 'Los menores a un lado, los mayores al otro.',
				alias: ['BST', 'binary search tree', 'ABB']
			},
			{
				id: 'rotaciones', titulo: 'Giros de un árbol', nivel: 2, antes: ['abb'], pendiente: true,
				resumen: 'Cambiar la forma sin cambiar el orden.',
				alias: ['tree rotation', 'rotación', 'simple', 'doble']
			},
			{
				id: 'arbol-expresion', titulo: 'Árbol de expresión', nivel: 2, antes: ['recorridos', 'expresiones'], pendiente: true,
				resumen: 'Una cuenta convertida en dibujo.',
				alias: ['expression tree', 'árbol sintáctico']
			},
			{
				id: 'reconstruccion', titulo: 'Reconstruir un árbol', nivel: 2, antes: ['recorridos'], pendiente: true,
				resumen: 'De dos recorridos sale un único árbol.',
				alias: ['tree reconstruction', 'preorden e inorden']
			},
			{
				id: 'huffman', titulo: 'Árbol de Huffman', nivel: 2, antes: ['arbol-binario', 'monticulo'], pendiente: true,
				resumen: 'Lo frecuente, en pocos bits.',
				alias: ['huffman coding', 'compresión', 'código']
			},
			{
				id: 'arbol-enhebrado', titulo: 'Árbol enhebrado', nivel: 3, antes: ['recorridos'], pendiente: true,
				resumen: 'Los enlaces vacíos sirven de atajo.',
				alias: ['threaded binary tree', 'hilvanado', 'morris']
			},
			{
				id: 'arbol-cartesiano', titulo: 'Árbol cartesiano', nivel: 3, antes: ['monticulo', 'abb'], pendiente: true,
				resumen: 'Montículo por valor y orden por posición, a la vez.',
				alias: ['cartesian tree']
			},
			{
				id: 'equilibrar-todo', titulo: 'Equilibrar de una vez', nivel: 3, antes: ['rotaciones'], pendiente: true,
				resumen: 'Enderezar un árbol torcido con giros y sin memoria extra.',
				alias: ['DSW', 'Day-Stout-Warren', 'balanceo global']
			},
			{
				id: 'abb-optimo', titulo: 'Árbol de búsqueda óptimo', nivel: 3, antes: ['abb', 'matriz'], pendiente: true,
				resumen: 'La mejor forma cuando se sabe qué se buscará más.',
				alias: ['optimal BST', 'programación dinámica']
			}
		]
	},
	{
		id: 'equilibrados',
		titulo: 'Árboles equilibrados',
		resumen: 'Árboles de búsqueda que se arreglan solos.',
		estructuras: [
			{
				id: 'avl', titulo: 'Árbol AVL', nivel: 2, antes: ['rotaciones'], pendiente: true,
				resumen: 'Las dos ramas nunca se llevan más de un nivel.',
				alias: ['AVL tree', 'factor de equilibrio', 'balanceado']
			},
			{
				id: 'rojo-negro', titulo: 'Árbol rojo-negro', nivel: 3, antes: ['rotaciones', 'arbol-2-3-4'],
				resumen: 'Dos colores bastan para que ningún camino se alargue.',
				alias: ['red-black tree', 'rojinegro']
			},
			{
				id: 'splay', titulo: 'Árbol biselado', nivel: 3, antes: ['rotaciones'], pendiente: true,
				resumen: 'Lo último que se toca sube a la raíz.',
				alias: ['splay tree', 'árbol splay']
			},
			{
				id: 'treap', titulo: 'Treap', nivel: 3, antes: ['rotaciones', 'monticulo'], pendiente: true,
				resumen: 'Un sorteo mantiene el equilibrio.',
				alias: ['treap', 'árbol montículo aleatorio']
			},
			{
				id: 'rojo-negro-izquierdo', titulo: 'Rojo-negro inclinado', nivel: 3, antes: ['rojo-negro', 'arbol-2-3'], pendiente: true,
				resumen: 'Los rojos, solo a la izquierda: menos casos.',
				alias: ['LLRB', 'left-leaning red-black']
			},
			{
				id: 'arbol-aa', titulo: 'Árbol AA', nivel: 3, antes: ['rojo-negro'], pendiente: true,
				resumen: 'Dos arreglos, torcer y partir, y nada más.',
				alias: ['AA tree', 'Andersson']
			},
			{
				id: 'chivo-expiatorio', titulo: 'Árbol del chivo expiatorio', nivel: 3, antes: ['abb'], pendiente: true,
				resumen: 'Cuando algo se tuerce, se rehace esa rama entera.',
				alias: ['scapegoat tree']
			},
			{
				id: 'arbol-peso', titulo: 'Árbol equilibrado por peso', nivel: 3, antes: ['avl'], pendiente: true,
				resumen: 'Cuenta nodos en vez de niveles.',
				alias: ['weight-balanced tree', 'BB alpha']
			},
			{
				id: 'arbol-wavl', titulo: 'Árbol WAVL', nivel: 3, antes: ['avl', 'rojo-negro'], pendiente: true,
				resumen: 'Lo mejor del AVL y del rojo-negro.',
				alias: ['weak AVL', 'rank-balanced tree']
			},
			{
				id: 'arbol-cremallera', titulo: 'Árbol cremallera', nivel: 3, antes: ['treap', 'lista-saltos'], pendiente: true,
				resumen: 'Se inserta partiendo el camino como una cremallera.',
				alias: ['zip tree']
			},
			{
				id: 'estadisticas-orden', titulo: 'Árbol con posiciones', nivel: 3, antes: ['avl'], pendiente: true,
				resumen: '¿Quién ocupa el puesto 7? ¿Qué puesto tiene el 40?',
				alias: ['order statistic tree', 'k-ésimo', 'rango']
			},
			{
				id: 'arbol-intervalos', titulo: 'Árbol de intervalos', nivel: 3, antes: ['avl'], pendiente: true,
				resumen: 'Qué citas se solapan con esta.',
				alias: ['interval tree', 'solapamiento']
			}
		]
	},
	{
		id: 'multicamino',
		titulo: 'Árboles multicamino',
		resumen: 'Muchas claves por nodo y muy pocos niveles.',
		estructuras: [
			{
				id: 'arbol-2-3', titulo: 'Árbol 2-3', nivel: 2, antes: ['abb'], pendiente: true,
				resumen: 'Crece hacia arriba, así que nunca se tuerce.',
				alias: ['2-3 tree']
			},
			{
				id: 'arbol-2-3-4', titulo: 'Árbol 2-3-4', nivel: 2, antes: ['arbol-2-3'], pendiente: true,
				resumen: 'El molde del que sale el rojo-negro.',
				alias: ['2-3-4 tree', '2-4 tree']
			},
			{
				id: 'arbol-b', titulo: 'Árbol B', nivel: 2, antes: ['arbol-2-3-4'], pendiente: true,
				resumen: 'Un nodo por cada página de disco.',
				alias: ['B-tree', 'índice']
			},
			{
				id: 'arbol-b-mas', titulo: 'Árbol B+', nivel: 2, antes: ['arbol-b'], pendiente: true,
				resumen: 'Todos los datos abajo y enlazados.',
				alias: ['B+ tree', 'base de datos']
			},
			{
				id: 'arbol-b-asterisco', titulo: 'Árbol B*', nivel: 3, antes: ['arbol-b'], pendiente: true,
				resumen: 'Antes de partir, se reparte con el vecino.',
				alias: ['B* tree']
			},
			{
				id: 'arbol-lsm', titulo: 'Árbol LSM', nivel: 3, antes: ['arreglo-ordenado', 'filtro-bloom'], pendiente: true,
				resumen: 'Escribir deprisa y ordenar después.',
				alias: ['LSM tree', 'log-structured merge', 'compactación']
			}
		]
	},
	{
		id: 'monticulos',
		titulo: 'Montículos',
		resumen: 'Cuando solo importa quién va primero.',
		estructuras: [
			{
				id: 'monticulo', titulo: 'Montículo binario', nivel: 2, antes: ['arbol-binario', 'cola-prioridad'],
				resumen: 'El más importante, siempre arriba.',
				alias: ['heap', 'cola de prioridad', 'priority queue', 'heapsort', 'montón']
			},
			{
				id: 'monticulo-d', titulo: 'Montículo d-ario', nivel: 2, antes: ['monticulo'], pendiente: true,
				resumen: 'Más hijos por nodo, menos niveles.',
				alias: ['d-ary heap']
			},
			{
				id: 'monticulo-indexado', titulo: 'Montículo indexado', nivel: 2, antes: ['monticulo'], pendiente: true,
				resumen: 'Cambiar la prioridad de alguien que ya está dentro.',
				alias: ['indexed priority queue', 'decrease key']
			},
			{
				id: 'arbol-torneo', titulo: 'Árbol de torneo', nivel: 2, antes: ['arbol-binario'], pendiente: true,
				resumen: 'El campeón, y a quién habría que preguntar después.',
				alias: ['tournament tree', 'winner tree', 'loser tree', 'perdedores']
			},
			{
				id: 'monticulo-min-max', titulo: 'Montículo mín-máx', nivel: 3, antes: ['monticulo'], pendiente: true,
				resumen: 'El menor y el mayor, los dos a mano.',
				alias: ['min-max heap', 'deap', 'interval heap', 'doble extremo']
			},
			{
				id: 'monticulo-izquierdista', titulo: 'Montículo izquierdista', nivel: 3, antes: ['monticulo'], pendiente: true,
				resumen: 'Unir dos montículos por el lado corto.',
				alias: ['leftist heap', 'fusionable']
			},
			{
				id: 'monticulo-sesgado', titulo: 'Montículo sesgado', nivel: 3, antes: ['monticulo-izquierdista'], pendiente: true,
				resumen: 'Lo mismo, pero sin llevar ninguna cuenta.',
				alias: ['skew heap']
			},
			{
				id: 'monticulo-binomial', titulo: 'Montículo binomial', nivel: 3, antes: ['monticulo'], pendiente: true,
				resumen: 'Un bosque que suma como los números binarios.',
				alias: ['binomial heap']
			},
			{
				id: 'monticulo-fibonacci', titulo: 'Montículo de Fibonacci', nivel: 3, antes: ['monticulo-binomial'], pendiente: true,
				resumen: 'Dejar el orden para luego y pagar todo junto.',
				alias: ['fibonacci heap']
			},
			{
				id: 'monticulo-emparejamiento', titulo: 'Montículo de emparejamiento', nivel: 3, antes: ['monticulo-izquierdista'], pendiente: true,
				resumen: 'Los hijos se enfrentan de dos en dos.',
				alias: ['pairing heap']
			},
			{
				id: 'cola-cubetas', titulo: 'Cola de cubetas', nivel: 3, antes: ['cola-prioridad'], pendiente: true,
				resumen: 'Si las prioridades son números pequeños, una casilla para cada una.',
				alias: ['bucket queue', 'radix heap', 'montículo radix']
			}
		]
	},
	{
		id: 'textos',
		titulo: 'Estructuras para textos',
		resumen: 'Buscar, completar y comprimir palabras.',
		estructuras: [
			{
				id: 'busqueda-patron', titulo: 'Buscar una palabra en un texto', nivel: 2, antes: ['arreglo'], pendiente: true,
				resumen: 'Fallar enseña cuánto se puede saltar.',
				alias: ['string matching', 'KMP', 'Knuth-Morris-Pratt', 'Boyer-Moore', 'Rabin-Karp']
			},
			{
				id: 'trie', titulo: 'Trie', nivel: 1, antes: ['arbol-general'], pendiente: true,
				resumen: 'Las palabras que empiezan igual comparten camino.',
				alias: ['trie', 'árbol de prefijos', 'prefix tree', 'autocompletar']
			},
			{
				id: 'trie-comprimido', titulo: 'Trie comprimido', nivel: 2, antes: ['trie'], pendiente: true,
				resumen: 'Los caminos sin ramas se pliegan en uno.',
				alias: ['radix tree', 'patricia', 'compressed trie', 'árbol radix']
			},
			{
				id: 'arbol-ternario', titulo: 'Árbol ternario de búsqueda', nivel: 2, antes: ['trie', 'abb'], pendiente: true,
				resumen: 'Un trie en el que cada letra tiene tres salidas.',
				alias: ['ternary search tree', 'TST']
			},
			{
				id: 'rope', titulo: 'Cuerda', nivel: 3, antes: ['arbol-binario'], pendiente: true,
				resumen: 'Un texto enorme repartido en un árbol.',
				alias: ['rope', 'cadena']
			},
			{
				id: 'aho-corasick', titulo: 'Autómata de Aho-Corasick', nivel: 3, antes: ['trie', 'busqueda-patron'], pendiente: true,
				resumen: 'Muchas palabras a la vez en una sola pasada.',
				alias: ['aho-corasick', 'enlaces de fallo']
			},
			{
				id: 'trie-sufijos', titulo: 'Trie de sufijos', nivel: 3, antes: ['trie'], pendiente: true,
				resumen: 'Todos los finales de un texto, en un árbol.',
				alias: ['suffix trie']
			},
			{
				id: 'arbol-sufijos', titulo: 'Árbol de sufijos', nivel: 3, antes: ['trie-sufijos', 'trie-comprimido'], pendiente: true,
				resumen: 'El trie de sufijos, plegado.',
				alias: ['suffix tree', 'Ukkonen']
			},
			{
				id: 'arreglo-sufijos', titulo: 'Arreglo de sufijos', nivel: 3, antes: ['trie-sufijos', 'arreglo-ordenado'], pendiente: true,
				resumen: 'Los finales del texto, ordenados alfabéticamente.',
				alias: ['suffix array', 'LCP']
			},
			{
				id: 'automata-sufijos', titulo: 'Autómata de sufijos', nivel: 3, antes: ['trie-sufijos'], pendiente: true,
				resumen: 'El menor dibujo que reconoce todos los trozos de un texto.',
				alias: ['suffix automaton', 'DAWG']
			},
			{
				id: 'burrows-wheeler', titulo: 'Transformada de Burrows-Wheeler', nivel: 3, antes: ['arreglo-sufijos'], pendiente: true,
				resumen: 'Reordenar un texto para que se comprima solo.',
				alias: ['BWT', 'FM-index']
			}
		]
	},
	{
		id: 'rangos',
		titulo: 'Consultas por rango',
		resumen: 'Preguntar por un tramo sin recorrerlo.',
		estructuras: [
			{
				id: 'raiz-cuadrada', titulo: 'Bloques de raíz cuadrada', nivel: 2, antes: ['sumas-prefijas'], pendiente: true,
				resumen: 'Un resumen por cada bloque de casillas.',
				alias: ['sqrt decomposition', 'descomposición en raíz']
			},
			{
				id: 'fenwick', titulo: 'Árbol de Fenwick', nivel: 2, antes: ['sumas-prefijas'], pendiente: true,
				resumen: 'Sumas que se actualizan, en un simple arreglo.',
				alias: ['binary indexed tree', 'BIT', 'árbol binario indexado']
			},
			{
				id: 'segmentos', titulo: 'Árbol de segmentos', nivel: 2, antes: ['arbol-binario', 'sumas-prefijas'], pendiente: true,
				resumen: 'Cada nodo resume la mitad de su padre.',
				alias: ['segment tree', 'lazy propagation', 'propagación perezosa']
			},
			{
				id: 'tabla-potencias', titulo: 'Tabla de potencias de dos', nivel: 2, antes: ['arreglo-ordenado'], pendiente: true,
				resumen: 'Dos trozos que se solapan y ya está el mínimo.',
				alias: ['sparse table', 'RMQ', 'mínimo en rango']
			},
			{
				id: 'arbol-wavelet', titulo: 'Árbol wavelet', nivel: 3, antes: ['segmentos'], pendiente: true,
				resumen: '¿Cuál es el tercero más pequeño de este tramo?',
				alias: ['wavelet tree']
			},
			{
				id: 'arbol-rangos', titulo: 'Árbol de rangos', nivel: 3, antes: ['abb', 'segmentos'], pendiente: true,
				resumen: 'Puntos dentro de un rectángulo.',
				alias: ['range tree']
			},
			{
				id: 'busqueda-prioridad', titulo: 'Árbol de búsqueda con prioridad', nivel: 3, antes: ['abb', 'monticulo'], pendiente: true,
				resumen: 'Orden en horizontal y montículo en vertical.',
				alias: ['priority search tree']
			},
			{
				id: 'van-emde-boas', titulo: 'Árbol de van Emde Boas', nivel: 3, antes: ['arreglo-bits'], pendiente: true,
				resumen: 'El siguiente, en menos pasos que cifras.',
				alias: ['vEB tree']
			},
			{
				id: 'trie-rapido', titulo: 'Trie rápido de números', nivel: 3, antes: ['trie', 'funciones-hash'], pendiente: true,
				resumen: 'Búsqueda binaria sobre los niveles de un trie.',
				alias: ['x-fast trie', 'y-fast trie']
			}
		]
	},
	{
		id: 'espaciales',
		titulo: 'Estructuras para el plano',
		resumen: 'Ordenar cosas que tienen sitio, no turno.',
		estructuras: [
			{
				id: 'arbol-kd', titulo: 'Árbol k-d', nivel: 2, antes: ['abb'], pendiente: true,
				resumen: 'Cortar el plano alternando horizontal y vertical.',
				alias: ['k-d tree', 'vecino más cercano', 'nearest neighbor']
			},
			{
				id: 'arbol-cuadrantes', titulo: 'Árbol de cuadrantes', nivel: 2, antes: ['arbol-general'], pendiente: true,
				resumen: 'Cada cuadro lleno se parte en cuatro.',
				alias: ['quadtree', 'cuadtree']
			},
			{
				id: 'arbol-octantes', titulo: 'Árbol de octantes', nivel: 3, antes: ['arbol-cuadrantes'], pendiente: true,
				resumen: 'Lo mismo, en tres dimensiones.',
				alias: ['octree']
			},
			{
				id: 'arbol-r', titulo: 'Árbol R', nivel: 3, antes: ['arbol-b', 'arbol-cuadrantes'], pendiente: true,
				resumen: 'Cajas que contienen cajas.',
				alias: ['R-tree', 'mapas', 'rectángulos']
			},
			{
				id: 'arbol-bsp', titulo: 'Partición binaria del espacio', nivel: 3, antes: ['arbol-kd'], pendiente: true,
				resumen: 'Qué se dibuja delante y qué detrás.',
				alias: ['BSP tree', 'pintor']
			}
		]
	},
	{
		id: 'grafos',
		titulo: 'Grafos',
		resumen: 'Cosas y relaciones entre ellas.',
		estructuras: [
			{
				id: 'grafo', titulo: 'Grafo y sus representaciones', nivel: 1, antes: ['matriz', 'lista-simple'], pendiente: true,
				resumen: 'El mismo grafo en dibujo, matriz y listas.',
				alias: ['graph', 'matriz de adyacencia', 'lista de adyacencia', 'adjacency', 'incidencia', 'lista de aristas']
			},
			{
				id: 'anchura', titulo: 'Recorrido en anchura', nivel: 2, antes: ['grafo', 'cola'],
				resumen: 'Por capas: primero los más cercanos.',
				alias: ['BFS', 'breadth-first search', 'amplitud']
			},
			{
				id: 'profundidad', titulo: 'Recorrido en profundidad', nivel: 2, antes: ['grafo', 'pila', 'recursion'], pendiente: true,
				resumen: 'Hasta el fondo, y luego se vuelve.',
				alias: ['DFS', 'depth-first search']
			},
			{
				id: 'componentes', titulo: 'Componentes conexas', nivel: 2, antes: ['anchura', 'conjuntos-disjuntos'], pendiente: true,
				resumen: 'Cuántas islas hay.',
				alias: ['connected components', 'islas']
			},
			{
				id: 'ciclos', titulo: 'Detectar ciclos', nivel: 2, antes: ['profundidad'], pendiente: true,
				resumen: '¿Se puede volver al punto de partida?',
				alias: ['cycle detection']
			},
			{
				id: 'orden-topologico', titulo: 'Orden topológico', nivel: 2, antes: ['anchura', 'profundidad'], pendiente: true,
				resumen: 'Qué tarea va antes, si unas dependen de otras.',
				alias: ['topological sort', 'Kahn', 'DAG']
			},
			{
				id: 'bipartito', titulo: 'Grafo bipartito', nivel: 2, antes: ['anchura'], pendiente: true,
				resumen: '¿Bastan dos colores?',
				alias: ['bipartite', 'dos colores']
			},
			{
				id: 'laberinto', titulo: 'Rejilla y laberinto', nivel: 2, antes: ['anchura', 'profundidad'], pendiente: true,
				resumen: 'Un plano de cuadros también es un grafo.',
				alias: ['grid', 'flood fill', 'relleno', 'maze']
			},
			{
				id: 'dijkstra', titulo: 'Dijkstra', nivel: 2, antes: ['anchura', 'monticulo'], pendiente: true,
				resumen: 'El camino más barato cuando cada arista tiene su peso.',
				alias: ['shortest path', 'camino mínimo']
			},
			{
				id: 'prim', titulo: 'Prim', nivel: 2, antes: ['dijkstra'], pendiente: true,
				resumen: 'Unirlo todo con el menor cable, creciendo desde un punto.',
				alias: ['minimum spanning tree', 'MST', 'árbol de expansión mínima', 'árbol recubridor']
			},
			{
				id: 'kruskal', titulo: 'Kruskal', nivel: 2, antes: ['conjuntos-disjuntos', 'grafo'], pendiente: true,
				resumen: 'Unirlo todo empezando por la arista más barata.',
				alias: ['minimum spanning tree', 'MST', 'árbol de expansión mínima']
			},
			{
				id: 'boruvka', titulo: 'Borůvka', nivel: 3, antes: ['kruskal'], pendiente: true,
				resumen: 'Cada grupo elige a la vez su salida más barata.',
				alias: ['sollin', 'MST']
			},
			{
				id: 'bellman-ford', titulo: 'Bellman-Ford', nivel: 3, antes: ['dijkstra'], pendiente: true,
				resumen: 'Caminos mínimos aunque haya pesos negativos.',
				alias: ['negative weights', 'ciclo negativo']
			},
			{
				id: 'floyd-warshall', titulo: 'Floyd-Warshall', nivel: 2, antes: ['matriz', 'grafo'], pendiente: true,
				resumen: 'Todas las distancias a la vez, en una tabla.',
				alias: ['all pairs shortest path']
			},
			{
				id: 'a-estrella', titulo: 'A*', nivel: 2, antes: ['dijkstra', 'laberinto'], pendiente: true,
				resumen: 'Dijkstra con sentido de la orientación.',
				alias: ['A star', 'heurística']
			},
			{
				id: 'caminos-dag', titulo: 'Caminos sin ciclos y ruta crítica', nivel: 3, antes: ['orden-topologico'], pendiente: true,
				resumen: 'El camino más corto, y el más largo, siguiendo el orden.',
				alias: ['DAG shortest path', 'CPM', 'PERT', 'ruta crítica']
			},
			{
				id: 'anchura-pesos', titulo: 'Anchura con pesos pequeños', nivel: 3, antes: ['anchura', 'dijkstra'], pendiente: true,
				resumen: 'Una bicola o unas cubetas bastan.',
				alias: ['0-1 BFS', 'Dial']
			},
			{
				id: 'johnson', titulo: 'Johnson', nivel: 3, antes: ['bellman-ford', 'dijkstra'], pendiente: true,
				resumen: 'Repesar para poder usar Dijkstra desde todos.',
				alias: ['johnson', 'all pairs']
			},
			{
				id: 'cierre-transitivo', titulo: 'Cierre transitivo', nivel: 2, antes: ['floyd-warshall'], pendiente: true,
				resumen: 'Quién puede llegar a quién.',
				alias: ['transitive closure', 'Warshall']
			},
			{
				id: 'fuertemente-conexas', titulo: 'Componentes fuertemente conexas', nivel: 3, antes: ['profundidad'], pendiente: true,
				resumen: 'Grupos en los que se puede ir y volver.',
				alias: ['SCC', 'Kosaraju', 'Tarjan']
			},
			{
				id: 'articulacion', titulo: 'Puntos de articulación y puentes', nivel: 3, antes: ['profundidad'], pendiente: true,
				resumen: 'Lo que, si falla, parte la red.',
				alias: ['articulation points', 'bridges', 'biconexas']
			},
			{
				id: 'flujo-maximo', titulo: 'Flujo máximo', nivel: 3, antes: ['anchura'], pendiente: true,
				resumen: 'Cuánta agua cabe por la red.',
				alias: ['max flow', 'Ford-Fulkerson', 'Edmonds-Karp', 'Dinic', 'corte mínimo']
			},
			{
				id: 'emparejamiento', titulo: 'Emparejamiento máximo', nivel: 3, antes: ['bipartito', 'flujo-maximo'], pendiente: true,
				resumen: 'Formar tantas parejas como se pueda.',
				alias: ['bipartite matching', 'Hopcroft-Karp']
			},
			{
				id: 'euleriano', titulo: 'Camino euleriano', nivel: 2, antes: ['grafo', 'pila'], pendiente: true,
				resumen: 'Pasar por todas las aristas una sola vez.',
				alias: ['eulerian path', 'Hierholzer', 'Fleury', 'Königsberg']
			},
			{
				id: 'hamiltoniano', titulo: 'Ciclo hamiltoniano y viajante', nivel: 3, antes: ['recursion', 'grafo'], pendiente: true,
				resumen: 'Visitar todas las ciudades y volver.',
				alias: ['TSP', 'travelling salesman', 'hamiltonian']
			},
			{
				id: 'coloreo', titulo: 'Coloreo de vértices', nivel: 2, antes: ['grafo'], pendiente: true,
				resumen: 'Vecinos siempre de distinto color.',
				alias: ['graph coloring', 'Welsh-Powell', 'DSatur']
			}
		]
	},
	{
		id: 'sistemas',
		titulo: 'Persistentes y de sistema',
		resumen: 'Versiones, integridad y memoria.',
		estructuras: [
			{
				id: 'lista-persistente', titulo: 'Lista persistente', nivel: 2, antes: ['lista-simple', 'pila'], pendiente: true,
				resumen: 'Cambiarla crea otra versión sin copiarla entera.',
				alias: ['persistent list', 'immutable', 'inmutable']
			},
			{
				id: 'arbol-persistente', titulo: 'Árbol persistente', nivel: 3, antes: ['abb', 'lista-persistente'], pendiente: true,
				resumen: 'Solo se copia el camino que cambia.',
				alias: ['persistent tree', 'path copying', 'copia de camino']
			},
			{
				id: 'hamt', titulo: 'Trie de hash', nivel: 3, antes: ['trie', 'funciones-hash'], pendiente: true,
				resumen: 'El diccionario de los lenguajes funcionales.',
				alias: ['HAMT', 'hash array mapped trie']
			},
			{
				id: 'arbol-merkle', titulo: 'Árbol de Merkle', nivel: 2, antes: ['arbol-binario', 'funciones-hash'], pendiente: true,
				resumen: 'Un solo resumen vigila todos los datos.',
				alias: ['merkle tree', 'hash tree', 'blockchain', 'git']
			},
			{
				id: 'memoria-dinamica', titulo: 'Repartir memoria', nivel: 3, antes: ['lista-simple', 'memoria'], pendiente: true,
				resumen: 'Buscar un hueco del tamaño justo.',
				alias: ['malloc', 'first fit', 'best fit', 'buddy', 'fragmentación']
			},
			{
				id: 'recoleccion-basura', titulo: 'Recolección de basura', nivel: 3, antes: ['memoria', 'grafo'], pendiente: true,
				resumen: 'Encontrar lo que ya nadie señala.',
				alias: ['garbage collection', 'mark and sweep', 'reference counting']
			}
		]
	}
];
