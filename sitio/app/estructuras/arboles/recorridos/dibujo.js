import { LISTAS, vuelta } from './modelo.js';

/** Con muchos nodos las casillas se estrechan y la salida pasa debajo del árbol. */
const sonMuchos = m => m.nodos().length > 9;
const recuadro = m => ({ indices: false, w: sonMuchos(m) ? 32 : 38, h: 36 });

/** Árbol a la izquierda; a la derecha, la pila (con lo que espera cada uno) y la salida. */
export function dibujarConPila(l, m) {
	dibujarArbol(l, m);
	alLado(l, m, 'pila', m.propia ? 'La pila, con los pendientes' : 'La pila de llamadas', g => {
		const huecos = Array(Math.max(1, m.altura()) - m.pila.length).fill(null);
		const { pos } = g.fila('p', [...m.pila, ...huecos], { ...recuadro(m), vertical: true, w: 46 });
		m.pila.filter(p => p.nota).forEach((p, i) => g.rotulo(`nota-${p.de}`, 34, pos(i)[1], p.nota, { ancla: 'inicio' }));
	});
}

export function dibujarConCola(l, m) {
	dibujarArbol(l, m);
	alLado(l, m, 'cola', 'La cola', g => g.fila('c', m.cola.length ? m.cola : [null], recuadro(m)));
}

/** El árbol rodeado por el trazo y las tres listas que va llenando. */
export function dibujarContorno(l, m) {
	const puestos = dibujarArbol(l, m, { separacion: 40, nivel: ALTO_CONTORNO });
	const puntos = puntosDelTrazo(m, puestos);
	trazar(l, m, puntos);
	l.grupo('lado', null, lado => {
		lista(lado, 'pre', 'Preorden: el toque de la izquierda', m.listas.pre, m, 'a');
		lista(lado, 'in', 'Inorden: el toque de abajo', m.listas.in, m, 'b');
		lista(lado, 'post', 'Postorden: el toque de la derecha', m.listas.post, m, 'c');
	}, alBorde(l, m));
	// Los toques van al final: así las listas no se mueven cuando aparece uno.
	puntos.slice(0, m.toques).forEach(p => l.nodo(`toque-${p.id}`, p.x, p.y, { forma: 'punto', tono: TONO[LISTAS[p.lado]] }));
}

// ---- Piezas -------------------------------------------------------------------

function dibujarArbol(l, m, opciones = {}) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return [];
	}
	// Bajo cada nodo visitado, el puesto en que salió.
	const puesto = n => m.salida.findIndex(s => s.v === n.v) + 1 || undefined;
	return l.arbol(m.raiz, { insignia: puesto, separacion: sonMuchos(m) ? 16 : 28, nivel: m.altura() > 4 ? 60 : 74, ...opciones });
}

function alLado(l, m, nombre, titulo, dibujar) {
	const salida = g => lista(g, 'salida', 'La salida', m.salida, m);
	const debajo = sonMuchos(m);
	if (debajo) {
		salida(l);
	}
	l.grupo('lado', null, lado => {
		lado.grupo(nombre, titulo, dibujar);
		if (!debajo) {
			salida(lado);
		}
	}, alBorde(l, m));
}

/** Lo auxiliar va a la derecha; en el móvil, si el árbol es ancho, debajo. */
function alBorde(l, m) {
	return l.estrecho && sonMuchos(m) ? { donde: 'abajo', separacion: 34, alinear: 'inicio' } : { donde: 'derecha', separacion: 60 };
}

/** Una fila con un hueco por cada nodo que falta por salir. */
function lista(l, nombre, titulo, datos, m, tono) {
	const faltan = Array(Math.max(1, m.nodos().length) - datos.length).fill(null);
	l.grupo(nombre, titulo, g => g.fila('s', [...datos, ...faltan], { ...recuadro(m), tono: (i, d) => (d ? tono : 'vacio') }), { separacion: 34, alinear: 'inicio' });
}

// ---- El trazo -----------------------------------------------------------------

const ALTO_CONTORNO = 84;
const LEJOS = 34;
const TOQUE = { izq: [-LEJOS, 0], abajo: [0, LEJOS], der: [LEJOS, 0] };
const TONO = { pre: 'a', in: 'b', post: 'c' };

/** Dónde toca el trazo a cada nodo, en el orden de la vuelta. */
function puntosDelTrazo(m, puestos) {
	const sitio = new Map(puestos.map(({ nodo, x, nivel }) => [nodo.id, [x, nivel * ALTO_CONTORNO]]));
	return vuelta(m.raiz).map(([n, lado]) => {
		const [x, y] = sitio.get(n.id);
		const [dx, dy] = TOQUE[lado];
		return { id: `${n.id}-${lado}`, lado, x: x + dx, y: y + dy };
	});
}

/** Une los toques seguidos: lo recorrido, firme; lo que falta, tenue. */
function trazar(l, m, puntos) {
	puntos.slice(1).forEach((p, i) => {
		const hecho = i + 1 < m.toques;
		l.linea(`trazo-${p.id}`, puntos[i].x, puntos[i].y, p.x, p.y, { tono: hecho ? 'normal' : 'tenue', estado: hecho ? 'activo' : undefined });
	});
}
