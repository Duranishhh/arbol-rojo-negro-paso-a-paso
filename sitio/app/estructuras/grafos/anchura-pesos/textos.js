import { textosGrafo, textosPeso } from '../../_comun/grafo.js';

// Con pesos, la frase de unir es la de textosPeso.
const { 'grafo.arista': _, ...deGrafo } = textosGrafo;

const DECIDIR = { t: 'Hasta ahora se llegaba a {vecino} con {antes}. Por {actual} serían {cuenta}. ¿Qué toca?', opciones: ['Quedarse con el camino nuevo', 'Dejarlo como estaba'] };
const EXTREMO = { t: 'Por {actual} aparece {vecino}, y la arista que los une pesa {peso}. ¿Por qué lado de la bicola entra su ficha?', opciones: ['Por el frente', 'Por el final'] };

export default {
	...deGrafo,
	...textosPeso,

	'inicio': {
		t: 'Salimos de {origen} con distancia 0. Su ficha entra en la bicola, una fila de espera en la que se puede entrar por los dos lados.',
		porque: 'La distancia de un vértice es la suma de los pesos por los que se pasa. Mientras no se conoce ningún camino, es infinita (∞).'
	},
	'sale': {
		t: '{actual} sale por el frente con distancia {distancia}. Nadie que espere está más cerca, así que esa distancia ya es definitiva.',
		porque: 'La bicola está siempre ordenada, de menor a mayor distancia. Los caminos por quienes ya salieron están comprobados. Cualquier otro pasaría antes por alguien que espera, igual de lejos o más, y ningún peso resta.'
	},
	'vieja': {
		t: 'La ficha de {vertice} con {vieja} es vieja: {vertice} ya salió con {buena}. Se tira sin mirar nada.',
		caso: 'Ficha vieja',
		pregunta: { t: 'Le toca a la ficha de {vertice} con {vieja}, pero {vertice} ya salió con {buena}. ¿Qué se hace?', opciones: ['Mirar otra vez sus vecinos', 'Tirarla'] },
		porque: 'Un vértice puede tener varias fichas si se le encontró un camino mejor mientras esperaba. La primera que sale es la buena; las demás solo darían caminos más caros.'
	},
	'sinVecinos': { t: 'De {actual} no sale ninguna arista: no hay a quién mirar.' },
	'saltar': {
		t: 'Desde {actual} no hay nada que mejorar en {vecinos}: su distancia ya es definitiva.',
		porque: 'Quien ha salido antes estaba igual de cerca o más. Volver a él pasando por {actual} no puede costar menos.'
	},
	'descubrir.frente': {
		t: 'Llegamos a {vecino} con {cuenta}. La arista pesa 0: está tan cerca como {actual}, así que entra por el frente.',
		caso: 'Peso 0', pregunta: EXTREMO,
		porque: 'Nadie en la bicola tiene una distancia menor que {total}. Ponerlo delante la deja ordenada sin tener que buscarle sitio.'
	},
	'descubrir.final': {
		t: 'Llegamos a {vecino} con {cuenta}. La arista pesa 1: está un paso más lejos que {actual}, así que entra por el final.',
		caso: 'Peso 1', pregunta: EXTREMO,
		porque: 'En la bicola solo puede haber dos distancias: la de {actual} y la que la supera en 1. Como {total} es la mayor de las dos, su sitio es el último.'
	},
	'mejora': {
		t: 'Por {actual} se llega a {vecino} con {cuenta}, menos que {antes}. Entra otra ficha por el frente, y la de {antes} se queda, ya vieja.',
		caso: 'Camino mejor', pregunta: DECIDIR,
		porque: 'La distancia de {vecino} no era definitiva: aún esperaba. No hace falta buscar la ficha vieja para quitarla, porque la nueva saldrá antes.'
	},
	'noMejora': {
		t: 'Por {actual} se llegaría a {vecino} con {cuenta}, que no es menos que {antes}. {vecino} se queda como estaba.',
		caso: 'No mejora', pregunta: DECIDIR,
		porque: 'Solo interesa un camino si es más barato. Si empatan, cambiar no ganaría nada.'
	},
	'aunNo': {
		t: 'Ya sabemos llegar a {destino} con {distancia}, pero no paramos: hasta que salga no es seguro que sea el camino más barato.',
		pregunta: { t: 'Tenemos un camino hasta {destino}, nuestro destino. ¿Hemos terminado?', opciones: ['Sí, ya sabemos llegar', 'No, hay que esperar a que salga'] },
		porque: 'La distancia solo es definitiva cuando el vértice sale, no cuando entra.'
	},
	'llega': {
		t: 'Ha salido {destino}, nuestro destino, con distancia {distancia}. Ya no puede bajar: paramos aquí.',
		porque: 'Los que siguen esperando están igual de lejos o más. Seguir con ellos no cambiaría este camino.'
	},
	'camino': {
		t: 'De cada vértice recordamos desde cuál se llegó. Volviendo atrás desde {destino} sale el camino: {camino}. Cuesta {distancia}.',
		porque: 'Ese recuerdo son las aristas gruesas que se han ido marcando. Al terminar solo quedan las de este camino, desde {origen}.'
	},
	'camino.mismo': { t: '{origen} es a la vez origen y destino: ya estamos allí, y no cuesta nada.' },
	'sinCamino': { t: 'No quedan fichas y {destino} no ha salido: desde {origen} no hay ningún camino hasta allí.' },
	'fin.todos': {
		t: 'No quedan fichas: cada vértice tiene ya su distancia más corta desde {origen}.',
		porque: 'Son las mismas distancias que da Dijkstra, y los vértices también han salido de menor a mayor. La ventaja está en la espera: aquí cada ficha ha ido directa a su sitio, sin compararla con las demás.'
	},
	'fin.faltan': { t: 'No quedan fichas. Vértices a los que no se llega desde {origen}: {faltan}. Su distancia se queda en infinito.' },
	'fin.solo': { t: 'No quedan fichas. {origen} es el único vértice del grafo, así que no hay más distancias que buscar.' },

	'dial.cubetas': {
		t: 'La arista que más pesa vale {maximo}, así que bastan {cuantas} cubetas. Cada una guarda a los que esperan con una misma distancia.',
		porque: 'Un vecino está, como mucho, {maximo} más lejos que el vértice que sale. Entre el más cercano y el más lejano de los que esperan nunca hay más de {cuantas} distancias distintas.'
	},
	'dial.unaCubeta': { t: 'Ninguna arista pesa más de 0. Todo lo que se alcance estará a distancia 0, así que basta con una cubeta.' },
	'dial.inicio': {
		t: 'Salimos de {origen}: su distancia es 0 y su ficha espera en la cubeta 0. El turno señala la cubeta que se está vaciando.',
		porque: 'La distancia de un vértice es la suma de los pesos por los que se pasa. Mientras no se conoce ningún camino, es infinita (∞).'
	},
	'dial.sale': {
		t: '{actual} sale de la cubeta {cubeta} con distancia {distancia}. Nadie que espere está más cerca, así que ya es definitiva.',
		porque: 'Las cubetas se vacían por orden de distancia. Los caminos por quienes ya salieron están comprobados. Cualquier otro pasaría antes por alguien que espera, igual de lejos o más, y ningún peso resta.'
	},
	'dial.avanza': {
		t: 'La cubeta {de} se ha vaciado. La siguiente que tiene fichas es la {cubeta}, la de distancia {distancia}.',
		pregunta: { t: 'La cubeta {de} se ha vaciado. ¿Cuál toca ahora?' },
		porque: 'Para encontrar al más cercano no se compara nada: basta con avanzar hasta la primera cubeta con fichas.'
	},
	'dial.vuelta': {
		t: 'La cubeta {de} se ha vaciado. Tras la {ultima} se vuelve a la 0, y la primera con fichas es la {cubeta}: ahora guarda la distancia {distancia}.',
		caso: 'Se da la vuelta',
		pregunta: { t: 'La cubeta {de} se ha vaciado. ¿Cuál toca ahora?' },
		porque: 'Una cubeta que ya se vació queda libre para una distancia mayor. Así unas pocas sirven para cualquier distancia, por grande que sea.'
	},
	'dial.descubrir': {
		t: 'Llegamos a {vecino} con {cuenta}. Su ficha va a la cubeta {cubeta}, la de esa distancia.',
		porque: 'La distancia dice directamente a qué cubeta va: no hace falta comparar con nadie.'
	},
	'dial.descubrir.vuelta': {
		t: 'Llegamos a {vecino} con {cuenta}. Las cubetas acaban en la {ultima}: se sigue contando desde la 0, y a {total} le toca la {cubeta}.',
		caso: 'Se da la vuelta',
		pregunta: { t: 'Por {actual} se llega a {vecino} con {cuenta}, y la última cubeta es la {ultima}. ¿A cuál va su ficha?' },
		porque: 'Es el resto de dividir {total} entre {cuantas}, el número de cubetas. No se mezcla con otra distancia: la que ocupaba antes esa cubeta ya se terminó.'
	},
	'dial.mejora': {
		t: 'Por {actual} se llega a {vecino} con {cuenta}, menos que {antes}. Entra otra ficha en la cubeta {cubeta}, y la de {antes} se queda, ya vieja.',
		caso: 'Camino mejor', pregunta: DECIDIR,
		porque: 'La distancia de {vecino} no era definitiva: aún esperaba. No hace falta buscar la ficha vieja para quitarla, porque la nueva saldrá antes.'
	}
};
