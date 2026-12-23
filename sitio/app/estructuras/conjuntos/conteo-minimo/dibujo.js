// A la izquierda, la tabla: cada fila lleva delante la caja de su función hash, y
// de ella sale la flecha a la casilla que le toca a la palabra. A la derecha, lo
// que la tabla no sabe: cuántas veces ha pasado de verdad cada una.

import { medir } from '../../../vista/medidas.js';
import { casilla } from './modelo.js';

const ALTO = 42;
/** Lo que baja cada fila. Por el hueco van las flechas y el reparto de cada contador. */
const SALTO = 90;
const FUNCION = { x: -50, w: 58, h: 30 };
/** Altura de la palabra que se trata y de los números de casilla, sobre la primera fila. */
const PALABRA = -88;
const NUMEROS = -54;
/** Sin flechas de por medio, las filas caben más juntas. */
const JUNTAS = { salto: 50, numeros: -34 };
const BARRA = 110;
const RENGLON = 34;

export function dibujar(l, m) {
	const { ancho } = dibujarTabla(l, m);
	if (m.otra) {
		dibujarOtra(l, m, { x0: ancho + 60, y0: 0 });
		return;
	}
	dibujarVerdad(l, m, { x: ancho + 46, y: PALABRA });
}

/** Para pantallas estrechas: la tabla o la lista, según lo que se esté mirando. */
export function dibujarCompacta(l, m) {
	if (m.preguntadas.length > 1) {
		dibujarVerdad(l, m, { x: 0, y: 0 });
		return;
	}
	if (m.otra) {
		dibujarTabla(l, m, JUNTAS);
		dibujarOtra(l, m, { x0: 0, y0: m.filas * JUNTAS.salto + 70 }, JUNTAS);
		return;
	}
	const { ancho } = dibujarTabla(l, m);
	const [palabra] = m.preguntadas;
	l.rotulo('pie', ancho / 2, (m.filas - 1) * SALTO + 72, palabra ? `De verdad: ${m.vecesDe(palabra)}. La tabla dice: ${m.estimacion(palabra)}.` : `Llegadas en total: ${m.total}`);
}

// ---- La tabla ------------------------------------------------------------------

const anchoCasilla = m => (m.columnas > 10 ? 40 : 44);

function dibujarTabla(l, m, { salto = SALTO, numeros = NUMEROS } = {}) {
	const w = anchoCasilla(m);
	const ancho = m.columnas * w;
	const x = c => (c + 0.5) * w;
	const y = f => f * salto;
	contadores(l, m.tabla, { x, y, w, nombre: casilla });
	m.tabla.forEach((_, f) => {
		l.nodo(`f${f}`, FUNCION.x, y(f), { texto: `fila ${f + 1}`, forma: 'caja', w: FUNCION.w, h: FUNCION.h, tono: 'c' });
	});
	numerosDeCasilla(l, m.columnas, { x, y: numeros, id: 'numero' });
	if (m.actual) {
		dibujarPalabra(l, m, { x, y, ancho });
	}
	return { ancho };
}

function contadores(l, tabla, { x, y, w, nombre }) {
	tabla.forEach((fila, f) => fila.forEach((veces, c) => {
		const lados = c === 0 ? 'izq' : c === fila.length - 1 ? 'der' : 'ninguno';
		l.casilla(nombre(f, c), x(c), y(f), { w, h: ALTO, texto: veces, tono: veces > 0 ? 'normal' : 'vacio', lados });
	}));
}

const numerosDeCasilla = (l, cuantas, { x, y, id }) => {
	for (let c = 0; c < cuantas; c++) {
		l.rotulo(`${id}${c}`, x(c), y, c, { clase: 'mono' });
	}
};

/** De la palabra a la función de cada fila, y de cada función a su casilla. */
function dibujarPalabra(l, m, { x, y, ancho }) {
	const { dato, columnas, fila, desglose } = m.actual;
	l.valor(dato, FUNCION.x, PALABRA, { h: 32, w: Math.ceil(medir(dato.v) + 24), tono: 'b' });
	columnas.forEach((c, f) => {
		const ahora = f === fila ? 'activo' : undefined;
		l.arista(`entra${f}`, dato.id, `f${f}`, { ruta: 'izq', desvio: -14, tono: 'tenue', flecha: false });
		l.arista(`cae${f}`, `f${f}`, casilla(f, c), { ruta: 'sobre', desvio: -13, estado: ahora });
		if (desglose) {
			const quienes = reparto(m, f, c);
			const medio = medir(quienes, 13) / 2;
			l.rotulo(`reparto${f}`, Math.min(ancho - medio, Math.max(medio, x(c))), y(f) + ALTO / 2 + 14, quienes);
		}
	});
}

