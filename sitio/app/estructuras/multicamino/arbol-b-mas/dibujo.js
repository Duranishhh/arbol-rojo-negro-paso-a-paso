// Arriba, los nodos de señales; abajo, las hojas con los datos y sus enlaces.
//
// Solo se dibujan los enlaces que existen: una hoja recién creada ya ocupa su
// sitio, pero nadie le apunta todavía.

import { colocarArbol } from '../../../vista/disposicion.js';
import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { esHoja } from './modelo.js';

const ALTO = 40;
const ESQUINA = 9;

/** Medidas de una casilla con clave, de una libre y de lo que se separan las hojas. */
const NORMAL = { ranura: 38, libre: 38, margen: 16, valor: 28, entreHojas: 32, nivel: 76 };
const APRETADO = { ...NORMAL, ranura: 34, libre: 34 };
/** En el móvil el sitio libre se estrecha: así las claves se ven más grandes. */
const MOVIL = { ranura: 28, libre: 9, margen: 8, valor: 23, entreHojas: 20, nivel: 100 };

export function dibujar(l, m, { huecos }) {
	ponerLimites(l, m);
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const medidas = l.estrecho ? MOVIL : m.orden < 5 ? NORMAL : APRETADO;
	const cortesDe = nodo => cortes(nodo, medidas, huecos ? m.maximo : 1);
	const nivel = medidas.nivel + 7 * m.orden;
	colocar(m, cortesDe, medidas.entreHojas).forEach(({ nodo, x, nivel: k }) => dibujarNodo(l, nodo, x, k * nivel, cortesDe(nodo), medidas.valor));
	m.nodos().forEach(nodo => enlazarHijos(l, nodo, cortesDe(nodo)));
	enlazarHojas(l, m.hojas());
	ponerNombres(l, m);
	if (m.salida?.length) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }), { alinear: 'inicio' });
	}
}

/** Cuántas claves admite un nodo. En el móvil, en dos renglones. */
function ponerLimites(l, m) {
	const maximo = `Orden ${m.orden}: hasta ${m.maximo} claves por nodo.`;
	const minimo = `Mínimo: ${m.minimoHoja} en las hojas y ${m.minimoSenales} en los nodos de señales`;
	if (l.estrecho) {
		l.rotulo('orden', 0, -80, maximo);
		l.rotulo('minimo', 0, -58, minimo);
		return;
	}
	l.rotulo('orden', 0, -62, `${maximo} ${minimo}`);
}

/** Las líneas verticales de un nodo, de borde a borde, medidas desde su centro. */
function cortes(nodo, { ranura, libre, margen }, capacidad) {
	const anchos = nodo.claves.map(c => Math.max(ranura, medir(mostrar(c.v)) + margen));
	if (anchos.length === 0) {
		anchos.push(ranura);
	}
	while (anchos.length < capacidad) {
		anchos.push(libre);
	}
	const total = anchos.reduce((a, b) => a + b, 0);
	return anchos.reduce((lista, w) => [...lista, lista.at(-1) + w], [-total / 2]);
}

/** Dónde va cada nodo. La hoja suelta se coloca como si ya colgara junto a la suya. */
function colocar(m, cortesDe, separacion) {
	const { nodo: suelta, junto } = m.suelta || {};
	const conSuelta = hijos => hijos.flatMap(h => (h === junto ? [h, suelta] : [h]));
	const ancho = nodo => (nodo.claves ? 2 * cortesDe(nodo).at(-1) : 0);
	if (m.raiz !== junto) {
		return colocarArbol(m.raiz, n => conSuelta(n.hijos), ancho, separacion);
	}
	// La raíz era una hoja y se acaba de partir: aún no hay nada encima de las dos.
	return colocarArbol({ hijos: [m.raiz, suelta] }, n => n.hijos, ancho, separacion).slice(1).map(s => ({ ...s, nivel: 0 }));
}

function dibujarNodo(l, nodo, x, y, lineas, w) {
	l.poner('marco', nodo.id, {
		x, y, w: 2 * lineas.at(-1), h: ALTO, cortes: lineas.slice(1, -1), usadas: nodo.claves.length, tono: esHoja(nodo) ? 'normal' : 'd'
	});
	nodo.claves.forEach((c, i) => l.valor(c, x + (lineas[i] + lineas[i + 1]) / 2, y, { w, h: ALTO - 12 }));
}

/** Cada hijo cuelga de la línea que separa a sus claves vecinas, sin tocar las esquinas. */
function enlazarHijos(l, nodo, lineas) {
	const tope = lineas.at(-1) - ESQUINA;
	nodo.hijos.forEach((hijo, i) => {
		const dx = Math.max(-tope, Math.min(tope, lineas[i]));
		l.arista(`${nodo.id}.h${i}`, nodo.id, hijo.id, { puerto: { dx, dy: ALTO / 2 }, puertoFin: 'arriba', flecha: false });
	});
}

/** Los enlaces entre hojas. El que se salta una hoja pasa por debajo. */
function enlazarHojas(l, hojas) {
	hojas.forEach((hoja, i) => {
		if (hoja.sig) {
			const alLado = hojas[i + 1] === hoja.sig;
			l.arista(`${hoja.id}.sig`, hoja.id, hoja.sig.id, alLado ? { puerto: 'der', puertoFin: 'izq' } : { puerto: 'abajo', puertoFin: 'abajo', ruta: 'bajo' });
		}
	});
}

/** Qué hay en cada parte del árbol. El de abajo va debajo: a un lado, robaría ancho a las hojas. */
function ponerNombres(l, m) {
	const primera = l.piezas.get(m.hojas()[0].id);
	l.rotulo('datos', primera.x - primera.w / 2 + 2, primera.y + ALTO / 2 + 17, 'Datos', { ancla: 'inicio' });
	if (!esHoja(m.raiz)) {
		const raiz = l.piezas.get(m.raiz.id);
		l.rotulo('senales', raiz.x - raiz.w / 2 - 14, raiz.y, 'Señales', { ancla: 'fin' });
	}
}
