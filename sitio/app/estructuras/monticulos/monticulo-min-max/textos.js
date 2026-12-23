const PASO_ABUELO = { t: '{valor} se compara con su abuelo, {abuelo}: los dos están en niveles de {tipo}. ¿Qué toca?', opciones: ['Se cambian de sitio', '{valor} se queda donde está'] };
const PASO_CARRIL = {
	t: '{valor} acaba de entrar en un nivel de {tipo}, y su padre es {padre}. ¿En qué niveles le toca buscar su sitio?',
	opciones: ['En los de mínimos', 'En los de máximos']
};
const PASO_BAJAR = { t: 'Quizá {dato} no esté en su sitio. ¿Con quién se cambia?' };
const PASO_EXTRA = { t: 'El nuevo padre de {dato} es {padre}, en un nivel de {contrario}. ¿Hay que tocarlo?', opciones: ['Sí: {dato} es {orden} y se cambian', 'No: el padre está bien donde está'] };
const PASO_INTERVALO = {
	t: 'Llega {valor}, y el nodo padre va de {a} a {b}. ¿Qué toca?',
	opciones: ['Se queda donde está', 'Sube por la izquierda, con los mínimos', 'Sube por la derecha, con los máximos']
};
const PASO_LADO = { t: '{valor} se compara con {otro}, el extremo {lado} del nodo padre. ¿Qué toca?', opciones: ['Se cambian de sitio', '{valor} se queda donde está'] };
const PASO_BAJA_LADO = { t: '{dato} ocupa el extremo {lado} de su nodo. ¿Qué toca?' };
const PASO_DENTRO = { t: '{dato} ha caído en el mismo nodo que {otro}. ¿Está cada uno en su lado?', opciones: ['No: hay que cambiarlos', 'Sí, se quedan así'] };

const PORQUE_SIN_HUECOS = 'Quitar el último es lo único que no deja huecos en medio. El precio es que quizá {ultimo} no deba estar tan arriba, y entonces habrá que bajarlo.';
const PORQUE_CERCA = 'Cada nieto es el {orden} de su propia rama, y un hijo que no tiene hijos está solo en la suya. Así que el {orden} de todo lo que hay debajo está entre ellos: no hace falta mirar más abajo.';

