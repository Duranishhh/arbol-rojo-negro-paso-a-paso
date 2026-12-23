// Una tabla: las palabras, repartidas en «solo en A», «en los dos» y «solo en B»,
// y una línea por baraja con el puesto de cada una. Al final de cada línea, lo que
// apunta cada firma. En el móvil la misma tabla se dibuja girada.

import { medir } from '../../../vista/medidas.js';
import { casillaFirma, casillaPuesto, PRUEBAS } from './modelo.js';

const ZONAS = [
	{ id: 'a', nombre: 'solo en A', tono: 'a', es: d => d.a && !d.b },
	{ id: 'ambos', nombre: 'en los dos', tono: 'c', es: d => d.a && d.b },
	{ id: 'b', nombre: 'solo en B', tono: 'b', es: d => d.b && !d.a }
];
const FIRMAS = [['a', 'firma A'], ['b', 'firma B']];

export function dibujar(l, m) {
	const sitio = l.estrecho ? tablaGirada(m) : tablaAncha(m);
	const palabras = colocarPalabras(l, m, sitio);
	if (palabras.length === 0) {
		l.rotulo('vacios', ...sitio.palabra(1, 0), 'Los dos conjuntos están vacíos.', { ancla: l.estrecho ? 'inicio' : 'medio' });
	}
	if (m.pruebas) {
		dibujarPruebas(l, m, sitio);
		return;
	}
	for (let i = 0; i < m.k; i++) {
		dibujarBaraja(l, m, { i, palabras, sitio });
	}
	dibujarCabeceras(l, m, sitio);
	dibujarResultado(l, m, sitio);
}

// ---- Dónde va cada cosa --------------------------------------------------------

const anchoPalabra = (m, minimo) => Math.max(minimo, ...m.palabras.map(d => Math.ceil(medir(d.v)) + 22));
const huecosDe = m => Math.max(4, m.palabras.length);

/** Palabras en horizontal y una fila por baraja. */
function tablaAncha(m) {
	const w = anchoPalabra(m, 58);
	const fin = huecosDe(m) * w + 2 * 16;
	return {
		w, hPalabra: 34, wCelda: w - 6, hCelda: 36,
		palabra: (j, zona) => [(j + 0.5) * w + zona * 16, 0],
		celda: (i, [x]) => [x, 48 + i * 42],
		firma: (i, c) => [fin + 48 + c * 60, 48 + i * 42],
		cabecera: i => [-14, 48 + i * 42],
		centro: fin / 2, resultado: [fin + 258, 80]
	};
}

/** Dónde acaban las palabras cuando van una debajo de otra. */
const finGirada = m => huecosDe(m) * 32 + 3 * 20;

/** Una fila por palabra y las barajas en horizontal, para que quepa en el móvil. */
function tablaGirada(m) {
	const w = anchoPalabra(m, 70);
	const paso = Math.max(33, Math.min(40, 240 / m.k));
	const fin = finGirada(m);
	const x = i => w + 10 + (i + 0.5) * paso;
	return {
		w, hPalabra: 30, wCelda: paso - 3, hCelda: 28,
		palabra: (j, zona) => [w / 2, 20 + j * 32 + zona * 20],
		celda: (i, [, y]) => [x(i), y],
		firma: (i, c) => [x(i), fin + 24 + c * 32],
		cabecera: i => [x(i), -22],
		centro: 0, resultado: [x(m.k - 1) + paso / 2 + 52, 60]
	};
}

// ---- Las palabras y sus puestos ------------------------------------------------

function colocarPalabras(l, m, sitio) {
	const puestas = [];
	ZONAS.forEach((zona, z) => {
		const suyas = m.palabras.filter(zona.es);
		const lugares = suyas.map((dato, j) => ({ dato, lugar: sitio.palabra(puestas.length + j, z) }));
		lugares.forEach(({ dato, lugar }) => l.valor(dato, ...lugar, { w: sitio.w - 8, h: sitio.hPalabra - 4, tono: zona.tono }));
		if (lugares.length > 0) {
			rotularZona(l, zona, lugares.map(p => p.lugar), sitio);
		}
		puestas.push(...lugares);
	});
	return puestas;
}

function rotularZona(l, zona, lugares, { w }) {
	const [[x1, y1], [x2]] = [lugares[0], lugares.at(-1)];
	if (l.estrecho) {
		l.rotulo(`zona.${zona.id}`, 4, y1 - 24, zona.nombre, { ancla: 'inicio' });
		return;
	}
	l.tramo(`zona.${zona.id}`, x1 - w / 2 + 4, x2 + w / 2 - 4, y1 - 26, zona.nombre);
}

