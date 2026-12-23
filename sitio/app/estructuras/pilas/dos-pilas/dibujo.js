// Un solo arreglo. El color de cada casilla dice de qué pila es, y los corchetes de
// debajo cuentan cuántas tiene cada una y cuántas siguen libres.
//
// Hay dos vistas: la amplia y otra con las casillas y los nombres más cortos, para
// que en un teléfono los números se lean bien.

const AMPLIA = { ancho: 68, extremo: 68, cima: pila => `cima ${pila}`, usadas: (pila, n) => `pila ${pila}: ${n}`, libres: n => `libres: ${n}` };
const ESTRECHA = { ancho: 46, extremo: 34, cima: pila => pila, usadas: (pila, n) => `${pila}: ${n}`, libres: () => 'libre' };

const ALTO = 54;
const TONO = { A: 'a', B: 'b' };
const Y_FUERA = -124;
const Y_CORCHETE = ALTO / 2 + 34;

export const vistasEnfrentadas = vistas(dibujarEnfrentadas);
export const vistasMitades = vistas(dibujarMitades);

function vistas(dibujar) {
	return {
		amplia: { titulo: 'Amplia', dibujar: (l, m) => dibujar(l, m, AMPLIA) },
		estrecha: { titulo: 'Estrecha', dibujar: (l, m) => dibujar(l, m, ESTRECHA) }
	};
}

function dibujarEnfrentadas(l, m, estilo) {
	const marco = dibujarArreglo(l, m, estilo);
	corchetes(l, m, marco, estilo);
	reservar(l, marco, estilo, Y_CORCHETE + 30);
}

function dibujarMitades(l, m, estilo) {
	const marco = dibujarArreglo(l, m, estilo);
	corchetes(l, m, marco, estilo);
	const abajo = Y_CORCHETE + 62;
	dibujarPared(l, -ALTO / 2 - 12, abajo - 4);
	l.rotulo('mitad.A', marco.x1 / 2, abajo - 14, 'mitad de A', { clase: 'titulo' });
	l.rotulo('mitad.B', marco.x2 / 2, abajo - 14, 'mitad de B', { clase: 'titulo' });
	reservar(l, marco, estilo, abajo);
}

function dibujarPared(l, y1, y2) {
	l.nodo('pared', 0, (y1 + y2) / 2, { texto: null, forma: 'caja', tono: 'tinta', w: 5, h: y2 - y1 });
}

/** Devuelve dónde ha quedado el arreglo: el centro de cada casilla, los bordes y el ancho. */
function dibujarArreglo(l, m, estilo) {
	const n = m.casillas.length;
	const duena = i => (i <= m.cima.A ? 'A' : 'B');
	const { pos, x1, x2 } = l.fila('a', m.casillas, { w: estilo.ancho, h: ALTO, tono: (i, dato) => (dato ? TONO[duena(i)] : 'vacio') });
	const w = (x2 - x1) / n;

	// La cima de una pila vacía señala justo fuera del arreglo.
	l.ancla('a[-1]', x1 - estilo.extremo / 2, 0, 0, ALTO);
	l.ancla(`a[${n}]`, x2 + estilo.extremo / 2, 0, 0, ALTO);
	for (const pila of ['A', 'B']) {
		l.puntero(`cima ${pila}`, `a[${m.cima[pila]}]`, { fijo: true, lado: 'arriba', texto: estilo.cima(pila) });
	}

	if (m.fuera) {
		const [x] = pos(Math.max(0, Math.min(n - 1, m.fuera.posicion)));
		l.valor(m.fuera.dato, x, Y_FUERA, { w: w - 10, h: ALTO - 14 });
		l.rotulo('papel', x, Y_FUERA - 40, m.fuera.papel);
	}
	return { pos, x1, x2, w };
}

/** Debajo de cada tramo, de quién es y cuántas casillas tiene. */
function corchetes(l, m, { pos, w }, estilo) {
	const [a, b] = [m.cuantos('A'), m.cuantos('B')];
	const tramo = (nombre, desde, cuantas, texto) => {
		if (cuantas > 0) {
			const margen = w / 2 - 5;
			l.tramo(nombre, pos(desde)[0] - margen, pos(desde + cuantas - 1)[0] + margen, Y_CORCHETE, texto, { lado: 'abajo' });
		}
	};
	tramo('tramo.A', 0, a, estilo.usadas('A', a));
	tramo('tramo.B', m.cima.B, b, estilo.usadas('B', b));
	if (m.mitad) {
		tramo('libres.A', a, m.mitad - a, estilo.libres(m.mitad - a));
		tramo('libres.B', m.mitad, m.mitad - b, estilo.libres(m.mitad - b));
	}
	else {
		tramo('libres', a, m.libres, estilo.libres(m.libres));
	}
}

/** Un sitio fijo, con hueco a los lados para las cimas de fuera, y así el dibujo no salta. */
function reservar(l, { x1, x2 }, { extremo }, abajo) {
	const arriba = Y_FUERA - 52;
	l.reserva('sitio', 0, (arriba + abajo) / 2, x2 - x1 + 2 * extremo, abajo - arriba);
}
