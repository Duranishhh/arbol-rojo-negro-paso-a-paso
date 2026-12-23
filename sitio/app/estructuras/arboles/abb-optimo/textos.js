const POR_QUE_SUMAR = 'Las ramas cuentan sus niveles desde su propia raíz. Al colgarlas de {raiz} bajan un nivel, así que cada una de sus búsquedas gasta una comparación más. Las de {raiz} gastan una. En total, una por cada búsqueda del tramo.';
const POR_QUE_DIAGONALES = 'Para calcular un tramo hacen falta sus ramas, que siempre son tramos más cortos. Por eso se empieza por los cortos: nunca falta un dato.';
const CUAL_GANA = { t: 'Toca el tramo del {de} al {a}. Con lo que ya hay en la tabla, ¿qué raíz saldrá más barata?' };
const CUAL_CUESTA_MENOS = {
	t: 'Debajo de cada valor están sus búsquedas por su nivel. Sumando todo, ¿qué árbol gasta menos comparaciones?',
	opciones: ['El de la tabla', 'El otro', 'Gastan lo mismo']
};

export default {
	// ---- Los datos ----
	'poner.nuevo': { t: 'Entra {valor}, que se busca {veces} {veces|vez|veces}. Los valores se guardan ordenados de menor a mayor.' },
	'poner.cambia': { t: '{valor} se buscaba {antes} {antes|vez|veces}; ahora, {veces}.' },
	'poner.igual': { t: '{valor} ya estaba apuntado con {veces} {veces|vez|veces}: no cambia nada.' },
	lleno: { t: 'Caben {maximo} valores como mucho, para que la tabla se pueda leer. Quita alguno antes de poner otro.' },
	'quitar.sale': { t: '{valor} sale de la lista: ya no se buscará.' },
	'quitar.no': { t: '{valor} no está entre los valores: no hay nada que quitar.' },
	'caduca.tabla': { t: 'Los datos van a cambiar y la tabla se calculó con los de antes: ya no vale y se borra.' },
	'caduca.todo': {
		t: 'Los datos van a cambiar. La tabla y el árbol se hicieron con los de antes: ya no valen y se borran.',
		porque: 'Este árbol es el mejor solo para unas búsquedas concretas. Con otras, el mejor puede tener una forma distinta.'
	},
	repite: { t: 'Estos datos ya tenían su tabla. Se borra todo lo calculado para repetir las cuentas desde el principio.' },
	vaciar: { t: 'Fuera todos los valores.' },
	vacio: { t: 'No hay ningún valor. Pon alguno, diciendo cuántas veces se busca.' },

	// ---- La tabla ----
	'inicio.coste': {
		t: 'En un árbol, encontrar un valor cuesta una comparación por nivel. Queremos el árbol que gaste menos entre todas las búsquedas.',
		porque: 'Un valor que se busca 6 veces y está en el segundo nivel gasta 12 comparaciones. El coste de un árbol es la suma de lo que gastan todos sus valores.'
	},
	'inicio.tabla': {
		t: 'Cada casilla es un tramo de valores seguidos: del que dice su fila al que dice su columna. Guardará el coste de su mejor árbol.',
		porque: 'En un árbol de búsqueda, lo que cuelga a cada lado de la raíz es siempre un tramo de valores seguidos. Por eso basta con estudiar tramos.'
	},
	solos: { t: 'Un tramo de un solo valor no deja elegir: él es la raíz. Cada búsqueda gasta una comparación, así que el coste es el número de veces que se busca.' },
	diagonal: { t: 'Ahora, los tramos de {largo} valores: la diagonal siguiente. Sus ramas serán más cortas, y esas casillas ya están rellenas.', porque: POR_QUE_DIAGONALES },
	'diagonal.ultima': { t: 'Queda una casilla: el tramo entero, con todos los valores. Es la que dirá cuál es el mejor árbol.', porque: POR_QUE_DIAGONALES },
	'prueba.sinIzquierda': {
		t: 'Del {de} al {a}, con {raiz} arriba: a la izquierda no queda nada, la rama derecha cuesta {der} y las {peso} búsquedas pasan por {raiz}. Suma {total}.',
		porque: POR_QUE_SUMAR
	},
	'prueba.dosRamas': {
		t: 'Del {de} al {a}, con {raiz} arriba: la rama izquierda cuesta {izq}, la derecha {der}, y las {peso} búsquedas pasan por {raiz}. Suma {total}.',
		porque: POR_QUE_SUMAR
	},
	'prueba.sinDerecha': {
		t: 'Del {de} al {a}, con {raiz} arriba: la rama izquierda cuesta {izq}, a la derecha no queda nada y las {peso} búsquedas pasan por {raiz}. Suma {total}.',
		porque: POR_QUE_SUMAR
	},
	gana: { t: 'De las {n} sumas, la menor es {total}. La casilla guarda ese coste y la raíz que lo consigue: {raiz}.' },
	'gana.empate': { t: 'La suma menor, {total}, sale con {varias}. Sirve cualquiera de esas raíces: apuntamos la primera, {raiz}.' },
	tramo: {
		t: 'Del {de} al {a} se prueban igual las {n} raíces posibles. La más barata es {raiz}, con un coste de {total}.',
		porque: 'No basta con mirar cuál se busca más: también cuenta lo que cuesten las dos ramas que deja a los lados.',
		pregunta: CUAL_GANA
	},
	'tramo.empate': { t: 'Del {de} al {a} se prueban igual las {n} raíces posibles. Con {varias} sale lo mismo, {total}: apuntamos la primera, {raiz}.' },
	fin: {
		t: 'La casilla del tramo entero tiene la respuesta: el mejor árbol gasta {coste} {coste|comparación|comparaciones} y su raíz es {raiz}.',
		porque: 'Se han tenido en cuenta todas las formas posibles sin dibujarlas una a una: cada tramo se resolvió una sola vez y su resultado se reutilizó.'
	},

	// ---- El árbol ----
	'armar.sinTabla': { t: 'Para armar el árbol hacen falta las raíces que se apuntan en la tabla. Primero hay que calcularla.' },
	'armar.raiz': { t: 'La casilla del tramo entero dice que la raíz es {raiz}: va arriba. Debajo se apuntan sus búsquedas por su nivel.' },
	'armar.hijo': {
		t: 'A la {lado} de {padre} van los valores del {de} al {a}. Su casilla dice que la raíz es {hijo}: ese cuelga de {padre}.',
		porque: 'La mejor manera de colocar ese tramo ya se calculó antes. Solo hay que leerla.',
		pregunta: { t: 'A la {lado} de {padre} van los valores del {de} al {a}. Según la tabla, ¿cuál cuelga de {padre}?' }
	},
	'armar.solo': { t: 'A la {lado} de {padre} solo queda {hijo}: cuelga ahí.' },
	'armar.fin': { t: 'Árbol completo. Sumando las búsquedas de cada valor por su nivel {coste|sale|salen} {coste}: justo lo que decía la tabla.' },

	// ---- Comparar ----
	'comparar.sinArbol': { t: 'Aún no hay árbol con el que comparar. Calcula la tabla y después ármalo.' },
	'comparar.uno': { t: 'Con un solo valor, {valor}, solo existe un árbol: no hay nada que comparar.' },
	'otro.bajo': { t: 'El segundo es lo más bajo posible: arriba va {raiz}, que reparte los demás por igual o casi, y lo mismo en cada rama. No mira cuánto se busca cada valor.' },
	'otro.voraz': { t: 'El segundo sigue la idea más tentadora: arriba el más buscado, {raiz}, y en cada rama, lo mismo.', porque: 'Si varios empatan como los más buscados, se pone arriba el primero de ellos.' },
	'otro.fila': { t: 'El segundo es el que sale al insertar los valores de menor a mayor: cada uno cuelga a la derecha del anterior.' },
	'comparar.caro': {
		t: 'El segundo árbol gasta {suyo} comparaciones y el de la tabla, {mio}. {ahorro|Se ahorra|Se ahorran} {ahorro}.',
		pregunta: CUAL_CUESTA_MENOS
	},
	'comparar.donde': {
		t: 'Ningún valor ahorra más que {valor}, que se busca {veces} {veces|vez|veces}: en el árbol de la tabla está en el nivel {aqui} y en el otro, en el {alli}.',
		porque: 'Subir un valor obliga a bajar otros. Compensa cuando los que suben ahorran más comparaciones de las que gastan de más los que bajan.'
	},
	'comparar.empata': {
		t: 'Tienen formas distintas, pero los dos gastan {coste} comparaciones. El mejor árbol no siempre es único.',
		pregunta: CUAL_CUESTA_MENOS
	},
	'comparar.mismo': { t: 'Es el mismo árbol, con {coste} comparaciones: esta vez, esa manera de repartir los valores ya daba el mejor.' }
};
