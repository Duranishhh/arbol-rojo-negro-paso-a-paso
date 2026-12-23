import { nombreDe } from '../../_comun/ordenacion.js';

export const ANCHO = 56;
const ALTO_MAYOR = 150;
const ALTO_MENOR = 14;
const EN_ALTO = 40;
const CASILLA = 32;
const Y_TRAMO = 68;

export const posicionX = (i, n) => (i - (n - 1) / 2) * ANCHO;

/** Una barra por valor, de pie sobre su casilla. La que está en alto flota sobre el hueco. */
export function dibujarBarras(l, m, tonoDe) {
	const n = m.casillas.length;
	const mayor = Math.max(1, ...m.casillas.map(d => d?.v ?? 0), m.mano?.dato.v ?? 0);
	const alto = v => ALTO_MENOR + (ALTO_MAYOR - ALTO_MENOR) * Math.max(0, v) / mayor;
	const barra = (dato, i, y) => l.barra(dato, posicionX(i, n), y, { w: 36, alto: alto(dato.v), texto: nombreDe(dato) });
	m.casillas.forEach((dato, i) => {
		const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		l.casilla(`a[${i}]`, posicionX(i, n), CASILLA / 2 + 1, { w: ANCHO, h: CASILLA, indice: i, lados, tono: tonoDe(i) });
		if (dato) {
			barra(dato, i, 0);
		}
	});
	if (m.mano) {
		barra(m.mano.dato, m.mano.sobre, -EN_ALTO);
	}
}

/** Corchete bajo las casillas, de la posición «desde» a la «hasta». */
export function dibujarTramo(l, m, desde, hasta, texto) {
	const n = m.casillas.length;
	l.tramo('tramo', posicionX(desde, n) - ANCHO / 2 + 4, posicionX(hasta, n) + ANCHO / 2 - 4, Y_TRAMO, texto, { lado: 'abajo' });
}

/** Inserción: el tramo está ordenado, pero todavía puede entrar alguien en medio. */
export function dibujarInsercion(l, m) {
	const tono = m.terminado ? 'c' : 'a';
	dibujarBarras(l, m, i => (m.terminado || i < m.ordenados ? tono : 'normal'));
	if (m.terminado) {
		dibujarTramo(l, m, 0, m.casillas.length - 1, 'todo ordenado');
	}
	else if (m.ordenados > 0) {
		dibujarTramo(l, m, 0, m.ordenados - 1, 'ordenados entre sí');
	}
}

/** Selección y burbuja: lo que entra en el tramo ya no se vuelve a mover. */
const dibujarDefinitivo = porLaDerecha => (l, m) => {
	const n = m.casillas.length;
	const listos = m.terminado ? n : m.ordenados;
	const [desde, hasta] = porLaDerecha ? [n - listos, n - 1] : [0, listos - 1];
	dibujarBarras(l, m, i => (i >= desde && i <= hasta ? 'c' : 'normal'));
	if (listos > 0) {
		dibujarTramo(l, m, desde, hasta, m.terminado ? 'todo ordenado' : 'en su sitio definitivo');
	}
	if (m.menor) {
		l.puntero('menor', m.menor.id, { lado: 'arriba' });
	}
};

export const dibujarSeleccion = dibujarDefinitivo(false);
export const dibujarBurbuja = dibujarDefinitivo(true);
