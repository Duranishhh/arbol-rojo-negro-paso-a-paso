const QUE_TOCA = { t: '{clave} no está entre las claves del grupo {antes}. ¿Qué toca?', opciones: ['Mirar otro grupo', 'Parar: {clave} no está en la tabla'] };
const PARA = { ...QUE_TOCA, t: '{clave} no está entre las claves del grupo {g}. ¿Qué toca?' };
const COMO_QUEDA = { t: 'Sale {clave}. ¿Qué marca se pone en la casilla {i}?', opciones: ['Vacía', 'Una lápida: aquí hubo una clave'] };
const SI_VACIA = 'Un grupo que conserva una casilla vacía nunca ha estado lleno. Así que ninguna clave ha tenido que pasar de largo por él.';

export default {
	'hash': {
		t: 'Una cuenta mezcla {clave} y da su hash: {hash}, aquí con diez ceros y unos. Los 3 primeros dirán el grupo; los 7 últimos son su huella, {huella}.',
		porque: 'La cuenta es multiplicar por 633 y quedarse con el resto de dividir entre 1024. Para la misma clave sale siempre lo mismo. Las tablas de verdad usan mezclas mejores y hashes más largos, pero también los parten en dos.'
	},
	'grupo': {
		t: 'La primera parte vale {alta}. Al dividirla entre {total}, que son los grupos que hay, el resto es {g}: {clave} empieza por el grupo {g}.',
		porque: 'El resto siempre es el número de un grupo que existe. La huella no se usa para esto: se guarda para distinguir las claves dentro del grupo.',
		pregunta: { t: 'La primera parte del hash vale {alta} y hay {total} grupos. El resto de dividir {alta} entre {total} dice el grupo. ¿A cuál vamos?' }
	},

	// ---- Mirar un grupo ----
	'comparar.ninguna': {
		t: 'Comparamos la huella {huella} con las {porGrupo} marcas que hay encima de las casillas del grupo {g}, todas a la vez. No coincide ninguna, así que no hay que mirar ni una clave.',
		porque: 'La marca es lo anotado encima de cada casilla. El procesador compara todas las marcas del grupo con una sola orden, porque son pequeñas y están juntas. Y si la huella es distinta, la clave también lo es, seguro.'
	},
	'comparar.hay': {
		t: 'Comparamos la huella {huella} con las {porGrupo} marcas que hay encima de las casillas del grupo {g}, todas a la vez. Coincide en {n|la casilla|las casillas} {cuales}: ahí sí hay que mirar la clave.',
		porque: 'La huella es solo un resumen. Si es distinta, descarta la casilla; si es igual, todavía hay que comprobar la clave.'
	},
	'candidata.otra': {
		t: 'En la casilla {i} está {otra}, no {clave}. Son claves distintas con la misma huella: esta no sirve.', caso: 'Huella repetida',
		porque: 'Solo hay 128 huellas posibles, así que dos claves pueden compartirla. Pasa pocas veces, y solo cuesta mirar una clave de más.'
	},
	'sigue': {
		t: 'En el grupo {antes} no queda ninguna casilla vacía: {clave} puede estar más adelante. Avanzamos {t} {t|grupo|grupos}, hasta el {g}.', caso: 'Grupo sin vacías',
		porque: 'Primero se avanza 1 grupo, después 2, después 3… Tras el último se sigue por el primero. Con 2, 4, 8… grupos, así se pasa por todos sin repetir ninguno.',
		pregunta: QUE_TOCA
	},

	// ---- Insertar ----
	'insertar.repetida': { t: '{clave} ya estaba, en la casilla {i}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },
	'insertar.apunta': {
		t: 'La casilla {i} tiene una lápida: ahí hubo una clave. Es buen sitio para {clave}, pero antes hay que comprobar que no esté más adelante.', caso: 'Lápida',
		porque: 'Si se guardara ya y {clave} estuviera en otro grupo, quedaría repetida.'
	},
	'insertar.noEsta': {
		t: 'En el grupo {g} queda sitio vacío. Si {clave} estuviera en la tabla, no habría pasado de aquí. No está: hay que guardarla.',
		porque: SI_VACIA, pregunta: PARA
	},
	'insertar.entra': { t: '{clave} se queda en la casilla {i}, la primera vacía del grupo {g}. Encima anotamos su huella, {huella}.' },
	'insertar.reutiliza': {
		t: '{clave} ocupa el sitio de la lápida, en la casilla {i}. Encima anotamos su huella, {huella}.', caso: 'Lápida',
		porque: 'Es el primer sitio aprovechable de su camino, y así no se gasta ninguna casilla vacía.'
	},

	// ---- Hacer sitio ----
	'crecer.saca': {
		t: 'Ya se han usado {usadas} de las {m} casillas y no se permite pasar de ahí. Hacemos una tabla con el doble de grupos: {total}.', caso: 'Toca crecer',
		porque: 'El límite es siete de cada ocho casillas, y las lápidas también cuentan. Mirar un grupo cuesta tan poco que se puede llenar mucho, pero siempre tiene que quedar alguna vacía: es la señal para dejar de buscar.'
	},
	'limpiar.saca': {
		t: 'Se han usado {usadas} de las {m} casillas, pero {lapidas} {lapidas|es una lápida|son lápidas}. Basta con rehacer la tabla del mismo tamaño, sin {lapidas|ella|ellas}.', caso: 'Sobran lápidas',
		porque: 'Una lápida no se puede quitar sin más, porque alguna búsqueda puede necesitarla. Lo seguro es volver a meter todas las claves en una tabla limpia.'
	},
	'mudar': {
		t: '{n|Vuelve a entrar la clave que estaba|Vuelven a entrar las claves que estaban} en el grupo {g}: {claves}. {n|Busca|Cada una busca} otra vez su grupo y se guarda.',
		porque: 'El hash de cada clave no cambia, y su huella tampoco. Lo que puede cambiar es el resto, si ahora hay más grupos.'
	},
	'crecer.vuelve': { t: 'Le toca a {clave}, que empieza por el grupo {natural}. Ya sabemos que no está: solo falta la primera casilla vacía, que está en el grupo {g}.' },
	'crecer.maximo': {
		t: 'Ya se han usado {usadas} de las {m} casillas y esta tabla no crece más: {clave} se queda fuera.', caso: 'Tabla llena',
		porque: 'El máximo es solo para que quepa en el dibujo. Una tabla de verdad volvería a duplicar sus grupos.'
	},

	// ---- Insertar varias ----
	'cargar.inicio': { t: 'Claves que esperan: {n}. De cada una veremos solo dónde acaba.' },
	'cargar.entra': { t: '{clave} va al grupo {g} y se queda en la casilla {i}, con su huella encima: {huella}.' },
	'cargar.sigue': { t: '{clave} empieza por el grupo {natural}, pero está lleno. Acaba en el grupo {g}, casilla {i}, con su huella encima: {huella}.', caso: 'Grupo lleno' },
	'cargar.lapida': { t: '{clave} no estaba en la tabla y aprovecha la lápida de la casilla {i}. Encima, su huella: {huella}.', caso: 'Lápida' },
	'cargar.repetida': { t: '{clave} ya estaba en la casilla {i}: no se añade otra vez.' },
	'cargar.fin': { t: 'Claves que han llegado: {n}. Casillas usadas: {usadas} de {m}. El límite de esta tabla es {tope}.' },

	// ---- Buscar ----
	'buscar.si': { t: 'La clave de la casilla {i} es {clave}: encontrada. Claves que ha habido que mirar: {comparadas}.', caso: 'Encontrada' },
	'buscar.no': {
		t: 'En el grupo {g} queda sitio vacío: {clave} no habría pasado de aquí, así que no está. Claves que ha habido que mirar: {comparadas}.', caso: 'No está',
		porque: SI_VACIA, pregunta: PARA
	},

	// ---- Eliminar ----
	'eliminar.esta': { t: 'La clave de la casilla {i} es {clave}. Vamos a sacarla.' },
	'eliminar.vacia': {
		t: 'Sale {clave}. En el grupo {g} ya había sitio vacío, así que nadie pasó de largo: la casilla {i} vuelve a quedar vacía.', caso: 'Queda vacía',
		porque: 'Toda búsqueda que llega a este grupo ya se paraba en él. Que haya otra casilla vacía no cambia nada.', pregunta: COMO_QUEDA
	},
	'eliminar.lapida': {
		t: 'Sale {clave} y en la casilla {i} queda una lápida. {otra} pasó de largo por este grupo: con una casilla vacía, su búsqueda se pararía aquí.', caso: 'Queda una lápida',
		porque: 'La lápida dice que ahí no hay clave, pero que hay que seguir buscando. Se podrá aprovechar para otra clave.', pregunta: COMO_QUEDA
	},
	'eliminar.lapidaSola': {
		t: 'Sale {clave} y en la casilla {i} queda una lápida: en el grupo {g} no había sitio vacío, y otra clave pudo pasar de largo.', caso: 'Queda una lápida',
		porque: 'En este momento la tabla no tiene ninguna así, pero averiguarlo obligaría a revisar toda la tabla. Poner la lápida es siempre seguro.', pregunta: COMO_QUEDA
	},
	'vaciar': { t: 'Se vacía la tabla entera. También desaparecen las lápidas.' }
};
