const PREGUNTA_VUELTA = opciones => ({
	t: 'El lado izquierdo de {nodo} tiene distancia {dIzq} y el derecho, {dDer}. ¿Qué toca?',
	opciones
});
const CAMBIAR_O_NO = ['Cambiar sus hijos de lado', 'Dejarlos donde están'];

export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún mínimo que mirar ni que sacar.' },
	'vaciar': { t: 'Se vacía el montículo. No queda ningún nodo.' },
	'lleno': { t: 'No cabe ninguno más: este dibujo admite {maximo} valores. Saca alguno antes.' },
	'lleno.unir': { t: 'No caben: ya hay {hay} y {llegan|llega|llegan} {llegan}, y este dibujo admite {maximo} valores en total.' },
	'consultar': {
		t: 'El mínimo es {raiz}. Está siempre en la raíz, así que basta con mirarla.',
		porque: 'Ningún padre es mayor que sus hijos. Siguiendo esa regla desde la raíz, nadie puede ser menor que ella.'
	},

	'insertar.primero': {
		t: 'No había nada: {valor} es la raíz. El 1 de su esquina es su distancia hasta el hueco más cercano.',
		porque: 'La distancia cuenta los nodos que hay desde uno, incluido él, hasta el primer sitio libre por debajo. Quien no tiene hijos tiene el hueco justo debajo: distancia 1. El propio hueco cuenta 0.'
	},
	'insertar.llega': {
		t: 'Llega {valor}. Un nodo solo ya es un montículo, así que insertarlo es fusionar los dos.',
		porque: 'Aquí todo se hace con una misma operación, la fusión: insertar es fusionar con un montículo de un nodo, y sacar el mínimo es fusionar los dos lados que deja.'
	},

	'unir.llega': { t: 'Llega otro montículo ya hecho, con {cuantos} {cuantos|valor|valores} y {raiz} en su raíz. Hay que convertir los dos en uno.' },
	'unir.vacio': { t: 'Aquí no había nada, así que no hay que fusionar: el que llega, con {raiz} en su raíz, se queda tal cual.' },

	'extraer.raiz': { t: 'Va a salir {raiz}: es la raíz y, por tanto, el mínimo.' },
	'extraer.unico': { t: '{sale} era el único valor. El montículo queda vacío.' },
	'extraer.soloIzquierdo': {
		t: 'Ha salido {sale}, que solo tenía hijo izquierdo. {izq} pasa a ser la raíz y no hay nada que fusionar.',
		porque: 'Lo que cuelga de cualquier nodo es, por sí solo, un montículo correcto.'
	},
	'extraer.quedan': {
		t: 'Ha salido {sale} y sus dos lados quedan sueltos. Cada uno es ya un montículo, con raíces {izq} y {der}: toca fusionarlos.',
		porque: 'Lo que cuelga de cualquier nodo cumple las mismas reglas que el árbol entero. No hay que arreglar cada lado, solo juntarlos.'
	},

	'compara': {
		t: 'Se comparan las raíces de los dos trozos sueltos, {uno} y {otro}. La menor es {menor}: le toca ir encima.',
		porque: 'Cada raíz es el mínimo de su trozo. La menor de las dos es, entonces, el mínimo de todo lo que falta por unir.',
		pregunta: { t: 'Los trozos sueltos tienen {uno} y {otro} en la raíz. ¿Cuál pasa ahora a la parte unida?', opciones: ['{uno}', '{otro}'] }
	},
	'compara.empate': { t: 'Las raíces de los dos trozos sueltos valen lo mismo, {uno}. Puede ir encima cualquiera; se toma la del primero.' },

	'arriba.conDerecho': {
		t: '{nodo} es la raíz de la unión y conserva su lado izquierdo. Su lado derecho, que empieza en {der}, se suelta: falta unirlo.',
		porque: 'Se baja por la derecha porque es el lado corto. Lo de la izquierda, por muy largo que sea, no se mira. El signo «?» dice que su distancia está por calcular.'
	},
	'arriba.sinDerecho': {
		t: '{nodo} es la raíz de la unión. No tiene hijo derecho, así que a su derecha hay sitio para el otro trozo.',
		porque: 'El signo «?» dice que su distancia está por calcular: depende de lo que se cuelgue debajo.'
	},
	'cuelga.conDerecho': {
		t: '{nodo} se cuelga a la derecha de {padre} con su lado izquierdo. Su lado derecho, que empieza en {der}, se suelta: falta unirlo.',
		porque: 'Se sigue bajando solo por la derecha, el lado corto. Lo de la izquierda no se mira.'
	},
	'cuelga.sinDerecho': { t: '{nodo} se cuelga a la derecha de {padre}. No tiene hijo derecho, así que a su derecha hay sitio para el otro trozo.' },
	'resto': {
		t: 'Solo queda suelto el trozo de {resto}. Ya no hay con qué compararlo: se cuelga entero a la derecha de {padre}.',
		porque: 'Ese trozo ya era un montículo correcto y su raíz no es menor que {padre}.'
	},

	'vuelta.empieza': {
		t: 'Queda subir revisando los «?». Los números son distancias hasta el hueco más cercano, y la de la izquierda nunca puede ser menor que la de la derecha.',
		porque: 'La distancia de un nodo dice cuántos hay desde él, contándolo, hasta el primer hueco por debajo: sin hijos es 1, y un hueco cuenta 0. Los lados derechos han crecido y quizá alguno ya no sea el corto. Se empieza por abajo porque la distancia de un padre sale de las de sus hijos.'
	},
	'vuelta.deja': {
		t: 'Subiendo, toca {nodo}: distancia {dIzq} a la izquierda y {dDer} a la derecha. Está bien así. La suya es una más que la de la derecha: {d}.',
		porque: 'El hueco más cercano se alcanza por el lado de menor distancia, que es el derecho. Basta con sumar el propio nodo.',
		pregunta: PREGUNTA_VUELTA(CAMBIAR_O_NO)
	},
	'vuelta.cambia': {
		t: 'Subiendo, toca {nodo}: distancia {dIzq} a la izquierda y {dDer} a la derecha. El lado corto ha quedado a la izquierda: hay que intercambiar los dos.',
		porque: 'La próxima fusión volverá a bajar por la derecha. Dejando ahí siempre el lado de menor distancia, el camino será corto.',
		pregunta: PREGUNTA_VUELTA(CAMBIAR_O_NO)
	},
	'vuelta.sinIzquierdo': {
		t: 'Subiendo, toca {nodo}: a la izquierda hay un hueco, distancia 0, y a la derecha está {der}, distancia {dDer}. Hay que cambiarlos de lado.',
		porque: 'El hueco es lo más corto que puede haber, así que su sitio es la derecha: la próxima fusión que baje por aquí acabará enseguida.',
		pregunta: PREGUNTA_VUELTA(CAMBIAR_O_NO)
	},
	'vuelta.cambiados': {
		t: 'Los dos lados de {nodo} se cambian enteros. Su distancia es una más que la de la derecha: {d}.',
		porque: 'Entre hermanos no hay ningún orden, así que cambiarlos de lado nunca estropea el montículo. Solo se mueven dos enlaces.'
	},
	'vuelta.pasa': {
		t: '{hijo} pasa a la izquierda de {nodo}, con todo lo suyo. A la derecha queda un hueco, así que la distancia de {nodo} es {d}.',
		porque: 'Entre hermanos no hay ningún orden, así que cambiar de lado nunca estropea el montículo.'
	},
	'fusion.fin': {
		t: 'Ya es un solo montículo de {total} valores, con {raiz} en la raíz. Bajando siempre por la derecha solo hay {largo} {largo|nodo|nodos}.',
		porque: 'Si por la derecha hay 3 nodos, el hueco más cercano está a distancia 3 y los tres primeros niveles están llenos: al menos 7 nodos. Por eso ese camino crece tan despacio, y la fusión solo baja por ahí.'
	}
};
