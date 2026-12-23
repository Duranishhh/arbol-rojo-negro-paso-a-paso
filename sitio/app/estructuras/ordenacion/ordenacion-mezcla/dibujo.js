import { nombreDe } from '../ordenacion-simple/modelo.js';

const W = 46;
const H = 42;
/** De un nivel del árbol al siguiente. */
const NIVEL = 66;
/** Lo que se separan dos valores sueltos en el último nivel. */
const HUECO = 14;
/** Sitio para los punteros entre las casillas y el auxiliar. */
const HASTA_AUXILIAR = 112;

const ladosDe = (i, desde, hasta) => (desde === hasta ? 'todos' : i === desde ? 'izq' : i === hasta ? 'der' : 'ninguno');

/** Un trozo seguido de casillas. x(i) da el centro de cada una. */
function dibujarCasillas(l, nombre, fila, { desde, hasta, x, y, tono, indice }) {
	for (let i = desde; i <= hasta; i++) {
		const dato = fila[i];
		l.casilla(`${nombre}[${i}]`, x(i), y, { w: W, h: H, lados: ladosDe(i, desde, hasta), tono: dato ? tono : 'vacio', indice: indice ? i : undefined, ladoIndice: indice });
		if (dato) {
			l.valor(dato, x(i), y, { w: W - 10, h: H - 10, texto: nombreDe(dato) });
		}
	}
}

function dibujarPunteros(l, m, casillaDe) {
	const { izq, finIzq, der, finDer } = m.mezcla ?? {};
	if (izq < finIzq) {
		l.puntero('izq', casillaDe(izq));
	}
	if (der < finDer) {
		l.puntero('der', casillaDe(der));
	}
}

/** Los nombres de las dos filas: a la izquierda o, en una pantalla estrecha, encima, para que los valores salgan más grandes. */
function nombrarFilas(l, n, ancho, yAuxiliar) {
	if (l.estrecho) {
		const x = -n * W / 2;
		l.rotulo('nombre.arreglo', x, -H / 2 - 34, 'Arreglo', { clase: 'titulo', ancla: 'inicio' });
		l.rotulo('nombre.auxiliar', x, yAuxiliar - H / 2 - 12, 'Auxiliar', { clase: 'titulo', ancla: 'inicio' });
		return;
	}
	const x = -ancho / 2 - 18;
	l.rotulo('nombre.arreglo', x, 0, 'Arreglo', { clase: 'titulo', ancla: 'fin' });
	l.rotulo('nombre.auxiliar', x, yAuxiliar, 'Auxiliar', { clase: 'titulo', ancla: 'fin' });
}

// ---- De arriba abajo --------------------------------------------------------------

/** Cada partición baja un nivel. Lo que ya está en orden vuelve a subir. */
export function dibujarArbol(l, m) {
	const n = m.casillas.length;
	const niveles = Math.ceil(Math.log2(n));
	const ancho = n * W + (2 ** niveles - 1) * HUECO;
	const enFila = i => (i - (n - 1) / 2) * W;
	// Por debajo del último nivel y de los punteros del penúltimo.
	const yAuxiliar = Math.max((niveles - 1) * NIVEL + HASTA_AUXILIAR, niveles * NIVEL + 64) + (l.estrecho ? 16 : 0);
	l.reserva('sitio', 0, yAuxiliar / 2, ancho, yAuxiliar);

	const casillaDe = new Map();
	const pintar = (tramo, nivel, corrido) => {
		const { desde, hasta, partes, enOrden } = tramo;
		const x = i => enFila(i) + corrido;
		const y = nivel * NIVEL;
		dibujarCasillas(l, `n${nivel}`, partes ? [] : m.casillas, { desde, hasta, x, y, tono: m.terminado ? 'c' : enOrden ? 'a' : 'normal', indice: nivel === 0 && 'arriba' });
		for (let i = desde; i <= hasta; i++) {
			casillaDe.set(i, `n${nivel}[${i}]`);
		}
		(partes || []).forEach((parte, k) => {
			// Así cada mitad queda centrada bajo el trozo del que sale.
			const separacion = HUECO * 2 ** (niveles - nivel - 2) * (k === 0 ? -1 : 1);
			const centro = enFila((parte.desde + parte.hasta) / 2) + corrido;
			l.linea(`baja${nivel + 1}.${parte.desde}`, centro, y + H / 2, centro + separacion, y + NIVEL - H / 2);
			pintar(parte, nivel + 1, corrido + separacion);
		});
	};
	pintar(m.raiz, 0, 0);
	dibujarPunteros(l, m, i => casillaDe.get(i));
	dibujarCasillas(l, 'aux', m.auxiliar, { desde: 0, hasta: n - 1, x: enFila, y: yAuxiliar, tono: 'a', indice: 'abajo' });
	nombrarFilas(l, n, ancho, yAuxiliar);
}

// ---- De abajo arriba --------------------------------------------------------------

/** El arreglo y el auxiliar, con un hueco entre tramo y tramo. */
export function dibujarTramos(l, m) {
	const n = m.casillas.length;
	const ancho = n * W + (n - 1) * HUECO;
	dibujarPorTramos(l, m, 'a', m.casillas, { tamano: m.tamano, y: 0, indice: 'arriba', tono: m.terminado ? 'c' : 'a' });
	dibujarPorTramos(l, m, 'aux', m.auxiliar, { tamano: 2 * m.tamano, y: HASTA_AUXILIAR, indice: 'abajo', tono: 'a' });
	dibujarPunteros(l, m, i => `a[${i}]`);
	l.reserva('sitio', 0, HASTA_AUXILIAR / 2, ancho, HASTA_AUXILIAR);
	nombrarFilas(l, n, ancho, HASTA_AUXILIAR);
	dibujarTamanos(l, m, -92);
}

function dibujarPorTramos(l, m, nombre, fila, { tamano, y, indice, tono }) {
	const n = fila.length;
	const huecos = Math.ceil(n / tamano) - 1;
	const x = i => (i - (n - 1) / 2) * W + (Math.floor(i / tamano) - huecos / 2) * HUECO;
	for (let desde = 0; desde < n; desde += tamano) {
		dibujarCasillas(l, nombre, fila, { desde, hasta: Math.min(desde + tamano, n) - 1, x, y, tono, indice });
	}
}

/** Cómo de largos son los tramos en cada vuelta: hechas en verde, la de ahora resaltada. */
function dibujarTamanos(l, m, y) {
	const vueltas = Math.ceil(Math.log2(m.casillas.length));
	const x = k => 40 + (k - (vueltas - 1) / 2) * 50;
	if (vueltas > 0) {
		l.rotulo('tamanos', x(0) - 36, y, 'Tramos de', { clase: 'titulo', ancla: 'fin' });
	}
	for (let k = 0; k < vueltas; k++) {
		const tamano = 2 ** k;
		const tono = tamano < m.tamano ? 'c' : tamano === m.tamano ? 'tinta' : 'vacio';
		l.casilla(`tamano${k}`, x(k), y, { w: 44, h: 32, texto: tamano, tono });
	}
}
