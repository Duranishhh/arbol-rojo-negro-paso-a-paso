export default {
	idea: 'Un arreglo que parece no tener límite: cuando se llena, pide un bloque de memoria mayor, copia todo allí y sigue como si nada.',
	analogia: 'Como mudarse de casa cuando ya no caben las cosas. Mudarse cansa, así que conviene elegir una bastante más grande, para tardar en volver a hacerlo.',
	partes: [
		['Tamaño', 'Cuántos valores hay guardados. Es lo que le importa a quien usa el arreglo.'],
		['Capacidad', 'Cuántas casillas tiene el bloque. Las que sobran están reservadas para los que vengan.'],
		['Bloque', 'Un trozo de memoria con todas sus casillas seguidas. Ni se alarga ni se mueve: si se queda pequeño, se cambia por otro.'],
		['Mudanza', 'Pedir otro bloque, copiar todos los valores y devolver el viejo.'],
		['Escritura', 'Guardar un valor en una casilla, tanto si acaba de llegar como si es una copia. Es lo que se cuenta para saber cuánto trabajo cuesta cada operación.'],
		['Coste amortizado', 'Lo que cuesta cada operación cuando se reparte el gasto de las caras entre todas. No depende de la suerte ni de qué valores lleguen: se cumple siempre.']
	],
	usos: [
		'Es la lista de casi todos los lenguajes: ArrayList en Java, las listas de Python, los arreglos de JavaScript.',
		'Cuando no se sabe cuántos datos van a llegar, pero se quiere ir directo a cualquier posición.',
		'Las tablas hash crecen con la misma idea.'
	],
	evitar: [
		'Si no se puede esperar ni una sola vez: de cuando en cuando, añadir tarda mucho más de lo normal.',
		'Si se inserta al principio o en medio: hay que mover a los de detrás, igual que en cualquier arreglo.'
	],
	errores: [
		'Decir que añadir es siempre rápido. Lo es de media: una vez concreta puede costar copiarlo todo.',
		'Crecer sumando siempre lo mismo. Con pocos datos no se nota; con muchos, casi todo el tiempo se va en copiar.',
		'Encoger en cuanto queda medio lleno. Si se añade y se quita justo ahí, hay una mudanza en cada operación.',
		'Guardar la dirección de un valor y usarla después de añadir otros: puede que el arreglo ya no esté ahí.',
		'Empezar con capacidad 0 y duplicar: el doble de cero es cero, y no crece nunca.',
		'No aprovechar lo que se sabe: si van a llegar mil valores, se pide sitio para mil desde el principio y no hay ninguna mudanza.'
	]
};
