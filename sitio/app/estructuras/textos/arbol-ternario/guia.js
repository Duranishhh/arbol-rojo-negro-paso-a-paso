export default {
	idea: 'Un árbol para guardar palabras en el que cada nodo tiene una letra y solo tres salidas: letra menor, letra igual o letra mayor.',
	analogia: 'Es como adivinar una palabra letra a letra con alguien que responde «antes», «después» o «esa es». Solo cuando dice «esa es» se pasa a la letra siguiente.',
	partes: [
		['Nodo', 'Guarda una sola letra. La raíz también: a diferencia de un trie, aquí no hay un nodo sin letra al principio.'],
		['Salida igual', 'Lleva a la letra siguiente de la palabra. Es la única que avanza.'],
		['Salidas menor y mayor', 'Llevan a otras letras para ese mismo sitio de la palabra: las que van antes y las que van después en el alfabeto. Una vocal con tilde cuenta como otra letra, justo detrás de la misma sin tilde.'],
		['Marca de fin', 'El contorno doble. Dice que en esa letra termina una palabra guardada.'],
		['Letras de una palabra', 'Son solo los nodos que se aciertan. Los que se cruzan por menor o por mayor no forman parte de ella.']
	],
	costes: [
		{ operacion: 'Buscar o insertar entre n palabras', mejor: '1', medio: 'log n', peor: 'n', porque: 'Hay que sumar una comparación por cada letra de la palabra. Lo que cambia es cuántas veces se sale por menor o por mayor, y eso depende del orden en que llegaron las palabras.' },
		{ operacion: 'Eliminar una palabra', medio: 'log n', peor: 'n', porque: 'Es encontrarla, quitar la marca y borrar como mucho un nodo por letra.' },
		{ operacion: 'Completar, con n nodos tras el prefijo', medio: 'n', peor: 'n', porque: 'Después de acertar el prefijo hay que recorrer todo lo que lo continúa.' }
	],
	memoria: 'un nodo por cada comienzo distinto, con tres salidas cada uno. Da igual lo grande que sea el alfabeto.',
	usos: [
		'Completar palabras cuando el alfabeto es enorme, como en chino o con todos los símbolos de un teclado.',
		'Correctores ortográficos: además de buscar, permite probar varias letras en un sitio de la palabra.',
		'Guardar muchas palabras por orden alfabético gastando menos que un trie con una salida por letra.'
	],
	evitar: [
		'Si las palabras llegan ya ordenadas: conviene barajarlas antes, o empezar por la del medio.',
		'Si el alfabeto es muy pequeño, como el de un número binario: un trie va directo y casi no desperdicia sitio.',
		'Si solo se preguntan palabras enteras, sin orden ni prefijos: una tabla hash es más sencilla.'
	],
	errores: [
		'Pasar a la letra siguiente al salir por menor o por mayor. Ahí todavía no se ha acertado nada.',
		'Leer como parte de la palabra todos los nodos del camino, también los que solo se cruzaron.',
		'Al completar, incluir lo que cuelga de menor o de mayor del último nodo del prefijo.',
		'Creer que la forma es siempre la misma. El número de nodos sí lo es, pero la forma depende del orden de llegada.',
		'Querer guardar la palabra vacía: no tiene última letra donde poner la marca.'
	]
};
