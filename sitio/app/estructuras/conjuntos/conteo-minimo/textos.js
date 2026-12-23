const QUE_RESPONDE = {
	t: 'Los contadores de {palabra} marcan {valores}. ¿Cuántas veces dirá la tabla que ha pasado?',
	opciones: ['{mayor}, el mayor', '{menor}, el menor', '{media}, la media']
};
const SUBE_O_NO = { t: 'El contador de la fila {fila} marca {antes} y {palabra} necesita que marque al menos {meta}. ¿Qué se hace?', opciones: ['Sube a {meta}', 'Se queda en {antes}'] };

export default {
	'vaciar': { t: 'Todos los contadores vuelven a 0. La tabla ocupa lo mismo que antes: nunca crece ni encoge.' },
	'lleno.palabras': {
		t: 'El dibujo admite {maximo} palabras distintas y ya están todas. Puedes repetir alguna, o vaciar la tabla.',
		porque: 'El límite es de la lista con lo que ha pasado de verdad. En la tabla siempre cabe otra palabra, aunque con cada una hay más mezcla.'
	},
	'lleno.llegadas': { t: 'El dibujo cuenta hasta {maximo} llegadas en total, y así se pasaría. Vacía la tabla para seguir probando.' },

	// ---- Llega una palabra ----
	'llega': {
		t: 'Pasa {palabra}. Cada fila tiene su propia función hash, y cada función elige una casilla de su fila: {columnas}.',
		porque: 'Una función hash convierte la palabra en un número, siempre el mismo para la misma palabra. Aquí cada fila hace la cuenta a su manera, para que dos palabras que coinciden en una fila no coincidan también en las demás.'
	},
	'llega.una': {
		t: 'Pasa {palabra}. La función hash hace una cuenta con sus letras y da una casilla: la {columnas}.',
		porque: 'La misma palabra da siempre la misma casilla. Por eso luego se puede volver a encontrar su contador.'
	},
	'sumar': { t: 'Fila {fila}: el contador de la casilla {c} pasa de {antes} a {ahora}.' },
	'sumar.compartida': {
		t: 'Fila {fila}: por la casilla {c} también {cuantas|pasa|pasan} {otras}. El contador sube de {antes} a {ahora}, todo mezclado.', caso: 'Casilla compartida',
		porque: 'El contador es un solo número. No sabe cuántas de esas llegadas son de cada palabra, así que en esta fila todas ellas parecerán más frecuentes de lo que son.'
	},
	'anadir.fin': {
		t: 'La llegada de {palabra} ya está contada. La tabla no ha guardado sus letras: {filas|solo ha cambiado un número|solo han cambiado unos números}.',
		porque: 'Da igual que pasen diez palabras distintas o diez millones: la tabla sigue teniendo {contadores} contadores. El precio es que a veces se mezclan.'
	},

	// ---- Muchas llegadas ----
	'cargar.palabra': { t: 'Pasa {palabra}, {veces} {veces|vez|veces}. {filas|Su contador queda|Sus contadores quedan} en {valores}.' },
	'cargar.fin': {
		t: 'Llegadas en total: {total}. Palabras distintas: {distintas}. La tabla sigue con sus {contadores} contadores de siempre.',
		porque: 'Con una lista de palabras harían falta más huecos cada vez que apareciera una nueva. Aquí no: por eso se usa con millones de cosas distintas.'
	},

	// ---- Preguntar ----
	'preguntar': {
		t: '¿Cuántas veces ha pasado {palabra}? Las mismas funciones hash llevan a las mismas casillas: {columnas}.',
		porque: 'Cada fila tiene su función hash: una cuenta con las letras de la palabra que siempre da la misma casilla. Por eso se sabe dónde mirar sin haber guardado la palabra.'
	},
	'preguntar.una': { t: '¿Cuántas veces ha pasado {palabra}? La misma función hash lleva a la misma casilla: la {columnas}.' },
	'leer': { t: 'Allí los contadores marcan {valores}. Hablan de la misma palabra, pero no se ponen de acuerdo.' },
	'leer.una': { t: 'El contador marca {menor}. No hay más filas con las que comparar, así que esa es la respuesta.' },
	'leer.iguales': { t: 'Los {cuantos} contadores marcan lo mismo, así que la respuesta es {menor}.' },
	'menor': {
		t: 'La tabla responde {menor}, el menor. Los que marcan más llevan dentro llegadas de otras palabras.',
		porque: 'Un contador nunca se queda corto: ahí están todas las llegadas de {palabra}, y quizá las de otras. Solo puede equivocarse por arriba, y el menor es el que menos se equivoca. La media o el mayor arrastrarían los errores de las demás filas.',
		pregunta: QUE_RESPONDE
	},
	'menor.cero': {
		t: 'La tabla responde 0, el menor. Si {palabra} hubiera pasado una sola vez, ese contador no estaría a 0.', caso: 'Un contador a 0',
		porque: 'Un contador nunca se queda corto, y aquí los números no bajan jamás. Por eso un 0 es seguro, aunque las otras filas marquen algo: eso lo han puesto otras palabras.',
		pregunta: QUE_RESPONDE
	},

	// ---- ¿Era verdad? ----
	'verdad.exacta': {
		t: 'Acierta: {palabra} ha pasado {real} {real|vez|veces}. Basta con que una de sus casillas no la comparta nadie.', caso: 'Respuesta exacta',
		porque: 'Para eso sirve tener varias filas. Es fácil coincidir con otra palabra en una, pero mucho más raro coincidir en todas.'
	},
	'verdad.exacta.una': {
		t: 'Acierta: {palabra} ha pasado {real} {real|vez|veces} y nadie más ha sumado en su casilla.', caso: 'Respuesta exacta',
		porque: 'Con una sola fila todo depende de eso. En cuanto otra palabra caiga en la misma casilla, la respuesta se pasará.'
	},
	'verdad.mejor': {
		t: 'Acierta: {palabra} ha pasado {real} {real|vez|veces}. Y eso que comparte todas sus casillas: el clásico habría respondido {clasico}.', caso: 'Respuesta exacta',
		porque: 'En el clásico cada llegada suma en todas sus filas, haga falta o no. Aquí, al no tocar los contadores que ya iban sobrados, se mezcla menos.'
	},
	'verdad.exceso': {
		t: 'La tabla dice {dice}, pero {palabra} ha pasado {real} {real|vez|veces}. En cada fila comparte casilla con alguien: {otras}.', caso: 'Se pasa',
		porque: 'Es el precio de ocupar tan poco. Nunca responde de menos, pero puede responder de más. Con más columnas hay menos coincidencias; con más filas, más ocasiones de que alguna salga limpia.'
	},
	'verdad.exceso.una': {
		t: 'La tabla dice {dice}, pero {palabra} ha pasado {real} {real|vez|veces}. En su casilla también suman las llegadas de {otras}.', caso: 'Se pasa',
		porque: 'Con una sola fila basta una coincidencia para equivocarse. Con más filas habría otros contadores donde mirar, y quizá alguno sin mezclar.'
	},
	'verdad.menosExceso': {
		t: 'La tabla dice {dice}, pero {palabra} ha pasado {real} {real|vez|veces}. Se pasa, aunque menos que el clásico, que habría dicho {clasico}.', caso: 'Se pasa'
	},
	'verdad.cero': { t: 'Y es verdad: {palabra} no ha pasado nunca. Cuando la tabla responde 0, no hay duda.', caso: 'Respuesta exacta' },
	'verdad.fantasma': {
		t: 'Pero {palabra} no ha pasado nunca. La tabla responde {dice} por culpa de quienes pasan por {filas|su casilla|sus casillas}: {otras}.', caso: 'Se pasa',
		porque: 'La tabla no guarda palabras, así que no puede saber que esta no la ha visto. Solo ve que donde le toca mirar no hay ningún 0.'
	},

	// ---- Todas a la vez ----
	'comparar.vacia': { t: 'Todavía no ha pasado ninguna palabra: no hay respuestas que comprobar.' },
	'comparar.exactas': {
		t: 'Preguntamos por {cuantas} {cuantas|palabra|palabras} y {cuantas|la respuesta es exacta|todas las respuestas son exactas}.',
		porque: 'Con pocas palabras es fácil que apenas se estorben. Según pasen más distintas, será más difícil que cada una conserve algún contador sin mezclar.'
	},
	'comparar.exceso': {
		t: 'Preguntamos por todas. Respuestas exactas: {exactas}. Se pasan: {pasadas}, y el final de su barra es lo que sobra. Ninguna se queda corta.',
		porque: 'Lo que sobra son llegadas de otras palabras que comparten casilla. Se puede reducir con más columnas o más filas, pero no asegurar que sea 0.'
	},
	'comparar.peor': {
		t: 'Ninguna se pasa más que {palabra}: {exceso} de más, cuando en realidad ha pasado {real} {real|vez|veces}.',
		porque: 'Lo que se pasa depende sobre todo de con quién comparte casilla. Una palabra rara que coincide en todas las filas con otras muy frecuentes parecerá frecuente también.'
	},
	'comparar.frecuente': {
		t: 'En cambio, la más frecuente es {palabra}, con {real} llegadas, y la tabla dice {dice}. Ahí el exceso casi no se nota.',
		porque: 'Pasarse en 3 da igual si son 40, y es un disparate si es 1. Por eso esta tabla sirve para encontrar lo que más se repite, no para contar lo raro.'
	},
	'comparar.clasico': {
		t: 'Con las mismas llegadas, sumando lo que se pasa cada palabra, aquí sale {exceso}. En el clásico saldría {clasico}.',
		porque: 'Las dos tablas ocupan lo mismo. La diferencia es que esta mira antes de sumar y solo toca los contadores que se quedarían cortos.'
	},
	'comparar.igualQueClasico': { t: 'Con estas llegadas, el clásico habría respondido lo mismo. La diferencia se nota cuando hay más mezcla.' },

	// ---- Juntar dos tablas ----
	'juntar.otra': {
		t: 'Otro ordenador ha contado por su cuenta: {flujo}. Su tabla tiene el mismo tamaño y las mismas funciones hash.',
		porque: 'Tienen que ser iguales. Si no, la casilla de una palabra en su tabla no sería la misma que en la nuestra, y juntar las dos no tendría sentido.'
	},
	'juntar.noCaben': { t: 'Entre los dos ordenadores saldrían {distintas} palabras distintas y el dibujo admite {maximo}. No se junta nada.' },
	'juntar.suma': {
		t: 'Se suma cada contador con el que ocupa su mismo sitio en la otra. No hace falta saber qué palabras pasaron.',
		pregunta: { t: 'Las dos tablas miden lo mismo y usan las mismas funciones hash. ¿Cómo se juntan?', opciones: ['Sumando casilla con casilla', 'Quedándose con el mayor de cada casilla', 'No se puede: hay que contar otra vez'] }
	},
	'juntar.fin': {
		t: 'Queda la misma tabla que si todo hubiera pasado por aquí. Llegadas en total: {total}.',
		porque: 'Así se reparte el trabajo: cada ordenador cuenta su parte y al final se envía una tabla pequeña, no la lista de todo lo que pasó.'
	},

	// ---- La variante conservadora ----
	'conservador.leer': {
		t: 'Antes de sumar, miramos cuánto llevaba. Sus contadores marcan {valores}: el menor es {menor}, así que con esta llegada serán {meta}.',
		porque: 'Es la misma pregunta de siempre, hecha un momento antes. Lo único que hace falta es que ningún contador de {palabra} se quede por debajo de {meta}.'
	},
	'conservador.todas': { t: 'Los {cuantos} marcan {menor}, así que ninguno llega. Suben todos a {meta}.' },
	'conservador.sube': { t: 'Fila {fila}: marca {antes}, y con eso se quedaría corto. Sube a {meta}.', pregunta: SUBE_O_NO },
	'conservador.deja': {
		t: 'Fila {fila}: ya marca {antes}. Para {palabra} basta con {meta}, así que no se toca.', caso: 'Se ahorra la suma',
		porque: 'Ese contador ya iba sobrado por las llegadas de otras palabras. Subirlo no mejora ninguna respuesta y estropearía las de quienes comparten la casilla.',
		pregunta: SUBE_O_NO
	},
	'conservador.fin': {
		t: 'La llegada de {palabra} ya está contada. Contadores que no ha hecho falta tocar: {quietos}.',
		porque: 'A cambio se pierde algo: ya no se pueden juntar dos tablas y que salga exactamente la que habría salido con todo junto, ni restar una llegada que se anula.'
	}
};
