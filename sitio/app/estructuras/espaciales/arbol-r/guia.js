export default {
	idea: 'Cada grupo de rectángulos vecinos se mete en una caja, y las cajas, en cajas más grandes. Si lo que buscas no toca una caja, te ahorras todo lo que hay dentro.',
	analogia: 'Como buscar una calle en un atlas: primero el país, después la provincia, después el plano de la ciudad. Los mapas que no tocan tu zona ni se abren.',
	partes: [
		['Rectángulo', 'Lo que se guarda: un edificio, una foto en una página, el contorno de un lago. Aquí van con una letra.'],
		['Caja', 'El rectángulo más pequeño que abarca todo lo que cuelga de un nodo. Son las moradas: R1, R2… Dos cajas pueden pisarse.'],
		['Hoja', 'Un nodo que guarda rectángulos de verdad. Todas están a la misma altura.'],
		['Los demás nodos', 'Guardan cajas, y cada caja lleva a otro nodo. La raíz es el nodo de arriba y no necesita caja.'],
		['Mínimo y máximo', 'Aquí, entre 2 y 4 por nodo. De verdad suelen ser decenas o cientos, para que un nodo llene una página del disco. El mínimo es, como mucho, la mitad del máximo.'],
		['Cuadro', 'La unidad de área del dibujo: el hueco entre cuatro puntos del plano.'],
		['Semillas', 'Los dos rectángulos, o las dos cajas, con los que empieza el reparto cuando hay que dividir un nodo.']
	],
	costes: [
		{ operacion: 'Buscar en una zona', mejor: '1', medio: 'log n + k', peor: 'n', porque: 'Depende de cuánto se pisen las cajas. Si la zona no toca ninguna, basta con la raíz; si las toca todas, hay que abrirlas todas. No hay ninguna garantía.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Se baja por un solo camino y, como mucho, se divide un nodo por nivel.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'n', porque: 'Encontrar la hoja puede obligar a probar varias ramas. Quitarlo y ajustar las cajas es rápido.' }
	],
	memoria: 'cuatro números por rectángulo y por caja. Con este mínimo, todos los nodos menos la raíz están, como poco, medio llenos.',
	usos: [
		'Mapas: qué restaurantes, calles o parcelas caen en la pantalla. PostGIS y SQLite guardan así sus datos geográficos.',
		'Programas de diseño: qué figuras hay debajo del ratón.',
		'Videojuegos: qué objetos podrían chocar. Las jerarquías de cajas que se usan ahí son parientes cercanas.'
	],
	evitar: [
		'Si solo hay puntos y no cambian, un árbol k-d es más sencillo.',
		'Si casi todos los rectángulos se pisan: las cajas también lo harán, y buscar será casi como mirarlos todos.',
		'Si los datos llegan todos de golpe, no conviene insertarlos uno a uno. Hay formas de ordenarlos antes y llenar los nodos desde abajo.'
	],
	errores: [
		'Buscar por un solo camino, como en un árbol B. Hay que bajar por todas las cajas que toca la zona.',
		'Elegir la caja más cercana en vez de la que menos crece.',
		'Olvidar encoger las cajas después de eliminar. Nada falla, pero cada búsqueda abre nodos de más.',
		'Volver a meter un nodo entero a otra altura: las hojas dejarían de estar al mismo nivel.',
		'Creer que si la zona toca una caja, dentro habrá algo. Puede ser un hueco.'
	]
};
