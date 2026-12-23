// La misma tabla puesta de pie, para pantallas estrechas: las claves en una
// columna, los enlaces por la derecha y el sótano, abajo del todo.

import { mostrar } from '../../../nucleo/textos.js';
import { enlacesDe, separar, repartirEnPisos } from './dibujo.js';

const FILA = 32;
const CLAVE = 54;
const SIGUIENTE = { x: 52, w: 50 };
const SEPARACION = 28;
const MANO = -160;
const ANCHURA = 76;

export function dibujarVertical(l, m, ajustes) {
	const y = i => i * FILA + (m.conSotano && i >= m.principal ? SEPARACION : 0);
	l.rotulo('nombre.clave', 0, -30, 'clave');
	l.rotulo('nombre.sig', SIGUIENTE.x, -30, 'siguiente');
	m.casillas.forEach(({ clave, sig }, i) => {
		const tono = clave ? 'normal' : 'vacio';
		l.casilla(`t[${i}]`, 0, y(i), { w: CLAVE, h: FILA, indice: i, ladoIndice: 'izq', lados: 'ninguno', tono });
		l.casilla(`sig[${i}]`, SIGUIENTE.x, y(i), { w: SIGUIENTE.w, h: FILA, lados: 'ninguno', tono, texto: clave ? sig ?? 'nulo' : undefined, mono: sig === null });
	});
	m.casillas.forEach(({ clave }, i) => {
		if (clave) {
			l.valor(clave, 0, y(i), { w: CLAVE - 8, h: FILA - 6, insignia: ajustes.naturales ? m.naturalDe(clave.v) : undefined });
		}
	});
	if (m.conSotano) {
		l.rotulo('sotano', (SIGUIENTE.x - 2) / 2, y(m.principal) - FILA / 2 - SEPARACION / 2, 'sótano', { clase: 'titulo' });
	}
	dibujarEnlaces(l, m);
	if (m.libre >= 0) {
		l.puntero('libre', `t[${m.libre}]`, { fijo: true, lado: 'izq' });
	}
	dibujarMano(l, m, y);
	m.fuera.forEach((dato, k) => l.valor(dato, MANO, k * FILA, { w: 42, h: 26, tono: 'a' }));
	if (m.fuera.length > 0) {
		l.rotulo('fuera', MANO, -30, m.fuera.length === 1 ? 'espera' : 'esperan');
	}
}

function dibujarEnlaces(l, m) {
	const arcos = enlacesDe(m);
	const pisos = repartirEnPisos(arcos);
	const salto = pisos > 1 ? Math.min(18, ANCHURA / (pisos - 1)) : 0;
	for (const { de, a, piso, recorrido } of arcos) {
		l.arista(`sig${de}`, `sig[${de}]`, `sig[${a}]`, {
			ruta: 'der', desvio: piso * salto - 8, puerto: { lado: 'der', dy: separar(arcos, de, a, 7) }, puertoFin: { lado: 'der', dy: separar(arcos, a, de, 7) }, estado: recorrido ? 'activo' : undefined
		});
	}
}

/** La clave en curso, a la izquierda de la casilla que está mirando. La cuenta, en dos líneas. */
function dibujarMano(l, m, y) {
	const { dato, papel, natural, calculando, camino } = m.viaje || {};
	if (!papel || m.claves.includes(dato)) {
		return;
	}
	const cy = y(camino.at(-1) ?? natural);
	l.casilla('mano', MANO, cy, { w: 48, h: 32 });
	l.valor(dato, MANO, cy, { w: 40, h: 26 });
	if (calculando) {
		l.rotulo('cuenta', MANO, cy + 28, `${mostrar(dato.v)} ÷ ${m.principal} = ${Math.floor(dato.v / m.principal)}`, { clase: 'dato' });
		l.rotulo('resto', MANO, cy + 48, `resto ${natural}`, { clase: 'dato' });
	}
	else {
		l.rotulo('papel', MANO, cy + 27, papel);
	}
}
