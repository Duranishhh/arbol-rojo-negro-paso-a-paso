const BASTA = {
	t: '{clave} entre {inicio} da resto {resto}, y el turno va por la cubeta {turno}. ¿Basta con esa cuenta?',
	opciones: ['Sí: su cubeta es la {resto}', 'No: hay que repetirla entre {doble}']
};
const QUIEN = {
	t: 'La tabla va a crecer. ¿Qué cubeta se divide?',
	opciones: ['La {donde}, donde acaba de entrar la clave', 'La {turno}, la que tiene el turno', 'Todas a la vez']
};
const POR_TURNO = 'Dividir siempre la del turno evita tener que apuntar qué cubetas se han dividido: basta con saber por dónde va el turno. Las que se desbordan esperan; tarde o temprano les toca.';
const DIVIDIR = {
	caso: 'División',
	porque: 'Al dividir entre el doble, el resto solo puede ser el mismo de antes o ese más las cubetas que había al empezar la ronda. Por eso basta con dos cubetas y las demás ni se tocan.',
	pregunta: { t: 'Se va a dividir la cubeta {vieja}, y la nueva será la {nueva}. ¿Dónde {n|puede|pueden} acabar {n|su clave|sus claves}?' }
};
const REPARTO = 'El número en color junto a cada clave es su resto entre {doble}, y dice en qué cubeta le toca.';
const COLGADA = {
	t: 'La cubeta {i} está llena. ¿Qué pasa con la clave nueva?', opciones: ['Cuelga de ella, en una página aparte', 'Se busca otra cubeta con sitio', 'Se queda fuera']
};

