import { corteDe, esHoja } from './modelo.js';

// Cada nodo es una tira de columnas: la posición, el valor y su bit. Los hijos caen
// debajo, cada uno en su lado, y al bajar se dibuja a qué columna va cada valor.

const COLUMNA = 44;
const MARGEN = 5;
const SEPARACION = 16;
const ENTRE_NIVELES = 46;
const ALTO_HOJA = 48;
const ALTO_NODO = 78;
const ALTO_CEROS = 22;

export function dibujar(l, m, ajustes = {}) {
	const alto = ALTO_NODO + (ajustes.ceros ? ALTO_CEROS : 0);
	const sitios = colocar(m.raiz, alto);
	// El sitio del árbol entero se guarda desde el principio, para que no salte al construirlo.
	sitios.forEach(s => l.reserva(`${s.n.id}.sitio`, s.x, s.y + s.h / 2, s.w, s.h));
	const porId = new Map(sitios.map(s => [s.n.id, s]));
	for (const n of m.nodos()) {
		dibujarNodo(l, porId.get(n.id), ajustes.ceros, m.aCiegas && !esHoja(n));
	}
	if (ajustes.ceros && m.raiz.partido && !esHoja(m.raiz)) {
		const s = porId.get(m.raiz.id);
		l.rotulo('ceros.titulo', s.x - s.w / 2 - 42, s.y + 84, 'ceros antes');
	}
	for (const n of m.nodos().filter(p => p.izq?.visible)) {
		dibujarRamas(l, n, porId);
	}
	m.bajada.forEach(t => dibujarTramo(l, t, porId.get(t.nodo.id)));
	dibujarViaje(l, m, porId);
	dibujarCuaderno(l, m, porId.get(m.raiz.id), Math.max(...sitios.map(s => s.x + s.w / 2)));
}

const anchoPropio = n => n.datos.length * COLUMNA + 2 * MARGEN;
const anchoTotal = n => (esHoja(n) ? anchoPropio(n) : anchoTotal(n.izq) + SEPARACION + anchoTotal(n.der));

/** Dónde va cada nodo: centrado en el hueco que ocupan los que cuelgan de él. */
function colocar(raiz, alto) {
	const sitios = [];
	const poner = (n, izquierda, y) => {
		const total = anchoTotal(n);
		sitios.push({ n, x: izquierda + total / 2, y, w: anchoPropio(n), h: esHoja(n) ? ALTO_HOJA : alto });
		if (!esHoja(n)) {
			poner(n.izq, izquierda, y + alto + ENTRE_NIVELES);
			poner(n.der, izquierda + anchoTotal(n.izq) + SEPARACION, y + alto + ENTRE_NIVELES);
		}
	};
	poner(raiz, -anchoTotal(raiz) / 2, 0);
	return sitios;
}

const columna = (s, i) => (i - (s.n.datos.length - 1) / 2) * COLUMNA;

function dibujarNodo(l, s, conCeros, tapado) {
	const { n, x, y } = s;
	l.region(n.id, x, y + s.h / 2, s.w, s.h);
	n.datos.forEach((dato, i) => {
		const cx = x + columna(s, i);
		l.rotulo(`${n.id}.pos${i}`, cx, y + 11, i);
		l.valor(dato, cx, y + 32, { w: 38, h: 24, ...(tapado ? { texto: '?', tono: 'tenue' } : {}) });
		if (n.partido && !esHoja(n)) {
			l.casilla(`${n.id}[${i}]`, cx, y + 60, { w: 38, h: 24, texto: n.bits[i], tono: n.bits[i] ? 'b' : 'a' });
			if (conCeros) {
				l.rotulo(`${n.id}.ceros${i}`, cx, y + 84, n.bits.slice(0, i).filter(b => b === 0).length);
			}
		}
	});
}

function dibujarRamas(l, n, porId) {
	const s = porId.get(n.id);
	for (const [lado, signo, tono, sentido] of [['izq', '≤', 'a', -1], ['der', '>', 'b', 1]]) {
		l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { puerto: { dx: sentido * s.w / 4, dy: s.h / 2 }, puertoFin: 'arriba', flecha: false, tono, peso: `${signo} ${String(corteDe(n)).replace('-', '−')}` });
	}
}

function dibujarTramo(l, { nodo, desde, hasta }, s) {
	const medio = s.x + (columna(s, desde) + columna(s, hasta)) / 2;
	l.region(`${nodo.id}.tramo`, medio, s.y + s.h / 2, (hasta - desde + 1) * COLUMNA, s.h - 4, { trazo: 'discontinuo' });
}

/** En la última bajada, a qué columna del hijo ha ido cada valor del tramo. */
function dibujarViaje(l, m, porId) {
	const [de, a] = m.bajada.slice(-2);
	if (!a || de.bit === null) {
		return;
	}
	const [arriba, abajo] = [porId.get(de.nodo.id), porId.get(a.nodo.id)];
	const salen = de.nodo.bits.map((b, i) => [b, i]).filter(([b, i]) => b === de.bit && de.desde <= i && i <= de.hasta);
	salen.forEach(([, i], orden) => {
		l.arista(`${a.nodo.datos[a.desde + orden].id}.viaje`, de.nodo.id, a.nodo.id, {
			puerto: { dx: columna(arriba, i), dy: arriba.h / 2 },
			puertoFin: { dx: columna(abajo, a.desde + orden), dy: -abajo.h / 2 },
			tono: de.bit ? 'b' : 'a', trazo: 'discontinuo'
		});
	});
}

/** El número que se lleva en la mano, a la derecha o encima si la pantalla es estrecha. */
function dibujarCuaderno(l, m, raiz, derecha) {
	const [x, y] = l.estrecho ? [0, -38] : [Math.max(derecha, raiz.x + raiz.w / 2) + 90, 40];
	const ancho = 150;
	l.reserva('cuaderno.sitio', x, y - 10, ancho, 60);
	if (!m.cuaderno) {
		return;
	}
	const { titulo, dato } = m.cuaderno;
	if (l.estrecho) {
		l.rotulo('cuaderno.titulo', x - 30, y, titulo, { clase: 'titulo' });
		casillaDelCuaderno(l, dato, x + 70, y);
		return;
	}
	l.rotulo('cuaderno.titulo', x, y - 32, titulo, { clase: 'titulo' });
	casillaDelCuaderno(l, dato, x, y);
}

function casillaDelCuaderno(l, dato, x, y) {
	l.casilla('cuaderno', x, y, { w: 52, h: 36 });
	l.valor(dato, x, y, { w: 42, h: 26 });
}
