export default {
	idea: 'Tres maneras sencillas de ordenar valores de menor a mayor. Las tres hacen crecer un tramo ordenado hasta que ocupa todo el arreglo.',
	analogia: 'Inserción es ordenar las cartas en la mano: coges una y la metes entre las que ya tienes. Selección es buscar el libro más bajito del montón, ponerlo el primero y repetir. Burbuja es ir por una fila de personas cambiando de sitio a dos vecinos si el de la izquierda es más alto.',
	partes: [
		['Barra', 'Un valor. Cuanto más alta, más vale. El número va debajo, dentro de su casilla.'],
		['Tramo ordenado', 'Las casillas de color, con un corchete debajo. En azul, ordenadas entre sí: aún puede entrar alguien en medio. En verde, en su sitio definitivo.'],
		['Hueco', 'La casilla que queda libre al levantar un valor. Solo aparece en la inserción.'],
		['Letras', 'Distinguen a los repetidos por orden de llegada: 4a llegó antes que 4b.']
	],
	memoria: 'solo el propio arreglo y un valor aparte. No hace falta otro arreglo.',
	usos: [
		'Pocos valores, unas decenas: son cortas, y con tan pocos no compensa nada más complicado.',
		'La inserción remata a otras más rápidas: ellas se encargan de lo grande y le dejan los trozos pequeños.',
		'La inserción también va muy bien cuando llega algo nuevo a una lista que ya estaba ordenada.',
		'La selección, cuando mover un valor cuesta mucho más que compararlo: hace menos intercambios que valores hay.'
	],
	evitar: [
		'Con miles de valores: si hay el doble, el trabajo se multiplica por cuatro.',
		'La burbuja casi nunca es la mejor opción. Se estudia porque es fácil de ver y porque enseña cuándo se puede parar.'
	],
	errores: [
		'Creer que en la inserción el tramo ordenado ya es definitivo. Mientras quede alguien por entrar, todos pueden moverse.',
		'En la selección, cambiar de sitio cada vez que aparece uno menor. Primero se miran todos y después se hace un solo intercambio.',
		'En la burbuja, volver a comparar los del final. Cada pasada deja allí uno más en su sitio.',
		'Pensar que «casi ordenado» siempre es fácil. Para la burbuja, un valor pequeño al final es casi lo peor: solo avanza una casilla por pasada.'
	]
};
