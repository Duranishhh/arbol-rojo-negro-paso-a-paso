export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún valor con el que trabajar.' },
	'vaciar': { t: 'Se vacía el montículo. El arreglo queda libre para empezar de nuevo.' },

	'insertar.lleno': { t: 'No cabe otro: este dibujo admite {maximo} valores. Saca alguno antes de insertar.' },
	'insertar.final': {
		t: 'El {valor} entra en la primera posición libre, la {posicion}.',
		porque: 'Ningún nodo recibe hijos hasta que los anteriores tienen ya {d}. Así no quedan huecos y el árbol cabe en un arreglo, sin guardar enlaces.'
	},
	'insertar.fin': {
		t: '{valor} ya está en su sitio. Ha costado {hechas} {hechas|comparación|comparaciones} y el árbol tiene {niveles} {niveles|nivel|niveles}.',
		porque: 'Al subir se hace una sola comparación por nivel. Cuantos más hijos por nodo, menos niveles hay y más barato es insertar.'
	},

	'subir.gana': {
		t: 'Comparamos {hijo} con su padre, {padre}: es menor, así que tiene que subir.',
		porque: 'El padre se calcula: a la posición {desde} se le quita 1 y se divide entre {d}, sin decimales. Sale la posición {posicion}.',
		pregunta: { t: 'Toca comparar {hijo} con su padre, {padre}. ¿Qué hará {hijo}?', opciones: ['Sube', 'Se queda donde está'] }
	},
	'subir.para': {
		t: 'Comparamos {hijo} con su padre, {padre}: no es menor, así que se queda aquí.',
		porque: 'Si hay alguno más arriba, es menor o igual que {padre}, así que tampoco habría que cambiarlo con él. Entre hermanos no hay orden, y por eso no se comparan.',
		pregunta: { t: 'Toca comparar {hijo} con su padre, {padre}. ¿Qué hará {hijo}?', opciones: ['Sube', 'Se queda donde está'] }
	},
	'subir.cambio': { t: '{hijo} y {padre} cambian de sitio. Ahora {hijo} está en la posición {posicion}.' },
	'subir.raiz': { t: '{valor} está en la raíz, el nodo de arriba: ya no tiene padre con quien compararse.' },

	'extraer.raiz': {
		t: 'Va a salir {raiz}, el valor de la raíz: en todo el montículo no hay ninguno menor.',
		porque: 'Cada padre es menor o igual que sus hijos. Subiendo de hijo a padre desde cualquier sitio, los valores nunca crecen, y todos los caminos acaban en la raíz.'
	},
	'extraer.unico': { t: '{raiz} era el único valor. El montículo queda vacío.' },
	'extraer.ultimo': {
		t: 'Sale {raiz} y el último valor, {ultimo}, ocupa su lugar en la raíz.',
		porque: 'Quitar la última posición es lo único que no deja un hueco en medio. A cambio, {ultimo} viene de abajo y quizá tenga que volver a bajar.',
		pregunta: { t: 'Al salir {raiz}, ¿qué valor se pone primero en la raíz?', opciones: ['{segundo}, el menor de los que quedan', '{ultimo}, el que está en la última posición'] }
	},
	'extraer.fin': {
		t: 'Ha salido {raiz} y la raíz es ahora {primero}. Recolocar {ultimo} ha costado {hechas} {hechas|comparación|comparaciones}.',
		porque: 'Al bajar, en cada nivel se miran todos los hijos del nodo. Más hijos por nodo dan menos niveles, pero cada nivel sale más caro.'
	},

	'bajar.hijos': {
		t: 'Los hijos de {dato} son {hijos}. Buscamos el menor de ellos; de momento, {primero}.',
		porque: 'Los hijos también se calculan. Para la posición {i}: se multiplica por {d} y se suma 1. El primero está en la posición {posicion} y los demás van seguidos.'
	},
	'bajar.unico': {
		t: '{dato} solo tiene un hijo, {hijo}: no hay que elegir entre varios.',
		porque: 'El árbol se llena de izquierda a derecha, así que el último padre puede tener menos hijos que los demás.'
	},
	'bajar.mejora': { t: '{otro} es menor que {antes}: el menor de los hijos, de momento, es {otro}.' },
	'bajar.sigue': { t: '{otro} no es menor que {antes}: el menor de los hijos sigue siendo {antes}.' },
	'bajar.pierde': {
		t: '{hijo} es menor que {dato}: tienen que cambiar de sitio.',
		porque: 'Un padre no puede ser mayor que sus hijos. Si hay varios, sube el menor: así los demás quedan debajo de un valor que no los supera.',
		pregunta: { t: 'El {cuantos|único hijo|menor de los hijos} es {hijo} y su padre es {dato}. ¿Qué hará {dato}?', opciones: ['Baja y sube {hijo}', 'Se queda donde está'] }
	},
	'bajar.para': {
		t: '{hijo} no es menor que {dato}: {dato} se queda aquí.',
		porque: '{cuantos|Es su único hijo, así que la regla ya se cumple|Es el menor de los hijos, así que los demás tampoco son más pequeños}. Más abajo todo estaba ya en regla.',
		pregunta: { t: 'El {cuantos|único hijo|menor de los hijos} es {hijo} y su padre es {dato}. ¿Qué hará {dato}?', opciones: ['Baja y sube {hijo}', 'Se queda donde está'] }
	},
	'bajar.cambio': { t: '{hijo} sube y {dato} baja a la posición {posicion}.' },
	'bajar.hoja': { t: '{dato} no tiene hijos ahí: no puede bajar más.' },

	'rebajar.falta': { t: 'El {valor} no está en el montículo, así que no hay nada que rebajar.' },
	'rebajar.no': {
		t: '{nuevo} no es menor que {dato}: esto solo sirve para rebajar, así que no se cambia nada.',
		porque: 'Un valor rebajado solo puede tener que subir. Si creciera, habría que bajarlo mirando a todos sus hijos.'
	},
	'rebajar.sitio': {
		t: 'Localizamos {dato}: está en la posición {posicion}.',
		porque: 'Un montículo no sirve para buscar. En la práctica se apunta aparte la posición de cada valor, para no mirarlos todos.'
	},
	'rebajar.cambia': { t: 'El {antes} se rebaja a {dato}. Hacia abajo todo sigue en regla; falta comprobar hacia arriba.' },
	'rebajar.fin': { t: '{dato} ya está en su sitio. Rebajarlo ha costado {hechas} {hechas|comparación|comparaciones}.' },

	'construir.copia': { t: '{cuantos|Se copia el valor|Se copian los valores} en el arreglo, tal como {cuantos|viene|vienen}. Aún no sabemos si {cuantos|cumple|cumplen} la regla.' },
	'construir.trivial': { t: 'Con un solo valor, {valor}, ya es un montículo: no hay padres ni hijos que comparar.' },
	'construir.hojas': {
		t: 'Hay {hojas} {hojas|valor|valores} sin hijos, que no {hojas|puede|pueden} bajar. El último que tiene hijos es {dato}.',
		porque: 'Empezando por el último padre, cuando toca un nodo todo lo que tiene debajo ya está arreglado.'
	},
	'construir.padre': { t: 'Toca la posición {posicion}: comprobamos si {dato} tiene que bajar.' },
	'construir.fin': {
		t: 'La raíz era la última: ya es un montículo y su menor valor es {primero}. Ha costado {hechas} {hechas|comparación|comparaciones}.',
		porque: 'La mayoría de los valores están abajo del todo y apenas bajan. Por eso, con muchos valores, sale más barato que insertarlos de uno en uno en el peor caso.'
	}
};
