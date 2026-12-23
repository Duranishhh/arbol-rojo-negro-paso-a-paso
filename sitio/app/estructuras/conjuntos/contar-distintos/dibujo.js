// En el centro, los registros, con una barra tan larga como su récord. Encima se
// ve lo que toca en cada momento: los bits del valor que llega, los registros de
// otro contador o la cuenta de la estimación. Debajo, la verdad, para comparar.
//
// Cada figura tiene dos formas: la ancha y otra estrecha, para el móvil, que
// parte los registros en filas de ocho y, si son más de 16, quita las barras.

import { medir } from '../../../vista/medidas.js';
import { BITS, registro, conComa } from './modelo.js';

const ALTO = 40;
const ALTO_BIT = 34;
/** Altura de la zona de arriba y de la línea por la que viaja la flecha hasta el registro. */
const ARRIBA = -160;
const VIAJE = -88;
/** Posiciones que puede llegar a medir una barra. */
const LARGA = 13;

/**
 * primera: altura de la primera fila de registros. Sin flecha que baje, puede ir más arriba.
 * posicion: lo que mide una barra por cada posición del récord.
 */
const ANCHA = { primera: 0, bit: 30, porFila: m => m, registro: m => ({ 8: 62, 16: 46, 32: 34 }[m]), posicion: () => 8, columna: 38, barras: 92 };
const ESTRECHA = { estrecha: true, primera: -44, bit: 23, porFila: () => 8, registro: () => 46, posicion: m => (m > 16 ? 0 : 4), columna: 22, barras: 80 };

export const dibujarRegistros = (l, m) => figuraRegistros(l, m, ANCHA);
export const dibujarRegistrosEstrecha = (l, m) => figuraRegistros(l, m, ESTRECHA);
export const dibujarRecord = (l, m) => figuraRecord(l, m, ANCHA);
export const dibujarRecordEstrecha = (l, m) => figuraRecord(l, m, ESTRECHA);

// ---- Con muchos registros --------------------------------------------------------

function figuraRegistros(l, m, forma) {
	const w = forma.registro(m.m);
	const porFila = forma.porFila(m.m);
	const filas = m.m / porFila;
	const posicion = forma.posicion(m.m);
	const salto = ALTO + LARGA * posicion + 52;
	const x = j => (j % porFila - (porFila - 1) / 2) * w;
	const y = j => forma.primera + Math.floor(j / porFila) * salto;
	const abajo = forma.primera + (filas - 1) * salto + ALTO / 2 + LARGA * posicion + 30;
	reservar(l, porFila * w, abajo + 44);

	filaDeRegistros(l, m.registros, { x, y, w, porFila, nombre: registro });
	m.registros.forEach((record, j) => {
		if (record > 0 && posicion > 0) {
			const largo = record * posicion;
			l.region(`barra${j}`, x(j), y(j) + ALTO / 2 + 3 + largo / 2, w * 0.5, largo, { tono: 'a' });
		}
	});
	const izquierda = x(0) - w / 2 - 14;
	if (!forma.estrecha) {
		l.rotulo('nombre.registros', izquierda, 0, 'registros', { ancla: 'fin' });
	}
	if (m.otro) {
		dibujarOtro(l, m, { x, w, porFila, filas, izquierda, forma });
	}
	if (m.lectura) {
		dibujarBits(l, m, forma);
		if (m.lectura.fase !== 'hash' && !forma.estrecha) {
			dibujarViaje(l, m, x(m.lectura.registro));
		}
	}
	if (m.calculo) {
		m.calculo.opiniones.forEach((opinion, j) => l.rotulo(`opinion${j}`, x(j), y(j) - ALTO / 2 - 32, opinion));
		if (!forma.estrecha) {
			l.rotulo('nombre.opiniones', izquierda, -ALTO / 2 - 32, 'habrá visto', { ancla: 'fin' });
		}
		dibujarCuenta(l, m.calculo, m);
	}
	dibujarVerdad(l, m, abajo, forma);
}

/** El sitio que ocupan todas las fases, para que el encuadre no salte de una a otra. */
function reservar(l, ancho, abajo) {
	const arriba = ARRIBA - 52;
	l.reserva('sitio', 0, (arriba + abajo) / 2, ancho, abajo - arriba);
}

function filaDeRegistros(l, registros, { x, y, w, porFila, nombre }) {
	registros.forEach((record, j) => {
		const lados = j % porFila === 0 ? 'izq' : j % porFila === porFila - 1 ? 'der' : 'ninguno';
		l.casilla(nombre(j), x(j), y(j), { w, h: ALTO, texto: record, indice: j, ladoIndice: 'arriba', lados, tono: record > 0 ? 'normal' : 'vacio' });
	});
}

