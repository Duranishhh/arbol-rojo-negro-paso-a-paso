import { mostrar } from '../../../nucleo/textos.js';
import { medir } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { enLista } from './modelo.js';

const COLUMNAS = { fila: 38, previo: 72, dist: 74 };
const ANCHO_CUENTA = 104;

/** El grafo, debajo la lista de aristas en su orden y al lado la tabla (en el móvil, debajo de todo). */
export function dibujar(l, m, ajustes) {
	dibujarSinTabla(l, m, ajustes);
	if (m.origen === null) {
		return;
	}
	if (l.estrecho) {
		l.grupo('tabla', null, g => dibujarTablaTumbada(g, m), { separacion: 26 });
	}
	else {
		l.grupo('tabla', null, g => dibujarTabla(g, m), { donde: 'derecha', separacion: 40, alinear: 'inicio' });
	}
}

export function dibujarSinTabla(l, m, ajustes) {
	const enTabla = new Set(m.camino.length === 0 && m.ciclo.length === 0 ? m.aristasDeLaTabla() : []);
	dibujarGrafo(l, m, ajustes, {
		peso: true,
		insignia: v => (m.origen === null ? undefined : distanciaDe(m, v.id)),
		tonoArista: e => (enTabla.has(e) ? 'fuerte' : undefined)
	});
	if (m.aristas.length > 0) {
		const { x1, x2 } = l.limites();
		l.grupo('lista', tituloLista(m), g => dibujarLista(g, m, Math.max(x2 - x1, 400)), { separacion: 26 });
	}
}

function distanciaDe(m, v) {
	return mostrar(m.sinFin.includes(v) ? -Infinity : m.distancia[v]?.v ?? Infinity);
}

function tituloLista(m) {
	if (m.pasada === 0) {
		return 'Lista de aristas, en el orden en que se repasan';
	}
	const cual = m.pasada > m.pasadasSuficientes ? `Pasada ${m.pasada}, de comprobación` : `Pasada ${m.pasada} (${m.pasadasSuficientes} como mucho)`;
	return m.bajan.length > 0 ? `${cual}. Han bajado: ${[...m.bajan].sort().join(', ')}` : cual;
}

function dibujarLista(l, m, ancho) {
	const [nombre, peso, hueco] = [58, 34, 12];
	const salto = nombre + peso + hueco;
	const porFila = Math.max(3, Math.floor((ancho + hueco) / salto));
	// La que se está mirando no se atenúa hasta que se pasa a la siguiente.
	const atenuada = e => m.revisadas.includes(e.id) && e.id !== m.cuentaHecha?.arista && !m.completo;
	m.aristas.forEach((e, i) => {
		l.ficha(enLista(e), (i % porFila) * salto, Math.floor(i / porFila) * 46, {
			campos: [{ nombre: 'arista', texto: `${e.de} → ${e.a}`, w: nombre, grande: true }, { nombre: 'peso', texto: mostrar(e.peso), w: peso, grande: true }],
			h: 34,
			tono: atenuada(e) ? 'tenue' : 'normal'
		});
	});
}

/** Una fila por vértice. A la derecha, la suma que se acaba de hacer para él. */
function dibujarTabla(l, m) {
	const alto = m.vertices.length > 8 ? 28 : 34;
	const x = {};
	let borde = 0;
	for (const [columna, ancho] of Object.entries(COLUMNAS)) {
		x[columna] = borde + ancho / 2;
		borde += ancho;
	}
	l.rotulo('cab.previo', x.previo, 0, 'viene de');
	l.rotulo('cab.dist', x.dist, 0, 'distancia');
	l.reserva('sitio.cuenta', borde + 8 + ANCHO_CUENTA / 2, 26, ANCHO_CUENTA, alto);
	m.vertices.forEach(({ id }, i) => {
		const y = 26 + i * alto;
		dibujarDatos(l, m, id, columna => ({ x: x[columna], y, w: COLUMNAS[columna], h: alto }));
		if (m.cuentaHecha?.vertice === id) {
			const w = Math.max(ANCHO_CUENTA, Math.ceil(medir(m.cuentaHecha.texto)) + 14);
			l.casilla('cuenta', borde + 8 + w / 2, y, { w, h: alto - 8, lados: 'ninguno', texto: m.cuentaHecha.texto });
		}
	});
}

/** La misma tabla tumbada, con una columna por vértice, para pantallas estrechas. */
function dibujarTablaTumbada(l, m) {
	const [w, h] = [m.vertices.length > 8 ? 42 : 52, 34];
	const y = { fila: 0, previo: h, dist: 2 * h };
	l.rotulo('cab.previo', -w / 2 - 8, y.previo, 'viene de', { ancla: 'fin' });
	l.rotulo('cab.dist', -w / 2 - 8, y.dist, 'distancia', { ancla: 'fin' });
	m.vertices.forEach(({ id }, i) => dibujarDatos(l, m, id, dato => ({ x: i * w, y: y[dato], w, h })));
}

/** Lo que la tabla sabe de un vértice. `sitio` dice dónde va cada una de sus tres casillas. */
function dibujarDatos(l, m, id, sitio) {
	const conocida = id in m.distancia && !m.sinFin.includes(id);
	const textos = { fila: id, previo: m.previo[id] ?? '', dist: conocida ? undefined : distanciaDe(m, id) };
	for (const [dato, texto] of Object.entries(textos)) {
		const { x, y, w, h } = sitio(dato);
		l.casilla(`${dato}.${id}`, x, y, { w, h, lados: 'ninguno', texto });
	}
	if (conocida) {
		const { x, y, h } = sitio('dist');
		l.valor(m.distancia[id], x, y, { w: 34, h: h - 8 });
	}
}
