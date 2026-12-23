const REPONER = {
	t: 'Se va {campeon}, que había llegado de la lista {lista}. ¿Quién ocupa su hoja?',
	opciones: ['El siguiente de la lista {lista}', 'Nadie: en esa lista ya no queda ninguno', 'El que perdió la final contra él']
};
const PASA = { t: 'Se cruzan {sube} y {rival}. ¿Quién pasa?', opciones: ['{sube}', '{rival}'] };
const SIGUE = { t: 'Llega {sube} al nodo donde está guardado {guardado}. ¿Quién sigue adelante?', opciones: ['{sube}', '{guardado}'] };
const EMPATE = { t: 'Se cruzan un {sube} de la lista {suya} y otro de la lista {otra}. ¿Quién pasa?', opciones: ['El de la lista {suya}', 'El de la lista {otra}'] };

const PORQUE_CAMINO = 'En los demás partidos no jugó el que se ha ido, así que su resultado sigue valiendo. Con ocho listas se repiten tres partidos, uno por ronda, en vez de los siete.';
const PORQUE_EMPATE = 'Podría pasar cualquiera de los dos. Con esta norma, los valores iguales salen en el orden de las listas, y eso viene bien cuando cada valor lleva más datos detrás.';
const PORQUE_RONDA = 'Gana el menor porque lo que se busca es quién tiene que salir primero. Si dos empatan, pasa el de la lista que va antes.';
const PORQUE_INFINITO = 'Sin ese ∞ habría que preguntar en cada partido si hay alguien enfrente. Así todos los partidos se juegan igual.';

