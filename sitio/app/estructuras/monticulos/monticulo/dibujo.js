// El mismo montículo dos veces: como árbol, que es como se razona, y como
// arreglo, que es como se guarda. Los nodos son posiciones fijas y los valores
// viajan entre ellas, igual que en las casillas.

export function dibujarAmbos(l, m) {
	l.grupo('arbol', null, g => dibujarArbol(g, m));
	l.grupo('arreglo', 'Así se guarda', g => dibujarArreglo(g, m), { separacion: 52 });
}

export function dibujarSoloArbol(l, m) {
	l.grupo('arbol', null, g => dibujarArbol(g, m));
	if (m.datos.length === 0) {
		l.grupo('arreglo', null, g => dibujarArreglo(g, m));
	}
}

function dibujarArbol(l, m) {
	const nodo = i => (i < m.datos.length ? { id: `p${i}`, i } : null);
	const puestos = l.arbol(nodo(0), { hijos: n => [nodo(2 * n.i + 1), nodo(2 * n.i + 2)], texto: () => '' });
	for (const { nodo: n, x, nivel } of puestos) {
		l.valor(m.datos[n.i], x, nivel * 74, { w: 40, h: 40, forma: 'circulo' });
	}
}

function dibujarArreglo(l, m) {
	const todos = [...m.datos, ...m.ordenados];
	const casillas = todos.length ? todos : [null];
	l.fila('a', casillas, { w: 44, h: 44, tono: i => (todos.length === 0 ? 'vacio' : i >= m.datos.length ? 'c' : 'normal') });
}
