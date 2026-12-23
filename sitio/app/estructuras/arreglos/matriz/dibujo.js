// Arriba, la matriz como se piensa: una tabla. Debajo, como se guarda: una sola
// fila de casillas. Los valores son los mismos en las dos, y el color dice qué
// se guarda seguido.

import { medir } from '../../../vista/medidas.js';

const ANCHO = 42;
const ALTO = 36;
const CELDA = 40;
const HUECO = 84;
const Y_OTRA = 126;
const TONOS = ['a', 'b', 'c', 'd', 'normal'];

export function dibujarMatriz(l, m) {
	dibujarConMemoria(l, m, 'La memoria: una sola fila de casillas');
}

function dibujarConMemoria(l, m, rotulo) {
	const sitio = colocar(m);
	l.grupo('matriz', null, g => dibujarTabla(g, m, sitio, (f, c) => ({ dato: m.en(f, c), tono: tonoDe(m, m.posicion(f, c)) })), { donde: 'aqui' });
	dibujarMemoria(l, m, i => tonoDe(m, i), rotulo);
	dibujarAjena(l, m);
	dibujarSaltos(l, m);
	if (m.calculo?.paso === 'vuelta') {
		dibujarVuelta(l, m, sitio);
	}
	else if (m.calculo && m.calculo.paso !== 'fuera') {
		dibujarCuenta(l, m, sitio);
	}
}

/** Además, la fila que saldría guardándola en el otro orden. */
export function dibujarLasDos(l, m) {
	const porFilas = m.orden === 'filas';
	dibujarConMemoria(l, m, `La memoria, guardada por ${m.orden}`);
	const otra = [];
	for (let f = 0; f < m.filas; f++) {
		for (let c = 0; c < m.columnas; c++) {
			otra[porFilas ? c * m.filas + f : f * m.columnas + c] = m.en(f, c);
		}
	}
	otra.forEach((dato, i) => {
		const lados = i === 0 ? 'izq' : i === otra.length - 1 ? 'der' : 'ninguno';
		l.casilla(`b[${i}]`, xDe(m, i), Y_OTRA, { w: CELDA, h: CELDA, indice: i, lados, tono: tonoDe(m, m.memoria.indexOf(dato)) });
		// Lo que se salta en un orden, o adonde lleva una cuenta fallida, no es lo mismo en el otro.
		const marca = l.estados.get(dato.id);
		l.valor(dato, xDe(m, i), Y_OTRA, { w: CELDA - 10, h: CELDA - 10, clave: `b.${dato.id}`, estado: ['descartado', 'error'].includes(marca) ? '' : marca });
	});
	l.rotulo('otra', xDe(m, 0) - CELDA / 2, Y_OTRA + CELDA / 2 + 40, `La misma matriz, guardada por ${porFilas ? 'columnas' : 'filas'}`, { ancla: 'inicio' });
}

const tonoDe = (m, posicion) => TONOS[Math.floor(posicion / m.largo)];

/** Triangular: los ceros de encima de la diagonal se ven, pero no se guardan. */
export function dibujarTriangular(l, m) {
	const sitio = colocar(m);
	const filaDe = i => Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
	l.grupo('matriz', null, g => dibujarTabla(g, m, sitio, (f, c) => (c <= f ? { dato: m.en(f, c), tono: TONOS[f] } : { texto: '0', tono: 'tenue' })), { donde: 'aqui' });
	dibujarMemoria(l, m, i => TONOS[filaDe(i)], `La memoria: ${m.memoria.length} casillas en lugar de ${m.tamano ** 2}`);
	if (m.calculo?.paso === 'salto' || m.calculo?.paso === 'suma') {
		dibujarCuentaTriangular(l, m, sitio);
	}
}

// ---- Las dos formas de verla ---------------------------------------------------

/** La tabla va centrada sobre la memoria. Si hay cuenta, le deja sitio a la derecha. */
function colocar(m) {
	const y = -CELDA / 2 - HUECO - m.filas * ALTO / 2;
	if (!m.calculo || m.calculo.paso === 'cero') {
		return { x: 0, y };
	}
	const w = (m.columnas + (m.calculo.columna >= m.columnas ? 1 : 0)) * ANCHO;
	const cuenta = m.calculo.paso === 'vuelta' ? 312 : 274;
	const izquierda = -(w + cuenta) / 2;
	return { x: izquierda + m.columnas * ANCHO / 2, y, xCuenta: izquierda + w + 36 + cuenta / 2 };
}

function dibujarTabla(l, m, { x, y }, celda) {
	const { pos } = l.matriz('m', m.filas, m.columnas, celda, { x, y, w: ANCHO, h: ALTO, cabFilas: f => `fila ${f}`, cabColumnas: c => c });
	const [x0, y0] = pos(0, 0);
	l.rotulo('columna', x0 - ANCHO / 2 - 10, y0 - ALTO / 2 - 12, 'columna', { clase: 'mono', ancla: 'fin' });
	const { fila = 0, columna = 0 } = m.calculo || {};
	if (fila >= m.filas || columna >= m.columnas) {
		const [cx, cy] = pos(fila, columna);
		l.casilla('fuera', cx + (columna >= m.columnas ? 8 : 0), cy + (fila >= m.filas ? 8 : 0), { w: ANCHO, h: ALTO, tono: 'tenue', texto: '?' });
	}
}

