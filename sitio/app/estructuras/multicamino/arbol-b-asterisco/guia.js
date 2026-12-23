export default {
	idea: 'Un árbol B que no crea un nodo nuevo mientras quede sitio al lado. Así cada nodo está lleno al menos en dos tercios, y no solo a medias.',
	analogia: 'Como las mesas de un restaurante. Si llega alguien a una mesa completa, primero se corren las sillas hacia la de al lado. Solo se monta una mesa nueva cuando las dos están llenas, y entonces se reparten entre tres.',
	partes: [
		['Orden', 'El máximo de hijos de un nodo. Con orden 4: hasta 4 hijos y hasta 3 claves.'],
		['Hermanos', 'Nodos vecinos que cuelgan del mismo padre. Entre ellos se reparten las claves.'],
		['Reparto', 'Se juntan las claves de unos hermanos con las que los separan en el padre, se ponen en orden y se vuelven a repartir por igual.'],
		['Dos en tres', 'Si dos hermanos están llenos, sus claves pasan a tres nodos. Al eliminar ocurre lo contrario: tres en el mínimo pasan a dos.'],
		['Mínimo', 'Dos tercios de lo que cabe, redondeando hacia abajo. Con nodos tan pequeños el redondeo pesa: con orden 5 salen 2 de 4, igual que en un árbol B. Con orden 4 o 7 sale justo.'],
		['Raíz', 'No tiene hermanos, así que es un caso aparte. Puede llegar al doble del mínimo, para que al partirse ninguna mitad quede corta.'],
		['El nombre', 'Los libros no se ponen de acuerdo. Aquí se sigue la definición de Knuth. Otros llaman B* a lo que hoy se conoce como árbol B+, que es una idea distinta: se pueden usar las dos a la vez.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Una lectura por nivel, como en un árbol B. Con nodos más llenos, a veces hay un nivel menos.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Cada desborde obliga a leer y escribir también a los hermanos. A cambio, hay menos divisiones.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'En el peor caso, tres nodos pasan a dos en cada nivel del camino.' }
	],
	memoria: 'cada nodo está lleno al menos en dos tercios. En un árbol B, lo garantizado es la mitad.',
	usos: [
		'Sistemas de archivos: HFS, el de los Mac durante muchos años, y Reiser4 llevan ideas del árbol B*.',
		'Índices enormes que cambian poco: ocupar menos páginas es leer menos disco.',
		'La idea de repartir antes de partir se usa también en árboles B y B+ corrientes: SQLite reparte entre páginas vecinas.'
	],
	evitar: [
		'Si se inserta mucho y a la vez desde varios sitios: cada reparto toca dos nodos y su padre, y obliga a más esperas.',
		'Si el espacio no preocupa: un árbol B hace lo mismo con menos casos que programar.'
	],
	errores: [
		'Pasar claves de un hermano a otro sin contar con la que los separa en el padre: también entra en el reparto.',
		'Partir el nodo en cuanto se llena. Primero hay que mirar a los dos lados.',
		'Repartir con un nodo vecino que cuelga de otro padre: no es su hermano y la clave que los separa está más arriba.',
		'Tratar a la raíz como a los demás. Si admitiera las mismas claves, al partirse sus mitades no llegarían a dos tercios.',
		'Confundirlo con el árbol B+. Aquí los datos están en todos los nodos y las hojas no se enlazan.'
	]
};
