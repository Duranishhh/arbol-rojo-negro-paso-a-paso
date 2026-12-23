import { conSigno, largoDe } from './modelo.js';

// Cada nodo es tan ancho como el tramo que cubre, así que cae justo encima de sus
// posiciones. El tramo que se pide es una franja de arriba abajo, y basta mirar si
// un nodo queda dentro, fuera o a medias para saber qué toca hacer con él.

const COLUMNA = 58;
const ALTO = 38;
const NIVEL = 78;

export const dibujarAlLado = (l, m) => dibujar(l, m, false);
export const dibujarDebajo = (l, m) => dibujar(l, m, true);

function dibujar(l, m, debajo) {
	const abajo = dibujarArbol(l, m);
	if (m.llevamos) {
		const ancho = anchoDeCuenta(m);
		const [x, y] = debajo ? [-ancho / 2, abajo + 74] : [m.tamano * COLUMNA / 2 + 50, 40];
		dibujarCuenta(l, m, x, y, ancho);
	}
}

/** El árbol y, debajo, las mismas casillas en el arreglo en el que se guarda. */
export function dibujarGuardado(l, m) {
	const abajo = dibujarArbol(l, m, n => n.lugar);
	const final = dibujarArreglo(l, m, abajo + 66);
	if (m.llevamos) {
		const ancho = anchoDeCuenta(m);
		// En una pantalla estrecha la cuenta va debajo de todo, para que nada encoja.
		const [x, y] = l.estrecho ? [-ancho / 2, final + 86] : [m.tamano * COLUMNA / 2 + 50, 40];
		dibujarCuenta(l, m, x, y, ancho);
	}
}

function dibujarArbol(l, m, insignia = () => undefined) {
	const x = n => ((n.desde + n.hasta) / 2 - (m.tamano - 1) / 2) * COLUMNA;
	const y = n => Math.floor(Math.log2(n.lugar)) * NIVEL;
	const nodos = m.nodos();
	const abajo = Math.max(...nodos.map(y)) + ALTO / 2 + 24;
	dibujarFranja(l, m, x, abajo);
	for (const n of nodos) {
		const w = largoDe(n) * COLUMNA - 12;
		l.nodo(n.id, x(n), y(n), { texto: '', forma: 'caja', w, h: ALTO, tono: n.dato ? 'normal' : 'vacio', pie: n.izq ? `${n.desde} a ${n.hasta}` : n.desde, insignia: insignia(n) });
		if (n.dato) {
			l.valor(n.dato, x(n), y(n), { w: 36, h: 26, tono: debeAlgo(m, n) ? 'tenue' : 'normal' });
		}
		if (n.pendiente) {
			l.valor(n.pendiente, x(n) - w / 2 + 10, y(n) - ALTO / 2, { w: 34, h: 22, tono: 'b', texto: conSigno(n.pendiente.v) });
		}
	}
	for (const n of nodos.filter(p => p.izq)) {
		for (const lado of ['izq', 'der']) {
			l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { puerto: { dx: x(n[lado]) - x(n), dy: ALTO / 2 }, puertoFin: 'arriba', flecha: false });
		}
	}
	return abajo;
}

/** ¿Hay más arriba una etiqueta que todavía no le ha llegado? */
const debeAlgo = (m, n) => m.caminoA(n.desde).some(p => p.pendiente && p.lugar < n.lugar && p.hasta >= n.hasta);

function dibujarFranja(l, m, x, abajo) {
	const arriba = -ALTO / 2 - 34;
	// El sitio de la franja se guarda siempre, para que el árbol no salte al preguntar.
	l.reserva('sitio-franja', 0, arriba, 1, 1);
	if (m.pedido) {
		const { desde, hasta, texto } = m.pedido;
		l.region('pedido', x({ desde, hasta }), (arriba + abajo) / 2, (hasta - desde + 1) * COLUMNA, abajo - arriba, { trazo: 'discontinuo', tono: 'vacio' });
		l.rotulo('pedido.texto', x({ desde, hasta }), arriba - 12, texto, { clase: 'titulo' });
	}
}

// ---- Lo que se va juntando ----------------------------------------------------------

const CAJA = { w: 56, h: 34 };
const PASO = CAJA.w + 20;

const anchoDeCuenta = m => Math.max(190, m.llevamos.caben * PASO + CAJA.w);

function dibujarCuenta(l, m, x, y, ancho) {
	const { partes, total } = m.llevamos;
	const suma = m.modo === 'suma';
	l.reserva('sitio-cuenta', x + ancho / 2, y, ancho, 1);
	l.rotulo('cuenta.titulo', x, y - 34, suma ? 'lo que tomamos' : 'el menor de lo que tomamos', { ancla: 'inicio' });
	partes.forEach((dato, k) => {
		if (k > 0) {
			l.rotulo(`cuenta.signo${k}`, x + k * PASO - 10, y, suma ? '+' : 'y', { clase: 'fuerte' });
		}
		caja(l, `cuenta[${k}]`, dato, x + CAJA.w / 2 + k * PASO, y);
	});
	if (partes.length > 1) {
		l.rotulo('cuenta.igual', x + partes.length * PASO - 10, y, suma ? '=' : '→', { clase: 'fuerte' });
		caja(l, 'cuenta.total', total, x + CAJA.w / 2 + partes.length * PASO, y);
	}
	if (partes.length === 0) {
		l.casilla('cuenta[0]', x + CAJA.w / 2, y, { ...CAJA, lados: 'todos', tono: 'vacio' });
	}
}

function caja(l, id, dato, x, y) {
	l.casilla(id, x, y, { ...CAJA, lados: 'todos' });
	l.valor(dato, x, y, { w: CAJA.w - 8, h: CAJA.h - 8 });
}

// ---- El arreglo -----------------------------------------------------------------------

const HUECO = { w: 50, h: 32 };

/** Dibuja el arreglo, partido en renglones, y devuelve la altura del último. */
function dibujarArreglo(l, m, y) {
	const porFila = l.estrecho ? 8 : 16;
	const nodos = m.nodos();
	const porLugar = new Map(nodos.map(n => [n.lugar, n]));
	const casillas = Math.max(...porLugar.keys()) + 1;
	const x = i => (i % porFila - (Math.min(casillas, porFila) - 1) / 2) * HUECO.w;
	l.rotulo('arreglo.titulo', x(0) - HUECO.w / 2, y - 30, 'Así se guarda: los hijos de cada nodo, en el doble y en el doble más uno', { clase: 'titulo', ancla: 'inicio' });
	const altura = i => y + Math.floor(i / porFila) * (HUECO.h + 26);
	for (let i = 0; i < casillas; i++) {
		const n = porLugar.get(i);
		const cy = altura(i);
		l.casilla(`t[${i}]`, x(i), cy, { ...HUECO, indice: i, lados: 'ninguno', tono: n ? 'normal' : 'vacio' });
		if (n?.dato) {
			l.valor(n.dato, x(i), cy, { w: HUECO.w - 4, h: HUECO.h - 8, exacto: true, clave: `t${n.id}`, estado: l.estados.get(n.id) });
		}
	}
	return altura(casillas - 1);
}
