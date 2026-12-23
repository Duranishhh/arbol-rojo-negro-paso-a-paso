export default {
	idea: 'Un árbol de búsqueda donde cada nodo lleva un rango, y entre un padre y su hijo solo se permite bajar 1 o 2.',
	analogia: 'Como una escalera por la que se puede bajar de uno en uno o de dos en dos peldaños, pero nunca quedarse en el mismo ni saltar tres. Si todos los caminos cumplen eso, ninguno puede ser mucho más largo que otro.',
	partes: [
		['Rango', 'El número pequeño junto a cada nodo. Un nodo sin hijos tiene rango 1, y un hueco, donde no hay hijo, cuenta como 0.'],
		['Diferencia', 'El rango del padre menos el del hijo. Está escrita en cada enlace, y al terminar una operación siempre vale 1 o 2.'],
		['Rango no es altura', 'Mientras solo se inserta, coinciden, y el árbol es idéntico a un AVL. Después de eliminar, el rango puede quedarse por encima de los niveles que hay. Actívalos en los ajustes para compararlos.'],
		['Subir y bajar rangos', 'El arreglo barato: se cambia un número y no se mueve nadie. En los libros en inglés, «promote» y «demote».'],
		['Giro', 'Un hijo sube al sitio de su padre y el padre baja al otro lado. Aquí nunca hacen falta más de dos en toda la operación.'],
		['Entre el AVL y el rojo-negro', 'Todo AVL cumple estas reglas, y todo árbol WAVL se puede pintar de rojo y negro. Al insertar es tan bajo como el primero; al eliminar gira tan poco como el segundo, o menos.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Con un millón de valores, nunca pasa de 38 niveles; si no se ha eliminado nada, de 28, como un AVL.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y, quizá, subir rangos por el camino de vuelta. Como mucho, dos giros.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Igual: como mucho dos giros, aunque los rangos bajen hasta la raíz. En un AVL puede hacer falta girar en cada nivel. Y sumando muchas operaciones seguidas, los arreglos salen de media a un número fijo por operación.' }
	],
	memoria: 'un bit por nodo si se guarda solo la diferencia con su padre, que es 1 o 2; aquí se anota el rango entero para verlo.',
	usos: ['Los árboles ordenados del núcleo Zircon, del sistema operativo Fuchsia.', 'Colecciones ordenadas en las que se inserta y se elimina sin parar.', 'Para entender que el AVL y el rojo-negro son la misma idea con reglas distintas.'],
	evitar: ['Si casi nunca se elimina: un AVL hace lo mismo y es más conocido.', 'Si tu lenguaje ya trae un árbol rojo-negro probado: la diferencia de velocidad es pequeña.', 'Si no importa el orden: una tabla hash suele ser más rápida.'],
	errores: [
		'Tomar el rango por la altura. Tras eliminar, un nodo de rango 3 puede tener solo dos niveles.',
		'Olvidar los huecos. También cuentan, con rango 0, y muchas veces son ellos los que rompen la regla.',
		'Dejar un nodo sin hijos con rango 2. Sus diferencias valen 2, pero hay que bajarlo a 1.',
		'Mezclar convenios. El artículo original da rango −1 a los huecos y 0 a los nodos sin hijos; otros textos cuentan desde 0 y 1, como aquí. Las diferencias son las mismas.',
		'Seguir subiendo después de girar. Tras un giro, o dos, siempre se ha terminado.'
	]
};
