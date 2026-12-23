export default {
	idea: 'Un árbol de búsqueda que sube a la raíz lo último que se ha tocado, y así acorta los caminos por los que pasa.',
	analogia: 'Como un montón de papeles en la mesa: lo que usas vuelve arriba. Lo que consultas a menudo está siempre a mano, y lo que nadie mira se va quedando al fondo.',
	partes: [
		['Subir a la raíz (biselar)', 'Al buscar, insertar o eliminar, el nodo al que se ha llegado sube a base de giros. Si el valor buscado no está, sube el último visitado.'],
		['Giro', 'Un hijo ocupa el sitio de su padre y el padre baja al otro lado. El orden de los valores no cambia.'],
		['Un giro (zig)', 'El padre es la raíz. Basta con un giro.'],
		['En línea (zig-zig)', 'Nodo y padre cuelgan hacia el mismo lado. Primero sube el padre y después el nodo.'],
		['En zigzag (zig-zag)', 'Cuelgan hacia lados distintos. El nodo sube dos veces.'],
		['Unir', 'Al eliminar quedan dos árboles. El último del primero sube a su raíz, y a su derecha se cuelga el segundo.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Una búsqueda suelta puede recorrer todo el árbol, pero a la vez lo acorta. Repartido entre muchas operaciones seguidas, cada una sale barata.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Bajar hasta su sitio y subir por el mismo camino.' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'log n amortizado', peor: 'n', porque: 'Subir el nodo, quitarlo y unir los dos árboles que quedan.' }
	],
	memoria: 'nada extra para equilibrar: ni alturas ni colores.',
	usos: [
		'Cuando unos pocos valores se piden mucho más que el resto: se quedan cerca de la raíz.',
		'Las tablas genéricas del núcleo de Windows.',
		'Como pieza de los árboles de enlace y corte, que mantienen bosques que cambian.'
	],
	evitar: [
		'Si cada operación tiene que ser rápida por sí sola: aquí alguna puede tardar mucho.',
		'Si varios hilos leen a la vez: buscar también cambia el árbol, y tendrían que esperarse.',
		'Si todos los valores se piden por igual: un AVL o un rojo-negro gira mucho menos.'
	],
	errores: [
		'Subir siempre el nodo, también en línea. Llega a la raíz, pero el camino largo sigue siendo largo y se pierde la garantía.',
		'No subir nada cuando el valor no está. Buscarlo muchas veces costaría siempre lo mismo.',
		'Creer que el árbol está siempre equilibrado. Al insertar valores en orden queda una cadena.',
		'Pensar que buscar no cambia nada. Aquí cada búsqueda reordena el árbol.'
	]
};
