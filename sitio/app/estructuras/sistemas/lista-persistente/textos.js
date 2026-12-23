const PORQUE_NO_SE_TOCA = 'La regla de una lista persistente es que un nodo no cambia nunca después de crearse. Así cualquier versión antigua se sigue leyendo igual, y compartir nodos no tiene peligro.';

const nace = {
	porque: 'Una versión no es más que un nombre que señala a su primer nodo. Crear otra no toca las que ya había.'
};

export default {
	'empezar': {
		t: 'Empezamos con una sola versión, {version}. Se lee {valores}: cada nodo señala al siguiente y el último, a nadie.',
		porque: 'Los nodos se crean empezando por el último. Así cada uno nace ya con su enlace puesto y no hay que cambiarlo después.'
	},
	'empezar.uno': { t: 'Empezamos con una sola versión, {version}, que tiene un solo nodo, {valores}. No señala a nadie, porque detrás no viene ninguno.' },
	'vacia': { t: '{version} está vacía: no tiene ningún nodo que quitar ni que cambiar.' },
	'noExiste': { t: 'No hay ninguna versión que se llame {version}. Puede que ya se haya olvidado.' },
	'lleno.versiones': { t: 'En el dibujo caben {maximo} versiones a la vez. Olvida alguna para poder crear otra.' },
	'lleno.largo': { t: 'En el dibujo caben listas de {maximo} nodos como mucho, y esta sería más larga.' },

	// ---- Nace una versión ---------------------------------------------------------
	'nace.comparte': { ...nace, t: '{version} empieza en {primero}. Nodos creados: {nuevos}. Nodos que comparte con versiones anteriores: {compartidos}. {antes} se lee igual que antes.' },
	'nace.sola': { ...nace, t: '{version} empieza en {primero}. Nodos creados: {nuevos}. No comparte ninguno con {antes}, que se lee igual que antes.' },

	// ---- Por delante --------------------------------------------------------------
	'anadir.nodo': {
		t: 'Se crea un nodo para {valor} que señala a {primero}, el primero de {version}. Detrás ya tiene la lista entera, sin copiar nada.',
		porque: 'Un nodo solo conoce al que va detrás. Los de {version} no se enteran de que ahora hay alguien más delante, así que sirven tal como están.',
		pregunta: { t: 'Queremos una versión con {valor} delante de {version}, que tiene {largo} {largo|nodo|nodos}. ¿Cuántos nodos hay que crear?' }
	},
	'anadir.unico': { t: '{version} está vacía, así que el nodo de {valor} no señala a nadie: será el único.' },
	'quitar.mira': { t: 'En {version}, detrás de {primero} viene {segundo}. La lista sin el primero ya existe: es lo que empieza en {segundo}.' },
	'quitar.miraUnico': { t: '{primero} es el único nodo de {version}. Sin él queda una lista vacía.' },
	'quitar.nace': {
		t: '{nueva} empieza en {segundo}. No se crea ningún nodo, y {primero} tampoco se borra: {version} todavía empieza en él.',
		porque: 'En una lista normal, {primero} se habría borrado. Aquí eso estropearía {version}, que sigue siendo una lista tan buena como la nueva.',
		pregunta: { t: '{nueva} va a empezar en {segundo}. ¿Qué se hace con {primero}?', opciones: ['Se borra: ya no hace falta', 'Se queda: {version} lo sigue usando', 'Se copia para {nueva}'] }
	},
	'quitar.naceVacia': {
		t: '{nueva} no señala a nadie: es la lista vacía. {primero} no se borra, porque {version} todavía empieza en él.',
		pregunta: { t: '{nueva} va a quedar vacía. ¿Qué se hace con {primero}?', opciones: ['Se borra: ya no hace falta', 'Se queda: {version} lo sigue usando', 'Se copia para {nueva}'] }
	},

	// ---- Cambiar uno ----------------------------------------------------------------
	'cambiar.llega': {
		t: 'Pasando por {delante} se llega a {viejo}, en la posición {i}. No se puede escribir encima: {version} dejaría de leerse como antes.',
		porque: PORQUE_NO_SE_TOCA
	},
	'cambiar.primero': {
		t: 'En la posición {i} está {viejo}, el primero. No se puede escribir encima: {version} dejaría de leerse como antes.',
		porque: PORQUE_NO_SE_TOCA
	},
	'cambiar.nodo': {
		t: 'Se crea otro nodo, con {valor} y el mismo enlace que {viejo}: señala a {sig}. De ahí en adelante, todo se comparte.',
		porque: 'Hacen falta el nodo que cambia y una copia de cada uno de los que van delante. Los de detrás sirven tal como están.',
		pregunta: { t: '{version} tiene {largo} nodos y queremos otra versión con {valor} en lugar de {viejo}. ¿Cuántos nodos habrá que crear?' }
	},
	'cambiar.nodoFinal': {
		t: 'Se crea otro nodo, con {valor}. {viejo} era el último, así que el nuevo tampoco señala a nadie.',
		porque: 'Hacen falta el nodo que cambia y una copia de cada uno de los que van delante. Detrás del último no queda nada que compartir.',
		pregunta: { t: '{version} tiene {largo} nodos y queremos otra versión con {valor} en lugar de {viejo}. ¿Cuántos nodos habrá que crear?' }
	},

	// ---- Copiar lo que va delante -----------------------------------------------------
	'copiar.uno': {
		t: '{original} señala al {viejo} viejo, y eso no se toca. Se hace una copia de {original} que señala al {sig} nuevo.',
		porque: 'Un nodo tiene un solo enlace: no puede señalar a la vez a lo que viene detrás en la versión vieja y a lo que viene detrás en la nueva.',
		pregunta: { t: 'En la versión nueva, detrás de {original} tiene que venir el {sig} nuevo, no el {viejo} viejo. ¿Cómo se consigue?', opciones: ['Cambiando el enlace de {original}', 'Con una copia de {original} que señale al nuevo'] }
	},
	'copiar.ultimo': {
		t: '{original} no señala a nadie, y eso no se toca. Se hace una copia de {original} que señala a {sig}.',
		porque: 'Si se cambiara el enlace de {original}, la versión vieja sería de pronto más larga.'
	},
	'copiar.resto': {
		t: 'Con los que van delante pasa lo mismo, uno detrás de otro: se copian {originales}.',
		porque: 'Copiar uno obliga a copiar al que lo señalaba, y así hasta el primero. Por eso cambiar algo cerca del final sale caro.'
	},

	// ---- Por detrás, y unir --------------------------------------------------------------
	'final.llega': {
		t: '{ultimo} es el último de {version}. Para poner {valor} detrás habría que cambiar su enlace, y los nodos no se cambian.',
		porque: PORQUE_NO_SE_TOCA
	},
	'final.nodo': {
		t: 'Se crea el nodo de {valor}, que será el último: no señala a nadie.',
		porque: 'Detrás del nodo nuevo no hay nada que compartir. Hay que copiar todos los que van delante: añadir al final es lo más caro que se le puede pedir a esta lista.',
		pregunta: { t: '{version} tiene {largo} {largo|nodo|nodos} y queremos otra versión con {valor} al final. ¿Cuántos nodos habrá que crear?' }
	},
	'unir.junta': {
		t: 'Detrás de {ultimo}, el último de {a}, tiene que venir {primero}, el primero de {b}. Se copiará {a}; {b} se comparte entera.',
		porque: 'Los nodos de {b} no necesitan saber qué va delante de ellos. Los de {a} sí tienen que llevar a un sitio nuevo.',
		pregunta: { t: 'Queremos una lista con {a} delante y {b} detrás. ¿Qué habrá que copiar?', opciones: ['Solo los nodos de {a}', 'Solo los nodos de {b}', 'Los de las dos'] }
	},
	'unir.consigo': {
		t: '{a} irá dos veces seguidas: detrás de {ultimo}, el último, vuelve a venir {primero}, el primero. Delante va una copia; detrás, los nodos de siempre.',
		porque: 'Si {ultimo} señalara a {primero}, la lista daría vueltas sin acabar nunca.'
	},
	'unir.vacia': { t: '{vacia} está vacía, así que juntas son lo mismo que {otra}: {nueva} señala al mismo nodo. No se crea ninguno.' },
	'unir.vacias': { t: 'No hay ningún nodo que juntar: {nueva} también está vacía y no señala a nadie.' },

	// ---- Ir de una a otra ----------------------------------------------------------------
	'elegir': {
		t: 'Partimos de {version}. Se lee {valores}, exactamente igual que el día en que se creó.',
		porque: 'Elegir una versión no cambia ningún nodo. Solo decide de cuál sale la siguiente: de una misma versión pueden salir varias.'
	},
	'elegir.vacia': { t: 'Partimos de {version}, que está vacía.' },
	'olvidar.suelta': {
		t: 'Se borra el nombre {version}. Ya no se llega desde ninguna versión a {basura}: {n|es|son} basura, {n|un nodo que ocupa|nodos que ocupan} memoria sin servir a nadie.',
		porque: 'Mirando un nodo suelto no se sabe si sobra. Los lenguajes que usan estas listas llevan un recolector de basura que lo averigua, o cuentan cuántos señalan a cada nodo.',
		pregunta: { t: 'Vamos a olvidar {version}. ¿Cuántos nodos dejarán de hacer falta?' }
	},
	'olvidar.vacia': { t: 'Se borra el nombre {version}. Era una versión vacía, sin nodos, así que no hay nada más que borrar.' },
	'olvidar.nada': {
		t: 'Se borra el nombre {version}. Por todos sus nodos pasa también alguna otra versión, así que no sobra ninguno.',
		pregunta: { t: 'Vamos a olvidar {version}. ¿Cuántos nodos dejarán de hacer falta?' }
	},
	'olvidar.libera': { t: 'Se libera la memoria de {basura}. {quedan|El otro se queda: todavía lo|Los demás se quedan: todavía los} usa alguna versión.' },
	'olvidar.liberaTodo': { t: 'Se libera la memoria de {basura}. Ya no queda ningún nodo: {versiones|la versión que hay está vacía|las versiones que hay están vacías}.' },
	'olvidar.elige': { t: 'Partíamos de {version}, que ya no existe. A partir de ahora partimos de {otra}, la {versiones|única que queda|más reciente}.' },
	'olvidar.unica': { t: '{version} es la única versión que queda. Para empezar de cero, usa «Empezar con…».' }
};
