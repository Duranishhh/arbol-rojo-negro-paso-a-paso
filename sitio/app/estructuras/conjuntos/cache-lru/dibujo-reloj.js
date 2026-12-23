// El anillo de casillas con su manecilla y, al lado, la tabla que dice en qué
// casilla está cada clave. En el móvil la tabla va debajo.

import { dibujarMarcador } from './dibujo.js';

const RADIO = { dentro: 56, fuera: 182, manecilla: 46, marca: 74, entrada: 134 };
const FILA = 32;
const COLUMNAS = [60, 76];
const ANCHO = COLUMNAS[0] + COLUMNAS[1];
const COLUMNA_MOVIL = 42;
const AYUDA = '✓ marca de usada';

export function dibujar(l, m) {
	dibujarAnillo(l, m);
	if (l.estrecho) {
		dibujarDebajo(l, m);
	}
	else {
		dibujarLado(l, m);
	}
}

function dibujarAnillo(l, m) {
	const paso = 360 / m.casillas.length;
	const punto = (i, r) => {
		const angulo = ((i + 0.5) * paso - 90) * Math.PI / 180;
		return [r * Math.cos(angulo), r * Math.sin(angulo)];
	};
	m.casillas.forEach((e, i) => {
		l.sector(`c[${i}]`, 0, 0, RADIO.dentro, RADIO.fuera, i * paso, (i + 1) * paso, { indice: i, tono: e ? 'normal' : 'vacio' });
	});
	m.casillas.forEach((e, i) => {
		if (e) {
			dibujarEntrada(l, e, punto(i, RADIO.entrada), punto(i, RADIO.marca));
		}
	});
	l.linea('manecilla', 0, 0, ...punto(m.mano, RADIO.manecilla), { flecha: true });
	l.nodo('eje', 0, 0, { forma: 'punto', w: 10, h: 10, tono: 'tinta' });
}

function dibujarEntrada(l, e, [x, y], [xMarca, yMarca]) {
	l.nodo(e.id, x, y - 10, { texto: e.v, forma: 'caja', w: 42, h: 30, desde: e.desde });
	l.valor(e.valor, x, y + 18, { w: 50, h: 20, exacto: true });
	l.nodo(`${e.id}.marca`, xMarca, yMarca, { texto: e.usada ? '✓' : '', forma: 'caja', w: 20, h: 20, tono: e.usada ? 'normal' : 'vacio' });
}

/** La petición, los aciertos y la tabla, en una columna a la derecha del anillo. */
function dibujarLado(l, m) {
	const x = 285;
	const y = 8 - (150 + m.tabla.length * FILA) / 2;
	const centro = x + ANCHO / 2;
	const primera = y + 116;
	dibujarMarcador(l, m, centro, y);
	l.reserva('sitio', centro, y + 42, 190, 34);
	dibujarPeticion(l, m, centro, y + 42);
	l.rotulo('cab.clave', x + COLUMNAS[0] / 2, primera - 30, 'clave', { clase: 'titulo' });
	l.rotulo('cab.casilla', x + COLUMNAS[0] + COLUMNAS[1] / 2, primera - 30, 'casilla', { clase: 'titulo' });
	anotaciones(m).forEach(({ t, id }, k) => {
		const yFila = primera + k * FILA;
		dibujarPar(l, m, t, id, [x + COLUMNAS[0] / 2, yFila, COLUMNAS[0], 'izq'], [x + COLUMNAS[0] + COLUMNAS[1] / 2, yFila, COLUMNAS[1], 'der']);
	});
	l.rotulo('ayuda', centro, primera + m.tabla.length * FILA, AYUDA);
}

/** En el móvil, la petición arriba, aprovechando las esquinas del anillo, y la tabla tumbada debajo. */
function dibujarDebajo(l, m) {
	const n = m.tabla.length;
	const y = 226;
	const izquierda = (62 - n * COLUMNA_MOVIL) / 2;
	dibujarMarcador(l, m, -200, -214, 'inicio');
	l.reserva('sitio', 125, -214, 150, 34);
	dibujarPeticion(l, m, 125, -214);
	l.rotulo('cab.clave', izquierda - 10, y, 'clave', { clase: 'titulo', ancla: 'fin' });
	l.rotulo('cab.casilla', izquierda - 10, y + FILA, 'casilla', { clase: 'titulo', ancla: 'fin' });
	anotaciones(m).forEach(({ t, id }, k) => {
		const x = izquierda + (k + 0.5) * COLUMNA_MOVIL;
		dibujarPar(l, m, t, id, [x, y, COLUMNA_MOVIL, 'arriba'], [x, y + FILA, COLUMNA_MOVIL, 'abajo']);
	});
	l.rotulo('ayuda', 0, y + 2 * FILA + 2, AYUDA);
}

function dibujarPeticion(l, m, x, y) {
	if (m.peticion) {
		l.nodo(m.peticion.id, x, y, { texto: m.peticion.texto, forma: 'caja', h: 34 });
	}
}

/** Lo que dice la tabla, de menor a mayor clave para encontrarla de un vistazo, y después los huecos. */
function anotaciones(m) {
	const anotadas = m.tabla.filter(Boolean).sort((a, b) => a.v - b.v);
	return m.tabla.map((_, k) => ({ t: anotadas[k], id: anotadas[k]?.id ?? `libre${k}` }));
}

function dibujarPar(l, m, t, id, [x1, y1, w1, lados1], [x2, y2, w2, lados2]) {
	const tono = t ? 'normal' : 'vacio';
	l.casilla(id, x1, y1, { w: w1, h: FILA, tono, lados: lados1, texto: t?.v });
	l.casilla(`${id}.casilla`, x2, y2, { w: w2, h: FILA, tono, lados: lados2, texto: t && m.casillas.indexOf(t.entrada) });
}
