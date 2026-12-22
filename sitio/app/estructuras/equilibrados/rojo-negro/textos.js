const TIO = { t: 'Hay dos rojos seguidos: {nodo} y {padre}. ¿Qué lo arregla?', opciones: ['Pintar: el tío es rojo', 'Dos giros: forman un triángulo', 'Un giro: están en línea'] };
const HERMANO = {
	t: 'A un camino le falta un negro y el hermano es {hermano}. ¿En qué caso estamos?',
	opciones: ['El hermano es rojo', 'El hermano es negro, sin hijos rojos', 'El sobrino cercano es rojo', 'El sobrino lejano es rojo']
};
const LADO = { t: '¿Por dónde sigue {valor}?', opciones: ['Por la izquierda', 'Por la derecha'] };

export default {
	'vacio': { t: 'El árbol está vacío.' },
	'vaciar': { t: 'Se quitan todos los nodos: la raíz pasa a ser nula.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. Elimina alguno para seguir.' },

	'bajar.izq': { t: '{valor} es menor que {actual}: seguimos por la izquierda.', pregunta: LADO },
	'bajar.der': { t: '{valor} no es menor que {actual}: seguimos por la derecha.', pregunta: LADO },

	'insertar.raizVacia': { t: 'El árbol estaba vacío: {valor} entra como raíz, y la raíz siempre es negra.', caso: 'Primer nodo' },
	'insertar.rojo': {
		t: '{valor} se cuelga de {padre} y nace rojo.',
		porque: 'Un nodo rojo no cambia la cuenta de negros de ningún camino. Lo peor que puede pasar es que queden dos rojos seguidos, y eso tiene arreglo cerca.'
	},
	'insertar.padreNegro': { t: '{padre}, el padre de {nodo}, es negro: no hay dos rojos seguidos y no hay nada que arreglar.' },
	'insertar.raizRoja': {
		t: 'El rojo ha subido hasta la raíz, {nodo}. Se pinta de negro.', caso: 'La raíz',
		porque: 'Pintar la raíz añade un negro a todos los caminos a la vez, así que siguen empatados.'
	},
	'insertar.fin': { t: '{valor} ya está dentro y todas las reglas se cumplen.' },

	'ins1.ver': {
		t: '{nodo} y su padre {padre} son rojos, y el tío {tio} también. No hace falta girar.', caso: 'Tío rojo', pregunta: TIO,
		porque: 'El abuelo es negro y tiene dos hijos rojos: puede ceder su negro a los dos sin que cambie la cuenta de ningún camino.'
	},
	'ins1.pinta': {
		t: '{padre} y {tio} pasan a negro, y {abuelo} pasa a rojo. El problema puede haber subido hasta {abuelo}.', caso: 'Tío rojo'
	},
	'ins2.ver': {
		t: '{nodo}, {padre} y {abuelo} forman un triángulo y el tío es negro. Primero hay que ponerlos en línea.', caso: 'Triángulo', pregunta: TIO,
		porque: 'Si se girase el abuelo directamente, {nodo} cambiaría de lado y los dos rojos seguirían juntos.'
	},
	'ins2.gira': { t: 'Se gira {padre} hacia la {lado}: {nodo} sube y los tres quedan en línea.', caso: 'Triángulo' },
	'ins3.ver': {
		t: '{nodo}, {padre} y {abuelo} están en línea y el tío es negro. Un solo giro lo resuelve.', caso: 'En línea', pregunta: TIO
	},
	'ins3.pinta': { t: 'Se intercambian los colores: {padre} será negro y {abuelo}, rojo.', caso: 'En línea' },
	'ins3.gira': {
		t: 'Se gira {abuelo} hacia la {lado}: {padre} queda arriba, en negro, con dos hijos rojos.', caso: 'En línea',
		porque: 'Donde había un negro arriba sigue habiendo un negro arriba. Por eso lo que hay por encima no se entera y el arreglo termina aquí.'
	},

	'buscar.si': { t: '{nodo} está en el árbol. Han bastado {veces} comparaciones.' },
	'buscar.no': { t: 'Aquí ya no hay nadie: {valor} no está en el árbol.' },

	'eliminar.elegido': { t: 'Encontrado: {nodo}, que es {color}. Vamos a quitarlo.' },
	'eliminar.dosHijos': {
		t: '{nodo} tiene dos hijos. Se busca su predecesor: el mayor de los menores. Un paso a la izquierda, hasta {izq}…', caso: 'Dos hijos',
		porque: 'El predecesor es el único valor, junto con el sucesor, que puede ocupar ese sitio sin desordenar el árbol. Y nunca tiene dos hijos.'
	},
	'eliminar.predecesor': { t: '…y a la derecha mientras se pueda: {nodo}.', caso: 'Dos hijos' },
	'eliminar.copia': { t: 'El valor {nodo} se copia arriba. Ahora hay que quitar el nodo de abajo, que es más fácil.', caso: 'Dos hijos' },
	'eliminar.unHijo': {
		t: 'El hijo {hijo} ocupa el sitio de {nodo} y se pinta de negro.', caso: 'Un hijo',
		porque: 'Si un nodo tiene un solo hijo, ese hijo es rojo por fuerza. Al pintarlo de negro devuelve el negro que se iba.'
	},
	'eliminar.hojaRoja': { t: '{nodo} era rojo y no tenía hijos: se quita sin más. Ningún camino pierde un negro.', caso: 'Hoja roja' },
	'eliminar.hojaNegra': {
		t: 'Al quitar {nodo}, a ese camino le falta un negro. El hueco queda marcado como doble negro.', caso: 'Hoja negra',
		porque: 'El doble negro es una deuda: recuerda que ahí debería contarse un negro más. Todo lo que sigue sirve para saldarla.'
	},
	'eliminar.fin': { t: '{valor} ya no está y todas las reglas se cumplen.' },
	'eliminar.vacio': { t: '{valor} era el único nodo: el árbol queda vacío.' },

	'del0.raiz': {
		t: 'El doble negro ha llegado a la raíz, {nodo}. Se olvida y listo.', caso: 'La raíz',
		porque: 'Al quitarle un negro a la raíz, todos los caminos pierden uno a la vez y siguen empatados.'
	},
	'del1.ver': {
		t: 'El hermano, {hermano}, es rojo. Este caso no salda la deuda, pero la convierte en uno de los otros.', caso: 'Hermano rojo', pregunta: HERMANO
	},
	'del1.gira': { t: '{hermano} y {padre} cambian colores y {hermano} sube. Ahora el hueco tiene un hermano negro.', caso: 'Hermano rojo' },
	'del2.ver': {
		t: 'El hermano, {hermano}, es negro y no tiene hijos rojos: en este nivel no hay ningún rojo que pintar.', caso: 'Sin sobrinos rojos', pregunta: HERMANO
	},
	'del2.padreRojo': {
		t: '{hermano} pasa a rojo y {padre}, que era rojo, a negro. La deuda queda saldada.', caso: 'Sin sobrinos rojos',
		porque: 'Los dos lados ceden un negro, y el padre lo pone para ambos.'
	},
	'del2.sube': { t: '{hermano} pasa a rojo. {padre} ya era negro, así que ahora es él quien debe un negro.', caso: 'Sin sobrinos rojos' },
	'del3.ver': {
		t: 'El sobrino rojo, {cercano}, está en el lado cercano al hueco. Hay que llevarlo al lejano.', caso: 'Sobrino cercano', pregunta: HERMANO,
		porque: 'Es el mismo problema del triángulo: girando ya, el rojo acabaría en el lado equivocado.'
	},
	'del3.gira': { t: '{cercano} sube sobre {hermano} e intercambian colores. El rojo ya está en el lado lejano.', caso: 'Sobrino cercano' },
	'del4.ver': { t: 'El hermano, {hermano}, es negro y su hijo lejano, {lejano}, es rojo. Aquí se salda la deuda.', caso: 'Sobrino lejano', pregunta: HERMANO },
	'del4.gira': {
		t: '{hermano} sube con el color que tenía {padre}, y sus dos hijos quedan en negro.', caso: 'Sobrino lejano',
		porque: 'El camino al que le faltaba un negro ahora pasa por {padre}, que es negro. En los demás no cambia nada.'
	},

	'recorrer.visita': { t: 'Primero todo lo que hay a su izquierda; después, {nodo}.' },
	'recorrer.fin': { t: 'Los valores han salido de menor a mayor, sin ordenar nada.' }
};
