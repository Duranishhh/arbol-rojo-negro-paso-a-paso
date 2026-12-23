// Arriba, la función de reparto y la cuenta en curso. Debajo, las cubetas en fila,
// y colgando de cada una su propia tabla. Una tabla de k × k casillas se dibuja
// como un cuadrado de lado k, para que se vea de dónde sale su tamaño.

import { anchoNodo } from '../../../vista/medidas.js';
import { PRIMO, cuantas } from './modelo.js';

const CUBETA = { w: 42, h: 34 };
const CELDA_ALTO = 38;
const VALOR = { w: 34, h: 26, exacto: true };
/**
 * Anchos: una casilla, una clave, una cubeta, lo que pide la función de una cubeta,
 * el hueco entre tablas y una columna mientras aún no hay tablas.
 */
const MEDIDAS = { celda: 46, clave: 34, cubeta: 42, funcion: 84, hueco: 20, columna: 66 };
const ESTRECHAS = { celda: 36, clave: 28, cubeta: 30, funcion: 84, hueco: 8, columna: 46 };
/** Alturas a partir de la fila de cubetas. */
const FUNCION = 48;
const TABLA = 88;
const ESPERA = -72;
const CUENTA = { repartiendo: -112, despues: -72 };
const PASO = 30;
const ENTRE_CAJAS = 26;

export function dibujar(l, m) {
	if (m.cubetas.length === 0) {
		dibujarSinTabla(l, m);
		return;
	}
	const medidas = l.estrecho ? ESTRECHAS : MEDIDAS;
	const { xs, ancho } = colocar(m, medidas);
	const repartiendo = m.espera.length > 0;
	const alto = repartiendo ? CUENTA.repartiendo : CUENTA.despues;
	m.cubetas.forEach((cubeta, j) => dibujarCubeta(l, m, cubeta, j, xs[j], medidas));
	if (repartiendo) {
		dibujarEspera(l, m.espera, ancho / 2, ESPERA);
	}
	const arriba = m.calculo ? dibujarCuenta(l, m.calculo, ancho / 2, alto) : alto - (l.estrecho ? 40 : 0);
	dibujarResumen(l, m, ancho / 2, arriba - 36);
}

function dibujarSinTabla(l, m) {
	if (m.espera.length > 0) {
		dibujarEspera(l, m.espera, 0, 0);
		return;
	}
	l.casilla('sinTabla', 0, 0, { ...CUBETA, tono: 'vacio' });
	l.rotulo('aviso', 0, 44, 'Todavía no hay tabla', { clase: 'titulo' });
}

// ---- Dónde va cada cubeta --------------------------------------------------------

/** Centro de cada cubeta y ancho de la figura. */
function colocar(m, medidas) {
	let ancho = 0;
	const xs = m.cubetas.map(cubeta => {
		const suyo = cubeta.casillas ? anchoTabla(lado(cubeta), medidas) + medidas.hueco : medidas.columna;
		ancho += suyo;
		return ancho - suyo / 2;
	});
	return { xs, ancho };
}

const lado = cubeta => Math.sqrt(cubeta.casillas.length);

/** Una cubeta vacía ocupa lo suyo; con varias claves, además de la tabla tiene que caber la función. */
function anchoTabla(k, { celda, cubeta, funcion }) {
	if (k < 2) {
		return k === 0 ? cubeta : celda;
	}
	return Math.max(k * celda, funcion);
}

// ---- Una cubeta y su tabla -------------------------------------------------------

function dibujarCubeta(l, m, cubeta, j, x, medidas) {
	const ocupada = cuantas(cubeta) > 0;
	l.casilla(`t[${j}]`, x, 0, { ...CUBETA, w: medidas.cubeta, tono: ocupada ? 'normal' : 'vacio' });
	l.rotulo(`numero${j}`, x, -28, j, { clase: 'dato' });
	if (cubeta.casillas?.length) {
		dibujarTabla(l, cubeta, j, x, medidas);
	}
	else {
		dibujarClaves(l, m, cubeta, j, x);
	}
}

/** Mientras no hay tabla, las claves cuelgan de su cubeta. */
function dibujarClaves(l, m, { claves }, j, x) {
	claves.forEach((dato, i) => l.valor(dato, x, 36 + i * PASO, { ...VALOR, tono: 'neutro' }));
	if (m.medido && claves.length > 0) {
		const k = claves.length;
		l.rotulo(`pide${j}`, x, 37 + k * PASO, `${k}×${k}=${k * k}`, { clase: 'dato' });
	}
}

