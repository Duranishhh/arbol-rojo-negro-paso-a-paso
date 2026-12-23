// Arriba, los valores; debajo, una fila por cada tamaño de bloque. Cada casilla
// está en la columna donde empieza su bloque, y por eso las filas se acortan
// como una escalera: los últimos bloques ya no caben. Los corchetes de encima
// dicen qué valores cubre cada bloque.

const ANCHO = 52;
const ALTO = 42;
const SALTO = 70;
const PISO = 34;

export function dibujarTabla(l, m) {
	const n = m.valores.length;
	const xDe = i => (i - (n - 1) / 2) * ANCHO;
	const izquierda = xDe(0) - ANCHO / 2;
	const derecha = xDe(n - 1) + ANCHO / 2;

	m.filas.forEach((fila, k) => dibujarFila(l, fila, k, { xDe, izquierda, apagada: m.apagada && k > 0 }));
	dibujarUnion(l, m.union);
	for (const { id, desde, hasta, texto, piso } of m.corchetes) {
		l.tramo(`corchete.${id}`, xDe(desde) - ANCHO / 2 + 3, xDe(hasta) + ANCHO / 2 - 3, -ALTO / 2 - 28 - piso * PISO, texto);
	}
	if (m.operacion) {
		const abajo = (m.filas.length - 1) * SALTO;
		dibujarOperacion(l, m.operacion, l.estrecho
			? { x: -100, y: abajo + 76, dx: 100, dy: 0 }
			: { x: derecha + 80, y: Math.max(0, abajo / 2 - SALTO), dx: 0, dy: SALTO });
	}
}

function dibujarFila(l, fila, k, { xDe, izquierda, apagada }) {
	const y = k * SALTO;
	const largo = 2 ** k;
	l.rotulo(`fila${k}`, izquierda - 14, y, l.estrecho ? `de ${largo}` : `bloques de ${largo}`, { ancla: 'fin' });
	fila.forEach((dato, i) => {
		const indice = k === 0 ? { indice: i, ladoIndice: 'arriba' } : {};
		l.casilla(`t[${k},${i}]`, xDe(i), y, { w: ANCHO, h: ALTO, ...indice, lados: ladosDe(i, fila.length), tono: dato ? 'normal' : 'vacio' });
		if (dato) {
			l.valor(dato, xDe(i), y, { w: ANCHO - 12, h: ALTO - 12, tono: apagada ? 'tenue' : 'normal' });
		}
	});
}

const ladosDe = (i, n) => (n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');

function dibujarUnion(l, union) {
	if (!union) {
		return;
	}
	const [k, i] = union.a;
	union.de.forEach(([fila, columna], cual) => {
		l.arista(`union${cual}`, `t[${fila},${columna}]`, `t[${k},${i}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	});
}

/** Lo que dicen los dos bloques y lo que sale de ellos. Lo que falta es un «?». */
function dibujarOperacion(l, { partes, total, pie }, { x, y, dx, dy }) {
	[...partes, { dato: total, pie }].forEach((parte, i) => {
		const [cx, cy] = [x + i * dx, y + i * dy];
		l.casilla(`op[${i}]`, cx, cy, { w: 56, h: 38, tono: parte.dato ? 'normal' : 'vacio', texto: parte.dato ? undefined : '?' });
		l.rotulo(`op[${i}].pie`, cx, cy + 30, parte.pie);
		if (parte.dato) {
			l.valor(parte.dato, cx, cy, { w: 44, h: 28 });
		}
	});
}
