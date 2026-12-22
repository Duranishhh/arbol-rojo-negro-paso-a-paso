const OTRAS_CUBETAS = ['Mirar en las demás cubetas', 'Nada más: no está en la tabla'];
const ORDEN = { t: 'La cadena va de menor a mayor y ahora toca {actual}. ¿Qué hacemos con {clave}?', opciones: ['Seguir por la cadena', 'Parar aquí'] };
const LADO = { t: '¿Por dónde sigue {clave} al llegar a {actual}?', opciones: ['Por la izquierda', 'Por la derecha'] };
const MITAD = 'Todo lo que cuelgue del otro lado queda descartado de golpe, sin mirarlo. Ahí está la ventaja frente a una cadena.';
const COLISION = 'Dos claves distintas pueden dar el mismo resto, y no es un error. La cadena sirve para eso: las que coinciden viven juntas y no se pierde ninguna.';
const colision = donde => `{clave} no estaba, pero su cubeta ya está ocupada: es una colisión. Se crea su nodo, que irá ${donde}.`;

const GIROS = { t: 'El árbol se ha torcido. ¿Cuántos giros hacen falta para enderezarlo?', opciones: ['Uno: la rama larga baja recta', 'Dos: la rama larga hace un codo'] };
const MISMO_ORDEN = 'Cambia quién cuelga de quién, pero de izquierda a derecha las claves siguen en el mismo orden.';
/** Un giro en el que, además, algo cambia de padre. */
const conMedio = ({ t, ...resto }) => ({
	...resto, t: `${t} {medio} cambia de padre: ahora cuelga de {baja}.`,
	porque: 'Todo lo que hay en la rama de {medio} va, en orden, entre {sube} y {baja}. Por eso cabe justo en el hueco que le queda a {baja}.'
});
const GIRO = { t: 'Un giro lo endereza: {sube} sube y {baja} pasa a colgar de ella.', caso: 'Un giro', porque: MISMO_ORDEN, pregunta: GIROS };
const GIRO_PREVIO = {
	t: 'Hacen falta dos giros. En el primero, {sube} sube y {baja} pasa a colgar de ella.', caso: 'Dos giros', pregunta: GIROS,
	porque: 'La rama larga hace un codo. Con un solo giro el codo cambiaría de lado y la rama seguiría igual de larga: primero hay que ponerla recta.'
};
const GIRO_FINAL = { t: 'El segundo giro lo endereza: {sube} sube y {baja} pasa a colgar de ella.', caso: 'Dos giros', porque: MISMO_ORDEN };

