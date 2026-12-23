export default {
	idea: 'Una lista ordenada con atajos: algunos nodos están también en niveles más altos, por los que se avanza a saltos.',
	analogia: 'Como una línea de tren con servicio rápido: el rápido para en pocas estaciones. Te acercas en él y haces el último tramo en el que para en todas.',
	partes: [
		['Torre', 'Un nodo con su valor y un enlace por cada nivel en el que está. Aunque ocupe varios niveles, es un solo nodo.'],
		['Nivel 1', 'La lista completa, en orden. Todos los nodos están aquí.'],
		['Niveles de arriba', 'Los carriles rápidos: listas cada vez más cortas. Quien está en un nivel está también en todos los de abajo.'],
		['Cabecera', 'Una torre sin valor por la que se entra. Es tan alta como la mayor de todas.'],
		['La moneda', 'Decide la altura de cada nodo al insertarlo: cada cara seguida es un nivel más, y la primera cruz lo para. En la lista perfecta no hay moneda: la altura depende del puesto.']
	],
	usos: [
		'Los conjuntos ordenados de Redis, una base de datos que trabaja en memoria.',
		'La zona en memoria donde RocksDB y LevelDB guardan lo último que se ha escrito.',
		'Diccionarios ordenados que usan varios hilos a la vez, como el de Java: cada cambio toca pocos enlaces.'
	],
	evitar: [
		'Si hace falta una garantía en cada operación: el tiempo es bueno casi siempre, pero depende de la suerte. Un árbol equilibrado sí lo garantiza.',
		'Si los datos no cambian: un arreglo ordenado con búsqueda binaria ocupa menos y es igual de rápido.'
	],
	errores: [
		'Avanzar también cuando el siguiente es igual: al insertar o quitar se pierde quién lo señala.',
		'No apuntar dónde se bajó en cada nivel: son justo los enlaces que hay que cambiar.',
		'Creer que si un valor no aparece en un nivel alto no está: solo lo asegura el nivel 1.',
		'Volver a sortear la altura al buscar: se decide una vez, al insertar.',
		'No poner un tope a la altura: una racha de caras haría una torre enorme. Aquí son 4 niveles porque hay pocos nodos; con millones se usan 16 o 32.',
		'Decir que el tiempo logarítmico está garantizado: es lo esperado, y con mucha mala suerte es una lista corriente.'
	]
};
