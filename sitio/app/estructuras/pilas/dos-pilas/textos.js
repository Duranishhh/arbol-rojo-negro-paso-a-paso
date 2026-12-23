const HACIA_DONDE = { t: 'A la pila {pila} le queda sitio. ¿Hacia dónde se mueve su cima?', opciones: ['Hacia la derecha', 'Hacia la izquierda'] };

export default {
	// ---- Apilar ----
	'llega.comun': {
		t: 'Llega {valor} para la pila {pila}. Cabe si entre las dos cimas queda alguna casilla.',
		porque: 'No hace falta contar los valores ni recorrer el arreglo: basta con comparar las dos cimas.'
	},
	'llega.propia': {
		t: 'Llega {valor} para la pila {pila}. Cabe si queda alguna casilla en su mitad.',
		porque: 'Basta con ver si la cima de {pila} ha llegado ya a la pared. La otra mitad no cuenta, esté como esté.'
	},
	'avanza.A': {
		t: 'Queda sitio. La cima de A pasa a la casilla de su derecha, la {posicion}.',
		porque: 'La cima señala el valor que está encima de la pila. Primero se mueve y después se guarda; al revés, se escribiría encima de ese valor.',
		pregunta: HACIA_DONDE
	},
	'avanza.B': {
		t: 'Queda sitio. La cima de B pasa a la casilla de su izquierda, la {posicion}.',
		porque: 'La base de B está en la última casilla, así que B solo puede crecer hacia el principio. Hacia la derecha solo encontraría sus propios valores o el final del arreglo.',
		pregunta: HACIA_DONDE
	},
	'avanza.A.primera': {
		t: 'La pila A está vacía: su cima marca {antes}, justo antes del arreglo. Pasa a la casilla {posicion}, que será la base de A.', caso: 'Pila vacía',
		pregunta: HACIA_DONDE
	},
	'avanza.B.primera': {
		t: 'La pila B está vacía: su cima marca {antes}, justo después del arreglo. Pasa a la casilla {posicion}, la última, que será la base de B.', caso: 'Pila vacía',
		porque: 'Es como una pila normal vista en un espejo. Como empiezan en extremos opuestos, las dos crecen hacia el centro.',
		pregunta: HACIA_DONDE
	},
	'guarda': { t: '{valor} se guarda en la casilla {posicion}. Ahora es la cima de {pila}.' },
	'guarda.pasaDeLaMitad': {
		t: '{valor} se guarda en la casilla {posicion}. La pila {pila} ya ocupa más de la mitad del arreglo, y no pasa nada: el hueco es de las dos.', caso: 'Pasa de la mitad',
		porque: 'Con una mitad fija para cada pila, {valor} ya no habría cabido. Aquí el sitio se lo queda la que lo necesita.'
	},
	'guarda.seTocan': {
		t: '{valor} se guarda en la casilla {posicion}, la última que quedaba libre. Las dos cimas son vecinas: el arreglo está lleno.', caso: 'Se tocan',
		porque: 'Esa es toda la comprobación. Si la casilla siguiente a la cima de A es la cima de B, no cabe nadie más, tenga cada pila los valores que tenga.'
	},
	'guarda.llenaSuMitad': { t: '{valor} se guarda en la casilla {posicion}. Con él, la mitad de {pila} queda llena.', caso: 'Mitad llena' },

	// ---- No cabe ----
	'lleno.juntas': {
		t: 'Las dos cimas son vecinas: no queda ni una casilla libre en todo el arreglo. {valor} se queda fuera.', caso: 'Desbordamiento',
		porque: 'Querer meter algo donde no cabe se llama desbordamiento. Con las pilas enfrentadas solo ocurre cuando de verdad no queda sitio.',
		pregunta: { t: 'La cima de {pila} tendría que pasar a la casilla de al lado, y ahí está la cima de {otra}. ¿Qué pasa con {valor}?', opciones: ['Ocupa el sitio de {vecina}', 'Se queda fuera'] }
	},
	'lleno.unaSola': {
		t: 'No queda ni una casilla libre: el arreglo entero es de una sola pila. {valor} se queda fuera.', caso: 'Desbordamiento'
	},
	'lleno.mitad': {
		t: 'La mitad de {pila} está llena y {valor} se queda fuera. En la otra mitad {libres|queda|quedan} {libres} {libres|casilla|casillas} {libres|libre|libres}, pero {libres|es|son} de {otra}.', caso: 'Desbordamiento con sitio libre',
		porque: 'Al repartir el arreglo de antemano hay que adivinar cuánto crecerá cada pila. Si una se queda corta, lo que le sobra a la otra no le sirve.',
		pregunta: { t: 'La mitad de {pila} está llena, y en la de {otra} todavía hay sitio. ¿Entra {valor}?', opciones: ['Sí, en una casilla libre de {otra}', 'No, se queda fuera'] }
	},
	'lleno.mitades': { t: 'La mitad de {pila} está llena, y la de {otra} también. {valor} se queda fuera.', caso: 'Desbordamiento' },

	// ---- Desapilar ----
	'sale': {
		t: 'Sale {valor}, la cima de {pila}: de los que hay en ella, el último que entró. La otra pila no cambia.',
		pregunta: { t: 'Hay que sacar un valor de la pila {pila}. ¿Cuál sale?' }
	},
	'suelta.comun': {
		t: 'La cima de {pila} vuelve a la casilla {posicion}, donde está {cima}. La casilla que deja libre la puede usar cualquiera de las dos.',
		porque: 'Para liberar una casilla basta con mover la cima. No hace falta borrar {valor}; aquí se ve vacía para que el hueco quede claro.'
	},
	'suelta.propia': {
		t: 'La cima de {pila} vuelve a la casilla {posicion}, donde está {cima}. La casilla que deja libre solo la puede usar {pila}.',
		porque: 'Para liberar una casilla basta con mover la cima. No hace falta borrar {valor}; aquí se ve vacía para que el hueco quede claro.'
	},
	'queda.vacia': { t: 'La cima de {pila} vuelve a marcar {marca}, que no es ninguna casilla. La pila {pila} está vacía.', caso: 'Queda vacía' },
	'vacia': {
		t: 'La cima de {pila} marca {marca}, que no es ninguna casilla: la pila {pila} está vacía y no hay nada que sacar.', caso: 'Subdesbordamiento',
		porque: 'Querer sacar algo de una pila vacía se llama subdesbordamiento. Hay que mirarlo siempre antes.'
	},
	'vacia.peroLaOtraNo': {
		t: 'La pila {pila} está vacía: su cima marca {marca}, que no es ninguna casilla. No sale nada, aunque en {otra} sí haya valores.', caso: 'Subdesbordamiento',
		porque: 'Comparten el arreglo, pero son dos pilas distintas: cada una solo saca lo que se metió en ella. Querer sacar algo de una pila vacía se llama subdesbordamiento.',
		pregunta: { t: 'Se pide sacar un valor de {pila}, que está vacía. ¿Qué sale?', opciones: ['{ajeno}, la cima de {otra}', 'Nada'] }
	},

	// ---- Mirar y vaciar ----
	'mirar.dos': { t: 'En la cima de A está {a}, y en la de B, {b}. Mirarlos no los saca.' },
	'mirar.una': { t: 'En la cima de {pila} está {cima}. La pila {otra} está vacía.' },
	'mirar.ninguna': { t: 'Las dos pilas están vacías: no hay nada en ninguna cima.' },
	'vaciar': {
		t: 'Las dos cimas quedan en su punto de partida: la de A marca −1, y la de B, {ultima}. Todo el arreglo queda libre.',
		porque: 'Basta con recolocar las dos cimas, haya los valores que haya.'
	},
	'vaciar.nada': { t: 'Las dos pilas ya estaban vacías: no hay nada que quitar.' }
};