/** De quién son las llegadas que hay en un contador. */
function reparto(m, f, c) {
	const palabra = m.actual.dato.v;
	const pasan = m.pasanPor(f, c).sort((a, b) => (b.v === palabra) - (a.v === palabra));
	if (pasan.length < 2) {
		return pasan.length === 0 ? 'nadie' : `solo ${pasan[0].v}`;
	}
	const nombres = pasan.slice(0, 3).map(d => (m.sumaSiempre ? `${d.v} ${d.veces}` : d.v));
	const resto = pasan.length > 3 ? ['otras'] : [];
	return [...nombres, ...resto].join(m.sumaSiempre ? ' + ' : ', ');
}

// ---- La otra tabla, cuando se juntan dos ------------------------------------------

function dibujarOtra(l, m, { x0, y0 }, { salto = SALTO, numeros = NUMEROS } = {}) {
	const w = anchoCasilla(m);
	const x = c => x0 + (c + 0.5) * w;
	contadores(l, m.otra, { x, y: f => y0 + f * salto, w, nombre: (f, c) => `otra[${f},${c}]` });
	numerosDeCasilla(l, m.columnas, { x, y: y0 + numeros, id: 'numero.otra' });
	l.rotulo('otra.titulo', x0, y0 + numeros - 28, 'La tabla del otro ordenador', { clase: 'titulo', ancla: 'inicio' });
}

// ---- Lo que ha pasado de verdad ----------------------------------------------------

function dibujarVerdad(l, m, { x, y }) {
	const filas = filasDeVerdad(m);
	const anchoPalabra = Math.max(64, ...filas.map(d => medir(d.v) + 22));
	const columnas = [['real', 'de verdad'], ['dice', 'la tabla'], ...(m.conClasico ? [['clasico', 'el clásico']] : [])];
	const cx = k => x + anchoPalabra + 42 + k * 68;
	const xBarra = cx(columnas.length - 1) + 40;
	const arriba = y + 54;
	const unidad = BARRA / Math.max(8, ...filas.map(d => Math.max(d.real, d.dice ?? 0, d.clasico ?? 0)));

	l.reserva('sitio', x + 165, y + 140, 330, 300);
	l.rotulo('verdad.titulo', x, y, 'Lo que ha pasado de verdad', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('verdad.total', x, arriba + Math.max(1, filas.length) * RENGLON + 4, filas.length === 0 ? 'Nada todavía.' : `Llegadas en total: ${m.total}. La tabla no guarda esta lista.`, { ancla: 'inicio' });
	if (filas.length > 0) {
		columnas.forEach(([id, titulo], k) => l.rotulo(`verdad.${id}`, cx(k), y + 26, titulo));
	}
	filas.forEach((d, k) => {
		const cy = arriba + k * RENGLON;
		l.valor(d, x + anchoPalabra / 2, cy, { w: anchoPalabra, h: 26, tono: 'b' });
		columnas.forEach(([id], j) => l.rotulo(`${d.v}.${id}`, cx(j), cy, d[id] ?? '?', { clase: d[id] === undefined ? 'nota' : 'dato' }));
		tramoDeBarra(l, `barra.${d.v}.real`, xBarra, cy, 0, d.real, unidad, { tono: 'a' });
		tramoDeBarra(l, `barra.${d.v}.exceso`, xBarra, cy, d.real, d.dice ?? 0, unidad, { tono: 'd' });
		tramoDeBarra(l, `barra.${d.v}.clasico`, xBarra, cy, d.dice ?? 0, d.clasico ?? 0, unidad, { trazo: 'discontinuo' });
	});
}

/** Las palabras que han pasado y, si se pregunta por una que no, también esa. */
function filasDeVerdad(m) {
	const intrusa = m.preguntadas.find(p => !m.buscarLlegada(p));
	const todas = [...m.llegadas, ...(intrusa ? [{ id: 'intrusa', v: intrusa, veces: 0 }] : [])];
	return todas.map(d => ({
		id: d.id, v: d.v, desde: d.desde, real: d.veces,
		dice: m.preguntadas.includes(d.v) ? m.estimacion(d.v) : undefined,
		clasico: m.conClasico ? m.estimacionClasica(d.v) : undefined
	}));
}

function tramoDeBarra(l, id, x, y, desde, hasta, unidad, opciones) {
	if (hasta > desde) {
		const w = (hasta - desde) * unidad;
		l.region(id, x + desde * unidad + w / 2, y, w, 18, opciones);
	}
}
