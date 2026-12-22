const PASO = 122;

export function dibujar(l, m) {
	const nodos = m.fila || m.nodos;
	const fila = m.centinela ? [m.centinela, ...nodos] : nodos;
	const suelto = m.suelto?.nodo;
	const vuelve = quienesVuelven(fila);
	const { x2, centro } = l.lista(fila, {
		// Con la lista vacía, el nodo suelto queda justo encima del nulo.
		x: fila.length === 0 ? -PASO / 2 : 0,
		sueltos: suelto ? [m.suelto] : [],
		sig: n => (vuelve(n) ? undefined : n.sig),
		campo: n => ({ texto: n === m.centinela ? '' : n.v }),
		tono: n => (n === m.centinela ? 'tenue' : undefined),
		pie: n => (m.verPosiciones && nodos.includes(n) ? nodos.indexOf(n) : undefined)
	});
	[...fila, suelto].filter(vuelve).forEach(n => enlazarAtras(l, n));
	if (m.centinela) {
		l.rotulo('rotulo', centro(m.centinela), -40, 'centinela');
	}
	if (!m.cabeza || m.cola === null) {
		l.nulo('vacia', m.cabeza ? x2 + 48 : 0, 0, { texto: 'nulo' });
	}
	senalar(l, m, fila, suelto);
}

/** Los nodos cuyo enlace lleva hacia atrás o a sí mismo. Solo pasa a mitad de una operación. */
function quienesVuelven(fila) {
	const sitio = new Map(fila.map((n, i) => [n, i]));
	return n => Boolean(n?.sig) && (n.sig === n || sitio.get(n.sig) < sitio.get(n));
}

/** Sale por encima de la casilla del enlace, para que se siga viendo de dónde nace. */
function enlazarAtras(l, n) {
	const id = `${n.id}.sig`;
	if (n.sig === n) {
		l.arista(id, n.id, n.id, { ruta: 'sobre', puerto: 'sig', puertoFin: { lado: 'arriba', dx: -12 } });
		// Los enlaces no cuentan para encuadrar: sin este sitio, el lazo se cortaría.
		l.reserva('lazo', 0, -170, 10, 10);
		return;
	}
	l.arista(id, n.id, n.sig.id, { ruta: 'arco', curva: 0.27, puerto: { campo: 'sig', dy: -22 }, puertoFin: 'der' });
}

/** Los punteros de la lista van por fuera de la fila; los de la operación, por debajo. */
function senalar(l, m, fila, suelto) {
	const [primero, ultimo] = [fila[0], fila.at(-1)];
	const { cabeza, cola } = m;
	l.puntero('cabeza', cabeza?.id ?? 'vacia', { fijo: true, lado: cabeza && cabeza !== primero && cabeza === ultimo ? 'der' : 'izq' });
	if (cola !== undefined) {
		const porFuera = !cola || cola === ultimo || cola === suelto;
		l.puntero('cola', cola?.id ?? 'vacia', { fijo: true, lado: porFuera ? 'der' : 'arriba' });
	}
	l.puntero('anterior', m.anterior?.id);
	l.puntero('actual', m.actual?.id);
	l.puntero('siguiente', m.siguiente?.id);
}
