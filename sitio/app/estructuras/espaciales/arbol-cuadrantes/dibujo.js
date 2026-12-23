import { cuadrito, dibujarCuadros } from './dibujo-arbol.js';
import { LADO, SIGLAS } from './plano.js';

// A la izquierda, el plano con sus divisiones; a la derecha, el mismo reparto como
// árbol. Cada cuadro tiene el mismo id en los dos sitios, así que se señalan juntos.

const ESCALA = 5.5;
const ANCHO_LETRA = 24;
const VACIO = 16;

const px = x => x * ESCALA;
const py = y => -y * ESCALA;

export function dibujarAmbos(l, m) {
	l.grupo('plano', null, g => dibujarPlano(g, m));
	l.grupo('arbol', null, g => dibujarArbol(g, m), { donde: 'derecha', separacion: 48, alinear: 'inicio' });
}

export const dibujarSoloPlano = (l, m) => l.grupo('plano', null, g => dibujarPlano(g, m));

export const dibujarSoloArbol = (l, m) => l.grupo('arbol', null, g => dibujarArbol(g, m));

// ---- El plano -------------------------------------------------------------------

function dibujarPlano(l, m) {
	dibujarRectangulo(l, m.rect);
	m.nodos().forEach(n => dibujarCuadro(l, m, n));
	for (let v = 0; v <= LADO; v += 16) {
		l.rotulo(`x${v}`, px(v), py(0) + 15, v, { clase: 'mono' });
		l.rotulo(`y${v}`, px(0) - 9, py(v), v, { clase: 'mono', ancla: 'fin' });
	}
	l.rotulo('eje.x', px(LADO) + 20, py(0) + 14, 'x', { clase: 'titulo' });
	l.rotulo('eje.y', px(0) - 12, py(LADO) - 17, 'y', { clase: 'titulo', ancla: 'fin' });
	const puntos = [...m.puntos(), ...(m.nuevo ? [m.nuevo] : [])];
	const nombres = colocarNombres(puntos);
	for (const p of puntos) {
		l.nodo(p.id, px(p.x), py(p.y), { forma: 'punto', w: 10, h: 10, tono: 'tinta' });
		l.rotulo(`${p.id}.nombre`, ...nombres.get(p), p.v, { clase: 'fuerte' });
	}
}

/**
 * Está siempre, aunque sea sin tamaño: lo que entra después se pinta encima, y las
 * divisiones tienen que quedar por delante del rectángulo.
 */
function dibujarRectangulo(l, r) {
	if (r) {
		l.region('rectangulo', px(r.x1 + r.x2) / 2, py(r.y1 + r.y2) / 2, px(r.x2 - r.x1), px(r.y2 - r.y1), { estado: 'comparando' });
		return;
	}
	l.region('rectangulo', px(LADO / 2), py(LADO / 2), 0, 0);
}

function dibujarCuadro(l, m, n) {
	const senalado = l.estados.get(n.id) === 'activo';
	const descartado = m.apagados.includes(n) && !senalado;
	l.region(n.id, px(n.x + n.lado / 2), py(n.y + n.lado / 2), px(n.lado), px(n.lado), {
		texto: n.nivel === 1 ? SIGLAS[m.raiz.hijos.indexOf(n)] : undefined,
		// Sobre un rectángulo, el cuadro se marca solo con su borde, para no taparlo.
		tono: descartado ? 'vacio' : m.rect ? 'borde' : 'normal',
		estado: descartado ? '' : undefined
	});
}

/** El nombre de cada punto va en el lado más despejado, para que dos vecinos no se pisen. */
function colocarNombres(puntos) {
	const nombres = new Map();
	for (const p of puntos) {
		const [x, y] = [px(p.x), py(p.y)];
		const estorbos = [...puntos.filter(q => q !== p).map(q => [px(q.x), py(q.y)]), ...nombres.values()];
		const dentro = ([a, b]) => a > 8 && a < px(LADO) - 8 && b < py(0) - 9 && b > py(LADO) + 9;
		const sitios = [[13, -13], [-13, -13], [13, 13], [-13, 13], [0, -18], [0, 18]].map(([dx, dy]) => [x + dx, y + dy]).filter(dentro);
		const holgura = ([a, b]) => Math.min(30, ...estorbos.map(([ex, ey]) => Math.hypot(ex - a, ey - b)));
		nombres.set(p, sitios.reduce((a, b) => (holgura(b) > holgura(a) + 2 ? b : a)));
	}
	return nombres;
}

// ---- El árbol -------------------------------------------------------------------

function dibujarArbol(l, m) {
	const ancho = n => (n.puntos.length ? n.puntos.length * ANCHO_LETRA + 8 : VACIO);
	dibujarCuadros(l, m.raiz, {
		anchoHoja: ancho,
		ponerHoja(n, x, y) {
			if (n.puntos.length === 0) {
				return cuadrito(l, n, x, y, VACIO, 'vacio');
			}
			n.puntos.forEach((p, i) => {
				l.valor(p, x + (i - (n.puntos.length - 1) / 2) * ANCHO_LETRA, y, { w: ANCHO_LETRA - 2, h: 24, exacto: true });
			});
			return l.nodo(n.id, x, y, { forma: 'caja', w: ancho(n), h: 32 });
		}
	});
}