export default {
	'cuenta.basta': {
		t: '{clave} entre {inicio} da resto {resto}. La cubeta {resto} todavía no se ha dividido en esta ronda, así que es la suya.', pregunta: BASTA,
		porque: 'Las cubetas se dividen por turno, de una en una, y la ronda termina cuando les ha tocado a todas. Mientras a una no le llega, guarda todas las claves con ese resto.'
	},
	'cuenta.noBasta': {
		t: '{clave} entre {inicio} da resto {resto}. Pero la cubeta {resto} ya se ha dividido en esta ronda: con esa cuenta no basta.', pregunta: BASTA,
		porque: 'Sus claves se repartieron entre la {resto} y la {otra}. Para saber a cuál de las dos ir hay que hacer la misma cuenta que se hizo al dividirla.'
	},
	'cuenta.doble': {
		t: 'Se repite la cuenta entre el doble: {clave} entre {doble} da resto {i}. Su cubeta es la {i}.', caso: 'Dos cuentas',
		pregunta: { t: 'Al dividirse la cubeta {resto}, sus claves se repartieron con la {otra} según el resto entre {doble}. ¿En cuál está el sitio de {clave}?', opciones: ['En la {resto}', 'En la {otra}'] }
	},
	'vaciar': { t: 'Todo vuelve a empezar: cubetas vacías, {cubetas}, y el turno en la 0.' },

	// ---- Buscar ----
	'buscar.sigue': { t: 'En la cubeta {i} no aparece {clave}, pero de ella cuelga una página de desbordamiento: hay que leerla también.', caso: 'Desbordamiento' },
	'buscar.sigueMas': { t: 'Tampoco está ahí, y todavía cuelga otra página: se lee también.', caso: 'Desbordamiento' },
	'buscar.si': {
		t: '{clave} está en la cubeta {i}. Páginas leídas: {lecturas}.', caso: 'Encontrada',
		porque: 'Una página es el trozo que el disco lee de una vez. Lo normal es que baste con una, y cada página colgada añade otra lectura.'
	},
	'buscar.no': {
		t: '{clave} no está en la tabla. Páginas leídas: {lecturas}.', caso: 'No está', porque: 'La cuenta lleva a una sola cubeta. Si {clave} estuviera, estaría en ella o en lo que le cuelga.',
		pregunta: { t: 'Se ha leído todo lo que hay en la cubeta {i} y {clave} no aparece. ¿Y ahora?', opciones: ['Seguir por la cubeta siguiente', 'Nada más: no está en la tabla'] }
	},

	// ---- Insertar ----
	'insertar.repetida': { t: '{clave} ya estaba en la cubeta {i}. Cada clave se guarda una sola vez, así que no cambia nada.', caso: 'Clave repetida' },
	'insertar.cabe': { t: 'En la cubeta {i} hay sitio: {clave} entra.', caso: 'Hay sitio' },
	'insertar.cabeColgada': { t: 'La cubeta {i} está llena, pero en la última página que cuelga de ella queda sitio: {clave} entra ahí.', caso: 'Desbordamiento', pregunta: COLGADA },
	'insertar.cuelga': {
		t: 'En la cubeta {i} no queda sitio. Se le cuelga una página de desbordamiento y {clave} entra en ella.', caso: 'Desbordamiento', pregunta: COLGADA,
		porque: 'Una cubeta no se divide por estar llena, sino cuando le llega el turno. La página colgada es una solución provisional: al dividirse la cubeta, también se reparte lo que le cuelga.'
	},
	'insertar.tope': { t: 'De la cubeta {i} ya cuelgan todas las páginas que admite el dibujo, así que {clave} se queda fuera. En la realidad podrían colgar más.', caso: 'Sin sitio en el dibujo' },

	// ---- Crecer ----
	'turno.desborda': {
		t: 'Al colgar una página, la tabla crece una cubeta. Pero no se divide la {donde}, que es la desbordada, sino la que tiene el turno: la {turno}.', caso: 'Le toca a otra', pregunta: QUIEN, porque: POR_TURNO
	},
	'turno.desborda.misma': { t: 'Al colgar una página, la tabla crece una cubeta. Se divide la que tiene el turno, la {turno}, que esta vez es justo la desbordada.', caso: 'Coincide', porque: POR_TURNO },
	'turno.ocupacion': {
		t: 'La ocupación llega al {ocupacion} % y el límite es el {limite} %: la tabla crece una cubeta. No se divide la {donde}, sino la que tiene el turno: la {turno}.', caso: 'Demasiado llena', pregunta: QUIEN, porque: POR_TURNO
	},
	'turno.ocupacion.misma': { t: 'La ocupación llega al {ocupacion} % y el límite es el {limite} %: la tabla crece una cubeta. Se divide la que tiene el turno, la {turno}.', caso: 'Demasiado llena', porque: POR_TURNO },
	'crecer.tope': { t: 'Ahora tocaría dividir otra cubeta, pero el dibujo admite {maximo} como mucho. En la realidad seguiría creciendo.', caso: 'Sin sitio en el dibujo' },
	'dividir.crear': { t: 'Al final de la tabla aparece la cubeta {nueva}. {n|La única clave|Cada clave} de la {vieja} irá a una de las dos, según su resto entre {doble}.', ...DIVIDIR },
	'dividir.crearColgadas': { t: 'Al final de la tabla aparece la cubeta {nueva}. Todas las claves de la {vieja}, también las que cuelgan, se van a repartir entre las dos según su resto entre {doble}.', ...DIVIDIR },
	'dividir.crearVacia': { t: 'Al final de la tabla aparece la cubeta {nueva}. La {vieja} está vacía, así que no hay nada que repartir.', caso: 'División', porque: 'Aunque no se mueva ninguna clave, la división cuenta: desde ahora las claves nuevas de la {vieja} se reparten entre las dos.' },
	'repartir': { t: 'Con resto {nueva} pasan a la cubeta nueva: {pasan}. Con resto {vieja} se quedan: {quedan}.', caso: 'División', porque: REPARTO },
	'repartir.ninguna': { t: '{n|Da|Todas dan} resto {vieja}, así que {n|se queda|se quedan} en la {vieja}. La cubeta nueva está vacía, de momento.', caso: 'División', porque: REPARTO },
	'repartir.todas': { t: '{n|Da|Todas dan} resto {nueva} y {n|pasa|pasan} a la cubeta nueva. La {vieja} se queda vacía.', caso: 'División', porque: REPARTO },
	'liberar.una': { t: 'La última página que colgaba de la cubeta {i} se ha quedado vacía: se libera.' },
	'liberar.varias': { t: 'Las páginas que colgaban de la cubeta {i} se han quedado vacías: se liberan.' },
	'turno.avanza': {
		t: 'El turno pasa a la cubeta {turno}. Desde ahora, si la primera cuenta lleva a la {vieja}, habrá que repetirla entre {doble}.', caso: 'Avanza el turno',
		porque: 'El turno separa las cubetas ya divididas de las que esperan. Con saber por dónde va, se sabe qué cuenta le toca a cada una.'
	},
	'ronda.nueva': {
		t: 'La {vieja} era la última de la ronda: ya se han dividido todas. El turno vuelve a la 0 y, desde ahora, la primera cuenta es entre {inicio}.', caso: 'Ronda nueva',
		porque: 'Las cubetas han pasado a ser el doble sin que nadie haya tenido que parar a repartirlo todo de golpe.',
		pregunta: { t: 'La {vieja} era la última cubeta de esta ronda. ¿A dónde va el turno?', opciones: ['A la siguiente, la primera de las nuevas', 'Vuelve a la 0'] }
	},

	// ---- Insertar varias ----
	'cargar.cabe': { t: '{clave} va a la cubeta {i} y cabe.' },
	'cargar.cuelga': { t: '{clave} va a la cubeta {i}, que está llena: se cuelga una página de desbordamiento.' },
	'cargar.divide': { t: 'Con {clave} la tabla tiene que crecer: se divide la cubeta {dividida} y aparece la {nueva}. {clave} está en la {i}.' },
	'cargar.repetida': { t: '{clave} ya estaba en la cubeta {i}: no se añade otra vez.' },
	'cargar.tope': { t: 'En la cubeta {i} no cabe {clave}: este dibujo no da para más páginas colgadas.' },
	'cargar.fin': { t: 'Listo. Claves: {claves}. Cubetas: {cubetas}. Páginas de desbordamiento: {colgadas}.' },

	// ---- Eliminar ----
	'eliminar.esta': { t: '{clave} está en la cubeta {i}. Vamos a sacarla.' },
	'eliminar.sale': { t: 'Sale {clave}. Claves que quedan en la cubeta {i}: {quedan}.' },
	'eliminar.tapa': {
		t: 'Sale {clave} y el hueco lo ocupa {ultima}, la última clave de esa página.',
		porque: 'Dentro de una cubeta el orden da igual. Tapar el hueco con la última deja todo el sitio libre al final.'
	},
	'eliminar.tapaColgada': {
		t: 'Sale {clave} y el hueco lo ocupa {ultima}, que estaba en la última página colgada.',
		porque: 'Así las páginas de delante siguen llenas, y solo la última puede estar a medias.'
	},
	'encoger.sobra': {
		t: 'La última cubeta, la {ultima}, está vacía y sobra. Se puede quitar sin mover nada.', caso: 'La tabla encoge',
		porque: 'Es dividir al revés. La {ultima} se separó de la {pareja}; como no tiene claves, juntarlas otra vez no cuesta nada.'
	},
	'encoger': {
		t: 'La cubeta desaparece y el turno retrocede a la {turno}: vuelve a estar sin dividir. Cubetas que quedan: {cubetas}.', caso: 'La tabla encoge',
		porque: 'Las claves que antes habrían ido a la cubeta quitada vuelven a ir a la {turno}: les basta con la cuenta entre {inicio}.'
	}
};
