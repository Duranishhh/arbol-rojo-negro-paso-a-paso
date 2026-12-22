import { textosGrafo } from '../../_comun/grafo.js';

const VECINO = { t: 'Desde {actual} se mira a {vecino}. ¿Qué toca?', opciones: ['Entra en la cola', 'Se ignora: ya lo conocemos'] };

export default {
	...textosGrafo,
	'inicio': { t: 'Empezamos en {origen}: entra en la cola con distancia 0.' },
	'sale': {
		t: 'Sale {actual}, el que más tiempo lleva esperando. Está a distancia {distancia}. Miramos sus vecinos.',
		porque: 'La cola respeta el orden de llegada. Por eso se agotan todos los que están a una distancia antes de pasar a la siguiente.'
	},
	'vecino.nuevo': {
		t: '{vecino} es nuevo: queda a distancia {distancia} y se pone a la cola.', pregunta: VECINO,
		porque: 'Se apunta al descubrirlo, no al visitarlo. Si se esperase, podría entrar en la cola dos veces.'
	},
	'vecino.visto': {
		t: '{vecino} ya estaba descubierto: se ignora.', pregunta: VECINO,
		porque: 'Si ya se llegó a {vecino} fue por un camino igual de corto o más corto que este.'
	},
	'fin.todos': { t: 'La cola está vacía: se han visitado los {cuantos} vértices. Las aristas marcadas dan el camino más corto desde {origen}.' },
	'fin.faltan': { t: 'La cola está vacía, pero quedan vértices sin visitar: {faltan}. No hay camino hasta ellos desde {origen}.' }
};
