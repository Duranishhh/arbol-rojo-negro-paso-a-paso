import { NODO, anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

// Todos los nodos que existen, juntos. De izquierda a derecha van de menor a
// mayor, con cada copia al lado de su original: así cualquier versión, leída por
// separado, queda en orden. Arriba del todo, los nombres de las versiones.

const NIVEL = 92;
/** Lo mínimo que avanza cada nodo hacia la derecha, aunque esté a otra altura. */
const AVANCE = 30;
const AIRE = 16;
const NOMBRE = { w: 42, h: 26 };
const ENTRE_NOMBRES = 14;
/** De los nodos de arriba a la fila de nombres. */
const FILA_NOMBRES = -NODO / 2 - 22 - NOMBRE.h / 2;
/** Cada versión pinta los nodos que creó. La primera, v0, los deja en blanco. */
const TONOS = ['normal', 'a', 'b', 'c', 'd'];
/** Adonde señalan las versiones vacías. */
const NULO = 'vacia';
/** Curvas que se prueban, de menos a más, para rodear a quien esté en medio. */
const CURVAS = [0, 0.06, -0.06, 0.12, -0.12, 0.18, -0.18, 0.24, -0.24, 0.32, -0.32, 0.4, -0.4];

export function dibujar(l, m) {
	dibujarMemoria(l, m);
	l.grupo('sola', `Así se ve ${m.elegida} sola`, g => dibujarElegida(g, m), { donde: 'derecha', alinear: 'inicio', separacion: 70 });
}

/** Los nodos que existen, con los enlaces de verdad y el nombre de cada versión. */
export function dibujarMemoria(l, m) {
	const nombres = nombresPorDestino(m);
	const sitios = colocar(m, nombres);
	for (const n of m.memoria) {
		const { x, y } = sitios.get(n.id);
		l.nodo(n.id, x, y, { texto: n.v, tono: TONOS[n.color], desde: n.desde });
	}
	if (nombres.has(NULO)) {
		const { x, y } = sitios.get(NULO);
		l.nulo(NULO, x, y, { texto: 'nulo' });
	}
	for (const n of m.memoria) {
		for (const lado of ['izq', 'der']) {
			if (n[lado]) {
				const camino = porDonde(sitios.get(n.id), NODO / 2, sitios.get(n[lado].id), sitios);
				l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { ...camino, flecha: false, tono: TONOS[n.color] });
			}
		}
	}
	nombres.forEach((versiones, destino) => dibujarNombres(l, m, versiones, destino, sitios));
	anotar(l, m);
}

/** Qué versiones tienen su raíz en cada nodo. */
function nombresPorDestino(m) {
	const nombres = new Map();
	for (const version of m.versiones) {
		const destino = version.raiz?.id ?? NULO;
		nombres.set(destino, [...(nombres.get(destino) || []), version]);
	}
	return nombres;
}

// ---- Dónde va cada nodo ---------------------------------------------------------

/** El sitio de cada nodo: { x, y, nivel }. Los de un nombre llevan además «hueco». */
function colocar(m, nombres) {
	const niveles = medirNiveles(m);
	const anchoNombres = id => (nombres.get(id)?.length || 0) * (NOMBRE.w + ENTRE_NOMBRES);
	// La memoria va del más antiguo al más nuevo, y ordenar respeta los empates.
	const enFila = [...m.memoria].sort((a, b) => a.v - b.v).flatMap(n => {
		const [nivel, ancho] = [niveles.get(n.id), anchoNodo(mostrar(n.v))];
		if (nivel === 0 || !nombres.has(n.id)) {
			return [{ id: n.id, nivel, ancho: Math.max(ancho, anchoNombres(n.id)) }];
		}
		// Una raíz que no está arriba: se deja libre la vertical hasta su nombre.
		return [{ id: `nombre.${n.id}`, nivel: 0, ancho: anchoNombres(n.id), hueco: true }, { id: n.id, nivel, ancho, avance: 0 }];
	});
	if (nombres.has(NULO)) {
		enFila.push({ id: NULO, nivel: 0, ancho: Math.max(NODO, anchoNombres(NULO)) });
	}
	return new Map(apretar(enFila).map(({ id, x, nivel, hueco }) => [id, { x, y: nivel * NIVEL, nivel, hueco }]));
}

/** Lo más juntos que pueden ir sin cambiar el orden ni pisarse con los de su nivel. */
function apretar(enFila) {
	const ultimo = [];
	let x = -AVANCE;
	return enFila.map(nodo => {
		const previo = ultimo[nodo.nivel];
		x = Math.max(x + (nodo.avance ?? AVANCE), previo ? previo.x + (previo.ancho + nodo.ancho) / 2 + AIRE : 0);
		return (ultimo[nodo.nivel] = { ...nodo, x });
	});
}

