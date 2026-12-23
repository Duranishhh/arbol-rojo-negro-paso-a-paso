const QUIEN_BAJA = { t: 'El mínimo es {min}, el máximo es {max} y llega {valor}. ¿Quién baja a los grupos?', opciones: ['{valor}', '{min}', 'Nadie'] };
const QUIEN_BAJA_DENTRO = { t: 'En el {bloque}, el mínimo es {min}, el máximo es {max} y llega {p}. ¿Quién baja a las parejas?', opciones: ['{p}', '{min}', 'Nadie'] };
const TOCA_RESUMEN = { t: 'Toca guardar la posición {p} en el grupo {g}. ¿Habrá que cambiar también el resumen?', opciones: ['Sí, hay que apuntar el {g}', 'No, se queda igual'] };
const DONDE_SIGUIENTE = { t: 'Buscamos el siguiente de {valor}: grupo {g}, posición {p}. ¿Dónde hay que entrar?', opciones: ['En el grupo {g}', 'En el resumen', 'En los dos'] };
const DONDE_ANTERIOR = { ...DONDE_SIGUIENTE, t: 'Buscamos el anterior de {valor}: grupo {g}, posición {p}. ¿Dónde hay que entrar?' };
const BORRAR_DEL_RESUMEN = { t: 'La posición {p} ya no está en el grupo {g}. ¿Hay que tocar el resumen?', opciones: ['Sí, hay que quitar el {g}', 'No, se queda igual'] };

const UNO_DE_LOS_DOS = 'Mirar el máximo y el mínimo de un grupo es gratis: están apuntados fuera. Así se sabe si hay que entrar en el grupo o en el resumen, y nunca hace falta entrar en los dos.';

