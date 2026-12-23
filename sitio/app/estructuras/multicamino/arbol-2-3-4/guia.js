export default {
	idea: 'Un árbol de búsqueda con sitio para una, dos o tres claves en cada nodo. Los nodos llenos se parten y empujan una clave hacia arriba, así que todas las hojas quedan siempre al mismo nivel.',
	analogia: 'Mesas de hasta tres personas. Cuando en una ya no cabe nadie más, se separa en dos y la persona del medio pasa a la planta de arriba, a indicar por dónde se va a cada una.',
	partes: [
		['Clave', 'Cada uno de los valores guardados. Aquí un nodo puede tener una, dos o tres.'],
		['2-nodo, 3-nodo y 4-nodo', 'El número dice cuántos hijos tiene un nodo cuando no es una hoja. Siempre es uno más que sus claves.'],
		['Nodo lleno', 'Un 4-nodo: tres claves. No admite más, así que antes o después habrá que partirlo.'],
		['Hoja', 'Un nodo sin hijos. Todas están al mismo nivel.'],
		['Rojo-negro equivalente', 'El mismo árbol con una clave por nodo. En cada nodo del 2-3-4 hay una clave negra; las demás cuelgan de ella en rojo.'],
		['Las dos formas del 3-nodo', 'Con dos claves, la negra puede ser cualquiera. Por eso a un mismo 2-3-4 le pueden corresponder varios rojo-negros.'],
		['Otros nombres', 'También se llama árbol (2,4) y árbol B de orden 4. Es la misma estructura.']
	],
	memoria: 'si se reserva sitio para tres claves y cuatro hijos en todos los nodos, buena parte queda sin usar. El rojo-negro lo evita: una clave por nodo y un color.',
	usos: [
		'Entender el árbol rojo-negro: partir un 4-nodo es cambiar colores, y recolocar las claves de un nodo es girar.',
		'Es el árbol B más pequeño que se puede arreglar en una sola bajada. Los árboles B de los discos son iguales, con nodos mucho mayores.'
	],
	evitar: [
		'Para programarlo tal cual: hay tres clases de nodo. Casi siempre se escribe como rojo-negro.',
		'En disco, un árbol B con nodos grandes aprovecha mejor cada lectura.',
		'Si no importa el orden, una tabla hash suele bastar.'
	],
	errores: [
		'Creer que las dos formas de insertar dan siempre el mismo árbol. Partir al bajar parte a veces nodos que no hacía falta partir.',
		'Querer partir al bajar en un árbol 2-3. Un nodo lleno tiene allí dos claves: si una sube, no quedan dos para hacer las dos mitades.',
		'Pasar una clave directamente de un hermano a otro. Tiene que dar la vuelta por el padre.',
		'Olvidar la raíz al partir al bajar. Si está llena, también se parte, y es así como el árbol gana un nivel.',
		'Al eliminar bajando, entrar en un nodo con una sola clave sin haberlo reforzado antes.'
	]
};
