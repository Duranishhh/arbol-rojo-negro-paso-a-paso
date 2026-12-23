import { letraDe } from '../../_comun/rejilla.js';

const ANCHO = 42;
const ALTO = 38;
const TONOS = { azul: 'a', amarillo: 'b', verde: 'c', morado: 'd' };

/** El plano, con la cola al lado. */
export function dibujarAnchura(l, m, ajustes) {
	dibujarPlano(l, m, ajustes);
	ponerCola(l, m);
}

/** Lo mismo, pero viendo el grafo que hay debajo. */
export function dibujarAnchuraGrafo(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	ponerCola(l, m);
}

export function dibujarProfundidad(l, m, ajustes) {
	dibujarPlano(l, m, ajustes);
	ponerPila(l, m);
}

export function dibujarProfundidadGrafo(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	ponerPila(l, m);
}

export function dibujarRelleno(l, m) {
	dibujarSoloRelleno(l, m);
	if (m.nuevo) {
		l.grupo('lado', 'Pendientes de mirar', g => dibujarEspera(g, m.pendientes, 'siguiente'), { donde: 'derecha', separacion: 36, alinear: 'inicio' });
	}
}

export function dibujarSoloRelleno(l, m) {
	dibujarCuadros(l, m, c => ({ tono: TONOS[c.suelo], texto: m.numero[c.id] }));
}

// ---- El plano ------------------------------------------------------------------

/** Las casillas, con el nombre de las columnas y las filas. aspecto(casilla) da tono y texto. */
function dibujarCuadros(l, m, aspecto) {
	return l.matriz('m', m.filas, m.columnas, (f, c) => {
		const casilla = m.en(f, c);
		return casilla.muro ? { tono: 'negro' } : { tono: 'normal', ...sinHuecos(aspecto(casilla)) };
	}, { w: ANCHO, h: ALTO, cabFilas: f => f + 1, cabColumnas: letraDe });
}

export function dibujarPlano(l, m, { flechas = true } = {}) {
	const { pos } = dibujarCuadros(l, m, c => ({ tono: tonoDe(m, c), texto: m.quienEsta(c) ? undefined : m.numero[c.id] }));
	for (const que of ['salida', 'meta']) {
		ponerNombre(l, que, pos(m[que].f, m[que].c), m.numero[m[que].id]);
	}
	if (flechas) {
		dibujarFlechas(l, m);
	}
}

const tonoDe = (m, casilla) => ({ salida: 'c', meta: 'd' })[m.quienEsta(casilla)] ?? 'normal';

/** Dentro de la casilla, y debajo de su número cuando lo tiene. */
function ponerNombre(l, que, [x, y], numero) {
	const conNumero = numero !== undefined;
	if (conNumero) {
		l.rotulo(`numero.${que}`, x, y - 7, numero, { clase: 'dato' });
	}
	l.rotulo(que, x, conNumero ? y + 9 : y, que);
}

/** De cada casilla a la que la descubrió, cruzando solo el borde. */
function dibujarFlechas(l, m) {
	for (const [id, previa] of Object.entries(m.previo)) {
		const [de, a] = [m.casillas[id], m.casillas[previa]];
		const [dx, dy] = [(a.c - de.c) * 12, (a.f - de.f) * 10];
		l.arista(`${id}.previo`, id, previa, { puerto: { dx, dy }, puertoFin: { dx: -dx, dy: -dy }, estado: enCamino(m, de) && enCamino(m, a) ? 'solucion' : undefined });
	}
}

const enCamino = (m, casilla) => m.camino.includes(casilla);

// ---- El mismo plano, como grafo ---------------------------------------------------

function dibujarGrafo(l, m, { flechas = true } = {}) {
	const libres = m.libres();
	const x = c => (c.c - (m.columnas - 1) / 2) * 48;
	const y = c => (c.f - (m.filas - 1) / 2) * 52;
	const borde = { f: -0.7, c: -0.7 };
	for (let c = 0; c < m.columnas; c++) {
		l.rotulo(`columna${c}`, x({ c }), y(borde), letraDe(c), { clase: 'mono' });
	}
	for (let f = 0; f < m.filas; f++) {
		l.rotulo(`fila${f}`, x(borde), y({ f }), f + 1, { clase: 'mono' });
	}
	for (const c of libres) {
		l.nodo(c.id, x(c), y(c), { texto: m.numero[c.id] ?? '', tono: tonoDe(m, c), w: 30, h: 30 });
	}
	for (const que of ['salida', 'meta']) {
		// En diagonal, para no caer encima de ninguna arista.
		l.rotulo(que, x(m[que]) + 25, y(m[que]) + 24, que);
	}
	for (const c of libres) {
		// Cada arista una sola vez: hacia la derecha y hacia abajo.
		for (const otra of [m.en(c.f, c.c + 1), m.en(c.f + 1, c.c)].filter(v => v && !v.muro)) {
			// La que sirvió para descubrir a una de las dos apunta hacia la otra.
			const [de, a] = m.previo[otra.id] === c.id ? [otra, c] : [c, otra];
			const usada = m.previo[de.id] === a.id;
			l.arista(`${c.id}-${otra.id}`, de.id, a.id, {
				flecha: usada && flechas, tono: usada ? 'fuerte' : 'normal', estado: usada && enCamino(m, c) && enCamino(m, otra) ? 'solucion' : undefined
			});
		}
	}
}

// ---- Las que esperan ------------------------------------------------------------

const POR_FILA = 4;
const MAXIMO = 28;

function ponerCola(l, m) {
	if (m.camino.length === 0 && Object.keys(m.numero).length > 0) {
		l.grupo('lado', 'La cola', g => dibujarEspera(g, m.cola, 'frente'), { donde: 'derecha', separacion: 36, alinear: 'inicio' });
	}
}

/** De la base a la cima. Si no cabe entera, se quitan filas completas de la base. */
function ponerPila(l, m) {
	if (Object.keys(m.numero).length === 0) {
		return;
	}
	const sobran = Math.max(0, Math.ceil((m.pila.length - MAXIMO) / POR_FILA)) * POR_FILA;
	l.grupo('lado', sobran > 0 ? `La pila (debajo quedan ${sobran})` : 'La pila', g => {
		dibujarCasillas(g, m.pila.slice(sobran));
		if (m.pila.length > 0) {
			g.puntero('cima', `e.${m.pila.at(-1).id}`, { fijo: true, lado: 'abajo' });
		}
	}, { donde: 'derecha', separacion: 36, alinear: 'inicio' });
}

function dibujarEspera(l, casillas, primera) {
	dibujarCasillas(l, casillas);
	if (casillas.length > 0) {
		l.puntero(primera, `e.${casillas[0].id}`, { fijo: true });
	}
}

/** Los nombres, en filas de cuatro. Cada uno sale de su casilla del plano. */
function dibujarCasillas(l, casillas) {
	if (casillas.length === 0) {
		l.casilla('nadie', 0, 0, { w: 40, h: 30, tono: 'vacio' });
	}
	casillas.forEach((c, i) => {
		l.nodo(`e.${c.id}`, (i % POR_FILA) * 46, Math.floor(i / POR_FILA) * 36, { texto: c.v, forma: 'caja', w: 40, h: 30, desde: `/${c.id}` });
	});
}

const sinHuecos = objeto => Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== undefined));