export default {
	'vacio': { t: 'Todavía no hay ningún número guardado, así que aquí no hay nada que mirar.' },
	'vaciar': { t: 'Se borran los mínimos, los máximos y las casillas de todos los bloques. El conjunto queda vacío.' },
	'extremos': {
		t: 'El menor es {min} y el mayor, {max}. Los dos están apuntados en el bloque entero y se leen sin bajar a ningún grupo.'
	},

	// ---- Insertar ----
	'insertar.primero': {
		t: 'No había ningún número. {valor} es a la vez el mínimo y el máximo, y con apuntarlo arriba basta: a los grupos no baja nadie.',
		caso: 'El primero',
		porque: 'El mínimo de un bloque se guarda solo ahí, en su campo, y no se repite más abajo. Gracias a eso, estrenar un bloque vacío son dos apuntes y se acabó.'
	},
	'insertar.menor': {
		t: '{valor} es menor que el mínimo, {min}, y le quita el puesto. Ahora es {min} quien tiene que bajar a un grupo.',
		caso: 'Nuevo mínimo', pregunta: QUIEN_BAJA,
		porque: 'El mínimo es el único número que no está en ningún grupo. Al dejar de serlo, {min} necesita un sitio como los demás.'
	},
	'insertar.mayor': {
		t: '{valor} supera al máximo, {max}. Se apunta como nuevo máximo y, además, baja a su grupo.',
		caso: 'Nuevo máximo', pregunta: QUIEN_BAJA,
		porque: 'El máximo de arriba es solo un apunte para no tener que buscarlo. A diferencia del mínimo, el número sí se guarda también en su grupo.'
	},
	'insertar.entre': {
		t: '{valor} está entre el mínimo, {min}, y el máximo, {max}. Arriba no cambia nada: baja a su grupo.',
		pregunta: QUIEN_BAJA
	},
	'insertar.partir': {
		t: 'En binario, {baja} se escribe {bits}. Las dos primeras cifras son su grupo, el {g}. Las otras dos, su posición dentro de él, la {p}.',
		porque: 'Es lo mismo que dividir entre 4: el resultado es el grupo y lo que sobra, la posición. De cuatro cifras hemos pasado a dos. Si hay que seguir bajando, volverán a partirse.'
	},
	'insertar.grupoVacio': {
		t: 'En el grupo {g} no había nadie: {p} queda como su mínimo y su máximo, sin bajar más.',
		caso: 'Grupo vacío', pregunta: TOCA_RESUMEN,
		porque: 'Ahora habrá que entrar también en el resumen, pero no pasa nada: estrenar un grupo vacío son solo dos apuntes. El trabajo de verdad se hace en uno de los dos, nunca en ambos.'
	},
	'insertar.grupoOcupado': {
		t: 'En el grupo {g} ya hay alguien, así que el resumen no cambia. Entramos en el grupo con la posición {p} y repetimos el mismo juego.',
		caso: 'Grupo con gente', pregunta: TOCA_RESUMEN
	},
	'insertar.resumenVacio': { t: 'El resumen también estaba vacío: {g} queda como su mínimo y su máximo.' },
	'insertar.apuntar': {
		t: 'El resumen todavía no sabe que en el grupo {g} hay alguien. Es otro bloque de cuatro, así que el {g} se mete igual que un número en un grupo.',
		porque: 'El resumen guarda números de grupo. Con él se salta de un grupo a otro sin pasar por los vacíos que haya en medio.'
	},
	'insertar.repetido': { t: '{valor} ya estaba guardado, y un número no puede estar dos veces. Todo queda igual.', caso: 'Ya estaba' },
	'insertar.fin': {
		t: '{valor} ya está en el conjunto. Mínimos, máximos y resumen vuelven a cuadrar.',
		porque: 'De cuatro cifras se pasa a dos y de dos a una. Con números de 32 cifras serían 16, 8, 4, 2 y 1: cinco pasos en vez de 32.'
	},

	'dentro.menor': {
		t: 'En el {bloque}, {p} es menor que el mínimo, {min}. Le quita el puesto y es {min} quien baja a su pareja.',
		caso: 'Nuevo mínimo', pregunta: QUIEN_BAJA_DENTRO
	},
	'dentro.mayor': {
		t: 'En el {bloque}, {p} supera al máximo, {max}. Se apunta como nuevo máximo y, además, baja a su pareja.',
		caso: 'Nuevo máximo', pregunta: QUIEN_BAJA_DENTRO
	},
	'dentro.entre': {
		t: 'En el {bloque}, {p} está entre el mínimo, {min}, y el máximo, {max}. Baja a su pareja sin cambiar nada más.',
		pregunta: QUIEN_BAJA_DENTRO
	},
	'dentro.casilla': {
		t: 'También {p} se parte en dos: en binario es {bits}, y eso es la pareja {a}, {orden} casilla. Ahí se queda.',
		porque: 'Ya solo queda una cifra para elegir entre dos casillas, y no se puede partir más. Aquí se acaba la bajada.'
	},
	'dentro.aviso': {
		t: 'La pareja {a} estaba vacía. El aviso que tiene encima pasa a decir «alguien».',
		porque: 'Los avisos hacen en un bloque de cuatro lo mismo que el resumen en el bloque entero: dicen dónde hay alguien sin tener que mirar dentro.'
	},

	// ---- Siguiente ----
	'sig.ninguno': { t: 'El mayor de todos es {max}, y {valor} no es más pequeño. Después de {valor} no hay nadie.', caso: 'No hay siguiente' },
	'sig.antes': { t: '{valor} es menor que el mínimo. Entonces su siguiente es el propio mínimo, {min}, y no hay que bajar.', caso: 'Antes del mínimo' },
	'sig.partir': {
		t: '{valor} es menor que el máximo, así que seguro que tiene siguiente. En binario es {bits}: grupo {g}, posición {p}.',
		porque: 'Las dos primeras cifras dicen el grupo y las otras dos, la posición dentro de él. Es lo mismo que dividir entre 4 y quedarse con el resultado y con lo que sobra.'
	},
	'sig.quedan': {
		t: 'El máximo del grupo {g} es {m}, mayor que {p}. El siguiente está en este mismo grupo, así que entramos en él.',
		caso: 'En su grupo', pregunta: DONDE_SIGUIENTE, porque: UNO_DE_LOS_DOS
	},
	'sig.noQuedan': {
		t: 'El máximo del grupo {g} es {m}: ahí nadie pasa de {p}. El siguiente está en otro grupo, y el resumen dirá en cuál.',
		caso: 'En otro grupo', pregunta: DONDE_SIGUIENTE, porque: UNO_DE_LOS_DOS
	},
	'sig.grupoVacio': {
		t: 'En el grupo {g} no hay nadie. El siguiente está en otro grupo, y el resumen dirá en cuál.',
		caso: 'En otro grupo', pregunta: DONDE_SIGUIENTE, porque: UNO_DE_LOS_DOS
	},
	'sig.dentroMinimo': { t: 'En el {bloque}, {p} es menor que el mínimo. Lo que va después es ese mínimo, {r}.' },
	'sig.vecina': { t: 'En el {bloque}, a {p} le toca la primera casilla de la pareja {a}, y en la segunda hay alguien: {r}.' },
	'sig.otraPareja': {
		t: 'En el {bloque}, detrás de {p} no queda nadie en su pareja. El aviso de la pareja 1 dice que ahí hay alguien: el primero es {r}.'
	},
	'sig.saltar': {
		t: 'El siguiente grupo con alguien es el {h}. De ahí interesa el primer número, que es su mínimo, {m}. Se lee sin entrar.',
		porque: 'Por eso cada grupo lleva apuntado su mínimo. Después de buscar en el resumen, el resto es una sola mirada.'
	},
	'sig.fin': { t: 'Volvemos a juntar las dos mitades, grupo {g} y posición {p}: 4 × {g} + {p} = {r}. El siguiente de {valor} es {r}.' },

	// ---- Anterior ----
	'ant.ninguno': { t: 'El menor de todos es {min}, y {valor} no es más grande. Antes de {valor} no hay nadie.', caso: 'No hay anterior' },
	'ant.despues': { t: '{valor} es mayor que el máximo. Entonces su anterior es el propio máximo, {max}, y no hay que bajar.', caso: 'Después del máximo' },
	'ant.partir': { t: '{valor} es mayor que el mínimo, así que seguro que tiene anterior. En binario es {bits}: grupo {g}, posición {p}.' },
	'ant.quedan': {
		t: 'El mínimo del grupo {g} es {m}, menor que {p}. El anterior está en este mismo grupo, así que entramos en él.',
		caso: 'En su grupo', pregunta: DONDE_ANTERIOR, porque: UNO_DE_LOS_DOS
	},
	'ant.noQuedan': {
		t: 'El mínimo del grupo {g} es {m}: ahí nadie es menor que {p}. El anterior está en otro sitio, y el resumen dirá si hay un grupo antes.',
		caso: 'En otro grupo', pregunta: DONDE_ANTERIOR, porque: UNO_DE_LOS_DOS
	},
	'ant.grupoVacio': {
		t: 'En el grupo {g} no hay nadie. El anterior está en otro sitio, y el resumen dirá si hay un grupo antes.',
		caso: 'En otro grupo', pregunta: DONDE_ANTERIOR, porque: UNO_DE_LOS_DOS
	},
	'ant.soloMinimo': {
		t: 'El resumen no conoce ningún grupo antes del {g}. Pero hay un número que no está en ningún grupo, el mínimo: el anterior de {valor} es {min}.',
		caso: 'Queda el mínimo',
		pregunta: { t: 'El resumen no tiene ningún grupo antes del {g}. ¿Dónde está entonces el anterior de {valor}?', opciones: ['Arriba: es el mínimo', 'En el propio grupo {g}', 'En un grupo de después'] },
		porque: 'Es el precio de guardar el mínimo solo arriba. Al buscar hacia delante no se nota, pero hacia atrás hay que acordarse de él.'
	},
	'ant.dentroMaximo': { t: 'En el {bloque}, {p} es mayor que el máximo. Lo que va antes es ese máximo, {r}.' },
	'ant.vecina': { t: 'En el {bloque}, a {p} le toca la segunda casilla de la pareja {a}, y en la primera hay alguien: {r}.' },
	'ant.otraPareja': {
		t: 'En el {bloque}, delante de {p} no hay nadie en su pareja. El aviso de la pareja 0 dice que ahí hay alguien: el último es {r}.'
	},
	'ant.dentroSoloMinimo': {
		t: 'En las parejas del {bloque} no hay nadie antes de {p}. Queda mirar su mínimo, que no está en ellas: {r}.',
		caso: 'Queda el mínimo'
	},
	'ant.saltar': { t: 'El grupo con alguien que va justo antes es el {h}. De ahí interesa el último número, que es su máximo, {m}. Se lee sin entrar.' },
	'ant.fin': { t: 'Volvemos a juntar las dos mitades, grupo {g} y posición {p}: 4 × {g} + {p} = {r}. El anterior de {valor} es {r}.' },

	// ---- Consultar ----
	'esta.extremo': { t: '{valor} es el {cual} de todos. Está, y se ha sabido sin bajar a ningún grupo.', caso: 'Está' },
	'esta.unico': { t: 'El único número guardado es {min}, así que {valor} no está.', caso: 'No está' },
	'esta.fuera': { t: 'Todos los números van de {min} a {max}, y {valor} queda fuera. No está.', caso: 'No está' },
	'esta.partir': { t: '{valor} no es ni el mínimo ni el máximo, así que hay que bajar. En binario es {bits}: grupo {g}, posición {p}.' },
	'esta.grupoVacio': { t: 'En el grupo {g} no hay nadie, así que {valor} no está.', caso: 'No está' },
	'esta.dentroExtremo': { t: 'La posición {p} es justo el {cual} del grupo {g}. {valor} está.', caso: 'Está' },
	'esta.casilla': { t: 'A la posición {p} le toca la pareja {a}, {orden} casilla. Está ocupada: {valor} está.', caso: 'Está' },
	'esta.casillaNo': { t: 'A la posición {p} le toca la pareja {a}, {orden} casilla. Está libre: {valor} no está.', caso: 'No está' },

	// ---- Eliminar ----
	'eliminar.noEsta': { t: 'Antes de nada se consulta si {valor} está. No está, así que no hay nada que quitar.' },
	'eliminar.esta': { t: 'Antes de nada se consulta si {valor} está, y sí. Hay que quitarlo y dejar al día los mínimos, los máximos y el resumen.' },
	'eliminar.unico': { t: '{valor} era el único número. Se borran el mínimo y el máximo, y el conjunto queda vacío.', caso: 'El único' },
	'eliminar.minimo': {
		t: 'Se va el mínimo, {valor}. El resumen dice que el primer grupo con alguien es el {g}. Su mínimo, la posición {p}, es el número {nuevo}, que ocupa el puesto.',
		caso: 'Se va el mínimo',
		pregunta: { t: 'Se va el mínimo, {valor}. ¿Qué hay que mirar para saber quién ocupa su puesto?', opciones: ['El resumen y el mínimo de un solo grupo', 'Los mínimos de todos los grupos', 'Las casillas, una a una'] },
		porque: '{valor} no estaba en ningún grupo, así que abajo no deja hueco. Pero el que sube ya no puede seguir en el suyo: ahora hay que quitarlo a él.'
	},
	'eliminar.partir': { t: 'Hay que quitar {valor} de su grupo. En binario es {bits}: grupo {g}, posición {p}.' },
	'eliminar.sobra': { t: '{valor} ya es el mínimo, así que no puede seguir también en su grupo. En binario es {bits}: hay que quitarlo del grupo {g}, posición {p}.' },
	'eliminar.grupoSigue': { t: 'En el grupo {g} todavía queda alguien, así que el resumen no cambia.', pregunta: BORRAR_DEL_RESUMEN },
	'eliminar.grupoVacio': {
		t: 'El grupo {g} se ha quedado sin nadie. Hay que quitar el {g} del resumen, igual que se quita un número de un grupo.',
		caso: 'Grupo vacío', pregunta: BORRAR_DEL_RESUMEN,
		porque: 'Parece que hay que hacer el trabajo dos veces, pero no. Si el grupo se ha vaciado es que solo tenía un número, y para quitar el único basta con borrar dos apuntes.'
	},
	'eliminar.maximo': {
		t: '{sale} era el máximo. Según el resumen, el último grupo con alguien es el {h}, y su máximo es {m}: el nuevo máximo es {max}.', caso: 'Se va el máximo'
	},
	'eliminar.maximoMinimo': {
		t: '{sale} era el máximo y en los grupos ya no queda nadie. Solo queda el mínimo, {max}, que ahora es también el máximo.', caso: 'Se va el máximo'
	},
	'eliminar.fin': { t: '{valor} ya no está. Mínimos, máximos y resumen vuelven a cuadrar.' },

	'fuera.unico': { t: '{p} era el único del {bloque}. Se borran su mínimo y su máximo, y el bloque queda vacío.', caso: 'El único' },
	'fuera.minimo': {
		t: '{p} es el mínimo del {bloque}. Sube a su puesto {sube}, el primero que hay en las parejas, y ahora sobra ahí abajo.', caso: 'Se va el mínimo'
	},
	'fuera.casilla': { t: 'La posición {p} es la pareja {a}, {orden} casilla. Se deja libre.' },
	'fuera.aviso': { t: 'En la pareja {a} ya no queda nadie. El aviso que tiene encima pasa a decir «nadie».' },
	'fuera.maximo': { t: '{p} era el máximo del {bloque}. El mayor que queda es {m}, y se apunta en su lugar.', caso: 'Se va el máximo' }
};
