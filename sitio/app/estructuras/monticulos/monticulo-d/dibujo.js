// El mismo montículo dos veces: como árbol, que es como se razona, y como
// arreglo, que es como se guarda. Los nodos son sitios fijos con su número de
// posición, y los valores viajan entre ellos igual que entre las casillas.

const LADO = 44;
const VUELO = 50;
const NIVEL = 78;

export function dibujarAmbos(l, m) {
	l.grupo('arbol', null, g => dibujarArbol(g, m));
	l.grupo('arreglo', 'Así se guarda', g => dibujarArreglo(g, m), { separacion: 24 });
}

export function dibujarSoloArbol(l, m) {
	l.grupo('arbol', null, g => dibujarArbol(g, m));
	if (m.datos.length === 0) {
		l.grupo('arreglo', null, g => dibujarArreglo(g, m));
	}
}

function dibujarArbol(l, m) {
	const nodo = i => ({ id: `p${i}`, i });
	// Con los huecos que faltan, un hijo solo queda a la izquierda y no debajo de su padre.
	const hijos = n => {
		const reales = m.posicionesHijos(n.i).map(nodo);
		return reales.length === 0 ? [] : [...reales, ...Array(m.d - reales.length).fill(null)];
	};
	const raiz = m.datos.length > 0 ? nodo(0) : null;
	for (const { nodo: n, x, nivel } of l.arbol(raiz, { hijos, nivel: NIVEL, separacion: l.estrecho ? 8 : 18, texto: () => '' })) {
		const y = nivel * NIVEL;
		l.valor(m.datos[n.i], x, y, { w: 40, h: 40, forma: 'circulo' });
		const esMenor = n.i === m.menor;
		l.rotulo(`pos${n.i}`, x, y + 33, esMenor ? 'menor' : n.i, { clase: esMenor ? 'fuerte' : 'mono' });
	}
}

function dibujarArreglo(l, m) {
	const vacio = m.datos.length === 0;
	const { x1, x2, pos } = l.fila('a', vacio ? [null] : m.datos, { w: LADO, h: LADO, tono: vacio ? () => 'vacio' : undefined });
	// Sitio fijo para el corchete y su rótulo, que puede ser más ancho que los hijos
	// que abarca: así el dibujo no salta cuando aparece.
	l.reserva('sitio', (x1 + x2 + VUELO) / 2, -12, x2 - x1 + VUELO, LADO + 64);
	const hijos = m.padre === null ? [] : m.posicionesHijos(m.padre);
	if (hijos.length > 0) {
		// Un poco más corto que las casillas, para que se vea dónde acaba.
		const media = LADO / 2 - 3;
		l.tramo('hijos', pos(hijos[0])[0] - media, pos(hijos.at(-1))[0] + media, -LADO / 2 - 8, `${hijos.length === 1 ? 'Hijo' : 'Hijos'} de la posición ${m.padre}`);
	}
}
