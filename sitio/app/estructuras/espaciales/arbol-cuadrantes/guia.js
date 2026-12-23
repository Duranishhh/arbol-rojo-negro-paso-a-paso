export default {
	idea: 'Un cuadro que se parte en cuatro donde hace falta más detalle, y se deja entero donde no pasa nada.',
	analogia: 'Como un mapa en el móvil. El mundo es un cuadro; al acercarte se cambia por cuatro más detallados, y cada uno, por otros cuatro. Del océano nadie pide tanto detalle.',
	partes: [
		['Cuadro', 'Un nodo del árbol y, a la vez, una parte cuadrada del plano.'],
		['Los cuatro cuadrantes', 'Noroeste, noreste, suroeste y sureste, siempre en ese orden. En el árbol van de izquierda a derecha.'],
		['Cuadro partido', 'Lleva una cruz y no guarda nada suyo. Solo sirve para llegar a sus cuatro partes.'],
		['Cuadro sin partir', 'Una hoja del árbol. En la variante de puntos guarda los que caen en él; en la de imagen, un solo color.'],
		['Cuántos caben', 'El límite de puntos por cuadro. Al pasarse, el cuadro se parte.']
	],
	usos: [
		'Mapas en el móvil: cada nivel de zoom parte cada pieza en otras cuatro.',
		'Videojuegos: para saber qué choca con qué, basta con comparar cosas que están en el mismo cuadro o en el de al lado.',
		'Imágenes y vídeo: las zonas lisas se guardan en bloques grandes, y las que tienen detalle, en pequeños.'
	],
	evitar: [
		'Si los puntos están repartidos por igual: una cuadrícula fija es más sencilla y más rápida.',
		'Si hay muchos puntos casi pegados: el árbol se hace muy hondo justo ahí. Conviene que quepan más puntos en cada cuadro.',
		'Con más de tres dimensiones: cada una duplica el número de partes, y con diez ya serían más de mil.'
	],
	errores: [
		'Pensar que la altura depende de cuántos puntos hay. Depende de lo juntos que estén: dos bastan para llegar hasta el fondo.',
		'No poner un tope de tamaño. Con dos puntos en el mismo sitio, partir no terminaría nunca.',
		'No decidir de quién es la línea. Un punto que cae justo en ella podría guardarse en un cuadro y buscarse en otro.',
		'Confundirlo con el árbol que parte el plano por los propios puntos. Aquí las líneas van siempre por la mitad.',
		'Olvidar fundir al quitar un punto: quedan divisiones que ya no separan nada.'
	]
};
