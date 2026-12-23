// A un lado el montículo como árbol, con el nombre y la prioridad de cada uno.
// Al otro, lo que se guarda: la tabla por nombre y el arreglo por posición.

import { NOMBRES } from './modelo.js';

const TARJETA = { w: 76, h: 42 };
const ANCHO_ARBOL = 360;

export function dibujarTodo(l, m) {
	dibujar(l, m, true);
}

/** Sin el arreglo del montículo, que el árbol ya cuenta: así cabe grande en un móvil. */
export function dibujarSinArreglo(l, m) {
	dibujar(l, m, false);
}

function dibujar(l, m, conArreglo) {
	l.grupo('arbol', l.estrecho ? null : 'El montículo: nombre y prioridad', g => dibujarArbol(g, m));
	l.grupo('guardado', l.estrecho ? null : 'Lo que se guarda', g => dibujarGuardado(g, m, conArreglo),
		l.estrecho ? { separacion: 26 } : { donde: 'derecha', separacion: 40 });
}

/** Sitio fijo de cada posición, para que el árbol no se recoloque al crecer. */
function sitio(i, salto) {
	const nivel = Math.floor(Math.log2(i + 1));
	const orden = i + 1 - 2 ** nivel;
	// La octava posición es la única del último nivel: basta con apartarla un poco.
	const x = nivel === 3 ? -170 : ((orden + 0.5) / 2 ** nivel - 0.5) * ANCHO_ARBOL;
	return [x, nivel * salto];
}

function dibujarArbol(l, m) {
	const salto = l.estrecho ? 62 : 72;
	// En un móvil el último nivel solo ocupa sitio cuando hace falta.
	const reservadas = l.estrecho ? 7 : NOMBRES.length;
	for (let i = 0; i < reservadas; i++) {
		l.reserva(`sitio${i}`, ...sitio(i, salto), TARJETA.w, TARJETA.h);
	}
	const puestos = m.monticulo.length > 0 ? m.monticulo : [null];
	puestos.forEach((e, i) => {
		const [x, y] = sitio(i, salto);
		l.nodo(`p${i}`, x, y, { ...TARJETA, forma: 'caja', tono: e ? 'normal' : 'vacio', insignia: i, insigniaEn: 'arriba-izq' });
		if (i > 0) {
			l.arista(`p${i}.padre`, `p${(i - 1) >> 1}`, `p${i}`, { flecha: false });
		}
		if (e) {
			l.valor(e, x - 16, y, { w: 30, h: 28 });
			dibujarPrioridad(l, m, e, x + 19, y);
		}
	});
}

/** Va en su propio grupo para llevar el mismo identificador que el nombre: así también se elige tocando el número. */
function dibujarPrioridad(l, m, e, x, y) {
	l.grupo('prioridades', null, g => {
		g.valor(e, x, y, { w: 28, h: 28, exacto: true, texto: String(m.prioridadDe(e)), tono: 'neutro', estado: '' });
	}, { donde: 'aqui' });
}

function dibujarGuardado(l, m, conArreglo) {
	const w = l.estrecho ? 40 : 46;
	l.grupo('nombres', null, g => m.elementos.forEach((e, c) => {
		g.valor(e, columna(c, w), 0, { w: w - 10, h: 30, tono: m.contiene(e) ? 'normal' : 'tenue' });
	}), { donde: 'aqui' });
	const filas = [m.prioridad, m.posicion];
	l.matriz('t', 2, NOMBRES.length, (f, c) => (filas[f][c] === null ? null : { texto: filas[f][c] }), { y: 60, w, h: 38 });
	const rotulos = [['Nombre', 0], ['Prioridad', 41], ['Posición', 79]];
	if (conArreglo) {
		rotulos.push(['Montículo', 178]);
		dibujarArreglo(l, m, w);
	}
	const izquierda = columna(0, w) - w / 2 - 10;
	rotulos.forEach(([texto, y]) => l.rotulo(`fila.${texto}`, izquierda, y, texto, { ancla: 'fin' }));
}

function dibujarArreglo(l, m, w) {
	l.fila('m', NOMBRES.map((_, i) => m.monticulo[i] ?? null), { y: 178, w, h: 42 });
	if (m.consultado) {
		l.arista('consulta', `t[1,${m.fila(m.consultado)}]`, `m[${m.posicionDe(m.consultado)}]`, { puerto: 'abajo', puertoFin: 'arriba', tono: 'a' });
	}
}

const columna = (c, w) => (c - (NOMBRES.length - 1) / 2) * w;
