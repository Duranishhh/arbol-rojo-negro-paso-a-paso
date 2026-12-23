export default {
	'vacia': { t: 'La lista está vacía: cabeza y cola son nulas.' },
	'vaciar': { t: 'Cabeza y cola pasan a ser nulas. Los nodos quedan sin nadie que los señale.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que borrar alguno.' },

	'insertar.nuevo': { t: 'Se reserva un nodo para {valor}. Sus dos enlaces empiezan siendo nulos.' },
	'insertar.unico': { t: '{valor} es el único nodo: cabeza y cola lo señalan a la vez.', caso: 'Lista vacía' },
	'insertar.suAnterior': {
		t: 'El anterior de {valor} es {a}.',
		porque: 'Se empieza por los enlaces del nodo nuevo porque todavía no lo señala nadie: tocarlos no puede estropear la lista.'
	},
	'insertar.suSiguiente': { t: 'El siguiente de {valor} es {b}.' },
	'insertar.vecinoDerecho': {
		t: 'Ahora {b} deja de mirar atrás a su vecino antiguo: su anterior pasa a ser {valor}.',
		porque: 'Son dos enlaces distintos, uno en cada sentido. Si solo se cambia uno, la lista se lee bien hacia un lado y mal hacia el otro.'
	},
	'insertar.vecinoIzquierdo': { t: 'Por último, el siguiente de {a} pasa a ser {valor}. Con este cuarto enlace ya forma parte de la lista.', caso: 'En medio' },
	'insertar.nuevaCabeza': { t: 'Delante no hay nadie, así que la cabeza pasa a ser {valor}.', caso: 'Al inicio' },
	'insertar.nuevaCola': {
		t: 'El siguiente de {vecino} pasa a ser {valor}, y la cola también lo señala.', caso: 'Al final',
		porque: 'Gracias al puntero a la cola no hay que recorrer la lista: insertar al final cuesta lo mismo que al principio.'
	},

	'posicion.extremo': { t: 'La posición {posicion} es un extremo: se llega directamente con el puntero de la {extremo}.' },
	'posicion.desdeCabeza': {
		t: 'La posición {posicion} de {tamano} está más cerca de la cabeza: se sale desde ahí.',
		porque: 'Con enlaces en los dos sentidos se puede elegir el extremo más próximo y recorrer, como mucho, la mitad.',
		pregunta: { t: 'Hay que llegar a la posición {posicion} de {tamano}. ¿Por dónde conviene empezar?', opciones: ['Por la cabeza', 'Por la cola'] }
	},
	'posicion.desdeCola': {
		t: 'La posición {posicion} de {tamano} está más cerca de la cola: se sale desde ahí, hacia atrás.',
		porque: 'Con enlaces en los dos sentidos se puede elegir el extremo más próximo y recorrer, como mucho, la mitad.',
		pregunta: { t: 'Hay que llegar a la posición {posicion} de {tamano}. ¿Por dónde conviene empezar?', opciones: ['Por la cabeza', 'Por la cola'] }
	},
	'posicion.avanza': { t: 'Un salto más: {actual}, en la posición {i}.' },

	'buscar.igual': { t: 'Comparamos {valor} con {actual}: son iguales.' },
	'buscar.distinto': { t: 'Comparamos {valor} con {actual}: no es. Seguimos por su enlace siguiente.' },
	'buscar.si': { t: '{valor} está en la lista. Se ha encontrado tras {pasos} {pasos|comparación|comparaciones}.' },
	'buscar.no': { t: 'El siguiente es nulo: hemos llegado al final y {valor} no está.', porque: 'No se puede saltar a mitad de una lista. Para saber que algo no está hay que mirarlos todos.' },

	'eliminar.finalDirecto': {
		t: 'El último, {ultimo}, se alcanza con el puntero cola, y él mismo sabe quién va antes.',
		porque: 'En una lista simple habría que recorrerla entera para encontrar al penúltimo. Este es el gran motivo para guardar el enlace anterior.'
	},
	'eliminar.elegido': { t: 'Vamos a quitar {nodo}. Basta con que sus vecinos dejen de señalarlo.' },
	'eliminar.unico': { t: '{nodo} era el único: cabeza y cola pasan a ser nulas.', caso: 'Queda vacía' },
	'eliminar.saltaDerecha': { t: 'El siguiente de {a} salta por encima de {nodo} y pasa a ser {b}.', caso: 'En medio' },
	'eliminar.saltaIzquierda': {
		t: 'Y el anterior de {b} pasa a ser {a}. Ya nadie señala a {nodo}.',
		porque: 'Aquí el orden da igual: los enlaces de {nodo} no se tocan, así que en ningún momento se pierde el camino.'
	},
	'eliminar.nuevaCabeza': { t: 'La cabeza pasa a {vecino}, cuyo anterior ahora es nulo.', caso: 'La cabeza' },
	'eliminar.nuevaCola': { t: 'La cola pasa a {vecino}, cuyo siguiente ahora es nulo.', caso: 'La cola' },
	'eliminar.fin': { t: 'Se libera la memoria de {nodo}. {tamano|Queda|Quedan} {tamano} {tamano|nodo|nodos}.' },

	'recorrer.visita': { t: 'Visitamos {actual} y seguimos por su enlace {sentido}.' },
	'recorrer.fin': { t: 'El enlace es nulo: fin del recorrido. Han salido {valores}.' },

	'invertir.trivial': { t: 'Con menos de dos nodos, al derecho y al revés es lo mismo.' },
	'invertir.nodo': {
		t: 'En {nodo} se intercambian los dos enlaces: lo que era siguiente ahora es anterior.',
		porque: 'Los nodos no se mueven de sitio en la memoria. Solo cambia hacia dónde apunta cada uno.'
	},
	'invertir.extremos': { t: 'También se cambian los extremos: la cabeza es {cabeza} y la cola, {cola}.' },
	'invertir.fin': { t: 'La lista se lee ahora al revés: {valores}.' }
};
