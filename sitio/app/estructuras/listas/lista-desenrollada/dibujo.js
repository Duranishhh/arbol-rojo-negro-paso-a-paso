const CASILLA = 42;
const ENLACE = 26;
const ALTO = 42;
const HUECO = 44;
/** De un renglón al siguiente: caben las posiciones, un puntero y el valor que espera. */
const RENGLON = 168;
/** Lo que baja, desde el centro del nodo, el enlace que cambia de renglón: por debajo de los punteros. */
const CARRIL = 97;
/** Encima de cada nodo, de izquierda a derecha: su cuenta, la flecha que llega de otro renglón y el valor que espera. */
const LLEGADA = 56;
const ESPERA = 94;
const ANCHO = 810;
const ANCHO_MOVIL = 450;

export function dibujar(l, m) {
	const nodos = m.visibles;
	const ancho = m.capacidad * CASILLA + ENLACE;
	const sitios = repartir(nodos, ancho, l.estrecho ? ANCHO_MOVIL : ANCHO);
	let posicion = 0;
	nodos.forEach(n => {
		dibujarNodo(l, m, n, sitios.get(n), posicion);
		// Un hueco a medio hacer o a medio tapar también cuenta: así no hay dos valores con la misma posición.
		posicion += n.casillas.findLastIndex(Boolean) + 1;
	});
	nodos.forEach((n, i) => enlazar(l, n, i, nodos, sitios));
	if (!m.cabeza) {
		// Cuando se quita el único nodo, el nulo aparece aparte y no encima de él.
		l.nulo('vacia', nodos.length ? -ancho / 2 - 60 : 0, 0, { texto: 'nulo' });
	}
	senalar(l, m, sitios);
}

/** Los nodos, en renglones que quepan. */
function repartir(nodos, ancho, disponible) {
	const porRenglon = Math.max(1, Math.floor((disponible + HUECO) / (ancho + HUECO)));
	const enElPrimero = Math.min(porRenglon, nodos.length);
	const margen = -((enElPrimero - 1) * (ancho + HUECO)) / 2;
	return new Map(nodos.map((n, i) => {
		const renglon = Math.floor(i / porRenglon);
		return [n, { x: margen + (i % porRenglon) * (ancho + HUECO), y: renglon * RENGLON, renglon, ancho }];
	}));
}

function dibujarNodo(l, m, n, { x, y, ancho }, primera) {
	const huecos = n.casillas.map((_, i) => ({ nombre: `c${i}`, texto: '', w: CASILLA }));
	l.ficha(n.id, x, y, { h: ALTO, campos: [...huecos, { nombre: 'sig', enlace: true, nulo: n.sig === null, w: ENLACE }] });
	const izquierda = x - ancho / 2;
	const alFinal = n.casillas.findLastIndex(Boolean);
	n.casillas.forEach((d, i) => {
		const cx = izquierda + CASILLA * (i + 0.5);
		if (d) {
			l.valor(d, cx, y, { w: CASILLA - 6, h: ALTO - 10, exacto: true });
		}
		if (i <= alFinal) {
			l.rotulo(`${n.id}.p${i}`, cx, y + ALTO / 2 + 15, primera + i);
		}
	});
	l.rotulo(`${n.id}.cuenta`, izquierda, y - ALTO / 2 - 17, `${n.cuantos} de ${m.capacidad}`, { ancla: 'inicio' });
	// Los punteros de debajo tienen que librar las posiciones.
	l.ancla(`${n.id}.pie`, x, y + ALTO / 2 + 11, ancho, 22);
}

/** Solo los enlaces que existen. El que se salta un nodo va por fuera. */
function enlazar(l, n, i, nodos, sitios) {
	if (!n.sig) {
		return;
	}
	const id = `${n.id}.sig`;
	const [desde, hasta] = [sitios.get(n), sitios.get(n.sig)];
	const renglones = hasta.renglon - desde.renglon;
	if (renglones > 1) {
		l.arista(id, n.id, n.sig.id, { puerto: 'sig', puertoFin: 'der', ruta: 'der' });
	}
	else if (renglones === 1) {
		// Sale de una marca más alta que el nodo, y por eso cruza más abajo que las posiciones.
		l.ancla(`${n.id}.carril`, desde.x, desde.y, desde.ancho, 2 * (CARRIL - 18));
		l.arista(id, `${n.id}.carril`, n.sig.id, { puerto: { dx: (desde.ancho - ENLACE) / 2 }, puertoFin: { lado: 'arriba', dx: LLEGADA - hasta.ancho / 2 }, ruta: 'salto' });
	}
	else if (nodos[i + 1] === n.sig) {
		l.arista(id, n.id, n.sig.id, { puerto: 'sig', puertoFin: 'izq' });
	}
	else {
		l.arista(id, n.id, n.sig.id, { puerto: 'sig', puertoFin: 'arriba', ruta: 'sobre' });
	}
}

function senalar(l, m, sitios) {
	l.puntero('cabeza', m.cabeza?.id ?? 'vacia', { fijo: true, lado: 'izq' });
	const pie = n => (n && sitios.has(n) ? `${n.id}.pie` : null);
	l.puntero('anterior', pie(m.anterior));
	l.puntero('actual', pie(m.actual), { texto: m.quedan === null ? 'actual' : `actual, ${m.quedan === 1 ? 'queda' : 'quedan'} ${m.quedan}` });
	if (m.espera && m.actual) {
		const { x, y, ancho } = sitios.get(m.actual);
		l.valor(m.espera, x - ancho / 2 + ESPERA, y - ALTO / 2 - 26, { h: 32, estado: 'nuevo' });
	}
}
