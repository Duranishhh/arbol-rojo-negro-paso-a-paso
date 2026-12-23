import { mostrar } from '../../../nucleo/textos.js';
import { medir } from '../../../vista/medidas.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { sitiosEnFila, curvasEnFila } from './fila.js';

const COLUMNAS = { fila: 34, previo: 64, dist: 72 };

/** El grafo (o los vértices ya en fila) y, al lado o debajo, el orden o la tabla. */
export function dibujar(l, m, ajustes) {
	dibujarSinTabla(l, m, ajustes);
	const alLado = (nombre, titulo, pintar) => l.grupo(nombre, titulo, pintar, { donde: l.estrecho ? 'abajo' : 'derecha', separacion: l.estrecho ? 30 : 46 });
	if (m.origen !== null) {
		alLado('tabla', null, g => dibujarTabla(g, m));
	}
	else if (m.ordenando) {
		alLado('orden', 'Orden', g => dibujarOrden(g, m));
	}
}

export function dibujarSinTabla(l, m, ajustes) {
	if (m.enFila && m.vertices.length > 0) {
		dibujarFila(l, m);
		return;
	}
	// Mientras se busca el orden, a cuántos espera cada vértice.
	dibujarGrafo(l, m, ajustes, { peso: true, insignia: v => (m.ordenando && !m.orden.includes(v.id) ? m.porColocar(v.id) : undefined) });
}

function dibujarFila(l, m) {
	const sitios = sitiosEnFila(m.orden);
	const curvas = curvasEnFila(m.aristas, m.orden);
	const provisionales = new Set(Object.entries(m.previo).map(([v, previo]) => `${previo}>${v}`));
	m.orden.forEach(id => l.nodo(id, sitios[id], 0, { texto: id, insignia: m.origen === null ? undefined : distanciaDe(m, id) }));
	m.aristas.forEach(e => l.arista(e.id, e.de, e.a, {
		peso: e.peso, ruta: curvas[e.id] ? 'arco' : 'recta', curva: curvas[e.id], tono: m.camino.length === 0 && provisionales.has(e.id) ? 'fuerte' : undefined
	}));
}

const distanciaDe = (m, v) => mostrar(m.distancia[v]?.v ?? m.sinCamino);

/** Los que ya tienen puesto y los huecos que faltan por llenar. */
function dibujarOrden(l, m) {
	m.vertices.forEach((_, i) => {
		const id = m.orden[i];
		l.casilla(id ? `puesto.${id}` : `hueco.${i}`, i * 36, 0, { w: 36, h: 36, lados: 'ninguno', indice: i + 1, texto: id, tono: id ? 'normal' : 'vacio' });
	});
}

/** Una fila por vértice, de arriba abajo en el mismo orden que la fila del dibujo. */
function dibujarTabla(l, m) {
	const alto = m.orden.length > 8 ? 27 : 32;
	const x = {};
	let borde = 0;
	for (const [columna, ancho] of Object.entries(COLUMNAS)) {
		x[columna] = borde + ancho / 2;
		borde += ancho;
	}
	l.rotulo('cab.previo', x.previo, 0, 'viene de');
	l.rotulo('cab.dist', x.dist, 0, 'distancia');
	m.orden.forEach((id, i) => {
		const y = 26 + i * alto;
		const celda = (columna, texto) => l.casilla(`${columna}.${id}`, x[columna], y, { w: COLUMNAS[columna], h: alto, lados: 'ninguno', texto });
		celda('fila', id);
		celda('previo', m.previo[id] ?? '');
		celda('dist', id in m.distancia ? undefined : distanciaDe(m, id));
		if (id in m.distancia) {
			l.valor(m.distancia[id], x.dist, y, { h: alto - 8 });
		}
		if (m.propuesta?.para === id) {
			l.rotulo('cuenta', borde + 14, y, m.propuesta.cuenta, { clase: 'dato', ancla: 'inicio' });
			l.rotulo('cab.cuenta', borde + 14, 0, `por ${m.propuesta.de}`, { ancla: 'inicio' });
		}
	});
	// La cuenta aparece y desaparece: con su sitio guardado, la tabla no se mueve.
	l.reserva('sitio.cuenta', borde + 14 + medir('−10 + 10 = 10') / 2, 26, medir('−10 + 10 = 10'), 10);
}
