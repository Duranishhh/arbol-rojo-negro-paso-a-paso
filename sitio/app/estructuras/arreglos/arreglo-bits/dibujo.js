// El conjunto: una fila por byte y, en la esquina de cada bit, el número al que
// representa. Al lado (o debajo, en pantallas estrechas) está la mesa, donde se
// hace la división que localiza el bit y se combinan el byte y la máscara,
// alineados bit con bit.
//
// El bit 0 está siempre a la izquierda, aquí y en la mesa, para que los números
// se lean en orden.

import { BITS, bitDe } from './modelo.js';

const MIO = { x: 0, y: 0, w: 44, h: 44, salto: 58, borde: 5 };
const TITULO = -66;

/** Dónde va cada cosa de la mesa. Sus filas usan las columnas del otro conjunto, para que caigan en vertical. */
const AL_LADO = {
	division: { x: 474, y: -20 },
	otro: { x: 466, y: -12, w: 34, h: 28, salto: 36, borde: 3, titulo: TITULO, numerado: true },
	filas: { x: 466, w: 34, h: 32, salto: 38, y: 74, yConOtro: 158 }
};
const DEBAJO = {
	division: { x: 68, y: 268 },
	otro: { x: 0, y: 266, w: 44, h: 22, salto: 28, borde: 2, titulo: 236, numerado: false },
	filas: { x: 0, w: 44, h: 30, salto: 36, y: 336, yConOtro: 396 },
	apilado: true
};

export const dibujar = (l, m) => dibujarTodo(l, m, AL_LADO);
export const dibujarDebajo = (l, m) => dibujarTodo(l, m, DEBAJO);

function dibujarTodo(l, m, sitio) {
	l.rotulo('titulo', MIO.x - MIO.w / 2, TITULO, 'Tu conjunto', { clase: 'titulo', ancla: 'inicio' });
	numerarBits(l, 'b', MIO.x, MIO.y - MIO.h / 2 - 16, MIO.w);
	dibujarBytes(l, m.bytes, MIO, 'b', 'byte', n => n);
	const { mesa } = m;
	if (!mesa) {
		return;
	}
	if (mesa.conteo) {
		dibujarConteo(l, mesa.conteo);
	}
	else if (mesa.conOtro) {
		dibujarOtro(l, m.otro, sitio.otro);
		dibujarFilas(l, mesa, sitio.filas, sitio.filas.yConOtro);
	}
	else {
		dibujarDivision(l, mesa, sitio.division);
		if (mesa.filas.length > 0) {
			numerarBits(l, 'mesa', sitio.filas.x, sitio.filas.y - sitio.filas.h / 2 - 12, sitio.filas.w);
		}
		dibujarFilas(l, mesa, sitio.filas, sitio.filas.y);
		dibujarViaje(l, mesa, sitio.apilado);
	}
}

// ---- Los bits ------------------------------------------------------------------

function dibujarBytes(l, bytes, { x, y, w, h, salto, borde }, celda, marco, numero = () => undefined) {
	bytes.forEach((byte, i) => {
		const cy = y + i * salto;
		l.region(`${marco}${i}`, x + (BITS - 1) / 2 * w, cy, BITS * w + 2 * borde, h + 2 * borde);
		l.rotulo(`${celda}.fila${i}`, x - w / 2 - 14, cy, `byte ${i}`, { ancla: 'fin' });
		for (let bit = 0; bit < BITS; bit++) {
			const n = i * BITS + bit;
			dibujarBit(l, `${celda}${n}`, x + bit * w, cy, bitDe(byte, bit), { w, h, numero: numero(n) });
		}
	});
}

/** Un bit es una casilla con su 0 o su 1. Al tocarla se escribe el número de la esquina. */
function dibujarBit(l, id, x, y, bit, { w, h, numero }) {
	const [dx, dy] = numero === undefined ? [0, 0] : [6, 5];
	l.region(id, x, y, w, h, { tono: bit ? 'a' : 'vacio', texto: numero });
	l.valor({ id: `${id}.bit`, v: bit }, x + dx, y + dy, { w: 1, h: 1 });
}

