import { dibujarGrafo } from '../../_comun/grafo.js';
import { COLORES } from './modelo.js';

const LADO = { a: -125, b: 125 };
const PASO_TIRA = 62;

/** El grafo pintado y, al lado, la cola o el ciclo que demuestra el fallo. */
export function dibujar(l, m, ajustes) {
	const posiciones = m.columnas ? enColumnas(l, m) : ajustes.posiciones;
	dibujarGrafo(l, m, { ...ajustes, posiciones }, { tono: v => m.color[v.id] || 'normal' });
	if (m.columnas) {
		titularColumnas(l, m, posiciones);
	}
	else if (m.ciclo.length > 1) {
		l.grupo('ciclo', 'El ciclo, estirado', g => dibujarTira(g, m), alLado(l, m.ciclo.length > 5));
	}
	else if (Object.keys(m.color).length > 0 && !m.ciclo.length) {
		l.grupo('cola', 'En espera: la cola', g => dibujarCola(g, m), alLado(l));
	}
}

const alLado = (l, ancho = false) => (l.estrecho || ancho ? { donde: 'abajo', separacion: 40 } : { donde: 'derecha', separacion: 60 });

// ---- Dos columnas -----------------------------------------------------------------

/** Con la cola al lado, el centro del dibujo queda a la derecha del grafo. */
const columna = (l, color) => LADO[color] + (l.estrecho ? 0 : 100);

function enColumnas(l, m) {
	const alto = Math.max(m.deColor('a').length, m.deColor('b').length);
	const salto = alto <= 5 ? 66 : 54;
	const sitios = {};
	for (const color of ['a', 'b']) {
		const suyos = m.deColor(color);
		// La columna más corta se centra frente a la otra.
		suyos.forEach((v, i) => { sitios[v.id] = [columna(l, color), (i - (suyos.length - 1) / 2) * salto]; });
	}
	return sitios;
}

function titularColumnas(l, m, sitios) {
	const arriba = Math.min(...Object.values(sitios).map(([, y]) => y));
	for (const color of ['a', 'b']) {
		const nombre = COLORES[color].varios;
		l.rotulo(`columna.${color}`, columna(l, color), arriba - 44, nombre[0].toUpperCase() + nombre.slice(1), { clase: 'titulo' });
	}
}

// ---- Al lado ----------------------------------------------------------------------

function dibujarCola(g, m) {
	// Sitio para cuatro y para el puntero: así nada salta con cada entrada y salida.
	g.reserva('sitio', 59, -22, 176, 84);
	g.fila('q', m.cola.length ? m.cola : [null], { indices: false, w: 42, h: 40, tonoValor: (i, dato) => m.color[dato.v] });
	if (m.cola.length > 0) {
		g.puntero('frente', 'q[0]', { fijo: true });
	}
}

/** Los colores se alternan de izquierda a derecha y la arista que falla une las dos puntas. */
function dibujarTira(g, m) {
	m.ciclo.forEach((v, i) => {
		g.nodo(`tira.${v}`, i * PASO_TIRA, 0, { texto: v, tono: m.color[v] });
		if (i > 0) {
			g.arista(`tira.${i}`, `tira.${m.ciclo[i - 1]}`, `tira.${v}`, { flecha: false, estado: 'solucion' });
		}
	});
	g.arista('tira.choque', `tira.${m.ciclo.at(-1)}`, `tira.${m.ciclo[0]}`, { flecha: false, ruta: 'bajo', puerto: 'abajo', puertoFin: 'abajo', estado: 'error' });
}