function dibujarBaraja(l, m, { i, palabras, sitio }) {
	const medidas = { w: sitio.wCelda, h: sitio.hCelda };
	const estado = i === m.fila ? 'activo' : undefined;
	l.rotulo(`baraja${i}`, ...sitio.cabecera(i), l.estrecho ? i + 1 : `baraja ${i + 1}`, { ancla: l.estrecho ? 'medio' : 'fin', estado });
	palabras.forEach(({ dato, lugar }) => {
		const texto = i < m.barajadas ? m.puesto(dato, i) : '';
		l.casilla(casillaPuesto(i, dato), ...sitio.celda(i, lugar), { ...medidas, texto, tono: tonoPuesto(m, dato, i) });
	});
	FIRMAS.forEach(([cual], c) => {
		l.casilla(casillaFirma(cual, i), ...sitio.firma(i, c), { ...medidas, w: l.estrecho ? medidas.w : 52, texto: m.firmas[cual][i] ?? '', tono: m.firmas[cual][i] === undefined ? 'vacio' : cual });
	});
	const [x, y] = sitio.firma(i, 2);
	if (i < m.comparadas) {
		const iguales = m.firmas.a[i] === m.firmas.b[i];
		l.rotulo(`igual${i}`, x, y, iguales ? 'sí' : 'no', { clase: iguales ? 'fuerte' : 'nota' });
	}
	l.reserva(`sitioIgual${i}`, x, y, 34, 24);
}

/** El puesto que ha pasado a una firma lleva su color; si ha pasado a las dos, el de lo común. */
function tonoPuesto(m, dato, i) {
	const en = ['a', 'b'].filter(cual => dato[cual] && m.firmas[cual][i] === m.puesto(dato, i));
	return en.length === 2 ? 'c' : en[0] ?? (i < m.barajadas ? 'normal' : 'vacio');
}

function dibujarCabeceras(l, m, sitio) {
	if (l.estrecho) {
		l.rotulo('barajas', 4, sitio.cabecera(0)[1], 'baraja', { ancla: 'inicio' });
	}
	[...FIRMAS.map(([, nombre]) => nombre), '¿iguales?'].forEach((nombre, c) => {
		if (c === 2 && m.comparadas === 0) {
			return;
		}
		const [x, y] = sitio.firma(0, c);
		l.rotulo(`cabFirma${c}`, l.estrecho ? 4 : x, l.estrecho ? y : 0, nombre, { ancla: l.estrecho ? 'inicio' : 'medio' });
	});
}

/** A la derecha, las dos cuentas: la de las firmas y la de las palabras. */
function dibujarResultado(l, m, { resultado: [x, y] }) {
	l.reserva('sitioResultado', x, y + 48, 108, 200);
	if (!m.resultado) {
		return;
	}
	const { iguales, estimado, real } = m.resultado;
	dibujarCuenta(l, 'estimado', { x, y, titulo: 'estimado', cien: estimado, cuenta: `${iguales} de ${m.k} barajas` });
	if (real) {
		dibujarCuenta(l, 'real', { x, y: y + 104, titulo: 'de verdad', cien: Math.round(100 * m.parecido), cuenta: `${m.comunes} de ${m.palabras.length} ${m.palabras.length === 1 ? 'palabra' : 'palabras'}` });
	}
}

function dibujarCuenta(l, id, { x, y, titulo, cien, cuenta }) {
	l.rotulo(`${id}Titulo`, x, y - 32, titulo, { clase: 'fuerte' });
	l.nodo(id, x, y, { texto: `${cien} %`, forma: 'caja', w: 68, h: 32, tono: 'c' });
	l.rotulo(`${id}Cuenta`, x, y + 31, cuenta);
}

// ---- Más barajas ----------------------------------------------------------------

/** Una regla de 0 a 100: la raya discontinua es el parecido de verdad; cada punto, una estimación. */
function dibujarPruebas(l, m, sitio) {
	const ancho = l.estrecho ? 200 : 440;
	const izquierda = l.estrecho ? sitio.w + 88 : sitio.centro - ancho / 2;
	// Sitio para que una estimación del 0 % no tape cuántas barajas son.
	const margen = 34;
	const x = parte => izquierda + ancho * parte / 100;
	const arriba = l.estrecho ? 20 : 80;
	const fila = i => arriba + 34 + i * 38;
	const abajo = fila(PRUEBAS.length - 1) + 32;
	const real = Math.round(100 * m.parecido);
	l.rotulo('realTitulo', x(real), arriba - 6, `de verdad: ${real} %`, { clase: 'fuerte' });
	l.linea('realLinea', x(real), arriba + 8, x(real), abajo, { trazo: 'discontinuo' });
	l.linea('regla', x(0), abajo, x(100), abajo);
	[0, 25, 50, 75, 100].forEach(n => {
		l.linea(`raya${n}`, x(n), abajo, x(n), abajo + 6);
		l.rotulo(`marca${n}`, x(n), abajo + 20, `${n} %`);
	});
	PRUEBAS.forEach((k, i) => {
		const prueba = m.pruebas[i];
		l.rotulo(`cuantas${k}`, x(0) - margen, fila(i), l.estrecho ? k : `${k} barajas`, { ancla: 'fin' });
		if (prueba) {
			l.nodo(`prueba${k}`, x(prueba.estimado), fila(i), { texto: `${prueba.estimado} %`, forma: 'caja', w: 54, h: 28, tono: 'c' });
		}
	});
	if (l.estrecho) {
		l.rotulo('cuantasTitulo', x(0) - margen, arriba + 12, 'barajas', { ancla: 'fin' });
	}
}