function dibujarTabla(l, cubeta, j, x, { celda, clave }) {
	const k = lado(cubeta);
	const izquierda = x - (k - 1) * celda / 2;
	const centro = i => [izquierda + (i % k) * celda, TABLA + Math.floor(i / k) * CELDA_ALTO];
	cubeta.casillas.forEach((dato, i) => {
		l.casilla(`s${j}[${i}]`, ...centro(i), { w: celda, h: CELDA_ALTO, esquina: i });
		if (dato) {
			const [cx, cy] = centro(i);
			l.valor(dato, cx + 2, cy + 4, { ...VALOR, w: clave });
		}
	});
	l.nodo(`salida${j}`, x, 0, { forma: 'punto', w: 5, h: 5, tono: 'tinta' });
	if (cubeta.funcion) {
		l.nodo(`f${j}`, x, FUNCION, { texto: escribir(cubeta.funcion), forma: 'caja', h: 26 });
		l.arista(`salida${j}.funcion`, `salida${j}`, `f${j}`, { puerto: 'centro', puertoFin: 'arriba' });
	}
	else {
		l.arista(`salida${j}.tabla`, `salida${j}`, `s${j}[0]`, { puerto: 'centro', puertoFin: { lado: 'arriba', dx: x - izquierda } });
	}
	const bajo = TABLA + k * CELDA_ALTO;
	cubeta.claves.forEach((dato, i) => l.valor(dato, x + (i - (cubeta.claves.length - 1) / 2) * celda, bajo, { ...VALOR, w: clave, tono: 'neutro' }));
}

const escribir = ({ a, b }) => `×${a} +${b}`;

// ---- Lo de arriba ----------------------------------------------------------------

/** Las claves que aún no tienen cubeta. Las que ya han salido dejan su hueco. */
function dibujarEspera(l, espera, centro, y) {
	const paso = l.estrecho ? 36 : 42;
	espera.forEach((dato, i) => {
		if (dato) {
			l.valor(dato, centro + (i - (espera.length - 1) / 2) * paso, y, { ...VALOR, tono: 'neutro' });
		}
	});
}

/** La cuenta, en cajas que se leen de izquierda a derecha. Devuelve la altura a la que empieza. */
function dibujarCuenta(l, c, centro, y) {
	const cajas = [
		{ id: c.dato.id, texto: String(c.dato.v), desde: c.dato.desde },
		{ id: 'cuenta1', texto: `×${c.a} +${c.b} = ${c.producto}` },
		{ id: 'cuenta2', texto: `÷${PRIMO}, resto ${c.r}` },
		{ id: 'cuenta3', texto: `÷${c.casillas}, resto ${c.resto}` }
	];
	const renglones = l.estrecho ? [cajas.slice(0, 2), cajas.slice(2)] : [cajas];
	const arriba = y - (renglones.length - 1) * 40;
	renglones.forEach((renglon, i) => ponerCajas(l, renglon, centro, arriba + i * 40));
	cajas.slice(1).forEach((caja, i) => {
		const baja = l.estrecho && i === 1;
		l.arista(`${caja.id}.viene`, cajas[i].id, caja.id, baja ? {} : { puerto: 'der', puertoFin: 'izq' });
	});
	return arriba;
}

function ponerCajas(l, cajas, centro, y) {
	const anchos = cajas.map(c => anchoNodo(c.texto));
	let x = centro - (anchos.reduce((a, b) => a + b, 0) + ENTRE_CAJAS * (cajas.length - 1)) / 2;
	cajas.forEach((c, i) => {
		l.nodo(c.id, x + anchos[i] / 2, y, { texto: c.texto, forma: 'caja', h: 32, w: anchos[i], desde: c.desde });
		x += anchos[i] + ENTRE_CAJAS;
	});
}

function dibujarResumen(l, m, x, y) {
	const espacio = m.medido ? `Segundo nivel: ${m.total()} ${m.total() === 1 ? 'casilla' : 'casillas'} para ${m.cubetas.length} ${m.cubetas.length === 1 ? 'clave' : 'claves'}` : '';
	if (m.reparto) {
		l.rotulo('reparto', x, y - 20, `Función de reparto: ${escribir(m.reparto)}`, { clase: 'titulo' });
	}
	if (espacio) {
		l.rotulo('espacio', x, y, espacio, { clase: 'titulo' });
	}
}
