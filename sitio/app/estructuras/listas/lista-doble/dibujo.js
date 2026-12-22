export function dibujar(l, m) {
	const nodos = m.fila || m.nodos;
	if (nodos.length === 0 && m.sueltos.length === 0) {
		l.nulo('vacia', 0, 0, { texto: 'nulo' });
		l.puntero('cabeza', 'vacia', { fijo: true, lado: 'izq' });
		l.puntero('cola', 'vacia', { fijo: true, lado: 'der' });
		return;
	}
	l.lista(nodos, { doble: true, sueltos: m.sueltos });
	if (m.cabeza) {
		l.puntero('cabeza', m.cabeza.id, { fijo: true });
		l.puntero('cola', m.cola.id, { fijo: true });
	}
	if (m.actual) {
		l.puntero('actual', m.actual.id);
	}
}
