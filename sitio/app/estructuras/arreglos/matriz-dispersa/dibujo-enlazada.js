// Cada nodo está en el sitio que tendría en la matriz: sus enlaces siguen la fila
// hacia la derecha y la columna hacia abajo, saltando por encima de los ceros.

import { dibujarMatriz, dibujarCuenta } from './dibujo.js';

const ANCHO = 76;
const ALTO = 34;
const COLUMNA = 96;
const FILA = 74;
const CABECERA = 30;
const ENLACE = 20;
// Aquí el color distingue filas de columnas, así que la matriz va sin colores.
const MATRIZ = { w: 34, h: 30, tono: () => 'normal' };
// El campo de donde sale el enlace hacia abajo, contado desde el centro del nodo.
const BAJA = ANCHO / 2 - 1.5 * ENLACE;

/** La matriz a la izquierda y las listas a la derecha. */
export function dibujarLasDos(l, m) {
	dibujarListas(l, m);
	l.grupo('matriz', null, g => {
		dibujarMatriz(g, m, MATRIZ);
		dibujarCuenta(g, m, 0, m.filas * MATRIZ.h + 34);
	}, { donde: 'izquierda', separacion: 44 });
}

/** La matriz encima: para pantallas estrechas. */
export function dibujarApilada(l, m) {
	dibujarListas(l, m);
	l.grupo('matriz', null, g => {
		dibujarMatriz(g, m, MATRIZ);
		dibujarCuenta(g, m, m.columnas * MATRIZ.w + 30, 24);
	}, { donde: 'arriba', separacion: 34 });
}

function dibujarListas(l, m) {
	const x = c => (c + 1) * COLUMNA - 14;
	const y = f => (f + 1) * FILA - 8;
	m.fila.forEach((cab, f) => dibujarCabecera(l, cab, f, 0, y(f), 'a', [CABECERA / 2 + 8, 0, 'inicio']));
	m.columna.forEach((cab, c) => dibujarCabecera(l, cab, c, x(c), 0, 'b', [0, 24, 'medio']));

	const nodos = m.nodos;
	nodos.forEach(n => l.ficha(n.id, x(n.columna), y(n.fila), {
		h: ALTO, desde: n.desde && `/matriz/${n.desde}`, campos: [
			{ nombre: 'dato', texto: n.v, w: ANCHO - 2 * ENLACE },
			{ nombre: 'aba', enlace: true, nulo: !n.aba, w: ENLACE },
			{ nombre: 'der', enlace: true, nulo: !n.der, w: ENLACE }
		]
	}));
	const enlazar = (id, de, desde, a, enFila) => a && l.arista(id, de, a.id, {
		...porDonde(m.moviendo, desde, a, enFila), tono: l.estados.has(id) ? 'normal' : enFila ? 'a' : 'b'
	});
	m.fila.forEach((cab, fila) => enlazar(`${cab.id}.primero`, cab.id, { fila, columna: -1 }, cab.primero, true));
	m.columna.forEach((cab, columna) => enlazar(`${cab.id}.primero`, cab.id, { fila: -1, columna }, cab.primero, false));
	nodos.forEach(n => {
		enlazar(`${n.id}.der`, n.id, n, n.der, true);
		enlazar(`${n.id}.aba`, n.id, n, n.aba, false);
	});
	l.reserva('sitio', x(m.columnas - 1), y(m.filas - 1), ANCHO, ALTO);
}

/** El número de la fila o de la columna, con el enlace al primero de su lista. */
function dibujarCabecera(l, cabecera, numero, x, y, tono, [dx, dy, ancla]) {
	l.nodo(cabecera.id, x, y, { texto: numero, forma: 'caja', w: CABECERA, h: CABECERA, tono });
	if (!cabecera.primero) {
		l.rotulo(`${cabecera.id}.nulo`, x + dx, y + dy, 'nulo', { ancla });
	}
}

/**
 * Las flechas van rectas por su fila o su columna. Si por el camino hay un nodo
 * que no está en esa lista, lo rodean: por detrás parecería que pasan por él.
 */
function porDonde(suelto, de, a, enFila) {
	const [fijo, avanza] = enFila ? ['fila', 'columna'] : ['columna', 'fila'];
	const rodea = suelto && suelto !== de && suelto !== a && suelto[fijo] === a[fijo] && suelto[avanza] > de[avanza] && suelto[avanza] < a[avanza];
	const esCabecera = de[avanza] < 0;
	if (enFila) {
		return rodea
			? { ruta: 'sobre', puerto: esCabecera ? 'arriba' : 'der', puertoFin: { lado: 'arriba', dx: -20 }, desvio: -18 }
			: { puerto: 'der', puertoFin: 'izq' };
	}
	return rodea
		? { ruta: 'der', puerto: { lado: 'der', dy: 9 }, puertoFin: { lado: 'der', dy: -9 }, desvio: -18 }
		: { puerto: esCabecera ? { lado: 'abajo', dx: BAJA } : 'aba', puertoFin: { lado: 'arriba', dx: BAJA } };
}
