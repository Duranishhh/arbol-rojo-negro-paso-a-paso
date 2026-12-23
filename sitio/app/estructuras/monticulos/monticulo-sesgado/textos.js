const quienQueda = { t: '{uno} y {otro} son las raíces que se comparan. ¿Cuál queda por encima?', opciones: ['{uno}', '{otro}'] };

export default {
	'vacio': { t: 'El montículo está vacío: no hay ningún valor que mirar ni que sacar.' },
	'vaciar': { t: 'El montículo queda vacío, sin ningún valor.' },
	'consultar': {
		t: 'El menor es {raiz}. Está siempre en la raíz, así que basta con mirarla.',
		porque: 'Ningún padre es mayor que sus hijos. Siguiendo esa regla desde arriba, nadie puede ser menor que la raíz.'
	},

	'insertar.lleno': { t: 'No cabe otro: este dibujo admite {maximo} valores. Saca alguno antes de insertar.' },
	'insertar.primero': { t: 'No había nada con lo que compararlo: {valor} es la raíz y el único nodo.' },
	'insertar.nuevo': {
		t: 'Llega {valor}, que por sí solo ya es un montículo de un nodo. Insertarlo es fusionar los dos: convertirlos en uno.',
		porque: 'Aquí todo se hace con la misma pieza. Insertar es fusionar con un montículo de un nodo, y sacar el menor es fusionar los dos que quedan sueltos.'
	},

	'extraer.raiz': { t: 'El menor está siempre en la raíz: sale {raiz}.' },
	'extraer.unico': { t: '{raiz} era el único valor. El montículo queda vacío.' },
	'extraer.unHijo': { t: '{raiz} solo tenía un hijo, {hijo}, que pasa a ser la raíz. No hay nada que fusionar.' },
	'extraer.dos': {
		t: 'Sin {raiz} quedan dos montículos sueltos, con raíces {izq} y {der}. Hay que fusionarlos en uno.',
		porque: 'Cada subárbol ya cumplía la regla por su cuenta, así que cada uno es un montículo entero.'
	},

	'fusionar.lleno': { t: 'Juntos sumarían {total} valores y este dibujo admite {maximo}. Prueba con menos, o saca alguno antes.' },
	'fusionar.vacio': { t: 'El nuestro estaba vacío: el que llega, con raíz {otro}, se queda tal como está.' },
	'fusionar.llega': { t: 'Llega otro montículo, con {cuantos} {cuantos|valor|valores} y {otro} en la raíz. Hay que hacer uno solo con los dos.' },

	'fusion.menorRaiz': {
		t: 'Comparamos las dos raíces, {uno} y {otro}. La menor es {menor}: será la raíz del resultado.',
		porque: 'Cada raíz es el menor valor de su montículo. La menor de las dos es, por tanto, el menor de todos.',
		pregunta: quienQueda
	},
	'fusion.empateRaiz': { t: 'Las dos raíces valen {menor}. Da igual cuál quede arriba: ponemos la del primer montículo como raíz del resultado.' },
	'fusion.menor': {
		t: 'Comparamos {uno} con {otro}. El menor, {menor}, ocupa el hueco a la izquierda de {padre}, con lo que tenga debajo.',
		porque: 'Lo que cuelga de {padre} no puede ser menor que él, y todo lo que falta por fusionar cumple eso. De ahí se elige el menor.',
		pregunta: quienQueda
	},
	'fusion.empate': { t: 'Los dos valen {menor}. Da igual cuál vaya antes: el del primer montículo ocupa el hueco a la izquierda de {padre}.' },
	'fusion.separa': {
		t: 'Soltamos {der}, el hijo derecho de {menor}, con lo que tenga debajo. Ahora le toca fusionarse con {rival}.',
		porque: 'La fusión baja siempre por la derecha. Por eso lo que cuesta depende de cuántos nodos hay bajando solo por ese lado: el camino derecho.'
	},
	'fusion.cruza': {
		t: '{izq}, el hijo izquierdo de {menor}, pasa a la derecha. Deja libre la izquierda para lo que salga de la fusión.',
		porque: 'Se hace siempre, sin medir nada. Lo que crece va a la izquierda, y la próxima fusión bajará por la derecha, donde está lo que ahora no ha crecido.'
	},
	'fusion.resto': {
		t: '{padre} no tenía hijo derecho que soltar: {resto} se queda sin rival y ocupa el hueco tal como está.',
		porque: 'La fusión termina aquí. Por dentro de {resto} no se cambia nada de lado: eso solo les pasa a los nodos que han ganado una comparación.',
		pregunta: { t: '{padre} no tenía hijo derecho que soltar. ¿Qué pasa con {resto}?', opciones: ['Ocupa el hueco tal como está', 'Se compara con {der}', 'Ocupa el hueco y cambia sus hijos de lado'] }
	},
	'fusion.hoja': {
		t: '{padre} no tiene hijos que cambiar de lado: {resto} se cuelga a su izquierda tal como está.',
		porque: 'La fusión termina aquí. Por dentro de {resto} no se cambia nada de lado: eso solo les pasa a los nodos que han ganado una comparación.'
	},
	'fusion.fin': { t: 'Ya hay un solo montículo, con {cuantos} valores y {raiz} en la raíz. Su camino derecho, el que baja siempre por la derecha, tiene {largo} {largo|nodo|nodos}.' }
};
