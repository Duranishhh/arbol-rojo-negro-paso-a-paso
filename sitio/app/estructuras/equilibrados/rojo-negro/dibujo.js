const TONOS = ['rojo', 'negro', 'doble'];

export function dibujar(l, m, { nulos }) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	l.arbol(m.raiz, {
		hijos: n => (n.hoja ? [] : [n.izq, n.der]),
		texto: n => (n.hoja ? '' : n.v),
		tono: n => TONOS[n.negro],
		nulos
	});
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}
