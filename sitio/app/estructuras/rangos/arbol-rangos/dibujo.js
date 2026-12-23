// El plano con los puntos y, al lado, el árbol. De cada nodo se ven dos cosas: la
// x en la que separa y, debajo, la lista de sus puntos ordenada por y.

import { PLANO } from './modelo.js';

// Un cuadro mide lo que la retícula de puntos del lienzo, y el plano empieza justo
// en un punto: así las coordenadas se pueden contar a ojo.
const CUADRO = 24;
const ORIGEN = 12;
const px = x => ORIGEN + x * CUADRO;
const py = y => ORIGEN - y * CUADRO;

const TONOS = ['a', 'b', 'c', 'd'];

export function dibujarAlLado(l, m) {
	dibujarPlano(l, m);
	l.grupo('arbol', '', g => dibujarArbol(g, m), { donde: 'derecha', separacion: 44 });
}

/** En una pantalla estrecha no caben los dos: se elige uno. */
export const dibujarSoloArbol = (l, m) => dibujarArbol(l, m);
export const dibujarSoloPlano = (l, m) => dibujarPlano(l, m);

/**
 * Cada trozo tomado tiene un color, el mismo en el árbol y en el plano. Con más de
 * cuatro se repiten, saltando uno en cada vuelta para que no se junten dos iguales.
 */
export function tonoDe(m, n) {
	const i = m.trozos.indexOf(n.id);
	return i < 0 ? 'normal' : TONOS[(i + Math.floor(i / TONOS.length)) % TONOS.length];
}

// ---- El plano -----------------------------------------------------------------------------

function dibujarPlano(l, m) {
	const { ancho, alto } = PLANO;
	l.region('plano', px(ancho / 2), py(alto / 2), ancho * CUADRO, alto * CUADRO);
	for (let x = 0; x <= ancho; x += 5) {
		l.rotulo(`x${x}`, px(x), py(0) + 15, x, { clase: 'mono' });
	}
	for (let y = 5; y <= alto; y += 5) {
		l.rotulo(`y${y}`, px(0) - 9, py(y), y, { clase: 'mono', ancla: 'fin' });
	}
	for (const n of m.nodos().filter(n => m.trozos.includes(n.id))) {
		const [x1, x2] = [columnaDe(m, n.desde)[0], columnaDe(m, n.hasta)[1]];
		l.region(`franja.${n.id}`, px((x1 + x2) / 2), py(alto / 2), (x2 - x1) * CUADRO, alto * CUADRO, { tono: tonoDe(m, n) });
	}
	for (const p of m.puntos) {
		l.nodo(p.id, px(p.x), py(p.y), { forma: 'punto' });
		const apagado = l.estados.get(p.id) === 'descartado' ? 'descartado' : undefined;
		// En diagonal: así no la tacha ningún borde, que siempre pasa por una línea de cuadros.
		l.valor({ id: `${p.id}.letra`, v: p.v }, px(p.x) + 14, py(p.y) - 13, { w: 0, h: 0, exacto: true, estado: apagado });
	}
	if (m.pedido) {
		dibujarPedido(l, m.pedido);
	}
}

/** Los bordes de la columna de un punto. Si varios tienen la misma x, se la reparten. */
function columnaDe(m, i) {
	const { x } = m.puntos[i];
	const primero = m.puntos.findIndex(p => p.x === x);
	const cuantos = m.puntos.filter(p => p.x === x).length;
	const ancho = cuantos > 1 ? 0.96 : 0.7;
	return [i - primero, i - primero + 1].map(k => x - ancho / 2 + k * ancho / cuantos);
}

/** El rectángulo que se pide y la franja que marca su ancho, de arriba abajo. */
function dibujarPedido(l, { x1, x2, y1, y2 }) {
	l.linea('borde.izq', px(x1), py(0), px(x1), py(PLANO.alto), { tono: 'tenue' });
	l.linea('borde.der', px(x2), py(0), px(x2), py(PLANO.alto), { tono: 'tenue' });
	const esquinas = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
	esquinas.forEach(([x, y], i) => l.ancla(`pedido.esquina${i}`, px(x), py(y)));
	esquinas.forEach((_, i) => l.arista(`pedido.lado${i}`, `pedido.esquina${i}`, `pedido.esquina${(i + 1) % 4}`, { flecha: false, estado: 'comparando' }));
}

// ---- El árbol -----------------------------------------------------------------------------

const PASO = 38;
const CELDA = 29;
const CLAVE = { w: 32, h: 22 };
const NIVEL = 94;
// Del centro de la clave al centro de sus casillas, y al sitio de donde salen los enlaces.
const A_LISTA = (CLAVE.h + CELDA) / 2 + 1;
const A_ENLACES = A_LISTA + CELDA / 2 + 22;

function dibujarArbol(l, m) {
	const x = n => PASO * (n.desde + n.hasta) / 2;
	const y = n => n.nivel * NIVEL;
	const nodos = m.nodos().filter(n => !m.soloHojas || !n.izq);
	for (const n of nodos) {
		l.nodo(n.id, x(n), y(n), { texto: n.x, forma: 'caja', ...CLAVE, tono: tonoDe(m, n) });
		dibujarLista(l, m, n, x(n), y(n) + A_LISTA);
	}
	for (const n of nodos.filter(p => p.izq)) {
		l.ancla(`${n.id}.pie`, x(n), y(n) + A_ENLACES);
		l.arista(`${n.id}.izq`, `${n.id}.pie`, n.izq.id, { puertoFin: 'arriba', flecha: false });
		l.arista(`${n.id}.der`, `${n.id}.pie`, n.der.id, { puertoFin: 'arriba', flecha: false });
	}
	if (!m.soloHojas) {
		l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
		// Qué es cada número. Basta con decirlo una vez, en el nodo de arriba.
		l.rotulo('es.x', x(m.raiz) + CLAVE.w / 2 + 8, 0, 'x en la que separa', { ancla: 'inicio' });
	}
	if (!m.soloHojas && m.raiz.lista) {
		l.rotulo('es.y', x(m.raiz) + m.puntos.length * CELDA / 2 + 6, A_LISTA + CELDA / 2 + 13, 'su y', { ancla: 'inicio' });
	}
}

/** La lista de un nodo. Debajo de cada punto, su y. */
function dibujarLista(l, m, n, cx, cy) {
	const cuantos = n.hasta - n.desde + 1;
	const apagada = l.estados.get(n.id) === 'descartado' ? 'descartado' : undefined;
	for (let i = 0; i < cuantos; i++) {
		const punto = n.lista?.[i];
		const cx1 = cx + (i - (cuantos - 1) / 2) * CELDA;
		l.casilla(`${n.id}[${i}]`, cx1, cy, {
			w: CELDA, h: CELDA, indice: punto?.y, estado: apagada, tono: punto ? tonoDe(m, n) : 'vacio',
			lados: cuantos === 1 ? 'todos' : i === 0 ? 'izq' : i === cuantos - 1 ? 'der' : 'ninguno'
		});
		if (punto) {
			// El mismo punto está en una lista de cada nivel: cada apunte es una pieza distinta.
			l.valor({ id: `${n.id}.${punto.id}`, v: punto.v }, cx1, cy, { w: CELDA - 6, h: CELDA - 6, estado: apagada });
		}
	}
}
