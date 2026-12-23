import { MAXIMO } from './modelo.js';

// Dos columnas con la base abajo: a la izquierda, los valores; a la derecha, los
// apuntes, siempre en azul. Lo que llega o sale se ve encima, fuera de las casillas.

const CASILLA = { w: 70, h: 40 };
const DATO = { w: CASILLA.w - 10, h: CASILLA.h - 10 };
const ARRIBA = -(MAXIMO - 0.5) * CASILLA.h;
const ABAJO = CASILLA.h / 2;
const Y_FUERA = ARRIBA - 32;

/** Los pares van pegados: el valor y su apunte entran y salen juntos. */
export function dibujarPares(l, m) {
	const x = CASILLA.w / 2;
	dibujarColumna(l, 'valor', 'valor', -x, m.pila);
	dibujarColumna(l, 'apunte', 'apunte', x, m.apuntes, colorDeApunte(m));
	dibujarFuera(l, 'llega', m.llega, m.llega?.apunte, x);
	terminar(l, m, 'valor', 'apunte', x);
}

/** La auxiliar va aparte, y una línea une cada apunte con el valor del que es copia. */
export function dibujarAuxiliar(l, m) {
	const x = 100;
	dibujarColumna(l, 'pila', 'pila', -x, m.pila);
	dibujarColumna(l, 'auxiliar', 'auxiliar', x, m.apuntes, colorDeApunte(m));
	dibujarFuera(l, 'sale', m.sale, m.apunteQueSale, x);
	for (const apunte of [...m.apuntes, m.apunteQueSale].filter(Boolean)) {
		l.arista(`${apunte.id}.dueno`, apunte.id, apunte.dueno, { puerto: 'izq', puertoFin: 'der', tono: 'tenue', flecha: false });
	}
	terminar(l, m, 'pila', 'auxiliar', x);
}

/** Cuando se busca el menor a mano, los apuntes no cuentan. */
const colorDeApunte = m => (m.sinApuntes ? 'tenue' : 'a');

function dibujarColumna(l, nombre, titulo, x, datos, color) {
	const casillas = Array.from({ length: MAXIMO }, (_, i) => datos[i] || null);
	l.fila(nombre, casillas, { x, ...CASILLA, vertical: true, indices: false, tonoValor: () => color });
	l.rotulo(`nombre.${nombre}`, x, ABAJO + 18, titulo, { clase: 'titulo' });
}

/** El valor que llega o sale y, si ya lo tiene, su apunte. */
function dibujarFuera(l, papel, dato, apunte, x) {
	if (dato) {
		l.valor(dato, -x, Y_FUERA, DATO);
		l.rotulo('papel', -x - CASILLA.w / 2 - 8, Y_FUERA, papel, { ancla: 'fin' });
	}
	if (apunte) {
		l.valor(apunte, x, Y_FUERA, { ...DATO, tono: 'a' });
	}
}

/** Los dos punteros, cuántos apuntes hay y un sitio fijo para que el dibujo no salte. */
function terminar(l, m, izquierda, derecha, x) {
	if (m.pila.length > 0) {
		l.puntero('cima', `${izquierda}[${m.pila.length - 1}]`, { fijo: true, lado: 'izq' });
	}
	if (m.apuntes.length > 0 && !m.sinApuntes) {
		l.puntero('mínimo', `${derecha}[${m.apuntes.length - 1}]`, { fijo: true, lado: 'der' });
	}
	l.rotulo('cuenta', 0, ABAJO + 44, `Valores: ${m.pila.length} · Apuntes: ${m.apuntes.length}`);
	const [y1, y2] = [Y_FUERA - 26, ABAJO + 54];
	l.reserva('sitio', 0, (y1 + y2) / 2, 2 * (x + CASILLA.w / 2 + 100), y2 - y1);
}