/**
 * Cada nodo, por debajo de todos los que lo señalan. Un nodo siempre es más nuevo
 * que sus hijos, así que recorriendo la memoria al revés basta con una pasada.
 */
function medirNiveles(m) {
	const niveles = new Map(m.memoria.map(n => [n.id, 0]));
	if (m.obra) {
		niveles.set(m.obra.nodo.id, m.obra.nivel);
	}
	for (const n of [...m.memoria].reverse()) {
		for (const hijo of [n.izq, n.der].filter(Boolean)) {
			niveles.set(hijo.id, Math.max(niveles.get(hijo.id), niveles.get(n.id) + 1));
		}
	}
	return niveles;
}

// ---- Enlaces y nombres --------------------------------------------------------------

/**
 * El camino de un enlace, de la parte de abajo de una pieza a la de arriba de otra.
 * Entre dos niveles seguidos va recto. Si se salta alguno, rodea a quien haya en medio.
 */
function porDonde(de, medioAlto, a, sitios) {
	const cerca = [...sitios.values()].filter(sitio => sitio !== de && sitio !== a && !sitio.hueco && sitio.nivel >= de.nivel && sitio.nivel <= a.nivel);
	// Recto no toca a los vecinos de sus extremos; curvado, podría.
	const enMedio = cerca.filter(sitio => sitio.nivel > de.nivel && sitio.nivel < a.nivel);
	const [desde, hasta] = [[de.x, de.y + medioAlto], [a.x, a.y - NODO / 2]];
	const libre = c => (c === 0 ? enMedio : cerca).every(sitio => separacion(desde, hasta, c, sitio) > NODO / 2 + 4);
	const curva = CURVAS.find(libre) ?? 0;
	return { puerto: 'abajo', puertoFin: 'arriba', ruta: curva ? 'arco' : 'recta', curva };
}

/** Lo cerca que pasa un enlace curvo del centro de un nodo. */
function separacion([x1, y1], [x2, y2], curva, { x, y }) {
	const control = [(x1 + x2) / 2 - (y2 - y1) * curva * 2, (y1 + y2) / 2 + (x2 - x1) * curva * 2];
	let minima = Infinity;
	for (let t = 0; t <= 1; t += 0.05) {
		const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
		minima = Math.min(minima, Math.hypot(a * x1 + b * control[0] + c * x2 - x, a * y1 + b * control[1] + c * y2 - y));
	}
	return minima;
}

/** Una versión es solo un nombre que señala a su raíz. La elegida se pinta en oscuro. */
function dibujarNombres(l, m, versiones, destino, sitios) {
	const a = sitios.get(destino);
	const centro = (sitios.get(`nombre.${destino}`) || a).x;
	versiones.forEach((version, i) => {
		const sitio = { x: centro + (i - (versiones.length - 1) / 2) * (NOMBRE.w + ENTRE_NOMBRES), y: FILA_NOMBRES, nivel: -1 };
		const esLaElegida = version.id === m.elegida;
		l.nodo(version.id, sitio.x, sitio.y, { ...NOMBRE, texto: version.v, tono: esLaElegida ? 'tinta' : TONOS[version.color] });
		l.arista(`${version.id}.raiz`, version.id, destino, { ...porDonde(sitio, NOMBRE.h / 2, a, sitios), tono: esLaElegida ? 'fuerte' : 'normal' });
	});
}

// ---- Las cuentas y la versión elegida ---------------------------------------------------

function anotar(l, m) {
	const enteras = m.versiones.reduce((total, version) => total + m.nodosDe(version).length, 0);
	// Con una versión a medio hacer, o con una sola, la comparación no dice nada.
	const comparar = m.versiones.length > 1 && !m.obra ? ` Si cada versión tuviera los suyos: ${enteras}.` : '';
	const { x1, x2, y2 } = l.limites();
	l.rotulo('cuenta', (x1 + x2) / 2, y2 + 26, `Nodos en memoria: ${m.memoria.length}.${comparar}`);
	if (m.creadas > 1) {
		l.rotulo('color', (x1 + x2) / 2, y2 + 46, 'El color de un nodo es el de la versión que lo creó.');
	}
}

/** La versión elegida, dibujada como el árbol normal y corriente que es. */
function dibujarElegida(l, m) {
	const { raiz } = m.actual;
	if (!raiz) {
		l.rotulo('nada', 0, 0, 'Está vacía: no tiene ningún nodo.', { ancla: 'inicio' });
		return;
	}
	l.arbol(raiz, { tono: n => TONOS[n.color], nivel: 66, separacion: 14 });
}
