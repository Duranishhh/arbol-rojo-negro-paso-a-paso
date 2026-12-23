import { mostrar } from '../../../nucleo/textos.js';

// Arriba los valores; debajo, la fila que se calcula a partir de ellos, corrida
// media casilla. Así cada casilla de abajo queda justo en la raya que separa dos
// valores, y se lee lo que es: la suma de todo lo que hay a su izquierda, o lo
// que se sube al cruzar esa raya.

const ANCHO = 52;
const ALTO = 44;
const Y_ABAJO = 92;
const Y_OPERACION = 196;

export function dibujarSumas(l, m) {
	const xDe = dibujarFilas(l, m.valores, m.sumas, 'sumas', { tono: i => (i === 0 ? 'vacio' : 'normal') });
	dibujarCorchetes(l, m.corchetes, xDe);
	if (m.operacion) {
		dibujarOperacion(l, 0, Y_OPERACION, m.operacion);
	}
}

export function dibujarDiferencias(l, m) {
	const xDe = dibujarFilas(l, m.valores, m.diferencias, 'diferencias', {
		tonoValor: dato => (dato.viejo ? 'tenue' : 'normal'), texto: (dato, i) => (i > 0 && dato.v > 0 ? `+${dato.v}` : undefined)
	});
	dibujarCorchetes(l, m.corchetes, xDe);
	if (m.valores.some(d => d.viejo)) {
		l.rotulo('pendiente', 0, Y_ABAJO + ALTO / 2 + 46, 'Los valores atenuados están sin poner al día');
	}
}

/** Devuelve la x del centro de cada valor. */
function dibujarFilas(l, valores, abajo, nombre, { tono = () => 'normal', tonoValor = () => 'normal', texto = () => undefined }) {
	const n = valores.length;
	const xDe = i => (i - (n - 1) / 2) * ANCHO;
	const raya = i => xDe(i) - ANCHO / 2;
	valores.forEach((dato, i) => {
		l.casilla(`a[${i}]`, xDe(i), 0, { w: ANCHO, h: ALTO, indice: i, ladoIndice: 'arriba', lados: ladosDe(i, n) });
		l.valor(dato, xDe(i), 0, { w: ANCHO - 12, h: ALTO - 12, tono: tonoValor(dato) });
	});
	abajo.forEach((dato, i) => {
		l.linea(`raya${i}`, raya(i), ALTO / 2, raya(i), Y_ABAJO - ALTO / 2, { tono: 'tenue' });
		l.casilla(`s[${i}]`, raya(i), Y_ABAJO, { w: ANCHO, h: ALTO, indice: i, lados: ladosDe(i, abajo.length), tono: dato ? tono(i) : 'vacio' });
		if (dato) {
			l.valor(dato, raya(i), Y_ABAJO, { w: ANCHO - 12, h: ALTO - 12, texto: texto(dato, i) });
		}
	});
	const borde = raya(0) - ANCHO / 2 - 14;
	l.rotulo('valores', borde, 0, 'valores', { ancla: 'fin' });
	l.rotulo('abajo', borde, Y_ABAJO, nombre, { ancla: 'fin' });
	return xDe;
}

const ladosDe = (i, n) => (n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');

function dibujarCorchetes(l, corchetes, xDe) {
	for (const { id, desde, hasta, texto, piso } of corchetes) {
		l.tramo(`corchete.${id}`, xDe(desde) - ANCHO / 2 + 2, xDe(hasta) + ANCHO / 2 - 2, -ALTO / 2 - 30 - piso * 36, texto);
	}
}

/** Los números de la cuenta, sacados de sus casillas. Los que faltan son un «?». */
export function dibujarOperacion(l, x, y, { partes, total, pie }) {
	const paso = 96;
	const inicio = x - partes.length * paso / 2;
	partes.forEach((parte, i) => {
		const cx = inicio + i * paso;
		dibujarCaja(l, `op[${i}]`, cx, y, parte.dato, parte.pie);
		if (parte.signo) {
			l.rotulo(`op.signo${i}`, cx - paso / 2, y, parte.signo, { clase: 'fuerte' });
		}
	});
	const cx = inicio + partes.length * paso;
	l.rotulo('op.igual', cx - paso / 2, y, '=', { clase: 'fuerte' });
	dibujarCaja(l, 'op.total', cx, y, total, pie);
}

function dibujarCaja(l, id, x, y, dato, pie) {
	l.casilla(id, x, y, { w: 56, h: 40, lados: 'todos', tono: dato ? 'normal' : 'vacio', texto: dato ? undefined : '?' });
	l.rotulo(`${id}.pie`, x, y + 34, mostrar(pie));
	if (dato) {
		l.valor(dato, x, y, { w: 44, h: 30 });
	}
}
