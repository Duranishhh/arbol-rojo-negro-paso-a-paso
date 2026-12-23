import { dibujarArbol } from '../../_comun/arbol.js';
import { anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

const ALTO = 86;
const COLUMNA = 36;
const ENTRE_VECINOS = 34;
const LADOS = ['izq', 'der'];

const horizontal = (padre, hijo) => padre.nivel === hijo.nivel;

/** Como cualquier árbol binario, con el nivel anotado junto a cada nodo. */
export function dibujarCorriente(l, m) {
	dibujarArbol(l, m, {
		separacion: 26,
		insignia: n => n.nivel,
		tonoArista: (padre, hijo) => (horizontal(padre, hijo) ? 'fuerte' : 'normal')
	});
}

/**
 * Cada nodo a la altura de su nivel y, de izquierda a derecha, en el orden de los
 * valores. Un giro cambia las flechas, pero no mueve a nadie de su columna.
 */
export function dibujarPorNiveles(l, m) {
	if (!m.raiz) {
		dibujarArbol(l, m);
		return;
	}
	const nodos = m.nodos();
	const { ancho, niveles } = colocar(l, nodos);
	for (const n of nodos) {
		LADOS.filter(lado => n[lado]).forEach(lado => enlazar(l, nodos, n, lado));
	}
	for (let k = 1; k <= niveles; k++) {
		l.rotulo(`nivel${k}`, -56, -k * ALTO, `Nivel ${k}`, { ancla: 'fin' });
		if (k > 1) {
			l.linea(`raya${k}`, -96, (0.5 - k) * ALTO, ancho + 26, (0.5 - k) * ALTO, { tono: 'tenue' });
		}
	}
	l.puntero('raíz', m.raiz.id, { fijo: true });
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}

function colocar(l, nodos) {
	const ultimo = new Map();
	let x = 0;
	let niveles = 0;
	nodos.forEach((n, i) => {
		const w = anchoNodo(mostrar(n.v));
		const vecino = ultimo.get(n.nivel);
		x = i === 0 ? 0 : Math.max(x + COLUMNA, vecino ? vecino.x + (vecino.w + w) / 2 + ENTRE_VECINOS : 0);
		ultimo.set(n.nivel, { x, w });
		niveles = Math.max(niveles, n.nivel);
		l.nodo(n.id, x, -n.nivel * ALTO, { texto: n.v });
	});
	return { ancho: x, niveles };
}

function enlazar(l, nodos, n, lado) {
	const hijo = n[lado];
	// Los que bajan entran por arriba: así no rozan a los vecinos de su destino.
	const estilo = horizontal(n, hijo) ? { tono: 'fuerte', ...rodeo(l, nodos, n, hijo) } : { puertoFin: 'arriba' };
	l.arista(`${n.id}.${lado}`, n.id, hijo.id, { flecha: true, ...estilo });
}

/**
 * Un enlace horizontal con otros nodos de su fila en medio los rodea en arco, más
 * abierto cuantos más salta: por debajo en la fila de abajo, donde no estorba a
 * nadie, y por encima en las demás. Solo ocurre a mitad de un arreglo.
 */
function rodeo(l, nodos, n, hijo) {
	const [desde, hasta] = [nodos.indexOf(n), nodos.indexOf(hijo)].sort((a, b) => a - b);
	const enMedio = nodos.slice(desde + 1, hasta).filter(x => x.nivel === n.nivel).length;
	if (enMedio === 0) {
		return {};
	}
	const ancho = l.piezas.get(hijo.id).x - l.piezas.get(n.id).x;
	const alto = Math.min(0.3 * Math.abs(ancho), 26 * (enMedio + 1));
	const porDebajo = n.nivel === 1;
	return {
		ruta: 'arco', curva: (porDebajo ? alto : -alto) / ancho,
		// Los que van a la derecha acaban en el centro, para no juntarse con otro que salga de ahí.
		...(ancho > 0 ? { puertoFin: porDebajo ? 'abajo' : 'arriba' } : {})
	};
}
