import { dibujarGrafo } from '../../_comun/grafo.js';

// Más allá del sexto se repite el fondo gris: el número es el que distingue.
const TONOS = ['a', 'b', 'c', 'd', 'rojo', 'negro'];
const tonoDe = color => (color ? TONOS[color - 1] || 'neutro' : 'normal');

const HUECO_PALETA = 50;

/** El grafo pintado y, al lado, a quién le toca y los colores abiertos. */
const conPanel = panel => (l, m, ajustes) => {
	dibujarGrafo(l, m, ajustes, { tono: v => tonoDe(m.color[v.id]), insignia: v => m.color[v.id] });
	if (m.vertices.length === 0) {
		return;
	}
	l.grupo('lado', null, lado => {
		panel(lado, m);
		lado.grupo('paleta', 'Colores abiertos', g => dibujarPaleta(g, m), { separacion: l.estrecho ? 22 : 40 });
	}, l.estrecho ? { donde: 'abajo', separacion: 26 } : { donde: 'derecha', separacion: 60 });
};

export const dibujarVoraz = conPanel((lado, m) => {
	lado.grupo('orden', 'Orden en que se pintan', g => dibujarFila(g, m));
});

export const dibujarPorGrado = conPanel((lado, m) => {
	const titulo = m.prioridad.length ? 'De más a menos vecinos' : 'Cuántos vecinos tiene cada uno';
	lado.grupo('orden', titulo, g => {
		const { pos } = dibujarFila(g, m);
		m.enFila().forEach((v, i) => g.rotulo(`grado.${v.id}`, pos(i)[0], 36, `${m.grado(v)}`, { clase: 'dato' }));
	});
});

export const dibujarPorSaturacion = conPanel((lado, m) => {
	lado.grupo('tabla', 'Los que faltan por pintar', g => dibujarTabla(g, m));
});

function dibujarFila(g, m) {
	const fila = m.enFila();
	const sitio = g.fila('o', fila.map(v => ({ id: `t.${v.id}`, v: v.id })), { indices: false, w: 38, h: 40, tonoValor: (i, dato) => tonoDe(m.color[dato.v]) });
	// Con sitio para el puntero: así nada salta cuando aparece.
	g.reserva('sitio', 0, -14, 38 * fila.length, 116);
	const turno = fila.findIndex(v => v.id === m.actual);
	g.puntero('turno', turno < 0 ? null : `o[${turno}]`, { lado: 'arriba' });
	return sitio;
}

/** Dos cuentas por vértice. Quien ya está pintado deja su columna vacía. */
function dibujarTabla(g, m) {
	const w = 38;
	const filas = [['s', 'Saturación', 'sat'], ['l', 'Vecinos sin pintar', 'libres']];
	filas.forEach(([letra, nombre, cuenta], f) => {
		g.rotulo(`nombre.${letra}`, -30, f * 42, nombre, { ancla: 'fin', clase: g.estrecho ? 'dato' : 'nota' });
		m.vertices.forEach((v, i) => {
			const apuntado = m.tabla[v.id];
			g.casilla(`${letra}.${v.id}`, i * w, f * 42, { w, h: 38, texto: apuntado ? `${apuntado[cuenta]}` : '', tono: apuntado ? 'normal' : 'vacio' });
		});
	});
	m.vertices.forEach((v, i) => g.rotulo(`columna.${v.id}`, i * w, -34, v.id, { clase: 'fuerte' }));
}

/** «A C E», o «A C +5» si no caben todos bajo su color. */
const resumir = letras => (letras.length > 3 ? [...letras.slice(0, 2), `+${letras.length - 2}`] : letras).join(' ');

/** Los colores abiertos y, al final, el hueco para abrir otro. Los prohibidos llevan debajo quién los tiene. */
function dibujarPaleta(g, m) {
	const total = m.abiertos + 1;
	const x = i => (i - (Math.max(total, 6) - 1) / 2) * HUECO_PALETA;
	g.reserva('sitio', 0, 8, HUECO_PALETA * 6, 70);
	const actual = m.actual && !m.color[m.actual] && !m.enCurso ? m.vertice(m.actual) : null;
	for (let c = 1; c <= total; c++) {
		const abierto = c <= m.abiertos;
		const culpables = actual && abierto ? m.pintadosJuntoA(actual).filter(n => m.color[n.vertice.id] === c).map(n => n.vertice.id) : [];
		g.nodo(`c${c}`, x(c - 1), 0, { texto: abierto ? c : '+', tono: abierto ? tonoDe(c) : 'normal', pie: abierto ? resumir(culpables) || undefined : 'nuevo' });
	}
}
