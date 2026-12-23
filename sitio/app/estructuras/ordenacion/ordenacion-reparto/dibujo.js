// Radix y cubetas se dibujan igual: el arreglo arriba y, colgando debajo, una
// columna por cubeta. Dentro de cada una, el primero que llegó es el de arriba.

import { nombreDe } from './modelo.js';
import { cifraDe, largoDe } from './modelo-radix.js';

const CASILLA = { w: 56, h: 42 };
const CARTEL = { y: 84, h: 28 };
const RENGLON = 36;
const HUECOS_MINIMOS = 3;
const ENTRE_CIFRAS = 11;
/** En pantallas estrechas, diez cubetas seguidas no se leerían: van en dos filas. */
const POR_FILA_ESTRECHA = 5;
const ENTRE_FILAS = 16;

const xDe = (i, n, ancho) => (i - (n - 1) / 2) * ancho;

/** Coloca cada dato en su casilla o en su cubeta. ponerDato(dato, x, y) lo dibuja. */
function dibujarReparto(l, m, { cartel, anchoCubeta }, ponerDato) {
	const n = m.fila.length;
	m.fila.forEach((dato, i) => {
		const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		l.casilla(`a[${i}]`, xDe(i, n, CASILLA.w), 0, { ...CASILLA, lados, tono: m.terminado ? 'c' : dato ? 'normal' : 'vacio' });
		if (dato) {
			ponerDato(dato, xDe(i, n, CASILLA.w), 0);
		}
	});
	const porFila = l.estrecho ? POR_FILA_ESTRECHA : m.cubetas.length;
	let y = CARTEL.y;
	for (let desde = 0; desde < m.cubetas.length; desde += porFila) {
		y += dibujarFilaDeCubetas(l, m, { desde, porFila, y, cartel, anchoCubeta }, ponerDato) + ENTRE_FILAS;
	}
	if (m.terminado) {
		l.tramo('listo', xDe(0, n, CASILLA.w) - 24, xDe(n - 1, n, CASILLA.w) + 24, -34, 'todo ordenado');
	}
}

/** Una fila de cubetas con el centro de los carteles en y. Devuelve lo que ocupa a lo alto. */
function dibujarFilaDeCubetas(l, m, { desde, porFila, y, cartel, anchoCubeta }, ponerDato) {
	const fila = m.cubetas.slice(desde, desde + porFila);
	const alto = Math.max(HUECOS_MINIMOS, ...fila.map(c => c.length)) * RENGLON + 8;
	const arriba = y + CARTEL.h / 2;
	const w = anchoCubeta - 8;
	fila.forEach((datos, i) => {
		const c = desde + i;
		const x = xDe(i, fila.length, anchoCubeta);
		l.region(`fondo[${c}]`, x, arriba + alto / 2, w, alto, { tono: 'vacio' });
		l.casilla(`cubeta[${c}]`, x, y, { w, h: CARTEL.h, texto: cartel(c), tono: c === m.destino ? 'b' : 'normal' });
		datos.forEach((dato, k) => ponerDato(dato, x, arriba + 4 + (k + 0.5) * RENGLON));
	});
	return CARTEL.h + alto;
}

export function dibujarCubetas(l, m) {
	const anchoCubeta = m.cuantas > 5 ? 66 : 94;
	dibujarReparto(l, m, { cartel: c => m.rango(c), anchoCubeta }, (dato, x, y) => {
		l.valor(dato, x, y, { h: 30, texto: nombreDe(dato) });
	});
}

export function dibujarRadix(l, m) {
	const letras = [...m.fila, ...m.cubetas.flat()].some(d => d?.letra);
	dibujarReparto(l, m, { cartel: c => c, anchoCubeta: 66 }, (dato, x, y) => {
		l.valor(dato, x, y, { w: 50, h: 30, texto: '' });
		dibujarCifras(l, m, dato, letras ? x - ENTRE_CIFRAS / 2 : x, y);
	});
}

/**
 * Cada cifra va suelta, para poder señalar la que se mira. Los ceros de delante
 * solo aparecen cuando la pasada los necesita: 5 es 05 al mirar las decenas.
 */
function dibujarCifras(l, m, dato, x, y) {
	const mirando = m.cifra !== null;
	const vistas = m.terminado ? 0 : mirando ? m.cifra + 1 : m.hechas;
	const suelta = (nombre, k, texto, tono) => {
		const cx = x + ((m.pasadas - 1) / 2 - k) * ENTRE_CIFRAS;
		l.poner('valor', `${dato.id}.${nombre}`, { x: cx, y, w: ENTRE_CIFRAS + (mirando ? 3 : 0), h: 24, texto, tono });
	};
	for (let k = 0; k < Math.max(largoDe(dato.v), vistas); k++) {
		const tono = mirando ? (k === m.cifra ? 'b' : undefined) : k < vistas ? 'a' : undefined;
		suelta(`cifra${k}`, k, String(cifraDe(dato.v, k)), tono);
	}
	if (dato.letra) {
		suelta('letra', -1, dato.letra);
	}
}