export default {
	'calculo': {
		t: 'El resto de dividir {clave} entre {m} es {i}: a {clave} le toca la cubeta {i}.',
		porque: 'El resto siempre está entre 0 y {ultima}, así que siempre hay una cubeta para él. Y la misma clave da siempre el mismo resto: para volver a encontrarla basta con repetir la cuenta.',
		pregunta: { t: 'La tabla tiene {m} cubetas, de la 0 a la {ultima}. ¿A cuál va {clave}?' }
	},
	'vaciar': { t: 'Todas las cubetas quedan vacías. El arreglo sigue teniendo el mismo tamaño.' },

	// ---- Recorrer una cadena ----
	'comparar.distinta': { t: '{actual} no es {clave}. Seguimos por su enlace.' },
	'comparar.ultima': { t: '{actual} no es {clave}, y su enlace es nulo: aquí se acaba la cadena.' },
	'orden.menor': { t: '{actual} es menor que {clave}, y la cadena va de menor a mayor: hay que seguir.', pregunta: ORDEN },
	'orden.ultima': { t: '{actual} es menor que {clave}, pero su enlace es nulo: aquí se acaba la cadena.' },
	'orden.mayor': {
		t: '{actual} ya es mayor que {clave}. Más adelante solo puede haber claves aún mayores: no hace falta seguir.', pregunta: ORDEN,
		porque: 'Este es el premio por mantener el orden: para saber que una clave no está ya no hay que llegar siempre al final.'
	},

	// ---- Insertar ----
	'insertar.mirar': {
		t: 'La cubeta {i} no está vacía. Antes de añadir {clave} hay que comprobar que no esté ya dentro.',
		porque: 'En una tabla cada clave aparece una sola vez. Si se añadiera sin mirar, al borrarla quedaría la otra copia y parecería que sigue ahí.',
		pregunta: { t: 'A {clave} le toca la cubeta {i}, que no está vacía. ¿Qué va primero?', opciones: ['Añadirla: en una cadena siempre cabe', 'Comprobar que no esté ya'] }
	},
	'insertar.repetida': {
		t: '{clave} ya estaba en la tabla: no se añade otra vez.', caso: 'Clave repetida',
		porque: 'En un diccionario cada clave lleva un dato, como un nombre con su teléfono. En ese caso, ahora se cambiaría el dato viejo por el nuevo.'
	},
	'insertar.vacia': { t: 'La cubeta {i} está vacía, así que {clave} no puede estar repetida. Se crea su nodo.', caso: 'Cubeta vacía' },
	'insertar.colision': { t: colision('al principio de la cadena'), caso: 'Colisión', porque: COLISION },
	'insertar.antesDe': { t: colision('justo antes de {b}'), caso: 'Colisión', porque: COLISION },
	'insertar.alFinal': { t: colision('al final, detrás de {a}'), caso: 'Colisión', porque: COLISION },
	'insertar.apunta': {
		t: 'Primero el enlace del nodo nuevo: el siguiente de {clave} es {b}.',
		porque: 'Si se cambiara antes el otro enlace, nadie señalaría ya a {b}, y se perdería desde ahí hasta el final de la cadena.',
		pregunta: { t: '{clave} tiene que quedar delante de {b}. ¿Qué enlace se pone primero?', opciones: ['El de {clave}, hacia {b}', 'El que ahora llega a {b}, hacia {clave}'] }
	},
	'insertar.unica': { t: 'La cubeta {i} pasa a señalar a {clave}, que de momento es la única de su cadena.' },
	'insertar.primera': {
		t: 'Ahora sí: la cubeta {i} pasa a señalar a {clave}, que ya es la primera de la cadena.',
		porque: 'Ponerla delante cuesta dos enlaces, mida lo que mida la cadena.'
	},
	'insertar.engancha': { t: 'El siguiente de {a} pasa a ser {clave}, que ya forma parte de la cadena.' },
	'carga.pasaDeUno': {
		t: 'Ya hay más claves que cubetas: {tamano} para {m}. La tabla no se desborda, pero las cadenas se alargan.', caso: 'Carga mayor que 1',
		porque: 'El factor de carga dice cuántas claves tocan por cubeta, de media. Cuanto más crece, más se parece buscar aquí a buscar en una lista. Por eso las tablas de verdad se mudan a un arreglo mayor cuando se llenan demasiado.'
	},
	'cubeta.llena': { t: 'El dibujo admite {maximo} claves por cubeta, así que {clave} se queda fuera. En memoria no habría límite.' },

	// ---- Añadir varias ----
	'cargar.nueva': { t: '{clave} da resto {i}: entra en la cubeta {i}.' },
	'cargar.convertida': { t: '{clave} da resto {i}. Con ella, la cadena de la cubeta {i} llega al límite y se convierte en un árbol.' },
	'cargar.girada': { t: '{clave} da resto {i}: entra en el árbol de la cubeta {i}. Se tuerce, y se endereza con giros.' },
	'cargar.repetida': { t: '{clave} ya estaba en la cubeta {i}: no se añade otra vez.' },
	'cargar.llena': { t: 'En la cubeta {i} no cabe {clave}: este dibujo no da para más claves juntas.' },
	'cargar.fin': {
		t: 'Listo. Claves por cubeta, de media: {carga}. Comparaciones en la peor búsqueda: {peor}.',
		porque: 'Que la media sea baja no garantiza nada para una clave concreta. Si el reparto es malo, una cubeta puede llevarse casi todas.'
	},

	// ---- Buscar ----
	'buscar.vacia': {
		t: 'La cubeta {i} está vacía: {clave} no está en la tabla, y se sabe sin comparar nada.', caso: 'Cubeta vacía',
		porque: 'Si {clave} se hubiera guardado, la misma cuenta la habría traído a esta cubeta. No puede estar en ninguna otra.',
		pregunta: { t: 'A {clave} le toca la cubeta {i}, que está vacía. ¿Y ahora?', opciones: OTRAS_CUBETAS }
	},
	'buscar.no': {
		t: '{clave} no está en la tabla. Comparaciones: {veces}. Claves guardadas: {tamano}.', caso: 'No está',
		porque: 'Si {clave} se hubiera guardado, estaría en la cubeta {i}. Las demás ni se miran.',
		pregunta: { t: 'En la cubeta {i} no ha aparecido {clave}. ¿Y ahora?', opciones: OTRAS_CUBETAS }
	},
	'buscar.si': {
		t: '{nodo} está en la tabla. Comparaciones: {veces}. Claves guardadas: {tamano}.', caso: 'Encontrada',
		porque: 'La cuenta lleva directamente a la cubeta. Solo se compara con las claves que han caído en la misma.'
	},

	// ---- Eliminar ----
	'eliminar.encontrada': { t: 'Aquí está {nodo}. Para sacarla, quien la señala tiene que saltársela.' },
	'eliminar.unica': {
		t: 'No había nadie más en la cadena: el enlace de la cubeta {i} pasa a ser nulo, y la cubeta queda vacía.', caso: 'La única',
		pregunta: { t: 'Hay que sacar {nodo}, la única de su cadena. ¿Qué enlace cambia?', opciones: ['El de la cubeta', 'El de {nodo}'] }
	},
	'eliminar.primera': {
		t: 'La cubeta {i} pasa a señalar a {b}, que era la segunda.', caso: 'La primera',
		porque: 'A la primera de la cadena no la señala otro nodo, sino la propia cubeta. Olvidarlo es el fallo más común al borrar.',
		pregunta: { t: 'Hay que sacar {nodo}, la primera de la cadena. ¿Qué enlace cambia?', opciones: ['El de la cubeta', 'El de {nodo}'] }
	},
	'eliminar.intermedia': {
		t: 'El siguiente de {a} pasa a ser {b}: el enlace salta por encima de {nodo}.', caso: 'En medio',
		pregunta: { t: 'Hay que sacar {nodo}, que está entre {a} y {b}. ¿Qué enlace cambia?', opciones: ['El de la cubeta', 'El de {a}', 'El de {nodo}'] }
	},
	'eliminar.ultima': {
		t: 'El siguiente de {a} pasa a ser nulo: ahora {a} es la última.', caso: 'La última',
		pregunta: { t: 'Hay que sacar {nodo}, la última de la cadena. ¿Qué enlace cambia?', opciones: ['El de la cubeta', 'El de {a}', 'El de {nodo}'] }
	},
	'eliminar.fin': { t: 'Nadie señala ya a {nodo} y su nodo se libera. Claves que quedan en la tabla: {tamano}.' },

	// ---- Cubetas con árbol ----
	'arbol.alFinal': {
		t: colision('al final, detrás de {a}'), caso: 'Colisión',
		porque: 'La comprobación ya ha recorrido la cadena entera, así que engancharla al final no cuesta más. Es lo que hace el diccionario de Java.'
	},
	'arbol.limite': {
		t: 'La cadena de la cubeta {i} ha llegado a {limite} claves. Si siguiera creciendo, buscar aquí sería cada vez más lento.', caso: 'De cadena a árbol',
		porque: 'El límite de {limite} es el de este dibujo. En Java, por ejemplo, la cadena tiene que pasar de 8 claves y la tabla ser de 64 cubetas o más.'
	},
	'arbol.convertir': {
		t: 'Se ordenan las claves y la del medio, {raiz}, queda arriba. A su izquierda cuelgan las menores; a su derecha, las mayores.', caso: 'De cadena a árbol',
		porque: 'Con cada mitad se hace lo mismo. En una cadena, cada comparación descarta una clave. En un árbol así descarta de golpe más o menos la mitad de las que quedan.'
	},
	'arbol.mirar': { t: 'La cubeta {i} guarda un árbol. Se entra por su raíz y se baja comparando: menores a la izquierda, mayores a la derecha.' },
	'arbol.izquierda': { t: '{clave} es menor que {actual}: solo puede estar a su izquierda.', porque: MITAD, pregunta: LADO },
	'arbol.derecha': { t: '{clave} es mayor que {actual}: solo puede estar a su derecha.', porque: MITAD, pregunta: LADO },
	'arbol.no': { t: 'A la {lado} de {padre} no hay nadie: {clave} no está. Comparaciones: {veces}. Claves en esta cubeta: {total}.', caso: 'No está' },
	'arbol.cuelga': { t: 'A la {lado} de {padre} no hay nadie. Ese es el sitio de {clave}, y ahí se cuelga.' },
	'arbol.torcido': {
		t: 'El árbol se ha torcido: por la {lado} de {nodo} hay dos niveles más que por el otro lado.',
		porque: 'Un árbol torcido acaba pareciéndose a una cadena, y se perdería lo ganado. Se endereza con giros: un nodo sube y el que tenía encima pasa a colgar de él.'
	},
	'arbol.giro': GIRO,
	'arbol.giro.medio': conMedio(GIRO),
	'arbol.giroPrevio': GIRO_PREVIO,
	'arbol.giroPrevio.medio': conMedio(GIRO_PREVIO),
	'arbol.giroFinal': GIRO_FINAL,
	'arbol.giroFinal.medio': conMedio(GIRO_FINAL),
	'arbol.encontrada': { t: 'Aquí está {nodo}. Hay que sacarla sin que el árbol pierda el orden.' },
	'arbol.quitaHoja': { t: '{nodo} no tenía a nadie debajo: {padre} deja de señalarla y ya está.', caso: 'Sin hijos' },
	'arbol.quitaUnHijo': { t: '{nodo} solo tenía una clave debajo, {hijo}, que sube a ocupar su sitio.', caso: 'Un hijo' },
	'arbol.sucesora': {
		t: '{nodo} tiene claves a los dos lados. Su sitio lo ocupará {sucesora}, la menor de las que tiene a la derecha.', caso: 'Dos hijos',
		porque: 'Es la siguiente en orden: mayor que todas las de la izquierda y menor que todas las demás de la derecha. Por eso puede ponerse ahí sin desordenar nada.',
		pregunta: { t: 'Hay que sacar {nodo}, que tiene claves a los dos lados. ¿Cuál puede ocupar su sitio sin desordenar nada?' }
	},
	'arbol.quitaDosHijos': { t: '{sucesora} ocupa el sitio de {nodo}, y todo sigue en orden.', caso: 'Dos hijos' },
	'arbol.quitaDosHijos.medio': { t: '{sucesora} ocupa el sitio de {nodo}, y {huerfana}, que colgaba de {sucesora}, ocupa el que ella deja libre.', caso: 'Dos hijos' },
	'arbol.volver': {
		t: 'Claves que quedan en la cubeta: {cuantas}. Con tan pocas un árbol no compensa, y vuelve a ser una cadena.', caso: 'De árbol a cadena',
		porque: 'El límite para volver es más bajo que el límite para convertirse. Si fueran iguales, meter y sacar una misma clave obligaría a rehacer la cubeta cada vez.'
	}
};