export default {
	'vacio': { t: 'No hay torneo en marcha. Primero hay que presentar las listas.' },
	'vaciar': { t: 'Se retiran todos los jugadores: hojas, nodos y salida quedan vacíos.' },
	'agotado': { t: 'El campeón es ∞: ya no queda nadie en ninguna lista. No hay nada que sacar.' },

	// ---- El torneo inicial ----------------------------------------------------

	'jugar.ordena': {
		t: 'Cada lista tiene que venir de menor a mayor. Antes de empezar se ordenan las que no lo estaban: {listas}.',
		porque: 'Si la lista está ordenada, su primero es su menor, y con enseñar a ese basta para representarla.'
	},
	'jugar.hojas': {
		t: 'Hay {cuantas} listas ordenadas. El primero de cada una, que es su menor, ocupa una hoja: el punto de partida del árbol.',
		porque: 'El menor de todos tiene que ser el primero de alguna lista. Por eso basta con que compitan los primeros; los demás esperan detrás.'
	},
	'jugar.relleno': { t: 'Para que nadie se quede sin pareja, {vacias|la hoja que sobra lleva|las hojas que sobran llevan} ∞: un valor mayor que cualquiera, que siempre pierde.', porque: PORQUE_INFINITO },

	'ganar.ronda': {
		t: 'Primera ronda, con {partidos} partidos. Cada pareja se compara y el menor de los dos se apunta en el nodo al que llegan.',
		porque: PORQUE_RONDA
	},
	'ganar.partido': {
		t: 'Juegan {a} y {b}. Gana el menor: {ganador} se apunta en el nodo al que llegan los dos.',
		porque: 'Es una copia: {ganador} sigue también en su hoja. Cada nodo recuerda quién ganó allí.'
	},
	'ganar.empate': { t: '{a} y {b} empatan. Pasa el de la lista {lista}, que va antes.', porque: PORQUE_EMPATE },
	'ganar.empateFinal': { t: 'En la final empatan {a} y {b}. Gana el de la lista {lista}, que va antes: está en la raíz del árbol y es el campeón.', porque: PORQUE_EMPATE },
	'ganar.solo': { t: '{ganador} pasa sin esfuerzo: enfrente solo hay un ∞, que pierde contra cualquiera.', porque: PORQUE_INFINITO },
	'ganar.final': {
		t: 'La final: {a} contra {b}. Gana {ganador}, el menor de todas las listas. Ese nodo es la raíz del árbol, y ahí está el campeón.',
		porque: 'Cada partido descarta a alguien que seguro que no es el menor. Quien llega al final sin perder tiene que serlo.'
	},

	'perder.ronda': {
		t: 'Primera ronda, con {partidos} partidos. En cada nodo se queda guardado el que pierde, y el menor de los dos sigue adelante.',
		porque: PORQUE_RONDA
	},
	'perder.partido': {
		t: 'Juegan {a} y {b}. {perdedor} pierde y se queda guardado en el nodo; {ganador}, que es menor, sigue adelante.',
		porque: 'El perdedor es justo quien habrá que recordar: cuando el ganador se vaya, su relevo tendrá que medirse con él.',
		pregunta: { t: 'Juegan {a} y {b}, y gana el menor. ¿Quién se queda guardado en el nodo?', opciones: ['{a}', '{b}'] }
	},
	'perder.empate': { t: '{a} y {b} empatan. Sigue adelante el de la lista {lista}, que va antes; el otro se queda en el nodo.', porque: PORQUE_EMPATE },
	'perder.solo': { t: 'Enfrente de {ganador} solo hay un ∞, que pierde contra cualquiera y se queda en el nodo. {ganador} sigue adelante.', porque: PORQUE_INFINITO },
	'perder.campeon': {
		t: '{campeon} no ha perdido ningún partido, así que no está en ningún nodo. Ocupa una casilla aparte, la del campeón.',
		porque: 'Cada jugador aparece una sola vez a la derecha de las hojas: en el nodo donde perdió o, si no ha perdido, como campeón.'
	},

	// ---- Sacar al campeón -----------------------------------------------------

	'sacar.sale': {
		t: 'El campeón, {campeon}, pasa a la salida. La letra que llevaba dice de qué hoja venía: la de la lista {lista}.',
		porque: 'Es el menor de todas las hojas. Y si las listas están ordenadas, ninguno de los que esperan detrás puede ser menor que él.'
	},
	'sacar.repone': {
		t: 'El siguiente de la lista {lista}, {nuevo}, ocupa la hoja. Solo se repiten los partidos que jugó {campeon}, uno por ronda: {partidos}.',
		porque: PORQUE_CAMINO, pregunta: REPONER
	},
	'sacar.agota': {
		t: 'La lista {lista} se ha acabado: su hoja pasa a ∞, que es mayor que cualquiera y siempre pierde. Partidos que repetir: {partidos}.',
		porque: PORQUE_INFINITO, pregunta: REPONER
	},

	'repetir.gana': { t: '{sube} es menor que {rival}, que llega por la otra rama. Pasa {sube}.', pregunta: PASA },
	'repetir.pierde': {
		t: '{rival}, que llega por la otra rama, es menor que {sube}. Pasa {rival}, y {sube} no llega más lejos.',
		porque: 'En la rama de {rival} no ha cambiado nada, así que no hay que volver a mirarla: basta con lo que quedó apuntado.', pregunta: PASA
	},
	'repetir.empate': { t: '{sube} y {rival} empatan. Pasa el de la lista {lista}, que va antes.', porque: PORQUE_EMPATE, pregunta: EMPATE },
	'repetir.empateFinal': { t: 'En la final empatan {sube} y {rival}. El campeón es el de la lista {lista}, que va antes.', porque: PORQUE_EMPATE, pregunta: EMPATE },
	'repetir.final': { t: 'En la final se cruzan {sube} y {rival}. El campeón es {campeon}, el menor de todas las hojas.', pregunta: PASA },
	'repetir.nadie': { t: 'Las dos ramas que llegan a este nodo están agotadas. Pasa un ∞.' },

	'aspira.gana': {
		t: '{sube} es menor que {guardado}, el que estaba guardado en este nodo. {sube} sigue adelante y {guardado} no se mueve.', caso: 'Sigue el que llega',
		porque: 'No hace falta mirar la otra rama: su ganador es justamente el que está guardado aquí.', pregunta: SIGUE
	},
	'aspira.pierde': {
		t: 'En este nodo está guardado {guardado}, que es menor que {sube}. Se cambian: {sube} se queda y {guardado} sigue adelante.', caso: 'Se cambian',
		porque: '{guardado} había perdido aquí contra el campeón que se ha ido, pero le gana al que llega ahora.', pregunta: SIGUE
	},
	'aspira.empate': { t: 'Llega {sube} y empata con {guardado}, el que estaba guardado. Sigue adelante el de la lista {lista}, que va antes; el otro se queda en el nodo.', porque: PORQUE_EMPATE, pregunta: EMPATE },
	'aspira.nadie': { t: 'El que llega y el que estaba guardado son dos ∞. Da igual cuál siga adelante.' },
	'aspira.campeon': { t: 'No quedan nodos por delante: {campeon} es el nuevo campeón, el menor de todas las hojas.' },

	'fin': { t: 'Quien gana la final es un ∞: ya no queda nadie en ninguna lista. La mezcla ha terminado.' },

	// ---- Hasta el final -------------------------------------------------------

	'mezclar.sale': { t: 'Sale {campeon} y el siguiente de la lista {lista}, {nuevo}, ocupa su hoja.' },
	'mezclar.agota': { t: 'Sale {campeon}, el último de la lista {lista}. Su hoja pasa a ∞.' },
	'mezclar.repite': { t: 'Se repiten los partidos que hay entre la hoja de la lista {lista} y la final. El nuevo campeón es {campeon}.' },
	'mezclar.fin': {
		t: 'Todas las listas están agotadas. Sacar {cuantos} {cuantos|valor|valores} ha costado {comparaciones} {comparaciones|comparación|comparaciones}.',
		porque: 'Cada salida cuesta una comparación por ronda. Un montículo suele hacer dos por nivel: una para elegir entre los dos hijos y otra con el que baja.'
	},

	// ---- Cambiar a un jugador -------------------------------------------------

	'cambiar.nadie': { t: 'En la hoja de la lista {lista} no hay ningún jugador que cambiar.' },
	'cambiar.igual': { t: 'El de la lista {lista} ya vale {viejo}. No cambia nada, así que no hay partidos que repetir.' },
	'cambiar.desordena': {
		t: 'Ahora {nuevo} tiene detrás a {siguiente}, que es menor: la lista {lista} ha dejado de estar ordenada, y la salida tampoco lo estará.',
		porque: 'El torneo solo compara las hojas. Si alguien menor espera detrás, no se entera hasta que le toca ocupar la suya.'
	},
	'cambiar.tarde': {
		t: '{nuevo} es menor que {ultimo}, que ya ha salido. El torneo sigue funcionando, pero la salida no quedará ordenada.',
		porque: 'Lo que ya está en la salida no se mueve. El torneo solo elige al menor de los que están ahora en las hojas.'
	},
	'cambiar.hoja': {
		t: 'En la hoja de la lista {lista}, {viejo} pasa a valer {nuevo}. Hay que repetir sus partidos, uno por ronda: {partidos}.',
		porque: 'Vale para cualquier hoja, no solo la del campeón, porque el rival de cada partido está apuntado en la otra rama. Un árbol de perdedores no puede: en el camino solo están los que perdieron allí.'
	}
};