function numerarBits(l, id, x, y, w) {
	for (let bit = 0; bit < BITS; bit++) {
		l.rotulo(`${id}.bit${bit}`, x + bit * w, y, bit, { clase: 'mono' });
	}
	l.rotulo(`${id}.bits`, x - w / 2 - 14, y, 'bit', { ancla: 'fin' });
}

// ---- Lo que se hace con ellos --------------------------------------------------

/** 13 = 1 × 8 + 5: el cociente es el byte y el resto, el bit. */
function dibujarDivision(l, { valor, byte, bit }, { x, y }) {
	const caja = (id, cx, texto, nombre) => {
		l.nodo(id, cx, y, { texto, forma: 'caja', w: 50, h: 36 });
		l.rotulo(`${id}.nombre`, cx, y - 32, nombre);
	};
	caja('numero', x, valor, 'número');
	l.rotulo('igual', x + 38, y, '=', { clase: 'dato' });
	caja('cociente', x + 76, byte, 'byte');
	l.rotulo('por', x + 130, y, `× ${BITS}  +`, { clase: 'dato' });
	caja('resto', x + 184, bit, 'bit');
}

/** Las filas que se combinan, bit con bit, y debajo de la raya lo que sale. */
function dibujarFilas(l, { filas, signo }, { x, w, h, salto }, y) {
	const x2 = x + (BITS - 0.5) * w;
	filas.forEach(({ id, nombre, contenido }, k) => {
		const cy = y + k * salto + (k === 2 ? 10 : 0);
		l.rotulo(`${id}.nombre`, x - w / 2 - 14, cy, nombre, { ancla: 'fin' });
		l.ancla(`${id}.izq`, x - w / 2 - 72, cy);
		l.ancla(`${id}.der`, x2 + 6, cy);
		for (let bit = 0; bit < BITS; bit++) {
			dibujarBit(l, `${id}${bit}`, x + bit * w, cy, bitDe(contenido, bit), { w, h });
		}
	});
	if (filas.length === 3) {
		l.linea('raya', x - w / 2, y + 1.5 * salto + 5, x2, y + 1.5 * salto + 5);
		l.rotulo('signo', x2 + 18, y + salto / 2, signo, { clase: 'fuerte' });
	}
}

/** El byte viaja entero: del conjunto a la mesa y de vuelta. */
function dibujarViaje(l, { byte, viaje }, apilado) {
	if (!viaje) {
		return;
	}
	l.ancla('orilla', MIO.x + (BITS - 0.5) * MIO.w + 8, MIO.y + byte * MIO.salto);
	const lado = apilado ? 'der' : 'izq';
	const [de, a] = viaje === 'traer' ? ['orilla', `antes.${lado}`] : [`resultado.${lado}`, 'orilla'];
	l.arista('viaje', de, a, { puerto: 'centro', puertoFin: 'centro', ruta: apilado ? 'der' : 'recta', estado: 'activo' });
}

function dibujarOtro(l, otro, sitio) {
	l.rotulo('otro.titulo', sitio.x - sitio.w / 2, sitio.titulo, otro.nombre[0].toUpperCase() + otro.nombre.slice(1), { clase: 'titulo', ancla: 'inicio' });
	if (sitio.numerado) {
		numerarBits(l, 'o', sitio.x, sitio.y - sitio.h / 2 - 16, sitio.w);
	}
	dibujarBytes(l, otro.bytes, sitio, 'o', 'otroByte');
}

/** Los unos de cada byte, junto a su fila, y la suma debajo. */
function dibujarConteo(l, conteo) {
	const x = MIO.x + BITS * MIO.w + 26;
	l.rotulo('unos', x, MIO.y - MIO.h / 2 - 16, 'unos');
	conteo.forEach((unos, i) => l.nodo(`unos${i}`, x, MIO.y + i * MIO.salto, { texto: unos, forma: 'caja', w: 46, h: 38 }));
	const y = MIO.y + 4 * MIO.salto + 4;
	l.linea('suma', x - 28, y - 34, x + 28, y - 34);
	l.nodo('total', x, y, { texto: conteo.reduce((s, n) => s + n, 0), forma: 'caja', w: 46, h: 38 });
	l.rotulo('total.nombre', x - 36, y, 'llevamos', { ancla: 'fin' });
}
