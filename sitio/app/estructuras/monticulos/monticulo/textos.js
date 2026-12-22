export default {
	'vacio': { t: 'El montículo está vacío: no hay nada que mirar ni que sacar.' },
	'vaciar': { t: 'Se vacía el montículo. El arreglo queda libre para empezar de nuevo.' },
	'consultar': {
		t: 'El {extremo} es {raiz}. Está siempre en la raíz, así que basta con mirarla.',
		porque: 'Cada padre gana a sus hijos. Siguiendo esa regla hacia arriba, nadie puede ganar a la raíz.'
	},

	'insertar.lleno': { t: 'No cabe otro: este dibujo admite {maximo} valores. Saca alguno antes de insertar.' },
	'insertar.final': {
		t: 'El {valor} entra en la primera posición libre, la {posicion}.',
		porque: 'Un montículo no puede tener huecos: es un árbol completo que se llena por niveles, de izquierda a derecha. Por eso cabe en un arreglo sin guardar ningún enlace.'
	},
	'insertar.fin': { t: '{valor} ya está en su sitio y el montículo vuelve a cumplir sus reglas. En la raíz queda {primero}.' },

	'subir.gana': {
		t: 'Comparamos {hijo} con su padre, {padre}: es {orden}, así que tiene que subir.',
		porque: 'La regla dice que el padre nunca pierde frente a sus hijos. Aquí se rompe, y se arregla cambiándolos de sitio.',
		pregunta: { t: 'Llega {hijo} y su padre es {padre}. ¿Qué toca?', opciones: ['Se intercambian', 'Se queda donde está'] }
	},
	'subir.para': {
		t: 'Comparamos {hijo} con su padre, {padre}: no es {orden}, así que se queda aquí.',
		porque: 'Si no gana a su padre, tampoco gana a ninguno de los de más arriba, porque el padre ya les perdía a todos ellos.',
		pregunta: { t: 'Llega {hijo} y su padre es {padre}. ¿Qué toca?', opciones: ['Se intercambian', 'Se queda donde está'] }
	},
	'subir.cambio': { t: '{hijo} y {padre} cambian de sitio. Ahora {hijo} está en la posición {posicion}.' },
	'subir.raiz': { t: '{valor} ha llegado a la raíz: ya no tiene padre con quien compararse.' },

	'extraer.raiz': { t: 'Sale {raiz}, que es el {extremo}. Al quitarlo queda un hueco en la raíz.' },
	'extraer.unico': { t: '{raiz} era el único valor. El montículo queda vacío.' },
	'extraer.ultimo': {
		t: 'El último valor, {ultimo}, ocupa el hueco de la raíz.',
		porque: 'Quitar el último es lo único que no deja huecos en medio. El precio es que {ultimo} seguramente no merece estar arriba, y habrá que bajarlo.'
	},
	'extraer.fin': { t: 'Ha salido {raiz} y en la raíz queda {primero}. Las reglas se cumplen de nuevo.' },

	'bajar.hijos': {
		t: 'De los dos hijos, {izq} y {der}, el {orden} es {mejor}. Ese es el candidato a subir.',
		porque: 'Si subiera el otro, quedaría por encima de {mejor} y la regla se rompería justo ahí.',
		pregunta: { t: 'Los hijos son {izq} y {der}. ¿Cuál es el candidato a subir?', opciones: ['{izq}', '{der}'] }
	},
	'bajar.pierde': { t: '{hijo} es {orden} que {dato}: hay que cambiarlos de sitio.' },
	'bajar.para': { t: '{hijo} no es {orden} que {dato}: la regla ya se cumple y no hace falta bajar más.' },
	'bajar.cambio': { t: '{dato} baja a la posición {posicion} y {hijo} sube.' },
	'bajar.hoja': { t: '{dato} no tiene hijos: ha llegado abajo del todo.' },

	'construir.copia': { t: 'Se copian los {cuantos} valores tal como vienen. Todavía no es un montículo.' },
	'construir.trivial': { t: 'Con un solo valor ya es un montículo.' },
	'construir.hojas': {
		t: 'Los que no tienen hijos ya cumplen la regla por sí solos. El último padre está en la posición {posicion}.',
		porque: 'La mitad de los nodos son hojas y no cuestan nada. Por eso construirlo así es lineal, mientras que insertar uno a uno no lo es.'
	},
	'construir.padre': { t: 'Toca la posición {posicion}: se baja {dato} hasta que gane a sus hijos.' },
	'construir.fin': { t: 'Al llegar a la raíz, todo el arreglo es un montículo. El {extremo} es {primero}.' },

	'ordenar.trivial': { t: 'Con menos de dos valores no hay nada que ordenar.' },
	'ordenar.inicio': { t: 'La raíz es el {extremo}. La idea es sacarla una y otra vez y guardarla al final del arreglo.' },
	'ordenar.saca': {
		t: '{fuera} pasa a la posición {posicion}, su sitio definitivo. El último ocupa la raíz.',
		porque: 'Cada valor que sale deja libre justo la casilla que hace falta para guardarlo. No se necesita otro arreglo.'
	},
	'ordenar.fin': { t: 'Ya no queda montículo: el arreglo está ordenado {sentido}.' }
};
