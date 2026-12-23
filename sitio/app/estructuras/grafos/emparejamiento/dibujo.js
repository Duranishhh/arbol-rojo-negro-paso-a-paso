import { medir } from '../../../vista/medidas.js';
import { aristasDe, escribirCamino } from './modelo.js';

const COLUMNAS = { persona: -130, tarea: 130 };
const LADO = 200;
const SALTO = { tira: 64, capa: 70 };
// En pantallas estrechas todo va en una columna: se aprietan las filas para que la letra no mengüe.
const ANCHA = { fila: 62, filaCapa: 52, titulo: 42, debajo: 84, zona: 122 };
const ESTRECHA = { fila: 48, filaCapa: 42, titulo: 34, debajo: 72, zona: 102, circulo: { w: 34, h: 34 } };
const medidasDe = l => (l.estrecho ? ESTRECHA : ANCHA);

/** Las dos columnas y, al lado, las parejas formadas y el camino que se está mirando. */
export function dibujar(l, m, ajustes) {
	const y0 = dibujarColumnas(l, m, ajustes);
	const { x, y } = alLado(l, m, y0);
	dibujarParejas(l, m, x, y);
	if (m.camino.length > 2) {
		l.rotulo('camino.titulo', x, y + medidasDe(l).debajo, m.volteado ? 'El camino, ya con la vuelta dada' : 'El camino', { clase: 'titulo', ancla: 'inicio' });
		dibujarTira(l, m, x + 22, y + medidasDe(l).zona);
	}
}

/** Lo mismo, con la búsqueda por capas en vez del camino suelto. */
export function dibujarConCapas(l, m, ajustes) {
	const y0 = dibujarColumnas(l, m, ajustes);
	const { x, y } = alLado(l, m, y0);
	dibujarParejas(l, m, x, y);
	if (m.capas.length > 0) {
		l.rotulo('capas.titulo', x, y + medidasDe(l).debajo, 'La búsqueda, capa a capa', { clase: 'titulo', ancla: 'inicio' });
		dibujarCapas(l, m, x + 22, y + medidasDe(l).zona);
	}
}

// ---- Las dos columnas -------------------------------------------------------------

/** Devuelve la altura a la que empiezan. */
function dibujarColumnas(l, m, ajustes) {
	const { fila, titulo, circulo } = medidasDe(l);
	const alto = Math.max(m.personas().length, m.tareas().length, 1);
	const y0 = -(alto - 1) * fila / 2;
	for (const lado of ['persona', 'tarea']) {
		const suyos = m.vertices.filter(v => v.lado === lado);
		l.rotulo(`titulo.${lado}`, COLUMNAS[lado], y0 - titulo, lado === 'persona' ? 'Personas' : 'Tareas', { clase: 'titulo' });
		// La columna más corta se centra frente a la otra.
		const arriba = -(suyos.length - 1) * fila / 2;
		suyos.forEach((v, i) => {
			const [x, y] = ajustes.posiciones?.[v.id] || [COLUMNAS[lado], arriba + i * fila];
			l.nodo(v.id, x, y, { texto: v.v, ...circulo, tono: tonoDe(m, v.id) });
		});
	}
	m.aristas.forEach(e => l.arista(e.id, e.de, e.a, { flecha: false }));
	return y0;
}

/** Quien está libre se ve en blanco. */
const tonoDe = (m, v) => (!m.pareja[v] ? 'normal' : m.vertice(v).lado === 'persona' ? 'a' : 'b');

function alLado(l, m, y0) {
	return l.estrecho ? { x: -152, y: -y0 + 46 } : { x: LADO, y: y0 - 42 };
}

// ---- Las parejas --------------------------------------------------------------------

function dibujarParejas(l, m, x, y) {
	const parejas = m.personas().filter(v => m.pareja[v]);
	l.rotulo('parejas', x, y, `Parejas: ${parejas.length}`, { clase: 'titulo', ancla: 'inicio' });
	parejas.forEach((v, i) => {
		const texto = escribirCamino([v, m.pareja[v]]);
		l.ficha(`pareja.${v}`, x + 25 + i * 58, y + 34, { campos: [{ nombre: 'dato', texto, w: Math.max(50, Math.ceil(medir(texto)) + 16) }], h: 30 });
	});
}

// ---- El camino ----------------------------------------------------------------------

function dibujarTira(l, m, x, y) {
	const salto = saltoPara(l, SALTO.tira, m.camino.length);
	m.camino.forEach((v, i) => l.nodo(`tira.${v}`, x + i * salto, y, { texto: v, ...tamano(l, salto), tono: tonoDe(m, v) }));
	aristasDe(m.camino).forEach((id, i) => {
		l.arista(`tira.${id}`, `tira.${m.camino[i]}`, `tira.${m.camino[i + 1]}`, { flecha: false, estado: l.estados.get(id) });
	});
}

/** En pantallas estrechas se juntan para caber, pero nunca tanto que se tapen las aristas. */
function saltoPara(l, normal, cuantos) {
	return l.estrecho ? Math.min(normal, Math.max(38, 330 / Math.max(1, cuantos - 1))) : normal;
}

/** Si van muy juntos, los círculos menguan para que se vean las aristas. */
function tamano(l, salto) {
	const lado = Math.min(l.estrecho ? 30 : 36, salto - 14);
	return { w: lado, h: lado };
}

// ---- Las capas ------------------------------------------------------------------------

/** Una columna por capa. Solo se dibujan las aristas que van de una a la siguiente. */
function dibujarCapas(l, m, x, y) {
	const salto = saltoPara(l, SALTO.capa, m.capas.length);
	const capaDe = new Map(m.capas.flatMap((capa, i) => capa.map(v => [v, i])));
	m.capas.forEach((capa, i) => capa.forEach((v, k) => {
		l.nodo(`capa.${v}`, x + i * salto, y + k * medidasDe(l).filaCapa, { texto: v, ...tamano(l, salto), tono: tonoDe(m, v), estado: l.estados.get(v) });
	}));
	for (const e of m.aristas) {
		if (Math.abs(capaDe.get(e.de) - capaDe.get(e.a)) === 1) {
			l.arista(`capa.${e.id}`, `capa.${e.de}`, `capa.${e.a}`, { flecha: false, estado: l.estados.get(e.id) });
		}
	}
}
