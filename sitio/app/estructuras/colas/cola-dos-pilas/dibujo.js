import { mostrar } from '../../../nucleo/textos.js';
import { MAXIMO, GASTOS_VISIBLES } from './modelo.js';

// Siempre lo mismo: por dentro (las dos piezas), desde fuera (lo que ve quien la
// usa) y una gráfica con lo que ha costado cada operación.

const rellenar = datos => Array.from({ length: MAXIMO }, (_, i) => datos[i] || null);
const susMovimientos = (_, dato) => dato.movimientos;

// ---- Cola con dos pilas -------------------------------------------------------

const PLATO = { w: 84, h: 36 };
const X_PILA = { entrada: -64, salida: 64 };
const ALTO_PILA = MAXIMO * PLATO.h;

export function dibujarCola(l, m) {
	l.grupo('dentro', 'Por dentro', g => dibujarPilas(g, m));
	l.grupo('lado', null, lado => {
		lado.grupo('fuera', 'Desde fuera: una cola', g => dibujarColaVista(g, m.desdeFuera));
		lado.grupo('gastos', null, g => dibujarGastos(g, m, 4 * MAXIMO), { separacion: 26, alinear: 'inicio' });
	}, { donde: 'derecha', separacion: 40 });
}

/** Solo las dos pilas: en el móvil, con todo a la vez, no se leería nada. */
export function dibujarSoloPilas(l, m) {
	l.grupo('dentro', null, g => dibujarPilas(g, m));
}

function dibujarPilas(l, m) {
	for (const [nombre, lado] of [['entrada', 'izq'], ['salida', 'der']]) {
		const x = X_PILA[nombre];
		const pila = m[nombre];
		l.fila(nombre, rellenar(pila), { x, vertical: true, indices: false, ...PLATO, insignia: susMovimientos });
		l.rotulo(`nombre.${nombre}`, x, PLATO.h / 2 + 18, nombre, { clase: 'titulo' });
		senalarCima(l, `cima.${nombre}`, x, pila.length, lado);
	}
	const arriba = PLATO.h / 2 - ALTO_PILA;
	if (m.sale) {
		l.valor(m.sale, X_PILA.salida, arriba - 28, { insignia: m.sale.movimientos });
		l.rotulo('sale', X_PILA.salida + 34, arriba - 28, 'sale', { ancla: 'inicio' });
	}
	l.rotulo('leyenda', 0, PLATO.h / 2 + 40, 'El número pequeño: movimientos de cada dato');
	reservar(l, -176, arriba - 48, 176, PLATO.h / 2 + 48);
}

/** El puntero se ancla a la cima, y no a su casilla, para quedar igual de cerca por los dos lados. */
function senalarCima(l, nombre, x, cuantos, lado) {
	if (cuantos > 0) {
		l.ancla(`tope.${nombre}`, x, -(cuantos - 1) * PLATO.h, PLATO.w, PLATO.h);
		l.puntero(nombre, `tope.${nombre}`, { fijo: true, lado, texto: 'cima' });
	}
}

/** La cola que se consigue, sin decir cómo: del frente, a la izquierda, al final. */
function dibujarColaVista(l, datos) {
	const { x1, x2 } = l.fila('c', rellenar(datos), { w: 54, h: 44, indices: false });
	if (datos.length > 0) {
		l.puntero('frente', 'c[0]', { fijo: true });
		l.puntero('final', `c[${datos.length - 1}]`, { fijo: true });
	}
	reservar(l, x1, -92, x2, 22);
}

// ---- Pila con dos colas -------------------------------------------------------

const CASILLA = { w: 50, h: 44 };
const Y_COLA = { A: 0, B: 96 };

export function dibujarPila(l, m) {
	l.grupo('lado', null, lado => {
		lado.grupo('dentro', 'Por dentro', g => dibujarColas(g, m));
		lado.grupo('gastos', null, g => dibujarGastos(g, m, 2 * MAXIMO), { separacion: 22, alinear: 'inicio' });
	});
	l.grupo('fuera', 'Desde fuera: una pila', g => dibujarPilaVista(g, m.desdeFuera), { donde: 'derecha', separacion: 40 });
}

export function dibujarSoloColas(l, m) {
	l.grupo('dentro', null, g => dibujarColas(g, m));
}

function dibujarColas(l, m) {
	const mitad = MAXIMO * CASILLA.w / 2;
	for (const nombre of ['A', 'B']) {
		const y = Y_COLA[nombre];
		const datos = m.colas[nombre];
		const huecos = nombre === m.enUso ? m.salidos : 0;
		const { x2 } = l.fila(nombre, rellenar([...Array(huecos).fill(null), ...datos]), { y, indices: false, ...CASILLA, insignia: susMovimientos });
		l.rotulo(`nombre.${nombre}`, x2 + 14, y, `cola ${nombre}`, { clase: 'titulo', ancla: 'inicio' });
		l.ancla(`uso.${nombre}`, x2 + 34, y + CASILLA.h / 2 - 8);
		if (datos.length > 0) {
			l.puntero(`frente.${nombre}`, `${nombre}[${huecos}]`, { fijo: true, texto: 'frente' });
		}
	}
	l.puntero('en uso', `uso.${m.enUso}`, { lado: 'abajo' });
	if (m.sale) {
		l.valor(m.sale, -mitad - 34, Y_COLA[m.enUso], { insignia: m.sale.movimientos });
		l.rotulo('sale', -mitad - 34, Y_COLA[m.enUso] - 33, 'sale');
	}
	l.rotulo('leyenda', 0, Y_COLA.B + 46, 'El número pequeño: movimientos de cada dato');
	reservar(l, -mitad - 60, -72, mitad + 72, Y_COLA.B + 54);
}

function dibujarPilaVista(l, datos) {
	l.fila('p', rellenar(datos), { vertical: true, indices: false, ...PLATO });
	senalarCima(l, 'cima', 0, datos.length, 'izq');
	reservar(l, -112, PLATO.h / 2 - ALTO_PILA, 52, PLATO.h / 2);
}

// ---- La gráfica ---------------------------------------------------------------

const BARRA = { w: 22, paso: 30, porMovimiento: 4.5 };

/** Una barra por operación, la más reciente a la derecha. «tope» es lo más que puede gastar una. */
function dibujarGastos(l, m, tope) {
	m.gastos.forEach((gasto, i) => {
		l.barra(gasto, BARRA.w / 2 + i * BARRA.paso, 0, {
			w: BARRA.w, alto: Math.max(2, gasto.v * BARRA.porMovimiento), estado: i === m.gastos.length - 1 ? 'activo' : undefined
		});
	});
	l.linea('suelo', 0, 1, GASTOS_VISIBLES * BARRA.paso, 1, { tono: 'tenue' });
	l.rotulo('titulo', 0, 38, 'Movimientos de cada operación', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('media', 0, 58, m.hechas ? `Media desde el principio: ${mostrar(m.total / m.hechas)}` : 'Todavía no se ha hecho ninguna', { ancla: 'inicio' });
	reservar(l, 0, -tope * BARRA.porMovimiento, GASTOS_VISIBLES * BARRA.paso, 66);
}

/** Dos esquinas invisibles que fijan el encuadre, para que el dibujo no salte de una operación a otra. */
function reservar(l, x1, y1, x2, y2) {
	l.rotulo('esquina1', x1, y1, '');
	l.rotulo('esquina2', x2, y2, '');
}