/** Los registros del otro contador, justo encima de los nuestros. */
function dibujarOtro(l, m, { x, w, porFila, filas, izquierda, forma }) {
	const salto = ALTO + 24;
	const abajo = forma.estrecha ? ARRIBA + 40 : ARRIBA + 50;
	const y = j => abajo - (filas - 1 - Math.floor(j / porFila)) * salto;
	filaDeRegistros(l, m.otro, { x, y, w, porFila, nombre: j => `otro[${j}]` });
	if (forma.estrecha) {
		l.rotulo('nombre.otro', x(0) - w / 2, y(0) - ALTO / 2 - 34, 'Registros del otro contador', { ancla: 'inicio' });
		return;
	}
	l.rotulo('nombre.otro', izquierda, abajo, 'el otro', { ancla: 'fin' });
}

/** De los primeros bits baja una flecha hasta el registro que han elegido. */
function dibujarViaje(l, m, destino) {
	const origen = ((m.prefijo - 1) / 2 - (BITS - 1) / 2) * ANCHA.bit;
	const estado = m.lectura.fase === 'registro' ? 'activo' : undefined;
	l.linea('viaje.baja', origen, ARRIBA + ALTO_BIT / 2 + 4, origen, VIAJE, { estado });
	l.linea('viaje.cruza', origen, VIAJE, destino, VIAJE, { estado });
	l.linea('viaje.llega', destino, VIAJE, destino, -ALTO / 2 - 24, { estado, flecha: true });
}

// ---- Los bits de un valor --------------------------------------------------------

function dibujarBits(l, m, forma) {
	const { dato, bits, registro: j, posicion, fase } = m.lectura;
	const w = forma.bit;
	const x = i => (i - (BITS - 1) / 2) * w;
	const hayRegistro = m.prefijo > 0 && fase !== 'hash';
	const hayRacha = fase === 'racha' || fase === 'guardar';
	const ultimo = Math.min(BITS, m.prefijo + posicion) - 1;
	[...bits].forEach((bit, i) => {
		const enResto = i >= m.prefijo;
		const tono = !enResto && hayRegistro ? 'b' : enResto && hayRacha && i <= ultimo ? 'a' : 'normal';
		const lados = i === 0 ? 'izq' : i === BITS - 1 ? 'der' : 'ninguno';
		l.casilla(`bit${i}`, x(i), ARRIBA, { w, h: ALTO_BIT, texto: bit, tono, lados, indice: enResto && hayRacha ? i - m.prefijo + 1 : undefined });
	});
	const izquierda = x(0) - w / 2;
	const arriba = ARRIBA - ALTO_BIT / 2 - 8;
	const ancho = Math.ceil(medir(dato.v) + 24);
	if (forma.estrecha) {
		l.valor(dato, izquierda + ancho / 2, arriba - 46, { w: ancho, h: 32, tono: 'c' });
		l.rotulo('hash.nombre', izquierda + ancho + 10, arriba - 46, 'en ceros y unos:', { ancla: 'inicio' });
	}
	else {
		l.valor(dato, izquierda - 44 - ancho / 2, ARRIBA, { w: ancho, h: 34, tono: 'c' });
		l.linea('hash.flecha', izquierda - 38, ARRIBA, izquierda - 8, ARRIBA, { flecha: true });
	}
	if (hayRegistro) {
		l.tramo('tramo.registro', izquierda + 3, x(m.prefijo - 1) + w / 2 - 3, arriba, `registro ${j}`, { ancla: forma.estrecha ? 'inicio' : 'medio' });
	}
	if (hayRacha) {
		l.tramo('tramo.racha', x(m.prefijo) - w / 2 + 3, x(ultimo) + w / 2 - 3, arriba, `posición ${posicion}`, { ancla: 'inicio' });
	}
}

// ---- La estimación ---------------------------------------------------------------

function dibujarCuenta(l, c, m) {
	const paso = ['opiniones', 'media', 'bruta', 'pocos', 'vacios', 'final'].indexOf(c.fase);
	if (paso < 1) {
		return;
	}
	if (c.porVacios && paso >= 4) {
		renglon(l, [caja('vacios', `${c.vacios} de ${m.m}`, 'sin estrenar'), '→', caja('dice', c.dice, 'estimación')]);
		return;
	}
	renglon(l, [
		caja('armonica', conComa(c.armonicaCorta), 'media armónica'), '×', caja('m', m.m, 'registros', paso >= 2), '×', caja('correccion', conComa(c.correccion), 'corrección', paso >= 2),
		'=', caja('bruta', Math.round(c.bruta), paso === 3 ? 'no es de fiar' : 'estimación', paso >= 2)
	]);
}

const caja = (id, valor, nombre, sabido = true) => ({ id, texto: valor, nombre, sabido });

