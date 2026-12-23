import { mostrar } from '../../../nucleo/textos.js';
import { nombreDe } from '../ordenacion-simple/modelo.js';

const ANCHO = 56;
const BARRA = 36;
const ALTO_MAYOR = 150;
const ALTO_MENOR = 14;
const CASILLA = 32;
/** Pie de las casillas: desde ahí crece la pila hacia arriba. */
const SUELO = CASILLA + 1;
const PENDIENTE = { w: 84, h: 32, paso: 36 };

/** Reparto de Lomuto: las dos zonas crecen juntas hacia la derecha. */
const LOMUTO = { yZonas: 68, deZonas: p => ['menores', `${p} o más`] };
/** Reparto de Hoare: las zonas crecen desde los extremos; los punteros van debajo. */
const HOARE = { yZonas: 112, deZonas: p => [`${p} o menos`, `${p} o más`] };

const conPila = (reparto, dibujarPila) => (l, m) => {
	dibujarBarras(l, m, reparto);
	dibujarPila(l, m, reparto);
};
export const dibujarLomuto = conPila(LOMUTO, dibujarPilaAlLado);
export const dibujarHoare = conPila(HOARE, dibujarPilaAlLado);
/** Para pantallas estrechas: la pila tumbada, bajo las barras. */
export const dibujarLomutoEstrecho = conPila(LOMUTO, dibujarPilaDebajo);
export const dibujarHoareEstrecho = conPila(HOARE, dibujarPilaDebajo);

const anchoDe = m => m.casillas.length * ANCHO;

function dibujarBarras(l, m, { yZonas, deZonas }) {
	const n = m.casillas.length;
	const x = i => (i - (n - 1) / 2) * ANCHO;
	const mayor = Math.max(1, ...m.casillas.map(d => d.v));
	const alto = v => ALTO_MENOR + (ALTO_MAYOR - ALTO_MENOR) * Math.max(0, v) / mayor;

	m.casillas.forEach((dato, i) => {
		const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		const tono = tonoDe(m, i);
		l.casilla(`a[${i}]`, x(i), CASILLA / 2 + 1, { w: ANCHO, h: CASILLA, indice: i, lados, tono: tono ?? 'normal' });
		// Lo que ahora no cuenta se apaga; lo que está en juego y sin mirar, en gris.
		l.barra(dato, x(i), 0, { w: BARRA, alto: alto(dato.v), texto: nombreDe(dato), tono: tono ?? (m.tramo && !dentro(m.tramo, i) ? 'vacio' : 'normal') });
	});
	if (m.pivote) {
		const y = -alto(m.pivote.v);
		l.linea('nivel', x(m.tramo.desde) - ANCHO / 2, y, x(m.tramo.hasta) + ANCHO / 2, y, { trazo: 'discontinuo' });
		l.puntero('pivote', m.pivote.id, { lado: 'arriba' });
		const [abajo, arriba] = deZonas(mostrar(m.pivote.v));
		dibujarZona(l, 'pequenos', m.pequenos, x, yZonas, abajo);
		// Con una sola casilla, su nombre se arrima a la izquierda para no pegarse al de al lado.
		const unaSola = m.grandes?.desde === m.grandes?.hasta;
		dibujarZona(l, 'grandes', m.grandes, x, yZonas, arriba, unaSola ? 'inicio' : 'medio');
	}
	dibujarPunteros(l, m, x);
	l.reserva('sitio', 0, (yZonas + 26 - ALTO_MAYOR - 42) / 2, anchoDe(m), yZonas + 26 + ALTO_MAYOR + 42);
}

const dentro = (zona, i) => Boolean(zona) && i >= zona.desde && i <= zona.hasta;

function tonoDe(m, i) {
	if (m.definitivos[i]) {
		return 'c';
	}
	if (m.casillas[i] === m.pivote && !dentro(m.pequenos, i) && !dentro(m.grandes, i)) {
		return 'd';
	}
	return dentro(m.pequenos, i) ? 'a' : dentro(m.grandes, i) ? 'b' : undefined;
}

function dibujarPunteros(l, m, x) {
	const juntos = m.izq !== null && m.izq === m.der;
	[['izq', -21], ['der', 21]].forEach(([lado, corrido]) => {
		if (m[lado] === null) {
			return;
		}
		if (juntos) {
			// En la misma casilla, uno al lado del otro. El ancla baja hasta pasar la posición.
			l.ancla(`pie.${lado}`, x(m[lado]) + corrido, SUELO + 9, 0, 18);
		}
		l.puntero(lado, juntos ? `pie.${lado}` : `a[${m[lado]}]`, { lado: 'abajo' });
	});
}

function dibujarZona(l, nombre, zona, x, y, texto, ancla) {
	if (zona && zona.hasta >= zona.desde) {
		l.tramo(nombre, x(zona.desde) - ANCHO / 2 + 5, x(zona.hasta) + ANCHO / 2 - 5, y, texto, { lado: 'abajo', ancla });
	}
}

// Los tramos que esperan. El último que se apunta queda en la cima y es el primero en salir.

function dibujarPilaAlLado(l, m) {
	const x = anchoDe(m) / 2 + 40 + PENDIENTE.w / 2;
	const sitio = Math.max(3, m.casillas.length >> 1);
	const techo = SUELO - sitio * PENDIENTE.paso;
	l.rotulo('pendientes', x, techo - 14, 'Pendientes', { clase: 'titulo' });
	l.reserva('sitio.pendientes', x + 30, (techo + SUELO) / 2, PENDIENTE.w + 60, SUELO - techo);
	l.linea('suelo', x - PENDIENTE.w / 2 - 8, SUELO + 2, x + PENDIENTE.w / 2 + 8, SUELO + 2);
	if (m.pendientes.length === 0) {
		l.rotulo('sin.pendientes', x, SUELO - 16, 'ninguno');
	}
	m.pendientes.forEach((t, i) => dibujarPendiente(l, t, x, SUELO - 2 - (i + 0.5) * PENDIENTE.paso));
	l.puntero('cima', m.pendientes.at(-1)?.id, { fijo: true, lado: 'der' });
}

function dibujarPilaDebajo(l, m, { yZonas }) {
	const izquierda = -Math.max(anchoDe(m), 336) / 2;
	const y = yZonas + 84;
	l.rotulo('pendientes', izquierda, y - 32, 'Pendientes', { clase: 'titulo', ancla: 'inicio' });
	l.reserva('sitio.pendientes', 0, y, -2 * izquierda, PENDIENTE.h);
	l.linea('suelo', izquierda, y - 22, izquierda, y + 22);
	if (m.pendientes.length === 0) {
		l.rotulo('sin.pendientes', izquierda + 14, y, 'ninguno', { ancla: 'inicio' });
	}
	m.pendientes.forEach((t, i) => dibujarPendiente(l, t, izquierda + 6 + PENDIENTE.w / 2 + i * (PENDIENTE.w + 4), y));
	l.puntero('cima', m.pendientes.at(-1)?.id, { fijo: true, lado: 'der' });
}

const dibujarPendiente = (l, t, x, y) => l.casilla(t.id, x, y, { w: PENDIENTE.w, h: PENDIENTE.h, texto: `de ${t.desde} a ${t.hasta}` });
