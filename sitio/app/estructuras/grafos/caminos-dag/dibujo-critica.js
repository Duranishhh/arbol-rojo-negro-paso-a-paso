import { dibujarGrafo } from '../../_comun/grafo.js';
import { barra } from './modelo-critica.js';

const COLUMNAS = { tarea: 30, pronto: 54, tarde: 54, holgura: 60 };
const ANCHO_TABLA = Object.values(COLUMNAS).reduce((s, w) => s + w, 0);
const ANCHO_DIAS = 300;

/** A la izquierda, quién espera a quién; a la derecha, el calendario. */
export function dibujarProyecto(l, m, ajustes) {
	dibujarTareas(l, m, ajustes);
	if (m.vertices.length > 0) {
		l.grupo('plan', null, g => dibujarPlan(g, m), { donde: 'derecha', separacion: 44 });
	}
}

export function dibujarSoloPlan(l, m) {
	if (m.vertices.length === 0) {
		l.rotulo('vacio', 0, 0, 'No hay tareas: añade una.');
		return;
	}
	dibujarPlan(l, m);
}

/** El número junto a cada tarea son los días que dura. */
export function dibujarTareas(l, m, ajustes) {
	if (m.vertices.length === 0) {
		l.rotulo('vacio', 0, 0, 'No hay tareas: añade una.');
		return;
	}
	dibujarGrafo(l, m, ajustes, { insignia: v => `${m.dura(v.id)} d` });
}

/** Una fila por tarea: sus números y, en la misma línea, su barra. */
function dibujarPlan(l, m) {
	const filas = m.orden.length > 0 ? m.orden : m.vertices.map(v => v.id);
	const alto = filas.length > 8 ? 24 : 29;
	const y = i => (i + 0.5) * alto;
	dibujarCabeceras(l);
	if (m.horizonte !== null) {
		dibujarDias(l, m, filas.length * alto);
	}
	filas.forEach((id, i) => {
		dibujarNumeros(l, m, id, y(i), alto);
		if (id in m.empieza) {
			dibujarBarra(l, m, id, y(i), alto);
		}
	});
}

function centros() {
	let borde = 0;
	return Object.fromEntries(Object.entries(COLUMNAS).map(([columna, w]) => [columna, (borde += w) - w / 2]));
}

function dibujarCabeceras(l) {
	const x = centros();
	l.rotulo('cab.empieza', (x.pronto + x.tarde) / 2, -30, 'empieza');
	for (const columna of ['pronto', 'tarde', 'holgura']) {
		l.rotulo(`cab.${columna}`, x[columna], -13, columna);
	}
}

function dibujarNumeros(l, m, id, y, h) {
	const x = centros();
	const numeros = { tarea: id, pronto: m.pronto[id], tarde: m.tarde[id], holgura: m.conHolgura ? m.holgura(id) : undefined };
	for (const [columna, valor] of Object.entries(numeros)) {
		l.casilla(`${columna}.${id}`, x[columna], y, { w: COLUMNAS[columna], h, lados: 'ninguno', texto: valor, tono: valor === undefined ? 'vacio' : 'normal' });
	}
}

/** Dónde cae cada día a lo ancho. */
const escala = m => dia => ANCHO_TABLA + 18 + dia * ANCHO_DIAS / m.horizonte;

function dibujarBarra(l, m, id, y, alto) {
	const x = escala(m);
	const [desde, hasta] = [x(m.empieza[id]), x(m.fin(id))];
	if (id in m.tarde) {
		// Todo el margen de la tarea: de lo más pronto a lo más tarde que puede acabar.
		const [a, b] = [x(m.pronto[id]), x(m.tarde[id] + m.dura(id))];
		l.region(`margen.${id}`, (a + b) / 2, y, b - a, alto - 5, { tono: 'vacio', trazo: 'discontinuo' });
	}
	const w = hasta - desde;
	// Una barra corta tiene que verse corta, aunque no quepa su número.
	l.valor({ id: barra(id), v: m.dura(id) }, (desde + hasta) / 2, y, { w, h: alto - 11, exacto: true, tono: 'a', texto: w > 13 ? undefined : '' });
}

/** Las rayas de los días, con su número arriba, y el final del proyecto. */
function dibujarDias(l, m, alto) {
	const x = escala(m);
	const cada = [1, 2, 5, 10, 25, 50].find(d => x(d) - x(0) >= 22) ?? 100;
	for (let dia = 0; dia <= m.horizonte; dia += cada) {
		l.region(`raya.${dia}`, x(dia), alto / 2, 0.1, alto);
		l.rotulo(`dia.${dia}`, x(dia), -13, dia, { clase: 'mono' });
	}
	l.rotulo('cab.dias', x(m.horizonte / 2), -30, 'día');
	if (m.total !== null) {
		l.linea('final', x(m.total), -4, x(m.total), alto + 6);
		l.rotulo('final:nombre', x(m.total), alto + 16, `final previsto: ${m.total}`);
	}
	l.reserva('sitio.final', x(m.horizonte / 2), alto + 16, 10, 18);
}
