import { mostrar } from '../../../nucleo/textos.js';
import { NODO, medir } from '../../../vista/medidas.js';

// Cada nodo tiene su propia columna, en orden de izquierda a derecha. Así un hilo
// siempre va a la columna de al lado y nunca se cruza con las ramas, y cada valor
// que sale cae justo debajo de su nodo.

const RADIO = NODO / 2;

/** Con hilos permanentes: se ve también qué enlaces derechos están vacíos. */
export function dibujarEnhebrado(l, m, ajustes) {
	dibujar(l, m, true);
	if (ajustes.pila && m.raiz) {
		dibujarPila(l, m);
	}
}

export function dibujarMorris(l, m) {
	dibujar(l, m, false);
}

function dibujar(l, m, conVacios) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const { puestos, ancho, abajo } = colocar(m);
	for (const { n, x, y } of puestos.values()) {
		l.nodo(n.id, x, y, { texto: n.v });
	}
	for (const { n, x, y } of puestos.values()) {
		if (n.izq) {
			l.arista(`${n.id}.izq`, n.id, n.izq.id, { flecha: false });
		}
		if (n.der && !n.hilo) {
			l.arista(`${n.id}.der`, n.id, n.der.id, { flecha: false });
		}
		else if (n.der) {
			dibujarHilo(l, puestos.get(n.id), puestos.get(n.der.id));
		}
		else if (conVacios) {
			dibujarVacio(l, n, x, y);
		}
	}
	if (m.salida) {
		dibujarSalida(l, m, ancho, abajo);
	}
}

// ---- Dónde va cada nodo -------------------------------------------------------

/** Columna según el orden y fila según el nivel. */
function colocar(m) {
	const filas = [];
	const bajar = (n, nivel) => {
		if (n) {
			bajar(n.izq, nivel + 1);
			filas.push({ n, nivel });
			bajar(m.hijo(n, 'der'), nivel + 1);
		}
	};
	bajar(m.raiz, 0);
	if (m.suelto) {
		meterSuelto(filas, m);
	}
	const ancho = Math.max(58, ...filas.map(f => Math.ceil(medir(mostrar(f.n.v))) + 22));
	const hondo = Math.max(...filas.map(f => f.nivel));
	const alto = Math.max(46, Math.min(74, 340 / Math.max(1, hondo)));
	const puestos = new Map(filas.map(({ n, nivel }, i) => [n.id, { n, x: (i - (filas.length - 1) / 2) * ancho, y: nivel * alto }]));
	return { puestos, ancho, abajo: hondo * alto + RADIO };
}

/** El que llega espera ya en su hueco; el que se va flota un poco por encima. */
function meterSuelto(filas, m) {
	const { nodo, padre, lado, seVa } = m.suelto;
	const i = filas.findIndex(f => f.n === padre);
	const columna = lado === 'der' ? i + 1 : i - m.nodos(padre.izq).length;
	filas.splice(columna, 0, { n: nodo, nivel: filas[i].nivel + (seVa ? 0.5 : 1) });
}

// ---- Enlaces ------------------------------------------------------------------

/** A trazos y con flecha: sale por la derecha y entra por debajo del siguiente. */
function dibujarHilo(l, de, a) {
	const [dx, dy] = [a.x - de.x - RADIO, a.y + RADIO - de.y];
	// Solo al eliminar puede llevar a alguien que no está más arriba.
	const sube = dy < -18;
	l.arista(`${de.n.id}.der`, de.n.id, a.n.id, {
		puerto: 'der', puertoFin: sube ? 'abajo' : 'izq', trazo: 'discontinuo', tono: 'd',
		...(sube ? { ruta: 'arco', curva: 12 / Math.hypot(dx, dy) } : {})
	});
}

/** Un enlace derecho que no lleva a nadie: vacío del todo o, en el último, un hilo nulo. */
function dibujarVacio(l, n, x, y) {
	const id = `${n.id}.vacio`;
	l.nulo(id, x + RADIO + 24, y, { texto: n.hilo ? 'nulo' : '' });
	l.arista(`${n.id}.der`, n.id, id, { puerto: 'der', puertoFin: 'izq', flecha: false, ...(n.hilo ? { trazo: 'discontinuo', tono: 'd' } : {}) });
}

// ---- Lo que va saliendo y la pila que no hace falta ---------------------------

function dibujarSalida(l, m, ancho, abajo) {
	const faltan = Array(m.nodos().length - m.salida.length).fill(null);
	l.grupo('salida', 'La salida, debajo de cada nodo', g => g.fila('s', [...m.salida, ...faltan], { y: abajo + 76, w: ancho, h: 38, indices: false }), { donde: 'aqui' });
}

/** Los que estarían esperando en una pila: aquellos por cuya izquierda hemos bajado. */
function dibujarPila(l, m) {
	const esperan = [];
	const orden = m.nodos().map(n => n.id);
	for (let n = m.raiz; m.actual && n && n.id !== m.actual;) {
		const porIzquierda = orden.indexOf(m.actual) < orden.indexOf(n.id);
		if (porIzquierda) {
			esperan.push({ id: `p-${n.id}`, v: n.v });
		}
		n = porIzquierda ? n.izq : m.hijo(n, 'der');
	}
	const huecos = Array(Math.max(0, masEsperando(m) - esperan.length)).fill(null);
	l.grupo('pila', 'Con una pila esperarían', g => g.fila('p', [...esperan, ...huecos], { vertical: !l.estrecho, indices: false, w: 48, h: 36 }), { donde: l.estrecho ? 'abajo' : 'derecha', separacion: 56 });
}

/** Lo más que llega a guardar la pila: el camino con más bajadas a la izquierda. */
function masEsperando(m, n = m.raiz) {
	return n ? Math.max(1, n.izq ? 1 + masEsperandoBajo(m, n.izq) : 0, masEsperandoBajo(m, m.hijo(n, 'der'))) : 0;
}

function masEsperandoBajo(m, n) {
	return n ? Math.max(n.izq ? 1 + masEsperandoBajo(m, n.izq) : 0, masEsperandoBajo(m, m.hijo(n, 'der'))) : 0;
}
