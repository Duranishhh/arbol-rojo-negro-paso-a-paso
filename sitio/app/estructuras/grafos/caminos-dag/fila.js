// Cómo se dibuja un grafo puesto en orden: los vértices en línea recta y las
// flechas que saltan a alguien, en arco por encima o por debajo.

const HUECO = 100;
const HUECO_ESTRECHO = 84;

/** Posición de cada vértice en la fila: { A: 0, B: 100, ... } */
export function sitiosEnFila(orden) {
	const hueco = orden.length > 7 ? HUECO_ESTRECHO : HUECO;
	return Object.fromEntries(orden.map((v, i) => [v, (i - (orden.length - 1) / 2) * hueco]));
}

/** Para cada flecha, la curva con la que se dibuja. Las que no saltan van rectas. */
export function curvasEnFila(aristas, orden) {
	const puestas = { arriba: [], abajo: [] };
	const curvas = {};
	const tramos = aristas.map(e => ({ id: e.id, desde: orden.indexOf(e.de), hasta: orden.indexOf(e.a) }))
		.sort((p, q) => (p.hasta - p.desde) - (q.hasta - q.desde) || p.desde - q.desde);
	const sitios = sitiosEnFila(orden);
	for (const t of tramos) {
		const salto = t.hasta - t.desde;
		if (salto === 1) {
			curvas[t.id] = 0;
			continue;
		}
		// Va por el lado donde se cruce con menos y, si da igual, por el más vacío.
		const cruces = lado => puestas[lado].filter(o => seCruzan(o, t)).length * 10 + puestas[lado].length;
		const lado = cruces('abajo') < cruces('arriba') ? 'abajo' : 'arriba';
		puestas[lado].push(t);
		const largo = sitios[orden[t.hasta]] - sitios[orden[t.desde]];
		curvas[t.id] = (lado === 'arriba' ? -1 : 1) * (26 + 30 * (salto - 1)) / largo;
	}
	return curvas;
}

/** Dos arcos del mismo lado se cortan si cada uno empieza o acaba dentro del otro. */
const seCruzan = (p, q) => (p.desde < q.desde && q.desde < p.hasta && p.hasta < q.hasta) || (q.desde < p.desde && p.desde < q.hasta && q.hasta < p.hasta);
