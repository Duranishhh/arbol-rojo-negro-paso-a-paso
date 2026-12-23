// Las tablas, una debajo de otra, con las claves colgando de su cubeta. Las dos
// están en la misma figura, así que cada clave se ve viajar de una a otra. Al
// lado, el medidor del factor de carga y la gráfica de lo que se muda cada vez.

import { anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { MINIMO, RECUERDA } from './modelo.js';

const COLUMNA = 44;
const CUBETA = { w: 42, h: 30 };
const CLAVE = { w: 37, h: 30 };
/** Del centro de una cubeta al de su primera clave, y de cada clave a la siguiente. */
const SALTO = 43;
/** Del título de una tabla al centro de sus cubetas: caben el número y la cuenta en curso. */
const CABECERA = 98;
/** Lo mismo en los renglones siguientes de una tabla partida, que no llevan título. */
const CABECERA_SEGUIDA = 80;
/** Lo que ocupa además el puntero a la cubeta que toca vaciar. */
const PUNTERO = 44;
const POR_FILA_ESTRECHA = 8;
const ANCHO_PANEL = 240;
/** Lo más que marca el medidor. */
const TOPE = 1.25;

/** Las tablas y, a su izquierda, el panel: ahí no se mueve aunque la tabla crezca. */
export function dibujar(l, m) {
	dibujarTablas(l, m, 0);
	const panel = g => {
		dibujarMedidor(g, m);
		dibujarGrafica(g, m, 200);
	};
	l.grupo('panel', '', panel, l.estrecho ? { donde: 'abajo', separacion: 24, alinear: 'inicio' } : { donde: 'izquierda', separacion: 48, alinear: 'inicio' });
}

/** Solo las tablas, con el factor de carga en una línea. */
export function dibujarSoloTablas(l, m) {
	l.rotulo('carga', 0, 0, `${textoCarga(m)} (umbral: ${mostrar(m.umbral)})`, { clase: 'titulo', ancla: 'inicio' });
	dibujarTablas(l, m, 28);
}

const textoCarga = m => `Factor de carga: ${m.tamano} ÷ ${m.tabla.cubetas.length} = ${mostrar(m.carga())}`;

// ---- Las tablas ------------------------------------------------------------------

function dibujarTablas(l, m, arriba) {
	const bajo = dibujarTabla(l, m, m.vieja || m.tabla, arriba);
	if (m.vieja) {
		dibujarTabla(l, m, m.tabla, bajo + 12);
	}
}

/** Dibuja una tabla desde la altura indicada y devuelve dónde termina. */
function dibujarTabla(l, m, tabla, arriba) {
	const total = tabla.cubetas.length;
	const porFila = l.estrecho ? POR_FILA_ESTRECHA : total;
	const toca = m.vieja?.id === tabla.id ? m.siguiente : null;
	l.rotulo(`${tabla.id}.titulo`, 0, arriba, `${nombre(m, tabla)}: ${total} cubetas`, { clase: 'titulo', ancla: 'inicio' });
	let y = arriba;
	for (let desde = 0; desde < total; desde += porFila) {
		const cubetas = tabla.cubetas.slice(desde, desde + porFila);
		y += (desde === 0 ? CABECERA : CABECERA_SEGUIDA) + (toca === null ? 0 : PUNTERO);
		cubetas.forEach((cubeta, k) => dibujarCubeta(l, tabla, cubeta, desde + k, centroDe(k), y));
		l.reserva(`${tabla.id}.fila${desde}`, centroDe(0), y + SALTO, 10, CLAVE.h);
		dibujarAnotaciones(l, m, tabla, { desde, y, toca, ancho: cubetas.length * COLUMNA });
		const claves = Math.max(1, tabla.alto, ...cubetas.map(c => c.length));
		y += claves * SALTO + CLAVE.h / 2 + 12;
	}
	return y;
}

const centroDe = columna => (columna + 0.5) * COLUMNA;

function nombre(m, tabla) {
	if (!m.vieja) {
		return 'Tabla';
	}
	return tabla.id === m.vieja.id ? 'Tabla vieja' : 'Tabla nueva';
}

function dibujarCubeta(l, tabla, cubeta, i, x, y) {
	const id = `${tabla.id}[${i}]`;
	l.casilla(id, x, y, { ...CUBETA, indice: i, ladoIndice: 'arriba', tono: cubeta.length ? 'normal' : 'vacio' });
	cubeta.forEach((d, k) => {
		l.nodo(d.id, x, y + (k + 1) * SALTO, { ...CLAVE, texto: d.v, forma: 'caja', desde: d.desde });
		const previa = k === 0 ? id : cubeta[k - 1].id;
		l.arista(`${previa}.sig`, previa, d.id, { puerto: 'abajo', puertoFin: 'arriba' });
	});
}

/** Encima de una fila de cubetas: el puntero a la que toca vaciar y la cuenta en curso. */
function dibujarAnotaciones(l, m, tabla, { desde, y, toca, ancho }) {
	const columna = i => (i >= desde && i < desde + ancho / COLUMNA ? centroDe(i - desde) : null);
	if (toca !== null && columna(toca) !== null) {
		l.ancla('toca', columna(toca), y - 24, 20, 18);
		l.puntero('toca', 'toca', { lado: 'arriba', fijo: true });
	}
	if (m.calculo?.tabla === tabla.id && columna(m.calculo.i) !== null) {
		const altura = y - 66 - (toca === null ? 0 : PUNTERO);
		dibujarCuenta(l, m.calculo, tabla, { x: columna(m.calculo.i), y: altura, ancho, conPuntero: m.calculo.i === toca });
	}
}

/**
 * La cuenta no se sale de la tabla: en los extremos, la flecha no sale de su
 * centro. Si el puntero señala la misma cubeta, la flecha acaba justo encima.
 */
function dibujarCuenta(l, { clave, i }, tabla, { x, y, ancho, conPuntero }) {
	const n = tabla.cubetas.length;
	const texto = `${clave} ÷ ${n} = ${Math.floor(clave / n)}, resto ${i}`;
	const medio = anchoNodo(texto) / 2;
	const centro = Math.max(medio, Math.min(Math.max(ancho, 2 * medio) - medio, x));
	l.nodo('cuenta', centro, y, { texto, forma: 'caja', h: 28 });
	l.arista('cuenta.va', 'cuenta', `${tabla.id}[${i}]`, { puerto: { lado: 'abajo', dx: x - centro }, puertoFin: { lado: 'arriba', dy: conPuntero ? -54 : -20 } });
}

// ---- El panel --------------------------------------------------------------------

function dibujarMedidor(l, m) {
	const escala = carga => Math.min(carga, TOPE) / TOPE * ANCHO_PANEL;
	const lleno = escala(m.carga());
	l.rotulo('medidor', 0, 0, textoCarga(m), { clase: 'titulo', ancla: 'inicio' });
	l.region('medidor.pista', ANCHO_PANEL / 2, 50, ANCHO_PANEL, 16);
	if (lleno > 0) {
		l.region('medidor.lleno', lleno / 2, 50, lleno, 16, { tono: 'a', estado: m.carga() > m.umbral ? 'error' : undefined });
	}
	marca(l, 'crecer', escala(m.umbral));
	l.rotulo('crecer', Math.min(escala(m.umbral), ANCHO_PANEL - 64), 27, `umbral: ${mostrar(m.umbral)}`);
	if (m.tabla.cubetas.length > MINIMO) {
		marca(l, 'encoger', escala(m.umbralBajo()));
		l.rotulo('encoger', 0, 74, `para encoger: ${mostrar(m.umbralBajo())}`, { ancla: 'inicio' });
	}
}

function marca(l, id, x) {
	l.linea(`marca.${id}`, x, 39, x, 61, { tono: 'tinta' });
}

/** Una barra por operación: se ve quién paga la mudanza. */
function dibujarGrafica(l, m, base) {
	const paso = ANCHO_PANEL / RECUERDA;
	l.rotulo('grafica', 0, base - 86, 'Claves mudadas en cada operación', { clase: 'titulo', ancla: 'inicio' });
	l.linea('grafica.eje', 0, base, ANCHO_PANEL, base);
	m.historial.forEach((o, k) => {
		const x = paso * (k + 0.5);
		l.barra(o, x, base, { w: 14, alto: 3 + o.v * 6, texto: '', tono: 'a' });
		l.rotulo(`${o.id}.n`, x, base + 14, o.v);
	});
	l.reserva('grafica.sitio', ANCHO_PANEL / 2, base + 14, ANCHO_PANEL, 18);
}
