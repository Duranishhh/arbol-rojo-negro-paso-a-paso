import { textosGrafo } from '../../_comun/grafo.js';

// Aquí los vértices son personas y tareas, así que se añaden y se unen con otras frases.
const { 'grafo.lleno': _lleno, 'grafo.vertice': _vertice, ...deGrafo } = textosGrafo;

const CAPAS = { t: 'Desde {personas} llegamos a {cuantasNuevas|una tarea nueva|tareas nuevas}: {nuevas}. ¿Hay que seguir buscando más lejos?', opciones: ['No: ya hay alguna libre', 'Sí: aún no hay ninguna libre'] };
const MAS = { t: 'Nadie puede sumarse sin mover a otro. ¿Se formarían más parejas cambiando a alguien de tarea?', opciones: ['Sí', 'No'] };
const VUELTA = 'El camino empieza en una persona libre y acaba en una tarea libre. Por eso tiene una arista suelta más que parejas, y al darle la vuelta sale una pareja más.';

export default {
	...deGrafo,
	'grafo.arista': { t: 'Una arista une {de} con {a}: esa persona sabe hacer esa tarea.' },
	'lleno': { t: 'Con {maximo} {que} la columna ya está llena.' },
	'nueva.persona': { t: 'Llega {nuevo}. De momento no sabe hacer ninguna tarea: hay que unirla con las que sepa.' },
	'nueva.tarea': { t: 'Se añade la tarea {nuevo}. De momento nadie sabe hacerla.' },
	'mismoLado.personas': { t: '{v} y {w} son dos personas. Una arista solo puede unir a una persona con una tarea.' },
	'mismoLado.tareas': { t: '{v} y {w} son dos tareas. Una arista solo puede unir a una persona con una tarea.' },

	'inicio': {
		t: 'Cada arista une a una persona con una tarea que sabe hacer. Queremos formar tantas parejas como se pueda, sin repetir a nadie.',
		porque: 'Cada persona hace como mucho una tarea, y cada tarea la hace como mucho una persona. Por ahora todos están libres.'
	},

	// ---- Uno a uno ----
	'turno': { t: 'Le toca a {p}, que está libre y sabe hacer {cuantas|la tarea|las tareas} {cuales}.' },
	'sinOpciones': { t: '{p} no sabe hacer ninguna tarea, así que se queda sin pareja.' },
	'coge': { t: 'Le toca a {p}, que sabe hacer {cuantas|la tarea|las tareas} {cuales}. La {t} está libre y se la queda.' },
	'directa': { t: 'La tarea {t} sí está libre: {p} se la queda, y no hace falta mover a nadie.' },
	'ocupada': {
		t: '{p} prueba con la {t}, pero ya la hace {otra}. ¿Podría {otra} hacer otra cosa? Vamos a verlo.',
		caso: 'Tarea ocupada',
		porque: 'Descartar la {t} sin más sería rendirse pronto. Si {otra} encuentra otra tarea, la {t} queda libre para {p}.'
	},
	'noPuede': {
		t: '{otra} no puede cambiar: también sabe hacer {cuantas|la tarea|las tareas} {resto}, pero en esta búsqueda ya {cuantas|se ha mirado|se han mirado}. Se queda con la {t}, y {p} sigue buscando.',
		caso: 'No se puede mover',
		porque: 'Volver a una tarea ya mirada no ayuda: o se vio que por ella no se llega a ninguna libre, o es una de las que estamos intentando dejar libres. Sin esta norma daríamos vueltas.'
	},
	'noSabeMas': { t: '{otra} no sabe hacer nada más, así que no puede cambiar. Se queda con la {t}, y {p} sigue buscando.', caso: 'No se puede mover' },
	'libre': {
		t: '{otra} también sabe hacer la {t}, que está libre. El camino {camino} alterna aristas sueltas, que no son pareja, con aristas que sí lo son.',
		caso: 'Camino encontrado',
		porque: 'Empieza en una persona libre y acaba en una tarea libre. Se llama camino aumentante porque permite formar una pareja más.'
	},
	'voltear': {
		t: 'Damos la vuelta al camino {camino}: {parejas|la pareja se suelta|las parejas se sueltan} y las aristas sueltas pasan a ser pareja. Parejas: antes {antes}, ahora {ahora}.',
		pregunta: { t: 'Vamos a dar la vuelta al camino {camino}: lo suelto será pareja y lo que era pareja se soltará. ¿Qué tarea hará {quien}?' },
		porque: VUELTA
	},
	'falla': {
		t: 'No hay sitio para {p}. Entre {quienes} solo saben hacer {cuantas|la tarea|las tareas} {cuales}: sobra una persona, se repartan como se repartan.',
		caso: 'Sobra uno',
		porque: 'Se ha probado a mover a todos los que tenían una tarea de {p}, a los que podían dejarles sitio, y así hasta el final. No es que falte buscar: es que no hay tareas para tantos.'
	},
	'yaColocada': { t: '{p} ya tiene tarea, la {t}. No hace falta buscarle sitio.' },

	// ---- Sin recolocar ----
	'voraz.inicio': { t: 'Probamos lo más simple: cada persona coge la primera tarea libre que sepa hacer, y después nadie cambia.' },
	'voraz.coge': { t: '{p} coge la {t}, la primera que ve libre.' },
	'voraz.nada': { t: '{p} se queda sin tarea: solo sabe hacer {cuantas|la tarea|las tareas} {cuales}, y ya {cuantas|está cogida|están cogidas}.' },
	'voraz.corto': {
		t: 'Parejas: {cuantas}. Sin mover a nadie no cabe ninguna más, pero cambiando a alguien de tarea se llega a {maximo}.',
		pregunta: MAS,
		porque: 'Que no se pueda añadir otra no significa que sea lo máximo. Una elección que parecía buena puede quitarle a otro su única tarea.'
	},
	'voraz.justo': {
		t: 'Parejas: {cuantas}. Esta vez es el máximo, pero nada lo garantizaba: con otras aristas podría haberse quedado corto.',
		pregunta: MAS
	},

	// ---- Por fases ----
	'fase.directa': {
		t: 'Fase 1. Todos están libres, así que hay caminos de una sola arista. Vamos usando los que no repiten a nadie: {parejas}.',
		porque: 'En cada fase se usan a la vez varios caminos, los más cortos que haya. Un camino de una arista es simplemente una persona libre junto a una tarea libre.'
	},
	'capas.inicio': {
		t: 'Fase {fase}. {cuantas|Buscamos desde la única persona libre|Buscamos a la vez desde todas las personas libres}: {libres}. Esa es la primera capa.',
		porque: 'Es un recorrido en anchura que empieza en varios sitios. Así aparecen primero los caminos más cortos, vengan de quien vengan.'
	},
	'capas.siguen': {
		t: 'Desde {personas} llegamos a {cuantasNuevas|una tarea nueva|tareas nuevas}: {nuevas}. {cuantasNuevas|Está ocupada, así que seguimos desde quien la hace|Todas están ocupadas, así que seguimos desde quienes las hacen}: {duenas}.',
		pregunta: CAPAS
	},
	'capas.llega': {
		t: 'Desde {personas} llegamos a {cuantasNuevas|una tarea nueva|tareas nuevas}: {nuevas}. Ya hay {cuantasLibres|una libre|varias libres}: {libres}. Los caminos más cortos tienen {largo} aristas, y no buscamos más lejos.',
		pregunta: CAPAS
	},
	'capas.nada': { t: 'Desde {personas} no se llega a ninguna tarea nueva, y no ha aparecido ninguna libre. Por muchos cambios que hagamos, no se gana otra pareja.' },
	'fase.camino': { t: 'Bajando de capa en capa sale el camino {camino}. Va de una persona libre a una tarea libre y alterna aristas sueltas, que no son pareja, con aristas que sí lo son.' },
	'fase.otroCamino': {
		t: 'En las mismas capas hay otro camino, {camino}, que no comparte a nadie con los anteriores. También se usa.',
		porque: 'Como no se pisan, usar uno no estropea el otro. Así una sola búsqueda sirve para varias parejas.'
	},
	'fase.fin': {
		t: 'No quedan más caminos de {largo} aristas que no pisen a los ya usados. Caminos de esta fase: {cuantos}. Hay que medir las capas otra vez.',
		porque: 'Los caminos de la fase siguiente serán más largos. Y cuanto más largos son, menos caben sin pisarse: por eso hacen falta pocas fases.'
	},

	// ---- El final ----
	'fin.todos': { t: 'Todas las personas tienen tarea. Parejas: {cuantas}. No puede haber más, porque nadie puede estar en dos.' },
	'fin': { t: 'Ya no queda ningún camino por el que ganar una pareja. Parejas: {cuantas}. Sin tarea: {libres}.' },
	'fin.nada': { t: 'No se puede formar ninguna pareja: no hay ninguna arista entre una persona y una tarea.' },
	'cobertura': {
		t: '¿Y si se pudiera mejor? No: toda arista toca a {cuantas|este vértice|alguno de estos vértices}: {cubren}. {cuantas|Solo puede estar en una|Cada uno puede estar en una sola} pareja, así que no caben más de {cuantas}.',
		caso: 'Es el máximo',
		porque: 'Cada pareja gasta al menos un vértice señalado, así que no puede haber más parejas que vértices señalados. Cuando el reparto es el máximo, siempre hay un grupo así con tantos vértices como parejas: es el teorema de König.'
	}
};
