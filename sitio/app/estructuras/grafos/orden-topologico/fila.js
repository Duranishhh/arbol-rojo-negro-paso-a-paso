// Las tareas ya ordenadas, en línea recta. Las flechas que se saltan a alguna van en
// arco, por el lado donde menos se crucen.

import { NODO, anchoNodo } from '../../../vista/medidas.js';

/** El hueco entre dos tareas, según el sitio que haya. */
const HUECO = { minimo: 30, maximo: 56, depie: 18 };
/** Lo que se separa el arco de la fila, y lo que crece por cada tarea saltada. */
const ARCO = { tumbada: 36, depie: 62, crece: 20 };

/** zona: el sitio que ocupaba el dibujo anterior, para que la vista no salte. */
export function dibujarFila(l, m, zona) {
	const orden = m.puestos;
	// En una pantalla estrecha, de arriba abajo.
	const sitios = l.estrecho ? enPie(orden, zona) : tumbada(orden, zona);
	orden.forEach((id, i) => l.nodo(id, ...sitios[i], { texto: id }));
	const base = l.estrecho ? ARCO.depie : ARCO.tumbada;
	for (const { arista, salto, lado } of repartir(m.aristas, orden)) {
		const [p, q] = [arista.de, arista.a].map(v => sitios[orden.indexOf(v)]);
		const largo = Math.hypot(q[0] - p[0], q[1] - p[1]);
		const curva = salto === 1 ? 0 : lado * (base + ARCO.crece * (salto - 1)) / largo;
		l.arista(arista.id, arista.de, arista.a, { ruta: curva ? 'arco' : 'recta', curva });
	}
}

const enPie = (orden, { x1, x2, y1 }) => orden.map((_, i) => [(x1 + x2) / 2, y1 + NODO / 2 + i * (NODO + HUECO.depie)]);

function tumbada(orden, { x1, x2, y1, y2 }) {
	const anchos = orden.map(id => anchoNodo(id));
	const ocupado = anchos.reduce((suma, w) => suma + w, 0);
	const hueco = Math.max(HUECO.minimo, Math.min(HUECO.maximo, (x2 - x1 - ocupado) / (orden.length - 1)));
	let x = (x1 + x2 - ocupado - hueco * (orden.length - 1)) / 2;
	return anchos.map(ancho => {
		x += ancho + hueco;
		return [x - hueco - ancho / 2, (y1 + y2) / 2];
	});
}

/** Primero las cortas. Cada una elige lado: 1 o −1. */
function repartir(aristas, orden) {
	const puestas = [];
	const tramos = aristas.map(arista => ({ arista, desde: orden.indexOf(arista.de), hasta: orden.indexOf(arista.a) }))
		.sort((p, q) => (p.hasta - p.desde) - (q.hasta - q.desde) || p.desde - q.desde);
	for (const t of tramos) {
		t.salto = t.hasta - t.desde;
		const estorbo = lado => puestas.filter(o => o.salto > 1 && o.lado === lado).reduce((suma, o) => suma + (seCruzan(o, t) ? 10 : 1), 0);
		t.lado = estorbo(1) < estorbo(-1) ? 1 : -1;
		puestas.push(t);
	}
	return puestas;
}

/** Dos arcos del mismo lado se cortan si solo uno de los extremos cae dentro del otro. */
const seCruzan = (p, q) => (p.desde < q.desde && q.desde < p.hasta && p.hasta < q.hasta) || (q.desde < p.desde && p.desde < q.hasta && q.hasta < p.hasta);