/** Cajas con su nombre encima y signos entre ellas, centradas en la zona de arriba. */
function renglon(l, partes) {
	const anchoDe = p => (typeof p === 'string' ? 20 : Math.max(58, Math.ceil(medir(p.nombre, 13)) + 10, Math.ceil(medir(String(p.texto))) + 26));
	let x = -partes.reduce((s, p) => s + anchoDe(p), 0) / 2;
	partes.forEach((p, k) => {
		const w = anchoDe(p);
		if (typeof p === 'string') {
			l.rotulo(`signo${k}`, x + w / 2, ARRIBA, p, { clase: 'dato' });
		}
		else {
			l.nodo(`cuenta.${p.id}`, x + w / 2, ARRIBA, { texto: p.sabido ? p.texto : '?', forma: 'caja', w: w - 6, h: 38, tono: p.sabido ? 'normal' : 'tenue' });
			l.rotulo(`cuenta.${p.id}.nombre`, x + w / 2, ARRIBA - 32, p.nombre);
		}
		x += w;
	});
}

// ---- La verdad -------------------------------------------------------------------

/** Lo que ha llegado de verdad y, cuando ya hay respuesta, las dos barras a la misma escala. */
function dibujarVerdad(l, m, y, forma) {
	const real = m.vistos.size;
	if (m.calculo?.fase !== 'final') {
		l.rotulo('verdad', 0, y, `De verdad: ${real} ${real === 1 ? 'distinto' : 'distintos'} en ${m.llegadas} ${m.llegadas === 1 ? 'llegada' : 'llegadas'}.`);
		l.rotulo('verdad.nota', 0, y + 20, 'El contador no lo sabe; está aquí para comparar.');
		return;
	}
	const { dice } = m.calculo;
	const largo = forma.estrecha ? 200 : 300;
	const x0 = 40 - largo / 2;
	[['De verdad', real, 'a'], ['Estimación', dice, 'd']].forEach(([nombre, cuantos, tono], k) => {
		const cy = y + k * 28;
		const w = Math.max(2, largo * cuantos / Math.max(real, dice));
		l.rotulo(`verdad.nombre${k}`, x0 - 12, cy, nombre, { ancla: 'fin' });
		l.region(`verdad.barra${k}`, x0 + w / 2, cy, w, 20, { tono });
		l.rotulo(`verdad.valor${k}`, x0 + w + 10, cy, cuantos, { clase: 'dato', ancla: 'inicio' });
	});
}

// ---- Con un solo récord ------------------------------------------------------------

/** Las columnas dicen dónde han tenido el primer 1 todos los valores. Solo se guarda la más lejana. */
function figuraRecord(l, m, forma) {
	const w = forma.columna;
	const base = 30;
	const x = k => (k - BITS / 2) * w + (forma.estrecha ? 0 : 50);
	const abajo = base + (forma.estrecha ? 140 : 80);
	reservar(l, 17 * w, abajo + 44);
	dibujarColumnas(l, m, { x, w, base, barras: forma.barras });

	const derecha = x(BITS) + w / 2;
	// Por encima de la columna más alta, que puede ser cualquiera.
	l.rotulo('nota.columnas', derecha, base - 17 - forma.barras - 28, 'Arriba, cuántos valores; abajo, la posición de su primer 1.', { ancla: 'fin' });

	const [record] = m.registros;
	const tono = record > 0 ? 'normal' : 'vacio';
	if (forma.estrecha) {
		l.casilla(registro(0), x(0) + 20, base + 88, { w: 56, h: 40, texto: record, tono });
		l.rotulo('nombre.registro', x(0) + 58, base + 88, 'El récord: lo único que se guarda.', { ancla: 'inicio' });
	}
	else {
		const cx = x(0) - 110;
		l.casilla(registro(0), cx, base, { w: 64, h: 46, texto: record, tono });
		['récord', 'lo único que', 'se guarda'].forEach((texto, k) => l.rotulo(`nombre.registro${k}`, cx, base + [-40, 38, 54][k], texto));
	}
	if (record > 0) {
		l.puntero('récord', `columna${record}`, { lado: 'abajo', fijo: true });
	}
	if (m.lectura) {
		dibujarBits(l, m, forma);
	}
	if (m.calculo) {
		const { opinion, dice, fase } = m.calculo;
		const sabe = fase !== 'opinion';
		renglon(l, [caja('opinion', opinion, 'habrá visto'), ':', caja('dos', 2, 'corrección', sabe), '=', caja('dice', dice, 'estimación', sabe)]);
	}
	dibujarVerdad(l, m, abajo, forma);
}

function dibujarColumnas(l, m, { x, w, base, barras }) {
	const { reparto } = m;
	const mayor = Math.max(1, ...reparto);
	reparto.forEach((cuantos, k) => {
		const lados = k === 0 ? 'izq' : k === BITS ? 'der' : 'ninguno';
		l.casilla(`columna${k + 1}`, x(k), base, { w, h: 28, texto: k + 1, lados, tono: cuantos > 0 ? 'normal' : 'vacio', mono: true });
		if (cuantos > 0) {
			const alto = Math.max(3, barras * cuantos / mayor);
			l.region(`barra${k + 1}`, x(k), base - 17 - alto / 2, w * 0.6, alto, { tono: 'a' });
			l.rotulo(`cuantos${k + 1}`, x(k), base - 17 - alto - 10, cuantos, { clase: 'mono' });
		}
	});
}
