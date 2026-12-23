import { BITS, enBinario } from './modelo.js';

const PASO_X = 156;
const PASO_Y = 176;
// En pantallas estrechas la lista se parte en renglones y los nodos se acercan.
const PASO_X_ESTRECHO = 138;
const POR_RENGLON = 4;
const ANCHO_CAMPO = 60;
const BIT = 32;

export function dibujar(l, m) {
	dibujarNodos(l, m);
	if (m.calculo) {
		l.grupo('cuenta', tituloDe(m.calculo), g => dibujarCuenta(g, m.calculo), { separacion: 36 });
	}
	if (m.parejas) {
		l.grupo('parejas', 'Posibles parejas de vecinos', g => dibujarParejas(g, m.parejas), { separacion: 36 });
	}
}

function dibujarNodos(l, m) {
	const nodos = m.fila || m.nodos;
	if (nodos.length === 0) {
		dibujarExtremosVacios(l, 0);
		return;
	}
	const pasoX = l.estrecho ? PASO_X_ESTRECHO : PASO_X;
	const porRenglon = l.estrecho ? POR_RENGLON : nodos.length;
	nodos.forEach((n, i) => dibujarNodo(l, m, n, (i % porRenglon) * pasoX, Math.floor(i / porRenglon) * PASO_Y));
	if (m.salto) {
		// No es un enlace guardado: solo existe mientras se hace la cuenta.
		l.arista('salto', m.salto.de.id, m.salto.a.id, { trazo: 'discontinuo', estado: 'activo' });
	}
	if (m.cabeza === 0) {
		// El único nodo aún no está en la lista, o acaba de salir de ella.
		dibujarExtremosVacios(l, 2 * pasoX);
	}
	const sitio = direccion => (m.memoria[direccion] ? `${m.memoria[direccion].id}.sitio` : null);
	l.puntero('cabeza', sitio(m.cabeza), { fijo: true });
	l.puntero('cola', sitio(m.cola), { fijo: true });
	l.puntero('anterior', sitio(m.anterior));
	l.puntero('actual', sitio(m.actual));
}

/** La cabeza y la cola de una lista vacía: las dos guardan un 0. */
function dibujarExtremosVacios(l, x) {
	l.nulo('vacia', x, 0, { texto: '0' });
	l.puntero('cabeza', 'vacia', { fijo: true, lado: 'izq' });
	l.puntero('cola', 'vacia', { fijo: true, lado: 'der' });
}

function dibujarNodo(l, m, n, x, y) {
	l.ficha(n.id, x, y, {
		campos: [{ nombre: 'dato', texto: n.v }, { nombre: 'campo', texto: enBinario(n.campo), w: ANCHO_CAMPO, grande: true }],
		tono: m.fuera === n ? 'tenue' : 'normal'
	});
	l.rotulo(`${n.id}.dir`, x, y - 38, `${n.dir} = ${enBinario(n.dir)}`, { clase: 'dato' });
	// Los punteros señalan el nodo junto con su dirección, sin taparla.
	l.ancla(`${n.id}.sitio`, x, y - 13, 104, 72);
}

const tituloDe = calculo => (calculo.operandos.length === 2 ? 'O exclusivo: 1 si los bits son distintos' : 'O exclusivo: 1 si hay un número impar de unos');

/** Los números, uno debajo de otro, como en una suma. */
function dibujarCuenta(l, { operandos, resultado }) {
	operandos.forEach((o, i) => dibujarNumero(l, `op${i}`, o, i * (BIT + 4)));
	const y = operandos.length * (BIT + 4) + 10;
	l.linea('raya', -BIT / 2, y - BIT / 2 - 7, (BITS - 0.5) * BIT, y - BIT / 2 - 7);
	dibujarNumero(l, 'res', resultado, y);
}

function dibujarNumero(l, nombre, { que, n }, y) {
	l.rotulo(`${nombre}.que`, -BIT / 2 - 12, y, que, { ancla: 'fin' });
	[...enBinario(n)].forEach((bit, i) => {
		l.casilla(`${nombre}[${i}]`, i * BIT, y, { w: BIT, h: BIT, texto: bit, tono: bit === '1' ? 'a' : 'normal' });
	});
	l.rotulo(`${nombre}.n`, (BITS - 0.5) * BIT + 12, y, `= ${n}`, { ancla: 'inicio', clase: 'mono' });
}

function dibujarParejas(l, parejas) {
	const columnas = 4;
	parejas.forEach(([a, b], i) => {
		l.casilla(`pareja[${i}]`, (i % columnas) * 86, Math.floor(i / columnas) * 42, { w: 80, h: 36, texto: `${a} y ${b}` });
	});
}
