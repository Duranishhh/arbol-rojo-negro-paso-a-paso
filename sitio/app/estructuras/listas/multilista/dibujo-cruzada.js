// Una fila por alumno y una columna por asignatura. El nodo de una matrícula está
// en el cruce de las dos, y sus dos enlaces siguen la fila y la columna, cada uno
// con el color de su cabecera.

const ANCHO = 84;
const ALTO = 40;
const COLUMNA = 122;
const FILA = 82;
const CABECERA = 80;
// El campo de donde sale el enlace hacia abajo, contado desde el centro del nodo.
const BAJA = 6;

export function dibujarCruzada(l, m) {
	const x = j => (j + 1) * COLUMNA;
	const y = i => (i + 1) * FILA - 12;
	m.alumno.forEach((a, i) => {
		dibujarCabecera(l, a, 0, y(i), 'a');
		if (!a.primero) {
			l.rotulo(`${a.id}.nulo`, CABECERA / 2 + 8, y(i), 'nulo', { ancla: 'inicio' });
		}
	});
	m.asignatura.forEach((a, j) => {
		dibujarCabecera(l, a, x(j), 0, 'b');
		if (!a.primero) {
			l.rotulo(`${a.id}.nulo`, x(j), 29, 'nulo');
		}
	});

	const nodos = m.matriculas;
	nodos.forEach(n => l.ficha(n.id, x(n.asignatura), y(n.alumno), {
		h: ALTO, campos: [
			{ nombre: 'dato', texto: n.v, w: ANCHO - 48 },
			{ nombre: 'aba', enlace: true, nulo: !n.aba, w: 24 },
			{ nombre: 'der', enlace: true, nulo: !n.der, w: 24 }
		]
	}));
	// Un enlace señalado se pinta con el color de la señal, no con el de su cabecera.
	const enlazar = (id, de, desde, a, enFila) => a && l.arista(id, de, a.id, {
		...porDonde(m.moviendo, desde, a, enFila), tono: l.estados.has(id) ? 'normal' : enFila ? 'a' : 'b'
	});
	m.alumno.forEach(a => enlazar(`${a.id}.primero`, a.id, { alumno: a.orden, asignatura: -1 }, a.primero, true));
	m.asignatura.forEach(a => enlazar(`${a.id}.primero`, a.id, { alumno: -1, asignatura: a.orden }, a.primero, false));
	nodos.forEach(n => {
		enlazar(`${n.id}.der`, n.id, n, n.der, true);
		enlazar(`${n.id}.aba`, n.id, n, n.aba, false);
	});
	l.reserva('sitio', x(3), y(3), ANCHO, ALTO);
}

function dibujarCabecera(l, cabecera, x, y, tono) {
	l.nodo(cabecera.id, x, y, { texto: cabecera.v, forma: 'caja', w: CABECERA, h: 34, tono });
}

/**
 * Las flechas van rectas por su fila o su columna. Si por el camino hay un nodo
 * que no está en esa lista, lo rodean: por detrás parecería que pasan por él.
 */
function porDonde(suelto, de, a, enFila) {
	const [fijo, avanza] = enFila ? ['alumno', 'asignatura'] : ['asignatura', 'alumno'];
	const rodea = suelto && suelto !== de && suelto !== a && suelto[fijo] === a[fijo] && suelto[avanza] > de[avanza] && suelto[avanza] < a[avanza];
	const esCabecera = de[avanza] < 0;
	if (enFila) {
		return rodea
			? { ruta: 'sobre', puerto: esCabecera ? { lado: 'arriba', dx: 24 } : 'der', puertoFin: { lado: 'arriba', dx: -24 }, desvio: -14 }
			: { puerto: 'der', puertoFin: 'izq' };
	}
	return rodea
		? { ruta: 'der', puerto: { lado: 'der', dy: 11 }, puertoFin: { lado: 'der', dy: -11 }, desvio: -12 }
		: { puerto: esCabecera ? { lado: 'abajo', dx: BAJA } : 'aba', puertoFin: { lado: 'arriba', dx: BAJA } };
}
