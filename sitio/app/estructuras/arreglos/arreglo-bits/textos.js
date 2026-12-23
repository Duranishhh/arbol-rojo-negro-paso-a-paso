const QUE_SALE_CON_O = { t: 'La operación «O» da 1 si hay un 1 en alguna de las dos filas. ¿Cómo queda el byte?', opciones: ['Se enciende el bit {bit}', 'Igual que estaba', 'Se apaga el bit {bit}'] };
const QUE_SALE_CON_Y = { t: 'La operación «Y» da 1 solo si hay un 1 en las dos filas. ¿Cómo queda el byte?', opciones: ['Se apaga el bit {bit}', 'Igual que estaba', 'Se enciende el bit {bit}'] };
const ESTA_O_NO = { t: 'La máscara tapa todos los bits menos el {bit}. ¿Qué saldrá?', opciones: ['Un 1: el {valor} está', 'Todo ceros: el {valor} no está'] };

export default {
	'vaciar': {
		t: 'Se ponen a cero los {cuantos} bytes y el conjunto queda vacío.',
		porque: 'Da lo mismo cuántos números hubiera dentro. Se escriben {cuantos} bytes y ya no queda ninguno.'
	},

	// ---- Encontrar el bit ----
	'localizar': {
		t: 'Cada byte tiene 8 bits, uno por número. {valor} entre 8 da {byte}, y el resto es {bit}: le toca el bit {bit} del byte {byte}.',
		porque: 'No hay que buscar por el arreglo. Una división dice el sitio exacto, y es siempre el mismo para el {valor}, esté o no en el conjunto.'
	},
	'leer': {
		t: 'Un ordenador no puede leer un bit suelto: lo mínimo es un byte. Así que se trae el byte {byte} entero.',
		porque: 'Cada byte tiene su dirección en la memoria, pero sus bits no. Para tocar uno hay que traer los ocho, cambiarlo y devolverlos.'
	},

	// ---- Añadir ----
	'anadir.mascara': {
		t: 'Para no tocar a los vecinos se prepara una máscara: otro byte, con un 1 en el bit {bit} y ceros en los demás.',
		porque: 'Fabricarla es fácil: se pone un 1 en el bit 0 y se desplaza tantos lugares como diga el resto de la división. Aquí, {bit}.'
	},
	'anadir.o': {
		t: 'Se juntan con la operación «O»: da 1 si hay un 1 en alguna de las dos filas. El bit {bit} se enciende y los otros siete salen iguales.', caso: 'No estaba',
		porque: 'Donde la máscara tiene un 0, el resultado es lo que hubiera en el byte. Donde tiene un 1, sale 1 siempre.',
		pregunta: QUE_SALE_CON_O
	},
	'anadir.oIgual': {
		t: 'Se juntan con la operación «O»: da 1 si hay un 1 en alguna de las dos filas. El bit {bit} ya era 1, así que sale lo mismo.', caso: 'Ya estaba',
		porque: 'Por eso no hace falta mirar antes si {valor} está. Añadirlo dos veces da lo mismo que añadirlo una.',
		pregunta: QUE_SALE_CON_O
	},
	'anadir.guardar': { t: 'El byte {byte} vuelve a su sitio. Ese 1 nuevo significa que {valor} está en el conjunto.' },
	'anadir.igual': { t: 'El byte {byte} vuelve a su sitio tal como estaba. {valor} ya era del conjunto, y nadie puede estar dos veces.' },

	// ---- Quitar ----
	'quitar.mascara': {
		t: 'Para apagar un bit, la máscara es al revés: un 0 en el bit {bit} y unos en los demás.',
		porque: 'Es la misma máscara que sirve para añadir, con cada 0 cambiado por un 1 y cada 1 por un 0.'
	},
	'quitar.y': {
		t: 'Se juntan con la operación «Y»: da 1 solo si hay un 1 en las dos filas. El bit {bit} se apaga y los otros siete salen iguales.', caso: 'Estaba',
		porque: 'Donde la máscara tiene un 1, el resultado es lo que hubiera en el byte. Donde tiene un 0, sale 0 siempre.',
		pregunta: QUE_SALE_CON_Y
	},
	'quitar.yIgual': {
		t: 'Se juntan con la operación «Y»: da 1 solo si hay un 1 en las dos filas. El bit {bit} ya era 0, así que sale lo mismo.', caso: 'No estaba',
		pregunta: QUE_SALE_CON_Y
	},
	'quitar.guardar': { t: 'El byte {byte} vuelve a su sitio. Ese bit ya es 0: {valor} ha salido del conjunto y sus vecinos siguen igual.' },
	'quitar.igual': { t: 'El byte {byte} vuelve a su sitio tal como estaba: {valor} no era del conjunto y no había nada que quitar.' },

	// ---- Consultar ----
	'consultar.mascara': {
		t: 'Solo interesa el bit {bit}. La máscara lleva un 1 ahí y ceros en los demás, para taparlos.',
		porque: 'Se usa la misma máscara que al añadir. Lo que cambia es la operación con la que se junta.'
	},
	'consultar.si': {
		t: 'La operación «Y» da 1 solo si hay un 1 en las dos filas. Ha quedado un 1 en el bit {bit}: {valor} está.', caso: 'Está',
		porque: 'Basta con mirar si el resultado es cero o no. Los demás números del byte no confunden, porque la máscara los ha tapado.',
		pregunta: ESTA_O_NO
	},
	'consultar.no': {
		t: 'La operación «Y» da 1 solo si hay un 1 en las dos filas. Ha salido todo ceros: {valor} no está.', caso: 'No está',
		porque: 'Basta con mirar si el resultado es cero o no. Si en el byte hay otros números no importa, porque la máscara los ha tapado.',
		pregunta: ESTA_O_NO
	},

	// ---- Con el otro conjunto ----
	'unir.inicio': {
		t: 'A tu conjunto se le van a añadir todos {otro}. No irán de uno en uno: con «O» se juntan ocho números de cada vez.',
		porque: 'La operación «O» pone un 1 donde lo tenga alguno de los dos. Eso es justo lo que significa unir dos conjuntos.'
	},
	'unir.byte': {
		t: 'Byte {byte}: sale un 1 donde lo tenga alguno de los dos. Números que entran: {numeros}.',
		pregunta: { t: 'Se juntan con «O» los dos bytes número {byte}. ¿Cuántos unos salen?' }
	},
	'unir.byteIgual': {
		t: 'Byte {byte}: sale un 1 donde lo tenga alguno de los dos. Aquí no entra ningún número nuevo.',
		pregunta: { t: 'Se juntan con «O» los dos bytes número {byte}. ¿Cuántos unos salen?' }
	},
	'unir.fin': {
		t: 'Han bastado {cuantos} operaciones para decidir los {total} números. En el conjunto hay ahora {dentro}.',
		porque: 'Un procesador de hoy junta 64 bits de una vez, no 8. Así se unen conjuntos de miles de números en un instante.'
	},
	'intersecar.inicio': {
		t: 'De tu conjunto van a quedar solo los que estén también entre {otro}. Con «Y» se deciden ocho números de cada vez.',
		porque: 'La operación «Y» deja un 1 solo donde lo tengan los dos. Eso es justo lo que tienen en común dos conjuntos.'
	},
	'intersecar.byte': {
		t: 'Byte {byte}: queda un 1 solo donde lo tengan los dos. Números que se van: {numeros}.',
		pregunta: { t: 'Se juntan con «Y» los dos bytes número {byte}. ¿Cuántos unos quedan?' }
	},
	'intersecar.byteIgual': {
		t: 'Byte {byte}: queda un 1 solo donde lo tengan los dos. Aquí no se va ningún número.',
		pregunta: { t: 'Se juntan con «Y» los dos bytes número {byte}. ¿Cuántos unos quedan?' }
	},
	'intersecar.fin': {
		t: 'Han bastado {cuantos} operaciones para decidir los {total} números. En el conjunto {dentro|queda|quedan} {dentro}.',
		porque: 'Un procesador de hoy junta 64 bits de una vez, no 8. Así se cruzan conjuntos de miles de números en un instante.'
	},

	// ---- Contar ----
	'cardinal.byte': {
		t: 'Unos en el byte {byte}: {unos}. En total, llevamos {llevamos}.',
		porque: 'No hace falta ir bit a bit. Muchos procesadores cuentan los unos de un grupo de una sola vez; si no, se tiene apuntada la respuesta de los 256 bytes posibles.'
	},
	'cardinal.fin': {
		t: 'Números en el conjunto: {llevamos}. Se han mirado {cuantos} bytes, no {total} bits.',
		porque: 'El trabajo depende de los números que podría haber, no de los que hay. Con un millón de números posibles habría que mirar 125 000 bytes, aunque solo hubiera uno dentro.'
	},

	// ---- El primer hueco ----
	'hueco.lleno': {
		t: 'Buscamos el menor número que falta. El byte {byte} es todo unos: ahí están los ocho, así que se salta entero.',
		porque: 'Un byte de ocho unos es el número 255. Con una sola comparación se descartan ocho números.'
	},
	'hueco.hay': { t: 'El byte {byte} tiene algún 0, así que el menor número que falta es uno de sus ocho.' },
	'hueco.bit': {
		t: 'El primer 0 es el bit {bit}. Con la cuenta al revés, {byte} × 8 + {bit}, sale el menor número que falta: {valor}.',
		porque: 'Así encuentra un disco sitio libre: un bit por bloque, 1 si está ocupado, y se busca el primer 0.'
	},
	'hueco.ninguno': { t: 'Los bytes están llenos de unos. En el conjunto ya están los {total} números y no falta ninguno.' }
};
