export default {
	idea: 'Un árbol de prefijos en el que no hace falta bajar desde la raíz: se pregunta directamente a mitad de altura, y cada respuesta descarta la mitad de los niveles.',
	analogia: 'Como buscar en qué piso se ha quedado parado un ascensor muy lento. En vez de subir piso por piso, preguntas en el del medio si ha pasado por ahí, y según la respuesta sigues por arriba o por abajo.',
	partes: [
		['Prefijo', 'Un trozo del principio de un número escrito en binario. Los de 1101 son 1, 11, 110 y el propio 1101.'],
		['Tabla de cada nivel', 'Una tabla hash con los prefijos de ese tamaño. Dice al momento si uno está. Aquí se dibujan en orden para que se vea el árbol, pero dentro de una tabla hash el orden da igual.'],
		['Lista de abajo', 'Los números guardados, de menor a mayor, cada uno enlazado con el anterior y con el siguiente.'],
		['Atajo', 'Si a un nodo le falta un hijo, en ese hueco guarda un enlace a un número: el mayor de los de debajo si falta el 1, o el menor si falta el 0.']
	],
	costes: [
		{ operacion: 'Consultar', mejor: '1', medio: '1', peor: '1', porque: 'Una pregunta a la última tabla. Se da por hecho que las tablas hash responden a la primera, que es lo normal si reparten bien.' },
		{ operacion: 'Siguiente y anterior', mejor: 'log log n', medio: 'log log n', peor: 'log log n', porque: 'Aquí n es cuántos números podría haber, no cuántos hay. Hay tantos niveles como cifras, y cada pregunta descarta la mitad: 32 cifras, 6 preguntas.' },
		{ operacion: 'Insertar y eliminar', medio: 'log n', peor: 'log n', porque: 'Encontrar el sitio es rápido, pero hay que apuntar o borrar un prefijo por nivel y revisar los atajos.' }
	],
	memoria: 'un nodo por cada prefijo distinto. Con números de 32 cifras, cada uno puede necesitar hasta 32 entradas en las tablas.',
	usos: [
		'Buscar el vecino más cercano entre números enteros cuando se pregunta mucho y se cambia poco.',
		'Los encaminadores de red: encontrar el prefijo más largo de una dirección preguntando por longitudes, no cifra a cifra.',
		'Es la pieza de arriba de su hermano, el trie y-fast: guarda en el trie solo unos pocos representantes y deja los demás en árboles pequeños. Así ocupa mucho menos y también inserta deprisa.'
	],
	evitar: [
		'Si se inserta y se borra a menudo: cada cambio toca todos los niveles.',
		'Si la memoria importa: un árbol equilibrado gasta un nodo por número, no uno por cifra.',
		'Si solo se quiere saber si un número está: basta una tabla hash.'
	],
	errores: [
		'Creer que la ventaja es bajar por el árbol. Un trie corriente también baja; aquí se gana porque se pregunta directamente en el nivel de en medio, sin pasar por los demás.',
		'Quitar un número y dejar sus prefijos en las tablas: la búsqueda seguiría una pista falsa.',
		'Tomar siempre como respuesta el número al que lleva el atajo. A veces es el anterior y a veces el siguiente: depende del hijo que falte.',
		'Olvidar los atajos de más arriba al insertar o eliminar. También pueden llevar a un número que ya no es el mayor o el menor.'
	]
};