export default {
	'vacio': { t: 'El montículo está vacío: no hay ni menor ni mayor.' },
	'vaciar': { t: 'Se vacía el montículo. El arreglo queda libre para empezar de nuevo.' },
	'uno': { t: 'Solo hay un valor, {valor}: es el menor y también el mayor.' },
	'fin': { t: 'Las reglas se cumplen. A mano quedan los dos extremos: el menor, {menor}, y el mayor, {mayor}.' },

	'consultar.dos': { t: 'El menor está en la raíz: {menor}. El mayor es el otro, {mayor}, su único hijo.' },
	'consultar.niveles': {
		t: 'El menor está en la raíz: {menor}. El mayor está justo debajo: es el mayor de los dos hijos, {mayor}.',
		porque: 'Los dos hijos de la raíz forman el primer nivel de máximos, y cada uno es el mayor de su rama. Basta con compararlos entre sí.',
		pregunta: { t: 'La raíz tiene el menor. ¿Dónde hay que mirar para saber cuál es el mayor?', opciones: ['En las hojas, una por una', 'En los dos hijos de la raíz', 'En la última posición'] }
	},
	'consultar.raiz': {
		t: 'Los dos están en la raíz: el menor, {menor}, a la izquierda, y el mayor, {mayor}, a la derecha.',
		porque: 'Cada nodo abarca a los que tiene debajo, así que la raíz los abarca a todos.'
	},

	// ---- Insertar -------------------------------------------------------------

	'insertar.lleno': { t: 'No cabe otro: este dibujo admite {maximo} valores. Saca alguno antes de insertar.' },
	'insertar.primero': { t: 'El montículo estaba vacío. Mientras esté solo, {valor} es el menor y también el mayor.' },
	'insertar.final': {
		t: '{valor} entra en la primera posición libre, la {posicion}, que cae en un nivel de {tipo}.',
		porque: 'Los niveles se turnan. En uno de mínimos, cada valor es el menor de su rama; en uno de máximos, el mayor de la suya.'
	},
	'padre.cambia': {
		t: '{valor} es {orden} que su padre, {padre}, que está en un nivel de {contrario}. Tiene que quitarle el sitio.', caso: 'Cambia de niveles',
		porque: 'Los niveles de {tipo} ya cumplían su regla con {padre} debajo. Con {valor}, que es todavía {orden}, la siguen cumpliendo. Solo queda mirar los de {contrario}.', pregunta: PASO_CARRIL
	},
	'padre.cambio': { t: '{valor} y {padre} cambian de sitio. Desde aquí, {valor} solo puede subir por niveles de {contrario}.', caso: 'Cambia de niveles' },
	'padre.sigue': {
		t: '{valor} no es {orden} que su padre, {padre}, que está en un nivel de {contrario}. Solo queda mirar los de {tipo}, de abuelo en abuelo.', caso: 'Sigue en sus niveles',
		porque: 'Los niveles de {contrario} ya cumplían su regla con {padre} debajo. Como {valor} no es {orden} que él, la siguen cumpliendo.', pregunta: PASO_CARRIL
	},
	'abuelo.gana': { t: '{valor} es {orden} que su abuelo, {abuelo}, que está en el siguiente nivel de {tipo}. Tiene que subir.', pregunta: PASO_ABUELO },
	'abuelo.cambio': {
		t: '{valor} y {abuelo} cambian de sitio. Al que hay entre los dos no se le toca.',
		porque: 'El del medio es de un nivel del otro tipo. Ya estaba en orden con los dos, así que le da igual cuál quede encima y cuál debajo.'
	},
	'abuelo.para': { t: '{valor} no es {orden} que su abuelo, {abuelo}: se queda donde está.', porque: 'En los niveles de {tipo} de más arriba, nadie es {inverso} que {abuelo}. Así que {valor} tampoco es {orden} que ninguno de ellos.', pregunta: PASO_ABUELO },
	'abuelo.noHay': { t: 'Por encima de {valor} no hay más niveles de {tipo}: ha llegado a su sitio.' },

	// ---- Sacar ----------------------------------------------------------------

	'sacar.unico': { t: '{valor} era el único valor. El montículo queda vacío.' },
	'sacar.menor': { t: 'El menor está siempre en la raíz: sale {valor}.' },
	'sacar.mayor': {
		t: 'El mayor no está en la raíz: es uno de sus dos hijos, {a} o {b}. Sale {valor}.',
		porque: 'La raíz es un nivel de mínimos. El primer nivel de máximos es el siguiente, y cada uno de los dos que están ahí es el mayor de su rama.',
		pregunta: { t: 'Hay que sacar el mayor. ¿Quién sale?', opciones: ['{raiz}, el de la raíz', '{a}, el hijo izquierdo', '{b}, el hijo derecho'] }
	},
	'sacar.mayorUnHijo': { t: 'La raíz tiene el menor y un solo hijo, {valor}. Ese es el mayor, y sale.' },
	'sacar.sinHueco': { t: '{valor} ocupaba la última posición, así que al quitarlo no queda ningún hueco que tapar.' },
	'sacar.ultimo': { t: 'El último valor, {ultimo}, ocupa el hueco que ha dejado {valor}.', porque: PORQUE_SIN_HUECOS },

	'bajar.hoja': { t: '{dato} no tiene a nadie debajo: se queda aquí.' },
	'bajar.para': { t: 'Entre los {quienes} de {dato}, el {orden} es {mejor}, y no es {orden} que {dato}. Nadie tiene que moverse.', caso: 'No baja', porque: PORQUE_CERCA, pregunta: PASO_BAJAR },
	'bajar.para.solo': { t: 'Debajo de {dato} solo está su hijo {mejor}, que no es {orden}. Nadie tiene que moverse.', caso: 'No baja', pregunta: PASO_BAJAR },
	'bajar.hijo.solo': { t: 'Debajo de {dato} solo está su hijo {mejor}, que es {orden}. Tiene que ocupar su sitio.', caso: 'Gana un hijo', pregunta: PASO_BAJAR },
	'bajar.hijo': {
		t: 'Entre los {quienes} de {dato}, el {orden} es {mejor}, que es un hijo. Tiene que ocupar su sitio.', caso: 'Gana un hijo',
		porque: 'Si {mejor} tuviera hijos, habría ganado uno de ellos. Que haya ganado él quiere decir que debajo no queda nada por mirar.', pregunta: PASO_BAJAR
	},
	'bajar.nieto': { t: 'Entre los hijos y nietos de {dato}, el {orden} es {mejor}, que es un nieto. Tiene que ocupar su sitio.', caso: 'Gana un nieto', porque: PORQUE_CERCA, pregunta: PASO_BAJAR },
	'bajar.cambioHijo': { t: '{dato} baja y {mejor} sube. Debajo de {dato} ya no hay nada que revisar.' },
	'bajar.cambioNieto': { t: '{mejor} sube y {dato} baja dos niveles de golpe, sin pasar por el de en medio.' },
	'extra.mal': {
		t: 'Pero {dato} es {orden} que su nuevo padre, {padre}, que está en un nivel de {contrario}. Ahí tiene que mandar el {orden}: se cambian.', caso: 'Un cambio más',
		porque: 'Al saltar dos niveles, {dato} ha pasado por encima de {padre} sin compararse con él. Olvidar esta comprobación es el fallo más común.', pregunta: PASO_EXTRA
	},
	'extra.cambio': { t: '{dato} se queda en el nivel de {contrario}. Ahora hay que ver si {padre} tiene que seguir bajando.', caso: 'Un cambio más' },
	'extra.bien': { t: 'Su nuevo padre es {padre}, en un nivel de {contrario}. {dato} no es {orden} que él, así que ese nivel sigue bien.', porque: 'Al saltar dos niveles, {dato} ha pasado por encima de {padre} sin compararse con él. Hay que comprobarlo siempre.', pregunta: PASO_EXTRA },

	// ---- Construir ------------------------------------------------------------

	'construir.copia': { t: 'Se copian los {cuantos} valores tal como vienen. Los niveles ya se turnan, pero nadie ha mirado aún si cada valor está en su sitio.' },
	'construir.hojas': {
		t: 'Los que no tienen hijos no mandan sobre nadie: ahí no hay nada que arreglar. Se revisa cada padre, del último al primero. El último es {dato}.',
		porque: 'Yendo de atrás hacia delante, al llegar a cada padre todo lo que tiene debajo ya está en orden.'
	},
	'construir.padre': { t: 'Toca la posición {posicion}, en un nivel de {tipo}: hay que ver si {dato} tiene que bajar.' },

	// ---- Intervalos: insertar -------------------------------------------------

	'nodo.nuevo': {
		t: 'Todos los nodos tienen ya sus dos valores, así que {valor} estrena uno. Mientras esté solo, hace de mínimo y de máximo.',
		porque: 'Solo el último nodo puede estar a medias. Así el arreglo no tiene huecos.'
	},
	'nodo.completa': { t: 'El último nodo estaba a medias: {valor} entra junto a {otro}.' },
	'nodo.enOrden': { t: '{a} no es mayor que {b}: el menor ya está a la izquierda, como debe ser.' },
	'nodo.alReves': { t: '{b} es menor que {a}, y en cada nodo el menor va a la izquierda.' },
	'nodo.ordena': { t: 'Se cambian: {a} pasa a la izquierda y {b}, a la derecha.' },
	'intervalo.dentro': {
		t: 'El nodo padre va de {a} a {b}, y {valor} cabe ahí dentro: se queda donde está.', caso: 'Dentro',
		porque: 'La regla es que cada nodo quepa entre los dos extremos de su padre. Si cabe en el padre, cabe en todos los de más arriba, que abarcan lo mismo o más.', pregunta: PASO_INTERVALO
	},
	'intervalo.izquierda': {
		t: 'El nodo padre va de {a} a {b}, y {valor} se sale por la izquierda. Sube por ese lado, el de los mínimos.', caso: 'Se sale por la izquierda',
		porque: 'Los extremos izquierdos forman por su cuenta un montículo de mínimos. El lado derecho no se entera.', pregunta: PASO_INTERVALO
	},
	'intervalo.derecha': {
		t: 'El nodo padre va de {a} a {b}, y {valor} se sale por la derecha. Sube por ese lado, el de los máximos.', caso: 'Se sale por la derecha',
		porque: 'Los extremos derechos forman por su cuenta un montículo de máximos. El lado izquierdo no se entera.', pregunta: PASO_INTERVALO
	},
	'lado.cambio': { t: '{valor} sube al extremo {lado} del nodo padre y {otro} baja en su lugar.' },
	'lado.raiz': { t: '{valor} ha llegado a la raíz: es el {orden} de todos.' },
	'lado.gana': { t: '{valor} es {orden} que {otro}, el extremo {lado} del nodo padre. Sigue subiendo.', pregunta: PASO_LADO },
	'lado.para': { t: '{valor} no es {orden} que {otro}, el extremo {lado} del nodo padre. Se queda aquí.', pregunta: PASO_LADO },

	// ---- Intervalos: sacar ----------------------------------------------------

	'nodo.sale': { t: 'El {orden} está siempre en el extremo {lado} de la raíz: sale {valor}.' },
	'lado.pierde': { t: 'En los dos nodos hijos, los extremos {lado}s son {a} y {b}. El {orden} es {mejor}, que también es {orden} que {dato}: tiene que subir.', pregunta: PASO_BAJA_LADO },
	'lado.pierde.solo': { t: 'Debajo solo hay un nodo. Su extremo {lado} es {mejor}, {orden} que {dato}: tiene que subir.', pregunta: PASO_BAJA_LADO },
	'lado.aguanta': { t: 'En los dos nodos hijos, los extremos {lado}s son {a} y {b}. Ninguno es {orden} que {dato}: se queda aquí.', pregunta: PASO_BAJA_LADO },
	'lado.aguanta.solo': { t: 'Debajo solo hay un nodo. Su extremo {lado} es {mejor}, que no es {orden} que {dato}: se queda aquí.', pregunta: PASO_BAJA_LADO },
	'lado.baja': { t: '{mejor} sube y {dato} baja al extremo {lado} de ese nodo.' },
	'lado.baja.solo': { t: '{mejor} sube y {dato} baja a ese nodo, donde se queda solo: es sus dos extremos a la vez.' },
	'lado.hoja': { t: 'No hay más nodos debajo: {dato} se queda aquí.' },
	'dentro.mal': {
		t: 'En su nuevo nodo, {dato} es {orden} que {otro}: están al revés. A la {hacia} tiene que ir el {suyo} de los dos.', caso: 'Cambio dentro del nodo',
		porque: 'Al bajar por un lado solo se han mirado los extremos de ese lado. Con el otro extremo del nodo hay que compararse aparte.', pregunta: PASO_DENTRO
	},
	'dentro.cambio': { t: '{dato} se queda a la {contrario}, en su sitio. Ahora hay que ver si {otro} tiene que seguir bajando por la {hacia}.', caso: 'Cambio dentro del nodo' },
	'dentro.bien': { t: 'En su nuevo nodo, {dato} y {otro} están cada uno en su lado. No hay que cambiarlos.', pregunta: PASO_DENTRO }
};
