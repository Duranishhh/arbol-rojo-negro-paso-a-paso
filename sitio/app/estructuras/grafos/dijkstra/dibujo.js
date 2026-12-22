import { mostrar } from '../../../nucleo/textos.js';
import { medir } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';

const COLUMNAS = { fila: 38, previo: 66, dist: 74 };

/** El grafo con lo que se sabe de cada vértice, la cola debajo y la tabla al lado. */
export function dibujar(l, m, ajustes) {
	const ancho = ponerGrafo(l, m, ajustes);
	if (m.camino.length > 0) {
		// Un camino largo ocupa más que el grafo: si fuera antes, empujaría la tabla.
		ponerTabla(l, m);
		ponerCamino(l, m);
	}
	else if (m.origen !== null) {
		ponerCola(l, m, ancho);
		ponerTabla(l, m);
	}
}

export function dibujarSinTabla(l, m, ajustes) {
	const ancho = ponerGrafo(l, m, ajustes);
	if (m.camino.length > 0) {
		ponerCamino(l, m);
	}
	else if (m.origen !== null) {
		ponerCola(l, m, ancho);
	}
}

/** Devuelve lo que ocupa a lo ancho. */
function ponerGrafo(l, m, ajustes) {
	const provisional = new Set(Object.entries(m.previo).map(([v, previo]) => m.aristaEntre(previo, v)));
	dibujarGrafo(l, m, ajustes, {
		peso: true,
		insignia: v => (m.origen === null ? undefined : distanciaDe(m, v.id)),
		tonoArista: e => (m.camino.length === 0 && provisional.has(e) ? 'fuerte' : undefined)
	});
	const { x1, x2 } = l.limites();
	return x2 - x1;
}

function ponerTabla(l, m) {
	l.grupo('tabla', null, g => dibujarTabla(g, m), { donde: 'derecha', separacion: 46, alinear: 'inicio' });
}

function ponerCamino(l, m) {
	const titulo = m.camino[0] === m.origen ? 'El camino' : 'El camino, de atrás hacia delante';
	l.grupo('camino', titulo, g => dibujarCamino(g, m), { separacion: 26, alinear: 'inicio' });
}

function ponerCola(l, m, ancho) {
	l.grupo('cola', 'La cola: sale antes el más cercano', g => dibujarCola(g, m, ancho), { separacion: 26, alinear: 'inicio' });
}

const distanciaDe = (m, v) => mostrar(m.distancia[v]?.v ?? Infinity);

/** Cada ficha lleva el vértice y la distancia con la que espera. */
function dibujarCola(l, m, ancho) {
	const distancia = Math.max(32, ...m.cola.map(f => Math.ceil(medir(mostrar(f.d))) + 12));
	const ficha = 26 + distancia;
	const salto = ficha + 16;
	const porFila = Math.max(3, Math.floor((ancho + 16) / salto));
	if (m.cola.length === 0) {
		l.casilla('nadie', ficha / 2, 0, { w: ficha, h: 38, tono: 'vacio' });
		return;
	}
	m.cola.forEach((f, i) => {
		const vieja = m.definitivos.includes(f.v) || m.distancia[f.v].v !== f.d;
		l.ficha(f.id, ficha / 2 + (i % porFila) * salto, Math.floor(i / porFila) * 52, {
			campos: [{ nombre: 'dato', texto: f.v, w: 26 }, { nombre: 'dato', texto: f.d, w: distancia }], h: 38, tono: vieja ? 'tenue' : 'normal'
		});
	});
}

function dibujarCamino(l, m) {
	m.camino.forEach((v, i) => l.nodo(`c.${v}`, i * 92, 0, { texto: v }));
	m.aristasDe(m.camino).forEach((e, i) => {
		const [de, a] = [m.camino[i], m.camino[i + 1]];
		l.arista(`c.${de}>${a}`, `c.${de}`, `c.${a}`, { peso: e.peso, estado: 'solucion' });
	});
}

/** Una fila por vértice. A la derecha, lo que se propone y todavía no se ha aceptado. */
function dibujarTabla(l, m) {
	const alto = m.vertices.length > 8 ? 28 : 32;
	const x = {};
	let borde = 0;
	for (const [columna, ancho] of Object.entries(COLUMNAS)) {
		x[columna] = borde + ancho / 2;
		borde += ancho;
	}
	l.rotulo('cab.previo', x.previo, 0, 'viene de');
	l.rotulo('cab.dist', x.dist, 0, 'distancia');
	m.vertices.forEach(({ id }, i) => {
		const y = 26 + i * alto;
		const celda = (columna, texto) => l.casilla(`${columna}.${id}`, x[columna], y, { w: COLUMNAS[columna], h: alto, lados: 'ninguno', texto });
		celda('fila', id);
		celda('previo', m.previo[id] ?? '');
		celda('dist', id in m.distancia ? undefined : distanciaDe(m, id));
		if (id in m.distancia) {
			l.valor(m.distancia[id], x.dist, y, { h: alto - 8 });
		}
		if (id in m.propuestas) {
			const { cuenta, ...propuesta } = m.propuestas[id];
			const w = Math.max(90, Math.ceil(medir(cuenta ?? '')) + 14);
			l.valor(propuesta, borde + 15 + w / 2, y, { w, h: alto - 8, texto: cuenta });
		}
	});
	if (Object.keys(m.propuestas).length > 0) {
		l.rotulo('cab.propuesta', borde + 60, 0, m.actual === null ? 'en realidad' : `por ${m.actual}`);
	}
}
