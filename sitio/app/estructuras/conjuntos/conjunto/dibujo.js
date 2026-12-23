// Tres maneras de ver lo mismo: las tablas, los arreglos ordenados y los dos
// círculos de siempre. Los valores de A van en un color y los de B en otro, y
// conservan el suyo al pasar al resultado: así se ve de dónde ha salido cada uno.

import { anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { MAXIMO } from './modelo.js';

const TONO = { a: 'a', b: 'b' };

function nombrar(l, m, cual, x, y) {
	const texto = cual === 'r' ? m.nombreResultado : cual.toUpperCase();
	l.rotulo(`nombre:${cual}`, x, y, texto, { clase: 'fuerte', ancla: 'fin' });
}

// ---- Tablas de cubetas ------------------------------------------------------------

const CUBETA = 54;
const VALOR = { w: 42, h: 30 };
const SALTO = 35;
/** Sitio para el nombre de cada tabla, a su izquierda. */
const NOMBRE = 14;
const ENTRE_TABLAS = 76;
const ENTRE_FILAS = 104;
/** En columna, en el móvil: van más juntas y solo mientras las cubetas sean cortas. */
const ENTRE_EN_COLUMNA = 90;
const ALTO_EN_COLUMNA = 120;
/** De la parte de arriba de la tabla al valor que llega. */
const LLEGADA = 46;

const altoDe = (...tablas) => 12 + SALTO * Math.max(2, ...tablas.flat().map(cubeta => cubeta.length));

export function dibujarTablas(l, m) {
	const ancho = m.cubetas * CUBETA;
	const alto = altoDe(m.a, m.b);
	// En una pantalla estrecha, una debajo de otra, salvo que haya cubetas muy largas.
	const enColumna = l.estrecho && alto <= ALTO_EN_COLUMNA;
	const lado = enColumna ? 0 : (ancho + ENTRE_TABLAS) / 2;
	const separacion = enColumna ? ENTRE_EN_COLUMNA : ENTRE_FILAS;
	const yB = enColumna ? alto + separacion : 0;
	dibujarTabla(l, m, 'a', -lado, 0, alto);
	dibujarTabla(l, m, 'b', lado, yB, alto);
	if (m.r) {
		dibujarTabla(l, m, 'r', 0, yB + alto + separacion, altoDe(m.r));
	}
}

/** x es el centro de la tabla; y, su borde de arriba. */
function dibujarTabla(l, m, cual, x, y, alto) {
	const n = m.cubetas;
	const xDe = i => x + (i - (n - 1) / 2) * CUBETA;
	m[cual].forEach((cubeta, i) => {
		const lados = i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		l.casilla(`${cual}[${i}]`, xDe(i), y + alto / 2, { w: CUBETA, h: alto, indice: i, lados, tono: cubeta.length > 0 ? 'normal' : 'vacio' });
		cubeta.forEach((dato, k) => l.valor(dato, xDe(i), y + 6 + SALTO * (k + 0.5), { ...VALOR, tono: TONO[dato.de] }));
	});
	nombrar(l, m, cual, xDe(0) - CUBETA / 2 - NOMBRE, y + alto / 2);
	if (m.viajera?.donde === cual) {
		dibujarLlegada(l, m, xDe(m.viajera.i), y);
	}
}

/** El valor que pregunta, encima de su cubeta y con la cuenta al lado que quede libre. */
function dibujarLlegada(l, m, x, y) {
	const { dato, donde, i } = m.viajera;
	l.valor(dato, x, y - LLEGADA, { ...VALOR, tono: TONO[dato.de] });
	l.arista('llegada', dato.id, `${donde}[${i}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	const aLaDerecha = i <= (m.cubetas - 1) / 2;
	const cuenta = `${mostrar(dato.v)} ÷ ${m.cubetas} = ${Math.floor(dato.v / m.cubetas)}, resto ${i}`;
	l.rotulo('cuenta', x + (aLaDerecha ? 34 : -34), y - LLEGADA, cuenta, { clase: 'dato', ancla: aLaDerecha ? 'inicio' : 'fin' });
}

// ---- Arreglos ordenados --------------------------------------------------------------

const CELDA = 48;
const RENGLON = 112;

export function dibujarArreglos(l, m) {
	dibujarArreglo(l, m, 'a', 0, MAXIMO);
	dibujarArreglo(l, m, 'b', RENGLON, MAXIMO);
	if (m.r) {
		dibujarArreglo(l, m, 'r', 2 * RENGLON - 12, Math.max(1, m.tope));
	}
}

function dibujarArreglo(l, m, cual, y, casillas) {
	const datos = m[cual];
	const libres = Array(Math.max(0, casillas - datos.length)).fill(null);
	const n = datos.length + libres.length;
	const { pos } = l.fila(cual, [...datos, ...libres], { x: (n - 1) * CELDA / 2, y, indices: false, extremos: true, tonoValor: (_, dato) => TONO[dato.de] });
	nombrar(l, m, cual, -CELDA / 2 - NOMBRE, y);
	if (m.viajera?.donde === cual) {
		const [x] = pos(m.viajera.i);
		l.valor(m.viajera.dato, x, y - 56, { w: 40, h: 34, tono: TONO[cual] });
		l.arista('llegada', m.viajera.dato.id, `${cual}[${m.viajera.i}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
	if (m.cursores && cual !== 'r') {
		l.puntero(`cursor:${cual}`, `${cual}[${m.cursores[cual]}]`, { texto: `cursor de ${cual.toUpperCase()}`, lado: 'arriba' });
	}
}

// ---- Los dos círculos ------------------------------------------------------------------

const RADIO = 168;
const CENTRO = 98;
/** Centros de las columnas de cada zona, según cuántas hagan falta. */
const COLUMNAS = { soloA: [[-168], [-196, -140]], ambos: [[0], [-26, 26]], soloB: [[168], [140, 196]] };
const POR_COLUMNA = 4;
const PASO = [58, 50];

export function dibujarCirculos(l, m) {
	l.circulo('circulo:a', -CENTRO, 0, RADIO);
	l.circulo('circulo:b', CENTRO, 0, RADIO);
	l.rotulo('nombre:a', -CENTRO - 128, -RADIO + 14, 'A', { clase: 'fuerte' });
	l.rotulo('nombre:b', CENTRO + 128, -RADIO + 14, 'B', { clase: 'fuerte' });
	const puestos = zonas(m);
	for (const [zona, valores] of Object.entries(puestos)) {
		repartir(valores.length, COLUMNAS[zona]).forEach(([x, y], k) => dibujarValor(l, m, valores[k], x, y));
	}
	const { viajera } = m;
	if (viajera && !Object.values(puestos).flat().includes(viajera.dato.v)) {
		l.nodo(viajera.dato.id, 0, -RADIO - 22, { texto: viajera.dato.v });
	}
	if (m.r) {
		const nombre = m.valores('r').length > 0 ? `En verde, ${m.nombreResultado}` : `${m.nombreResultado}, de momento vacío`;
		l.rotulo('nombre:r', 0, RADIO + 26, nombre, { clase: 'fuerte' });
	}
}

/** Qué valores van en cada zona, de menor a mayor. */
function zonas(m) {
	const [a, b] = ['a', 'b'].map(cual => m.valores(cual).map(d => d.v).sort((x, y) => x - y));
	return { soloA: a.filter(v => !b.includes(v)), ambos: a.filter(v => b.includes(v)), soloB: b.filter(v => !a.includes(v)) };
}

/** Una columna hasta cuatro valores; a partir de ahí, dos. */
function repartir(n, [una, dos]) {
	const columnas = n <= POR_COLUMNA ? una : dos;
	const primera = Math.ceil(n / columnas.length);
	return Array.from({ length: n }, (_, k) => {
		const c = k < primera ? 0 : 1;
		const enEsta = c === 0 ? primera : n - primera;
		return [columnas[c], ((c === 0 ? k : k - primera) - (enEsta - 1) / 2) * PASO[columnas.length - 1]];
	});
}

/** Un valor sale una sola vez, aunque esté en los dos conjuntos: lleva las marcas de todas sus copias. */
function dibujarValor(l, m, valor, x, y) {
	const copias = ['r', 'a', 'b'].flatMap(cual => m[cual] ? m.valores(cual).filter(d => d.v === valor) : []);
	const propia = copias.find(d => m.valores('a').includes(d)) || copias.find(d => m.valores('b').includes(d));
	const estado = copias.map(d => l.estados.get(d.id)).find(Boolean);
	const pasa = Boolean(m.r) && m.valores('r').some(d => d.v === valor);
	l.nodo(propia.id, x, y, { texto: valor, tono: pasa ? 'c' : 'normal', w: Math.min(48, anchoNodo(mostrar(valor))), h: 42, estado });
}
