// La ruta principal, las comparaciones propuestas y la tabla «¿cuál me conviene?».

export const RUTA = [
	{ titulo: 'Casillas y enlaces', paradas: ['memoria', 'arreglo', 'arreglo-ordenado', 'costes', 'arreglo-dinamico', 'matriz', 'lista-simple', 'lista-doble', 'lista-circular'] },
	{ titulo: 'Entrar y salir en orden', paradas: ['pila', 'expresiones', 'cola', 'bicola', 'recursion'] },
	{ titulo: 'Ordenar y encontrar', paradas: ['ordenacion-simple', 'ordenacion-mezcla', 'ordenacion-rapida', 'funciones-hash', 'hash-encadenado', 'hash-abierto'] },
	{ titulo: 'Árboles', paradas: ['arbol-general', 'arbol-binario', 'recorridos', 'abb', 'rotaciones', 'avl', 'rojo-negro', 'monticulo', 'arbol-b', 'trie'] },
	{ titulo: 'Grafos', paradas: ['grafo', 'anchura', 'profundidad', 'orden-topologico', 'dijkstra', 'conjuntos-disjuntos', 'kruskal'] }
];

/** Parejas que enseñan algo al verlas a la vez. Cada lado es estructura.variante. */
export const COMPARACIONES = [
	{ a: 'cola.lineal', b: 'cola.circular', texto: 'Cola lineal y circular: qué pasa con los huecos que quedan delante' },
	{ a: 'pila.estatica', b: 'pila.dinamica', texto: 'Pila sobre arreglo y sobre lista: quién se llena y quién no' },
	{ a: 'lista-simple.cabeza', b: 'lista-simple.cola', texto: 'Lista con y sin puntero a la cola: insertar al final' },
	{ a: 'arreglo-dinamico.duplicar', b: 'arreglo-dinamico.sumar', texto: 'Crecer al doble o de poco en poco: cuántas copias cuesta' },
	{ a: 'arreglo-ordenado.lineal', b: 'arreglo-ordenado.binaria', texto: 'Buscar uno a uno o por mitades' },
	{ a: 'hash-abierto.lineal', b: 'hash-abierto.doble', texto: 'Sondeo lineal y doble hash: cómo se forman los racimos' },
	{ a: 'cola-dos-pilas.cola', b: 'cola-dos-pilas.vuelta', texto: 'Cola con dos pilas: trasvasar cuando hace falta o en cada operación' },
	{ a: 'ordenacion-simple.insercion', b: 'ordenacion-shell.saltos', texto: 'Inserción y Shell: lo que se gana dando saltos' },
	{ a: 'conjuntos-disjuntos.unionRapida', b: 'conjuntos-disjuntos.porTamano', texto: 'Unir sin mirar o colgar el pequeño del grande' },
	{ a: 'expresiones.convertir', b: 'expresiones.infija', texto: 'Convertir una expresión o calcularla directamente' },
	{ a: 'abb.predecesor', b: 'avl.clasico', texto: 'Árbol de búsqueda y AVL con los mismos datos en orden' },
	{ a: 'cola-prioridad.sinOrden', b: 'cola-prioridad.ordenada', texto: 'Cola de prioridad: pagar al entrar o pagar al salir' },
	{ a: 'trie.clasico', b: 'trie-comprimido.radix', texto: 'Trie normal y comprimido: las mismas palabras con menos nodos' },
	{ a: 'arbol-b.clasico', b: 'arbol-b-mas.clasico', texto: 'Árbol B y B+: dónde quedan los datos' },
	{ a: 'avl.clasico', b: 'rojo-negro.clasico', texto: 'AVL y rojo-negro: altura frente a número de giros' },
	{ a: 'rojo-negro.clasico', b: 'rojo-negro-izquierdo.clasico', texto: 'Rojo-negro clásico e inclinado: la misma secuencia, otra forma' },
	{ a: 'monticulo-binomial.clasico', b: 'monticulo-fibonacci.clasico', texto: 'Binomial y Fibonacci: ordenar en cada inserción o dejarlo para luego' },
	{ a: 'monticulo.minimo', b: 'abb.predecesor', texto: 'Montículo y árbol de búsqueda: dos órdenes que se confunden' },
	{ a: 'monticulo.minimo', b: 'monticulo-d.minimo', texto: 'Montículo binario y d-ario: menos niveles, más hijos que mirar' },
	{ a: 'monticulo-izquierdista.clasico', b: 'monticulo-sesgado.clasico', texto: 'Izquierdista y sesgado: llevar la cuenta o girar siempre' },
	{ a: 'avl.clasico', b: 'splay.ascendente', texto: 'AVL y biselado: estar siempre equilibrado o tener a mano lo último' },
	{ a: 'lista-ordenada.simple', b: 'lista-saltos.azar', texto: 'Lista ordenada y por saltos: lo que ahorran los carriles rápidos' },
	{ a: 'hash-abierto.lineal', b: 'hash-robin-hood.robinHood', texto: 'Sondeo lineal y Robin Hood: repartir mejor el camino' },
	{ a: 'redispersion.deGolpe', b: 'redispersion.incremental', texto: 'Mudar la tabla de golpe o poco a poco' },
	{ a: 'cache-lru.lru', b: 'cache-lru.fifo', texto: 'Echar a quien hace más que no se usa o a quien llegó antes' },
	{ a: 'laberinto.anchura', b: 'laberinto.profundidad', texto: 'Salir de un laberinto por capas o siguiendo un pasillo' },
	{ a: 'a-estrella.estrella', b: 'a-estrella.dijkstra', texto: 'A* y Dijkstra: con prisa por llegar o en todas direcciones' },
	{ a: 'coloreo.voraz', b: 'coloreo.saturacion', texto: 'Colorear en cualquier orden o empezar por el más difícil' }
];

export const NECESIDADES = [
	['Ir a una posición concreta', ['arreglo', 'arreglo-dinamico']],
	['Encontrar algo por su nombre', ['hash-encadenado', 'hash-abierto']],
	['Encontrarlo y, además, tenerlo todo en orden', ['avl', 'rojo-negro', 'lista-saltos', 'arbol-b-mas']],
	['Meter y quitar por los extremos', ['pila', 'cola', 'bicola']],
	['Atender siempre al más urgente', ['monticulo', 'monticulo-indexado']],
	['Insertar y quitar en medio sin mover el resto', ['lista-doble']],
	['Completar palabras a medio escribir', ['trie', 'arbol-ternario']],
	['Sumar o buscar el mínimo de un tramo', ['sumas-prefijas', 'fenwick', 'segmentos']],
	['Saber si dos cosas están conectadas', ['conjuntos-disjuntos', 'componentes']],
	['El camino más corto', ['anchura', 'dijkstra', 'a-estrella']],
	['Lo que está cerca en un mapa', ['arbol-kd', 'arbol-cuadrantes', 'arbol-r']],
	['Saber si algo está, casi sin memoria', ['filtro-bloom', 'arreglo-bits']]
];
