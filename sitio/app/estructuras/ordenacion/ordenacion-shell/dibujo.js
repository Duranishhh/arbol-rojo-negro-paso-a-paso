import { nombreDe } from '../ordenacion-simple/modelo.js';
import { dibujarBarras, posicionX, ANCHO } from '../ordenacion-simple/dibujo.js';
import { letraDe } from './modelo.js';

// Con diez valores hay cinco grupos como mucho, así que nunca se repite un tono.
const TONOS = ['a', 'b', 'c', 'd', 'normal'];
const Y_LETRAS = 64;
const Y_SALTO = 88;

const hayGrupos = m => m.salto > 1 && !m.terminado;
const tonoDe = m => i => (m.terminado ? 'c' : hayGrupos(m) ? TONOS[i % m.salto] : m.salto === 1 ? 'a' : 'normal');

/** El arreglo de siempre. El color y la letra dicen de qué grupo es cada casilla. */
export function dibujarFila(l, m) {
	const n = m.casillas.length;
	dibujarBarras(l, m, tonoDe(m));
	if (hayGrupos(m)) {
		m.casillas.forEach((_, i) => l.rotulo(`letra${i}`, posicionX(i, n), Y_LETRAS, letraDe(i % m.salto), { clase: 'titulo' }));
	}
	if (m.comparadas) {
		const [desde, hasta] = m.comparadas;
		l.tramo('salto', posicionX(desde, n), posicionX(hasta, n), hayGrupos(m) ? Y_SALTO : Y_LETRAS, `salto de ${m.salto}`, { lado: 'abajo' });
	}
	dibujarSaltos(l, m, n * ANCHO / 2 + 56, -142);
}

const ANCHO_COLUMNA = 108;
const ALTO_RENGLON = 68;

/** Los mismos valores en renglones tan largos como el salto: cada grupo es una columna. */
export function dibujarColumnas(l, m) {
	const n = m.casillas.length;
	const enColumnas = hayGrupos(m);
	const [columnas, ancho] = enColumnas ? [m.salto, ANCHO_COLUMNA] : [n, ANCHO];
	const pos = i => [((i % columnas) - (columnas - 1) / 2) * ancho, Math.floor(i / columnas) * ALTO_RENGLON];
	m.casillas.forEach((dato, i) => {
		const [x, y] = pos(i);
		l.casilla(`a[${i}]`, x, y, { indice: i, tono: tonoDe(m)(i), h: 40 });
		if (dato) {
			l.valor(dato, x, y, { h: 32, texto: nombreDe(dato) });
		}
	});
	if (m.mano) {
		const [x, y] = pos(m.mano.sobre);
		l.valor(m.mano.dato, enColumnas ? x + ANCHO_COLUMNA / 2 : x, enColumnas ? y : y - 48, { h: 32, texto: nombreDe(m.mano.dato) });
	}
	for (let g = 0; enColumnas && g < columnas; g++) {
		l.rotulo(`letra${g}`, pos(g)[0], -38, letraDe(g), { clase: 'titulo' });
	}
	// Siempre en el mismo sitio, aunque cambie el número de columnas.
	dibujarSaltos(l, m, Math.max(n * ANCHO, m.saltos[0] * ANCHO_COLUMNA) / 2 + 56, -38);
}

/** La lista de saltos: los hechos en verde, el de ahora resaltado y los que faltan, apagados. */
function dibujarSaltos(l, m, x, y) {
	l.rotulo('saltos', x, y, 'Saltos', { clase: 'titulo' });
	m.saltos.forEach((salto, i) => {
		const tono = i < m.hechos.length ? 'c' : salto === m.salto ? 'tinta' : 'vacio';
		l.casilla(`salto${i}`, x, y + 36 + i * 40, { h: 34, texto: salto, tono });
	});
}
