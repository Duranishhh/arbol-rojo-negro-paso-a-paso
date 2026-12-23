// Cada bloque de cuatro es una caja con la misma forma: arriba el mínimo y el
// máximo; debajo, dos avisos que hacen de tejado de dos parejas de casillas. El
// resumen es otra caja igual. Debajo de los grupos están los 16 números, cada
// uno bajo la casilla que le toca.

import { GRUPO, TOTAL, enBinario, parejaDe } from './modelo.js';

const CELDA = 38;
const ANCHO_CAJA = 184;

/** Dónde va cada caja y, dentro de ella, a qué altura va cada cosa. */
const ANCHO = {
	alto: 136, titulo: 16, extremos: 45, avisos: 80, aviso: 26, parejas: 110, celda: 34, numeros: 156,
	entero: [-297, 0], resumen: [-99, 0], grupo: g => [(g - 1.5) * 198, 168],
	mano: { x: 30, y: 0, dx: 0, dy: 56 }
};
/** En pantallas estrechas los grupos van de dos en dos y todo está más junto. */
const ESTRECHO = {
	alto: 111, titulo: 13, extremos: 37, avisos: 65, aviso: 22, parejas: 91, celda: 30, numeros: 124,
	entero: [-99, 0], resumen: [99, 0], grupo: g => [(g % 2 ? 1 : -1) * 99, 120 + Math.floor(g / 2) * 146],
	mano: { x: -191, y: -78, dx: 212, dy: 0 }
};

export function dibujar(l, m) {
	const sitio = l.estrecho ? ESTRECHO : ANCHO;
	dibujarEntero(l, m, ...sitio.entero, sitio);
	dibujarBloque(l, m.resumen, ...sitio.resumen, 'Resumen de grupos', sitio);
	const dentro = new Set(m.valores());
	m.grupos.forEach((grupo, g) => {
		const [x, y] = sitio.grupo(g);
		dibujarBloque(l, grupo, x, y, `Grupo ${g}`, sitio);
		for (let p = 0; p < GRUPO; p++) {
			const n = g * GRUPO + p;
			l.casilla(`n${n}`, xCasilla(x, p), y + sitio.numeros, { w: CELDA, h: 24, texto: n, tono: dentro.has(n) ? 'c' : 'vacio', lados: 'ninguno', mono: !dentro.has(n) });
		}
	});
	dibujarMano(l, m.mano, sitio);
}

/** El centro de la casilla p: las parejas se separan un poco. */
const xCasilla = (x, p) => x + (p - 1.5) * CELDA + (p < 2 ? -4 : 4);

/** El bloque de 16: solo guarda dos números; lo demás son el resumen y los grupos. */
function dibujarEntero(l, m, x, y, { alto, titulo }) {
	l.region('entero', x, y + alto / 2, ANCHO_CAJA, alto);
	l.rotulo('entero.titulo', x, y + titulo, `Bloque entero: 0 a ${TOTAL - 1}`, { clase: 'titulo' });
	const cy = y + alto / 2 + 16;
	const grande = { w: 60, h: 46, encima: true };
	dibujarExtremo(l, 'min', x - 42, cy, 'mín', m.minimo, grande);
	dibujarExtremo(l, 'max', x + 42, cy, 'máx', m.maximo, grande);
}

function dibujarBloque(l, bloque, x, y, nombre, { alto, titulo, extremos, avisos, aviso, parejas, celda }) {
	const { id } = bloque;
	l.region(id, x, y + alto / 2, ANCHO_CAJA, alto);
	l.rotulo(`${id}.titulo`, x, y + titulo, nombre, { clase: 'titulo' });
	dibujarExtremo(l, `${id}.min`, x - 30, y + extremos, 'mín', bloque.minimo);
	dibujarExtremo(l, `${id}.max`, x + 61, y + extremos, 'máx', bloque.maximo);
	bloque.avisos.forEach((alguien, a) => {
		l.casilla(`${id}.aviso${a}`, (xCasilla(x, 2 * a) + xCasilla(x, 2 * a + 1)) / 2, y + avisos, {
			w: 2 * CELDA, h: aviso, texto: alguien ? 'alguien' : 'nadie', mono: !alguien, tono: alguien ? 'a' : 'vacio', lados: 'arriba'
		});
	});
	bloque.parejas.flat().forEach((dato, p) => {
		const cx = xCasilla(x, p);
		l.casilla(`${id}.c${p}`, cx, y + parejas, { w: CELDA, h: celda, tono: dato ? 'a' : 'vacio', lados: 'ninguno' });
		if (dato) {
			l.valor(dato, cx, y + parejas, { w: CELDA - 10, h: celda - 8 });
		}
	});
}

/** El mínimo es un dato que vive ahí; el máximo, un número apuntado. */
function dibujarExtremo(l, id, x, y, nombre, que, { w = CELDA, h = 28, encima = false } = {}) {
	l.rotulo(`${id}.nombre`, encima ? x : x - w / 2 - 6, encima ? y - h / 2 - 12 : y, nombre, { ancla: encima ? 'medio' : 'fin' });
	const esDato = que !== null && typeof que === 'object';
	l.casilla(id, x, y, { w, h, tono: que === null ? 'vacio' : esDato ? 'b' : 'normal', texto: que === null || esDato ? undefined : que });
	if (esDato) {
		l.valor(que, x, y, { w: w - 10, h: h - 8 });
	}
}

// ---- El número que se maneja -----------------------------------------------------

/** El número y sus dos mitades en binario; después, la mitad con la que se ha entrado en un bloque. */
function dibujarMano(l, mano, { mano: { x, y, dx, dy }, titulo }) {
	// Su sitio se guarda siempre, para que el encuadre no salte.
	l.reserva('sitio', x + (dx + 200) / 2, y + 62, dx + 200, 124 - (dx ? 60 : 0));
	if (mano.length === 0) {
		return;
	}
	l.rotulo('mano.titulo', x, y + titulo - (dx ? 12 : 0), 'En la mano', { clase: 'titulo', ancla: 'inicio' });
	mano.forEach((fila, i) => {
		const [cx, cy] = [x + 22 + i * dx, y + (dx ? 26 : 46) + i * dy];
		const id = i === 0 ? 'mano' : 'mitad';
		l.casilla(id, cx, cy, { w: 44, h: 32, texto: fila.dato ? undefined : fila.v });
		if (fila.dato) {
			l.valor(fila.dato, cx, cy, { w: 34, h: 24 });
		}
		if (fila.partido) {
			dibujarCifras(l, id, fila, cx + 40, cy);
		}
	});
}

function dibujarCifras(l, id, { v, cifras }, x, y) {
	const enteras = cifras === 4;
	const w = enteras ? 54 : 30;
	const hueco = enteras ? 20 : 42;
	const bits = enBinario(v, cifras);
	const nombres = enteras ? [`grupo ${Math.floor(v / GRUPO)}`, `posición ${v % GRUPO}`] : [`pareja ${parejaDe(v)}`, `${v % 2 ? '2.ª' : '1.ª'} casilla`];
	nombres.forEach((nombre, k) => {
		const cx = x + w / 2 + k * (w + hueco);
		l.casilla(`${id}.${k}`, cx, y, { w, h: 28, texto: bits.slice(k * cifras / 2, (k + 1) * cifras / 2), tono: k ? 'c' : 'd' });
		l.rotulo(`${id}.nombre${k}`, cx, y + 25, nombre);
	});
}
