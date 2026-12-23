// La tabla arriba y las entradas abajo, puestas en el orden de la fila. Cada
// entrada se dibuja una sola vez y tiene enlaces de dos clases: los continuos
// son la fila; los discontinuos, las cadenas de las cubetas.

const CUBETA = { w: 52, h: 42 };
const VALOR = { w: 52, h: 26 };
const ALTO = 42;
const Y = 176;

/** En el móvil las fichas van más juntas, para que se lean las siete. */
function medidas(estrecho) {
	const [clave, enlace, hueco] = estrecho ? [44, 14, 22] : [52, 20, 32];
	// lado: del centro de una ficha al de su campo de enlace.
	return { clave, enlace, salto: clave + 2 * enlace + hueco, lado: (clave + enlace) / 2 };
}

export function dibujar(l, m) {
	const medida = medidas(l.estrecho);
	dibujarCubetas(l, m);
	const entradas = m.visibles || m.entradas;
	if (entradas.length === 0) {
		l.nulo('vacia', 0, Y, { texto: 'nulo' });
		l.puntero('primera', 'vacia', { fijo: true, lado: 'izq' });
		l.puntero('última', 'vacia', { fijo: true, lado: 'der' });
		return;
	}
	entradas.forEach((e, k) => dibujarEntrada(l, e, (k - (entradas.length - 1) / 2) * medida.salto, medida));
	const orden = new Map(entradas.map((e, k) => [e.id, k]));
	entradas.forEach(e => dibujarFila(l, e, orden, medida.lado));
	dibujarCadenas(l, m, orden, medida.clave / 2);
	if (m.primera) {
		l.puntero('primera', `${m.primera.id}.valor`, { fijo: true, lado: 'abajo' });
		l.puntero('última', `${m.ultima.id}.valor`, { fijo: true, lado: 'abajo' });
	}
	l.puntero('actual', m.actual ? `${m.actual.id}.valor` : null);
}

// ---- La tabla ----------------------------------------------------------------------

function dibujarCubetas(l, m) {
	const xDe = i => (i - (m.cubetas.length - 1) / 2) * CUBETA.w;
	m.cubetas.forEach((cabeza, i) => {
		const lados = i === 0 ? 'izq' : i === m.cubetas.length - 1 ? 'der' : 'ninguno';
		l.casilla(`t[${i}]`, xDe(i), 0, { ...CUBETA, lados, tono: cabeza ? 'normal' : 'vacio' });
		l.rotulo(`numero${i}`, xDe(i), -33, i, { clase: 'dato' });
		if (cabeza) {
			l.nodo(`salida${i}`, xDe(i), 0, { forma: 'punto', w: 6, h: 6, tono: 'tinta' });
		}
	});
	if (m.calculo) {
		const { dato, i } = m.calculo;
		const n = m.cubetas.length;
		l.nodo(dato.id, xDe(i), -86, { texto: `${dato.v} ÷ ${n} = ${Math.floor(dato.v / n)}, resto ${i}`, forma: 'caja', h: 34 });
		l.arista('calculo', dato.id, `t[${i}]`, { puerto: 'abajo', puertoFin: { lado: 'arriba', dy: -24 } });
	}
}

/**
 * Los enlaces de cadena: de la cubeta a su primera entrada y de cada una a la siguiente.
 * Salen más lejos del centro de lo que llegan, para que no se junten en la misma ficha.
 */
function dibujarCadenas(l, m, orden, salida) {
	const arcos = [];
	m.cubetas.forEach((cabeza, i) => {
		if (cabeza) {
			l.arista(`t[${i}].cadena`, `t[${i}]`, cabeza.id, { puerto: 'centro', puertoFin: 'arriba', trazo: 'discontinuo' });
		}
		m.cadena(i).filter(e => e.cadena).forEach(e => arcos.push({ e, de: orden.get(e.id), a: orden.get(e.cadena.id) }));
	});
	conAltura(arcos).forEach(({ e, de, a, altura }) => {
		const hacia = Math.sign(a - de);
		l.arista(`${e.id}.cadena`, e.id, e.cadena.id, {
			puerto: { lado: 'arriba', dx: salida * hacia }, puertoFin: { lado: 'arriba', dx: -11 * hacia }, ruta: 'sobre', desvio: 13 * altura - 8, trazo: 'discontinuo'
		});
	});
}

/** Los arcos que coinciden en algún tramo van a distinta altura, el más corto por dentro. */
function conAltura(arcos) {
	const puestos = [];
	for (const arco of [...arcos].sort((x, y) => Math.abs(x.a - x.de) - Math.abs(y.a - y.de))) {
		const [desde, hasta] = [Math.min(arco.de, arco.a), Math.max(arco.de, arco.a)];
		const ocupadas = puestos.filter(p => p.desde <= hasta && desde <= p.hasta).map(p => p.altura);
		let altura = 0;
		while (ocupadas.includes(altura)) {
			altura++;
		}
		puestos.push({ ...arco, desde, hasta, altura });
	}
	return puestos;
}

// ---- La fila -----------------------------------------------------------------------

function dibujarEntrada(l, e, x, { clave, enlace }) {
	l.ficha(e.id, x, Y, {
		campos: [
			{ nombre: 'ant', enlace: true, nulo: e.ant === null, w: enlace },
			{ nombre: 'dato', texto: e.v, w: clave },
			{ nombre: 'sig', enlace: true, nulo: e.sig === null, w: enlace }
		], h: ALTO, desde: e.desde
	});
	l.casilla(`${e.id}.valor`, x, Y + (ALTO + VALOR.h) / 2, { ...VALOR, lados: 'abajo' });
	l.valor(e.valor, x, Y + (ALTO + VALOR.h) / 2, { w: VALOR.w - 4, h: VALOR.h - 6, exacto: true });
}

/** Entre vecinas van rectos; los que saltan una entrada, por fuera: el siguiente por abajo y el anterior por arriba. */
function dibujarFila(l, e, orden, lado) {
	const k = orden.get(e.id);
	if (e.sig) {
		const vecina = orden.get(e.sig.id) === k + 1;
		l.arista(`${e.id}.sig`, e.id, e.sig.id, vecina
			? { puerto: { campo: 'sig', dy: -7 }, puertoFin: { lado: 'izq', dy: -7 } }
			: { puerto: 'sig', puertoFin: { lado: 'abajo', dx: -lado }, ruta: 'bajo', desvio: 10 });
	}
	if (e.ant) {
		const vecina = orden.get(e.ant.id) === k - 1;
		l.arista(`${e.id}.ant`, e.id, e.ant.id, vecina
			? { puerto: { campo: 'ant', dy: 7 }, puertoFin: { lado: 'der', dy: 7 } }
			: { puerto: 'ant', puertoFin: { lado: 'arriba', dx: lado }, ruta: 'sobre', desvio: 17 });
	}
}
