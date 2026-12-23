// Arriba, los dos recorridos con el trozo que se mira; debajo, el árbol, donde lo
// que falta por colocar es una caja con sus letras. Todo va en coordenadas fijas
// para que nada salte cuando aparecen o desaparecen los corchetes.

const CASILLA = { w: 42, h: 34, indices: false };
const FILAS = { otro: 0, ino: 62 };
const ARBOL = 146;
const NIVEL = 54;
const TITULOS = { preorden: 'Preorden', postorden: 'Postorden' };

export function dibujar(l, m) {
	const huecos = Math.max(m.otro.length, m.ino.length) || 7;
	fila(l, m, 'otro', TITULOS[m.recorrido], huecos);
	fila(l, m, 'ino', 'Inorden', huecos);
	if (m.enigma) {
		dibujarDudas(l, m);
	}
	else if (m.raiz) {
		dibujarArbol(l, m);
	}
	else {
		l.nulo('vacio', 0, ARBOL, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
	}
}

/** Un recorrido, con lo que va a cada lado de un color y su corchete. */
function fila(l, m, nombre, titulo, huecos) {
	const y = FILAS[nombre];
	const partes = partesDe(m, nombre);
	const datos = m[nombre].length ? m[nombre] : Array(huecos).fill(null);
	const { pos, x1 } = l.fila(nombre, datos, { ...CASILLA, y, tono: (i, d) => (d ? partes.find(p => p.desde <= i && i <= p.hasta)?.tono ?? 'normal' : 'vacio') });
	l.rotulo(`${nombre}.titulo`, x1 - 14, y, titulo, { clase: 'titulo', ancla: 'fin' });
	const arriba = nombre === 'otro';
	for (const { desde, hasta, texto } of partes) {
		const [a, b] = [pos(desde)[0] - 17, pos(hasta)[0] + 17];
		const lado = arriba ? 'arriba' : 'abajo';
		l.tramo(`${nombre}.${texto}`, a, b, y + (arriba ? -26 : 26), '', { lado });
		// Dos tramos de una casilla quedan pegados: cada nombre crece hacia fuera.
		const [x, ancla] = !arriba || desde < hasta || partes.length === 1 ? [(a + b) / 2, 'medio'] : texto === 'izquierda' ? [b, 'fin'] : [a, 'inicio'];
		l.rotulo(`${nombre}.${texto}.nombre`, x, y + (arriba ? -40 : 40), texto, { ancla });
	}
}

/** Antes de partir hay un solo tramo; después, el de la izquierda y el de la derecha. */
function partesDe(m, nombre) {
	const n = m.actual;
	if (!n) {
		return [];
	}
	const tramo = (trozo, texto, tono) => ({ desde: trozo[nombre][0], hasta: trozo[nombre][1], texto, tono });
	const partido = n.izq || n.der;
	if (!partido || (nombre === 'otro' && !m.repartido)) {
		return [tramo(n.trozo, 'este trozo')];
	}
	return [n.izq && tramo(n.izq.trozo, 'izquierda', 'a'), n.der && tramo(n.der.trozo, 'derecha', 'b')].filter(Boolean);
}

function dibujarArbol(l, m) {
	const n = m.actual;
	if (n && (n.izq || n.der) && !m.repartido) {
		// La raíz se ha leído en un recorrido y se busca en el otro.
		const sitio = lista => lista.findIndex(d => d.v === n.v);
		l.arista('busca', `otro[${sitio(m.otro)}]`, `ino[${sitio(m.ino)}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
	const tono = t => (t.v !== null ? 'normal' : n && t === n.izq ? 'a' : n && t === n.der ? 'b' : 'tenue');
	l.arbol(m.raiz, {
		y: ARBOL, nivel: NIVEL, tono, forma: t => (t.v === null ? 'caja' : 'circulo'),
		texto: t => t.v ?? m.letrasDe(t).map(d => d.v).join(' ')
	});
}

/** Los dos árboles que dan el mismo recorrido, uno junto a otro. */
function dibujarDudas(l, m) {
	if (m.dudas.length === 0) {
		l.arbol(m.enigma, { y: ARBOL, tono: n => (n.v === '?' ? 'tenue' : 'normal') });
	}
	m.dudas.forEach((raiz, i) => {
		const x = i === 0 ? -110 : 110;
		l.arbol(raiz, { x, y: ARBOL });
		l.rotulo(`duda${i}.otro`, x, ARBOL + 122, `${TITULOS[m.recorrido]}: ${m.leer(raiz).join(' ')}`, { clase: 'fuerte' });
		if (raiz.inorden) {
			l.rotulo(`duda${i}.ino`, x, ARBOL + 148, `Inorden: ${raiz.inorden}`, { clase: 'fuerte' });
		}
	});
}
