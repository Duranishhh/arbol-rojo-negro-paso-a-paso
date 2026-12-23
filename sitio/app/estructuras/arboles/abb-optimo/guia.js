export default {
	idea: 'El árbol de búsqueda que menos comparaciones gasta cuando se sabe de antemano cuántas veces se buscará cada valor.',
	analogia: 'Como ordenar una cocina: lo que se usa a diario, a mano; lo de una vez al año, al fondo del armario. Aquí, además, hay que respetar el orden de los valores.',
	partes: [
		['Veces', 'Cuántas búsquedas se esperan de cada valor. Pueden salir de contar las que ya se han hecho.'],
		['Coste de un árbol', 'Las comparaciones de todas las búsquedas juntas: las veces de cada valor por el nivel en el que está. La raíz es el nivel 1.'],
		['Tramo', 'Unos cuantos valores seguidos. Cada rama de un árbol de búsqueda es siempre un tramo.'],
		['Tabla', 'Guarda, para cada tramo, el coste de su mejor árbol y la raíz que lo consigue.'],
		['Diagonal', 'Las casillas de los tramos con la misma cantidad de valores. Se rellenan de los cortos a los largos.']
	],
	costes: [
		{ operacion: 'Rellenar la tabla', medio: 'n³', peor: 'n³', porque: 'Hay un tramo por cada pareja de extremos y en cada uno se prueban todas sus raíces.' },
		{ operacion: 'Rellenarla con el atajo de Knuth', medio: 'n²', peor: 'n²', porque: 'La mejor raíz de un tramo siempre se puede encontrar entre las de los dos tramos un valor más cortos: se prueban muchas menos.' },
		{ operacion: 'Armar el árbol', medio: 'n', peor: 'n', porque: 'Se lee una casilla por valor.' },
		{ operacion: 'Buscar en el árbol', mejor: '1', medio: 'log n', peor: 'n', porque: 'El árbol puede ser muy alto si hay valores que casi nunca se buscan: a esos les toca el fondo.' }
	],
	memoria: 'una casilla por cada tramo, algo más de la mitad de una tabla cuadrada. Una vez armado el árbol, la tabla se puede tirar.',
	usos: [
		'Diccionarios que no cambian y de los que se conoce el uso, como las palabras reservadas de un lenguaje.',
		'Es uno de los ejemplos clásicos de programación dinámica: resolver problemas pequeños una sola vez y combinar sus resultados.'
	],
	evitar: [
		'Si se insertan o eliminan valores a menudo: habría que calcularlo todo otra vez. Mejor un AVL o un rojo-negro.',
		'Si no se sabe qué se buscará, o cambia con el tiempo: un árbol biselado (splay) se va adaptando solo.'
	],
	errores: [
		'Poner arriba el valor más buscado y repetirlo en cada rama. Parece lo mejor, pero puede dejar una rama muy larga.',
		'Creer que repartir los valores a partes iguales da siempre el mejor árbol. Solo es seguro cuando todos se buscan lo mismo.',
		'Olvidar sumar las búsquedas del tramo al elegir una raíz: todo lo que cuelga de ella ha bajado un nivel.',
		'Olvidar las búsquedas de valores que no están. Si son muchas, también se apuntan: una cantidad por cada hueco entre valores. Aquí se supone que todo lo que se busca está.'
	]
};