const xDe = (m, i) => (i - (m.memoria.length - 1) / 2) * CELDA;

function dibujarMemoria(l, m, tono, rotulo) {
	l.fila('a', m.memoria, { w: CELDA, h: CELDA, tono });
	l.rotulo('memoria', xDe(m, 0) - CELDA / 2, CELDA / 2 + 40, rotulo, { ancla: 'inicio' });
}

/** Lo que hay después de la memoria de la matriz, cuando la cuenta se sale. */
function dibujarAjena(l, m) {
	const { calculo } = m;
	if (calculo?.paso !== 'suma') {
		return;
	}
	const posicion = m.posicion(calculo.fila, calculo.columna);
	if (posicion >= m.memoria.length) {
		l.casilla('ajena', xDe(m, m.memoria.length) + 10, 0, { w: CELDA, h: CELDA, tono: 'tenue', texto: '?', indice: posicion });
	}
}

function dibujarSaltos(l, m) {
	for (const { de, a } of m.saltos) {
		const vecina = a === de + 1;
		l.arista(`salto${de}`, `a[${de}]`, `a[${a}]`, {
			ruta: 'sobre', puerto: { lado: 'arriba', dx: 7 }, puertoFin: { lado: 'arriba', dx: -7 }, desvio: a < de ? 24 : 0,
			peso: vecina ? undefined : a > de ? `+${a - de}` : `−${de - a}`, estado: 'activo'
		});
	}
}

// ---- La cuenta -------------------------------------------------------------------

const CAJA = 46;
const anchoDe = parte => (typeof parte === 'string' ? Math.ceil(medir(parte)) + 20 : CAJA);

/** Una operación con sus números de verdad: cajas con nombre debajo y signos sueltos. */
function dibujarOperacion(l, x, y, partes) {
	let cursor = x - partes.reduce((s, p) => s + anchoDe(p), 0) / 2;
	partes.forEach((parte, k) => {
		const w = anchoDe(parte);
		if (typeof parte === 'string') {
			l.rotulo(`signo${k}`, cursor + w / 2, y, parte, { clase: 'dato' });
		}
		else {
			const [id, valor, pie] = parte;
			const falta = valor === null;
			l.nodo(id, cursor + w / 2, y, { texto: falta ? '?' : valor, pie, forma: 'caja', w: CAJA, h: 38, tono: falta ? 'tenue' : 'normal' });
		}
		cursor += w;
	});
}

function dibujarCuenta(l, m, { y, xCuenta }) {
	const { fila, columna, paso } = m.calculo;
	const { delante, dentro, largo, salto, posicion, bloque, otra } = m.cuentas(fila, columna);
	dibujarOperacion(l, xCuenta, y - 8, [['bloque', delante, bloque], '×', ['largo', largo, 'valores'], '+', ['dentro', dentro, otra], '=', ['posicion', paso === 'suma' ? posicion : null, 'posición']]);
	dibujarTramos(l, m, paso, salto, dentro);
}

function dibujarCuentaTriangular(l, m, { y, xCuenta }) {
	const { fila, columna, paso } = m.calculo;
	const salto = m.delanteDe(fila);
	dibujarOperacion(l, xCuenta, y - 8, [['delante', salto, 'delante'], '+', ['dentro', columna, 'columna'], '=', ['posicion', paso === 'suma' ? salto + columna : null, 'posición']]);
	dibujarTramos(l, m, paso, salto, columna);
}

/** Sobre la memoria, lo que se salta y lo que se suma. */
function dibujarTramos(l, m, paso, salto, dentro) {
	const borde = i => xDe(m, i) - CELDA / 2;
	const cabe = i => Math.min(i, m.memoria.length);
	if (paso !== 'pide' && salto > 0) {
		l.tramo('tramo.salto', borde(0) + 2, borde(cabe(salto)) - 2, -CELDA / 2 - 12, salto);
	}
	if (paso === 'suma' && dentro > 0 && cabe(salto + dentro) > salto) {
		l.tramo('tramo.dentro', borde(salto) + 2, borde(cabe(salto + dentro)) - 2, -CELDA / 2 - 12, `+ ${dentro}`);
	}
}

function dibujarVuelta(l, m, { y, xCuenta }) {
	const { posicion, delante, dentro } = m.calculo;
	const { bloque, otra } = m.nombres;
	dibujarOperacion(l, xCuenta, y - 8, [['posicion', posicion, 'posición'], '÷', ['largo', m.largo, 'valores'], '=', ['bloque', delante, bloque], 'resto', ['dentro', dentro, otra]]);
}
