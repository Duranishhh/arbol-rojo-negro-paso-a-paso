import { CELDA } from '../../../vista/medidas.js';
import { esGuardado } from './modelo.js';

// Cabe un número de tres cifras con su signo sin tocar los bordes.
const CASILLA = 54;
const APARTE = 104;
const BAJO_INDICE = 58;

/** La fila con su capacidad y su tamaño encima; debajo, el valor que entra o sale. */
export function dibujarFila(l, m) {
	const { pos, x1, x2 } = l.fila('a', m.casillas, {
		w: CASILLA,
		tono: (i, dato) => (esGuardado(dato) ? 'normal' : 'vacio'),
		tonoValor: (i, dato) => (dato.viejo ? 'tenue' : dato.centinela ? 'a' : 'normal')
	});
	l.tramo('capacidad', x1, x2, -76, `Capacidad: ${m.capacidad}`);
	if (m.tamano > 0) {
		l.tramo('tamano', x1, x1 + m.tamano * CASILLA, -38, `Tamaño: ${m.tamano}`);
	}
	else {
		l.rotulo('sin-tamano', x1, -44, 'Tamaño: 0', { clase: 'titulo', ancla: 'inicio' });
	}
	dibujarCentinela(l, m, pos);
	if (m.inexistente !== null) {
		dibujarInexistente(l, m, x2);
	}
	if (m.aparte) {
		const [x] = pos(m.aparte.posicion);
		l.casilla('aparte', x, APARTE, { w: CASILLA });
		l.valor(m.aparte.dato, x, APARTE, { w: CASILLA - 10 });
		l.rotulo('papel', x, APARTE + 38, m.aparte.papel);
	}
}

function dibujarCentinela(l, m, pos) {
	const i = m.casillas.findIndex(d => d?.centinela);
	if (i >= 0) {
		l.rotulo('centinela', pos(i)[0], BAJO_INDICE, 'centinela');
	}
}

/** El sitio donde caería una posición que el arreglo no tiene. */
function dibujarInexistente(l, m, x2) {
	const x = x2 + 24 + CASILLA / 2;
	l.casilla('inexistente', x, 0, { w: CASILLA, tono: 'tenue', indice: m.inexistente });
	l.rotulo('inexistente.texto', x, BAJO_INDICE, 'no existe');
}

// Alturas de cada renglón en la vista de memoria.
const ANCHO = 60;
const BYTES = 14;
const Y_BYTES = -(CELDA + BYTES) / 2;
const Y_DIRECCION = Y_BYTES - 30;
const Y_SALTO = 60;

/** Cada casilla con sus bytes y la dirección donde empieza; debajo, la cuenta. */
export function dibujarMemoria(l, m) {
	const n = m.capacidad;
	const inicio = i => (i - n / 2) * ANCHO;
	m.casillas.forEach((dato, i) => {
		const x = inicio(i) + ANCHO / 2;
		l.casilla(`a[${i}]`, x, 0, { w: ANCHO, indice: i, lados: i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno' });
		l.valor(dato, x, 0, { w: ANCHO - 12 });
		dibujarBytes(l, m, i, inicio(i));
		dibujarDireccion(l, m, i, inicio(i));
	});
	dibujarAjena(l, m, inicio(n));
	['dirección', 'bytes', 'valor', 'posición'].forEach((texto, k) => {
		l.rotulo(`renglon${k}`, inicio(0) - 34, [Y_DIRECCION, Y_BYTES, 0, CELDA / 2 + 13][k], texto, { ancla: 'fin' });
	});
	l.ancla('inicio', inicio(0), Y_DIRECCION, 30, 18);
	l.puntero('base', 'inicio', { fijo: true });
	if (m.salto > 0) {
		l.tramo('salto', inicio(m.salto - 1), inicio(m.salto), Y_SALTO, `+ ${m.bytes}`, { lado: 'abajo' });
	}
	if (m.calculo) {
		dibujarCuenta(l, m, inicio);
	}
}

function dibujarBytes(l, m, i, x1) {
	const w = ANCHO / m.bytes;
	for (let b = 0; b < m.bytes; b++) {
		l.casilla(`b[${i},${b}]`, x1 + (b + 0.5) * w, Y_BYTES, { w, h: BYTES, lados: 'ninguno', tono: 'vacio' });
	}
}

function dibujarDireccion(l, m, i, x1) {
	const llega = m.calculo?.paso === 'suma' && m.calculo.posicion === i;
	l.linea(`marca${i}`, x1, Y_BYTES - BYTES / 2, x1, Y_BYTES - BYTES / 2 - 9);
	l.rotulo(`dir[${i}]`, x1, Y_DIRECCION, m.direccion(i), { clase: llega ? 'fuerte' : 'mono' });
}

/** Lo que hay detrás del arreglo: memoria que no es suya. */
function dibujarAjena(l, m, x1) {
	const x = x1 + ANCHO / 2;
	l.casilla('ajena', x, 0, { w: ANCHO, tono: 'tenue', texto: '?' });
	l.rotulo('ajena.texto', x, CELDA / 2 + 13, 'de otro');
	if (m.calculo?.paso === 'suma' && m.calculo.posicion === m.capacidad) {
		dibujarDireccion(l, m, m.capacidad, x1);
	}
}

/** base + posición × bytes = dirección, con los números de verdad. */
function dibujarCuenta(l, m, inicio) {
	const { posicion, paso } = m.calculo;
	if (paso !== 'base' && posicion > 0 && posicion <= m.capacidad) {
		l.tramo('salto', inicio(0), inicio(posicion), Y_SALTO, `${posicion} × ${m.bytes} = ${posicion * m.bytes} bytes`, { lado: 'abajo' });
	}
	const y = Y_SALTO + 72;
	const cajas = [
		['base', m.base, 'base'], '+', ['posicion', posicion, 'posición'], '×', ['bytes', m.bytes, 'bytes'], '=',
		['direccion', paso === 'suma' ? m.direccion(posicion) : '?', 'dirección']
	];
	cajas.forEach((caja, k) => {
		const x = (k - 3) * 48;
		if (typeof caja === 'string') {
			l.rotulo(`signo${k}`, x, y, caja, { clase: 'dato' });
			return;
		}
		const [id, texto, pie] = caja;
		l.nodo(id, x, y, { texto, pie, forma: 'caja', w: 62, h: 38, tono: texto === '?' ? 'tenue' : 'normal' });
	});
}
