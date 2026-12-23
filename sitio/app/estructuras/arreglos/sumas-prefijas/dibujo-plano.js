import { dibujarOperacion } from './dibujo.js';

// A la izquierda los valores y a la derecha sus sumas, con una fila y una columna
// de más. Debajo, la cuenta de las cuatro esquinas.

const VALOR = { w: 42, h: 38 };
const SUMA = { w: 48, h: 38 };
const HUECO = 92;

export function dibujarPlano(l, m) {
	const [anchoValores, anchoSumas] = [m.columnas * VALOR.w, (m.columnas + 1) * SUMA.w];
	const izquierda = -(anchoValores + HUECO + anchoSumas) / 2;
	const alto = (m.filas + 1) * SUMA.h;
	// Las dos tablas se apoyan abajo, a la misma altura.
	dibujarTabla(l, 'v', 'Valores', m.valores, VALOR, izquierda + anchoValores / 2, (alto - m.filas * VALOR.h) / 2, () => 'normal');
	dibujarTabla(l, 's', 'Sumas', m.sumas, SUMA, izquierda + anchoValores + HUECO + anchoSumas / 2, 0, (f, c) => (f === 0 || c === 0 ? 'vacio' : 'normal'));
	if (m.operacion) {
		dibujarOperacion(l, 0, alto / 2 + 52, m.operacion);
	}
}

function dibujarTabla(l, nombre, titulo, tabla, { w, h }, x, y, tono) {
	const [filas, columnas] = [tabla.length, tabla[0].length];
	l.matriz(nombre, filas, columnas, (f, c) => ({ dato: tabla[f][c], tono: tabla[f][c] ? tono(f, c) : 'vacio' }), { x, y, w, h, cabFilas: f => f, cabColumnas: c => c });
	l.rotulo(`${nombre}.titulo`, x - columnas * w / 2, y - filas * h / 2 - 38, titulo, { clase: 'titulo', ancla: 'inicio' });
}
