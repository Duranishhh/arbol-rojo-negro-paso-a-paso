export default {
	idea: 'Un árbol de búsqueda que vigila sus ramas: cuando una le saca dos niveles a la otra, gira y se endereza.',
	analogia: 'Como el móvil que cuelga sobre una cuna: cada varilla puede inclinarse un poco, y si se inclina demasiado se engancha por otro punto. La diferencia es que aquí no cuenta cuánto pesa cada lado, sino hasta dónde llega.',
	partes: [
		['Rama', 'Todo lo que cuelga de un nodo por un lado: el hijo de ese lado y lo que haya debajo.'],
		['Altura', 'Los niveles que tiene una rama, contando desde su primer nodo hasta el de más abajo. Una rama vacía mide 0.'],
		['Factor de equilibrio', 'Los niveles de la derecha menos los de la izquierda. Es el número pequeño junto a cada nodo, y solo se admiten −1, 0 y +1.'],
		['Giro', 'Un hijo sube al sitio de su padre y el padre baja al otro lado. El orden de los valores no cambia.'],
		['Los cuatro casos', 'Izquierda-izquierda, derecha-derecha, izquierda-derecha y derecha-izquierda. Dicen por dónde baja la rama larga: recta, un giro; con un codo, dos.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Con un millón de valores, nunca hay más de 28 niveles. Lo mínimo posible serían 20.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y volver revisando. Como mucho hay un arreglo, de uno o dos giros.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Puede hacer falta un arreglo en cada nivel del camino, pero el camino es corto.' }
	],
	memoria: 'un número muy pequeño por nodo: el factor solo toma tres valores.',
	usos: ['Índices en memoria que se consultan mucho más de lo que cambian.', 'Las tablas ordenadas del núcleo de Windows.', 'Para aprender los giros: es el árbol equilibrado más antiguo, de 1962, y muchos de los que vinieron después giran igual.'],
	evitar: ['Si se inserta y se elimina sin parar: un rojo-negro gira menos.', 'Si no importa el orden: una tabla hash suele ser más rápida.', 'En disco: un árbol B lee muchos valores de una vez.'],
	errores: [
		'Confundir el caso con el giro. Izquierda-izquierda dice dónde está la rama larga; se arregla girando hacia la derecha.',
		'Parar siempre tras el primer arreglo. Al insertar basta con uno; al eliminar puede hacer falta otro más arriba.',
		'Usar dos giros cuando el hijo tiene factor 0. Con uno basta, y con dos puede volver a romperse.',
		'Mezclar signos. Aquí el factor es derecha menos izquierda, pero algunos libros restan al revés.',
		'Creer que equilibrado es lo mismo que perfecto. Puede haber hojas en niveles muy distintos.'
	]
};
