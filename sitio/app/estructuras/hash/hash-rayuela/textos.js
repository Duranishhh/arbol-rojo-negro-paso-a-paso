const MAPA = 'Cada casilla lleva su mapa: una fila de {total} marcas, una para cada casilla de su vecindario. Una marca puesta quiere decir «ahí vive una clave mía».';
const PUEDE_SALTAR = {
	t: '{otra} está en la {i} y su casilla natural es la {suya}. ¿Puede saltar al hueco de la {hueco}?',
	opciones: ['Sí, seguiría dentro de su vecindario', 'No, se saldría de su vecindario']
};
const CORREGIR = 'Si no se corrigiera, quien buscara {otra} miraría en la {i}, donde ya no está, y creería que se ha perdido.';

export default {
	'calculo': {
		t: 'El resto de dividir {clave} entre {m} es {i}: su casilla natural es la {i}. Solo puede vivir ahí o en las {siguientes} siguientes: esas {total} son su vecindario.',
		porque: 'El resto siempre está entre 0 y {ultima}, así que siempre sale una casilla que existe, y para la misma clave sale siempre la misma. Si el vecindario llega a la última casilla, sigue por la primera.',
		pregunta: { t: 'La tabla tiene {m} casillas, y la casilla natural de una clave es el resto de dividirla entre {m}. ¿Cuál le toca a {clave}?' }
	},
	'vaciar': { t: 'Se vacía la tabla entera, con sus mapas. Vuelve a tener {m} casillas, como al principio.' },

	// ---- Insertar: ¿está ya? ----
	'mapa.vacio': {
		t: 'El mapa de la {natural} no tiene ninguna marca: todavía no hay claves suyas en la tabla. Así que {clave} no está repetida.',
		porque: MAPA
	},
	'mapa.revisa': {
		t: 'El mapa de la {natural} señala {donde}: ahí {n|vive su única clave|viven sus claves}. {n|No es|Ninguna es} {clave}, así que no está repetida.',
		porque: MAPA
	},
	'mapa.lleno': {
		t: 'El mapa de la {natural} ya tiene puestas sus {total} marcas, y ninguna es de {clave}. En su vecindario no cabe otra clave suya.', caso: 'Vecindario agotado',
		porque: 'Da igual que haya casillas vacías más allá. Quien busque {clave} solo mirará las {total} de su vecindario. Aquí ese límite no se salta nunca.',
		pregunta: { t: 'En el vecindario de la {natural} ya viven {total} claves suyas. ¿Puede entrar {clave}?', opciones: ['Sí, en la primera casilla vacía que haya', 'No, aunque haya casillas vacías en otro sitio'] }
	},
	'insertar.repetida': { t: '{clave} ya estaba, en la {i}. En una tabla cada clave aparece una sola vez.', caso: 'Clave repetida' },

	// ---- Insertar: dónde entra ----
	'insertar.directa': { t: 'La {i} está vacía, así que {clave} se queda en su casilla natural.', caso: 'A la primera' },
	'insertar.cerca': {
		t: 'La {natural} está ocupada. La primera vacía es la {i}, {pasos}: sigue dentro de su vecindario, así que {clave} entra ahí.', caso: 'Hueco cerca'
	},
	'hueco.lejos': {
		t: 'La primera vacía es la {i}, a {pasos} pasos: fuera del vecindario. {clave} no puede entrar ahí. Hay que acercar el hueco.', caso: 'Hueco lejos',
		porque: 'Si entrara ahí, después no se encontraría: al buscarla solo se miran las {total} casillas de su vecindario. Esa promesa es la que hace rápidas las búsquedas.',
		pregunta: { t: 'La primera casilla vacía que hay desde la {natural} es la {i}. ¿Puede entrar ahí {clave}?', opciones: ['Sí, está vacía', 'No, está fuera de su vecindario'] }
	},
	'hueco.ninguno': { t: 'No queda ninguna casilla vacía: las {m} están ocupadas. {clave} no cabe.', caso: 'Tabla llena' },
	'salto.no': {
		t: '{otra} es de la {suya}, y el hueco le queda a {pasos} pasos: fuera de su vecindario. Se queda donde está.', caso: 'No puede saltar',
		porque: 'Se prueba solo con las claves que hay justo antes del hueco, porque más atrás todas quedan demasiado lejos. Se empieza por la más lejana: si puede saltar, el hueco se acerca más de golpe.',
		pregunta: PUEDE_SALTAR
	},
	'salto.si': {
		t: '{otra} es de la {suya}, y el hueco le queda {pasos}: dentro de su vecindario. Salta a la {hueco}, y el hueco pasa a la {i}.', caso: 'Salta',
		porque: 'A {otra} no le perjudica: sigue estando en su vecindario. Y el hueco queda más cerca de quien lo necesita.',
		pregunta: PUEDE_SALTAR
	},
	'salto.mapa': { t: 'Hay que corregir el mapa de la {suya}: la marca de {otra} pasa de la {i} a la {hueco}.', porque: CORREGIR },
	'salto.mapa.lejos': {
		t: 'En el mapa de la {suya}, la marca de {otra} pasa de la {i} a la {hueco}. El hueco queda a {lejos} pasos de la {natural}: todavía no basta.', porque: CORREGIR
	},
	'salto.nadie': {
		t: 'Ninguna de las claves que hay antes del hueco puede saltar. No hay manera de acercarlo, y {clave} no cabe.', caso: 'Sin salida',
		porque: 'Para todas ellas el hueco está fuera de su vecindario, y ese límite no se salta nunca.'
	},
	'insertar.entra': { t: 'El hueco ha llegado a la {i}, {pasos} de la {natural}. Ya está en el vecindario, y {clave} entra ahí.' },
	'insertar.marca': {
		t: 'En el mapa de la {natural} se pone la marca de la {i}: ahí vive ahora una clave suya.',
		porque: 'La marca va siempre en el mapa de la casilla natural, no en el de la casilla donde ha acabado la clave. Es el que se mirará al buscarla.'
	},

	// ---- Crecer ----
	'crecer.tabla': {
		t: 'Hay que mudarse a una tabla con el doble de casillas: de {antes} a {m}. Las claves esperan fuera, porque su casilla natural puede cambiar.', caso: 'La tabla crece',
		porque: 'La casilla natural es el resto de dividir entre el número de casillas. Si ese número cambia, hay que volver a hacer todas las cuentas.'
	},
	'crecer.reparte': {
		t: 'Vuelven a entrar las que ya estaban, cada una según su resto entre {m}. Falta {clave}.', caso: 'La tabla crece',
		porque: 'Una clave que entre {antes} daba resto {resto}, entre {m} da {resto} o {otroResto}. Por eso las que compartían casilla natural pueden separarse ahora, unas en cada fila. Si todas dan el mismo resto, siguen juntas.'
	},
	'crecer.no': {
		t: 'En este dibujo la tabla ya no puede crecer más, así que {clave} se queda fuera.', caso: 'No cabe',
		porque: 'Una tabla de verdad volvería a duplicarse. Pero si muchas claves dan siempre el mismo resto, crecer sirve de poco: hace falta otra forma de elegir la casilla natural, que reparta mejor.'
	},

	// ---- Buscar ----
	'buscar.mapa': {
		t: 'El mapa de la {natural} tiene marcas en {donde}. Si {clave} está en la tabla, tiene que ser ahí.',
		porque: MAPA,
		pregunta: { t: 'La casilla natural de {clave} es la {natural}. Fíjate en su mapa: ¿qué casillas hay que mirar?' }
	},
	'buscar.mapaVacio': {
		t: 'El mapa de la {natural} no tiene ninguna marca: {clave} no está. Lo sabemos sin mirar ninguna clave.', caso: 'No está',
		porque: 'Da igual que la {natural} esté ocupada o vacía. Lo que cuenta es su mapa, y dice que ninguna clave suya vive en la tabla.',
		pregunta: { t: 'El mapa de la {natural} no tiene ninguna marca. ¿Qué quiere decir?', opciones: ['Que {clave} no está en la tabla', 'Que hay que mirar todo su vecindario'] }
	},
	'buscar.otra': { t: 'En la {i} está {otra}. Tiene la misma casilla natural, pero no es {clave}.' },
	'buscar.si': { t: 'En la {i} está {clave}: ya la tenemos. Casillas miradas: {n}.', caso: 'Encontrada' },
	'buscar.no': {
		t: 'No quedan marcas por mirar: {clave} no está. Casillas miradas: {n}.', caso: 'No está',
		porque: 'Nunca harán falta más de {total}, por muy llena que esté la tabla. En una tabla con sondeo habría que seguir hasta dar con una casilla vacía.'
	},

	// ---- Eliminar ----
	'eliminar.esta': { t: 'En la {i} está {clave}. Vamos a sacarla.' },
	'eliminar.saca': {
		t: 'Sale {clave}, y la {i} se queda vacía sin más.',
		porque: 'En una tabla con sondeo, un hueco puede cortar el camino hacia otras claves, y hay que dejar una señal. Aquí las búsquedas siguen el mapa, así que un hueco no las detiene.',
		pregunta: { t: 'Al sacar {clave}, ¿hay que dejar en la {i} una señal de que ahí hubo una clave?', opciones: ['Sí: si no, alguna búsqueda se pararía ahí', 'No: las búsquedas siguen el mapa'] }
	},
	'eliminar.mapa': { t: 'En el mapa de la {natural} se quita la marca de la {i}. Quien busque {clave} ya no mirará ahí.' }
};
