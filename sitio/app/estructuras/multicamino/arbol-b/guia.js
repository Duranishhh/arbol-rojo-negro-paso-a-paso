export default {
	idea: 'Un árbol de búsqueda ancho y bajo: cada nodo guarda muchas claves para ir muy pocas veces al disco.',
	analogia: 'Como buscar en un archivador. Abrir un cajón cuesta; leer las etiquetas de un cajón abierto, casi nada. Conviene que cada cajón tenga muchas etiquetas y abrir pocos.',
	partes: [
		['Orden', 'El máximo de hijos de un nodo. Con orden 5: hasta 5 hijos y hasta 4 claves. Ojo: algunos libros miden el tamaño con el mínimo, no con el máximo. Comprueba siempre qué cuentan.'],
		['Mínimo', 'Lo menos que puede tener un nodo que no sea la raíz: la mitad de los hijos, redondeando hacia arriba, y una clave menos que hijos. Con orden 5: 3 hijos y 2 claves. A las hojas se les piden solo las claves.'],
		['Página', 'El trozo que el disco lee de una vez. Cada nodo ocupa una, así que visitar un nodo es una lectura. La vista «Árbol y disco» enseña qué página ocupa cada nodo.'],
		['Claves e hijos', 'Un nodo con hijos tiene uno más que claves: cada clave separa las dos ramas que cuelgan a sus lados.'],
		['Hoja', 'Un nodo sin hijos. Todas están al mismo nivel, y por ellas entran las claves nuevas.'],
		['Hermanos', 'Dos nodos vecinos que cuelgan del mismo padre. Cuando a uno le falta una clave, el otro se la presta o los dos se unen.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una lectura por nivel. Con 500 hijos por nodo, en tres niveles caben más de cien millones de claves.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta la hoja y, en el peor caso, dividir un nodo por nivel al volver.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Igual, pero uniendo nodos. En cuanto un hermano presta, se acaba.' },
		{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n' }
	],
	memoria: 'en el peor caso, las páginas quedan algo menos que medio llenas. Solo la raíz puede estar casi vacía.',
	usos: ['Los índices de bases de datos como SQLite: encuentran una fila sin leer la tabla entera.', 'Sistemas de archivos: NTFS y otros guardan así sus carpetas.', 'Los mapas ordenados del lenguaje Rust. Aunque todo esté en memoria, leer claves contiguas es más rápido que ir saltando de nodo en nodo.'],
	evitar: ['Si todo cabe en memoria y los datos cambian poco, un arreglo ordenado es más simple.', 'Si a menudo hay que leer muchas claves seguidas, un árbol B+ lo hace mejor.', 'Si no importa el orden, una tabla hash suele bastar.'],
	errores: [
		'Creer que la B significa binario. Un nodo puede tener cientos de hijos.',
		'Añadir un nivel por abajo cuando una hoja se llena. El árbol solo gana o pierde niveles por la raíz.',
		'Pasar una clave directamente de un hermano a otro. Tiene que dar la vuelta por el padre.',
		'Unir dos nodos y olvidar la clave que los separaba: baja del padre y se queda en medio.',
		'Exigirle el mínimo a la raíz: puede tener una sola clave.'
	]
};
