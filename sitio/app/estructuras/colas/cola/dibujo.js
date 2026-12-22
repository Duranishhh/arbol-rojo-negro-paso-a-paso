// Lo justo para que frente y final quepan juntos sobre dos casillas seguidas.
const CASILLA = 56;
// Un poco más allá del borde de los sectores, para que el puntero no tape el número.
const FUERA_DEL_ANILLO = 136;
// Si los dos punteros señalan el mismo sector, cada uno se aparta estos grados.
const APARTE = 13;

// ---- Lineal -------------------------------------------------------------------

export function dibujarLineal(l, m) {
	const n = m.casillas.length;
	const { pos, x1, x2 } = l.fila('a', m.casillas, { w: CASILLA, extremos: true, tono: (i, dato) => (i < m.frente && !dato ? 'borrada' : undefined) });
	// Un puntero que se sale del arreglo necesita algo que señalar.
	if (m.final < 0) {
		l.casilla('antes', ...pos(-1), { w: 40, h: 36, tono: 'tenue' });
	}
	if (m.frente === n) {
		l.casilla('despues', ...pos(n), { w: 40, h: 36, tono: 'tenue' });
	}
	l.puntero('frente', `a[${m.frente}]`, { fijo: true });
	l.puntero('final', `a[${m.final}]`, { fijo: true });
	datoFuera(l, 'sale', m.sale, x1 - 80, 0);
	datoFuera(l, 'llega', m.llega, x2 + 80, 0);
	reservar(l, x1 - 104, -96, x2 + 104, 44);
}

// ---- Circular -----------------------------------------------------------------

export function dibujarCircular(l, m) {
	l.grupo('anillo', null, g => {
		dibujarAnillo(g, m);
		g.rotulo('titulo', -212, -175, 'Así se piensa', { clase: 'titulo', ancla: 'inicio' });
	});
	l.grupo('arreglo', 'Así se guarda', g => {
		const { x1, x2 } = dibujarFila(g, m);
		// Lo que está fuera va debajo: a los lados, el conjunto sería demasiado ancho.
		datoFuera(g, 'sale', m.sale, x1 + 24, 92, { dx: 32, dy: 0, ancla: 'inicio' });
		datoFuera(g, 'llega', m.llega, x2 - 24, 92, { dx: -32, dy: 0, ancla: 'fin' });
		reservar(g, x1, -96, x2, 114);
	}, { donde: 'derecha', separacion: 24 });
}

export function dibujarSoloAnillo(l, m) {
	l.grupo('anillo', null, g => dibujarAnillo(g, m));
}

export function dibujarSoloArreglo(l, m) {
	l.grupo('arreglo', null, g => {
		const { x1, x2 } = dibujarFila(g, m);
		datoFuera(g, 'sale', m.sale, x1 - 44, 0);
		datoFuera(g, 'llega', m.llega, x2 + 44, 0);
		dibujarContador(g, m, 0, 116, true);
		reservar(g, x1 - 68, -96, x2 + 68, 136);
	});
}

function dibujarAnillo(l, m) {
	l.anillo('a', m.casillas);
	dibujarContador(l, m, 0, 2);
	const juntos = m.frente === m.final;
	senalarSector(l, m, 'frente', juntos ? -APARTE : 0);
	senalarSector(l, m, 'final', juntos ? APARTE : 0);
	// En esquinas opuestas, donde nunca llegan los punteros.
	datoFuera(l, 'sale', m.sale, -178, 142, { dy: 33 });
	datoFuera(l, 'llega', m.llega, 178, -142);
	reservar(l, -212, -176, 212, 176);
}

/** Pone un puntero por fuera del anillo, en el lado al que mira su sector. */
function senalarSector(l, m, nombre, desvio) {
	const grados = (m[nombre] + 0.5) * 360 / m.casillas.length + desvio;
	const angulo = (grados - 90) * Math.PI / 180;
	const x = FUERA_DEL_ANILLO * Math.cos(angulo);
	const y = FUERA_DEL_ANILLO * Math.sin(angulo);
	l.ancla(`borde.${nombre}`, x, y);
	l.puntero(nombre, `borde.${nombre}`, { fijo: true, lado: haciaFuera(x, y) });
}

function haciaFuera(x, y) {
	if (Math.abs(x) > Math.abs(y) + 1) {
		return x > 0 ? 'der' : 'izq';
	}
	return y < 0 ? 'arriba' : 'abajo';
}

function dibujarFila(l, m) {
	const fila = l.fila('a', m.casillas, { w: CASILLA });
	l.arista('vuelta', `a[${m.casillas.length - 1}]`, 'a[0]', {
		ruta: 'bajo', puerto: { lado: 'abajo', dx: 14 }, puertoFin: { lado: 'abajo', dx: -14 }, tono: 'tenue'
	});
	l.puntero('frente', `a[${m.frente}]`, { fijo: true });
	l.puntero('final', `a[${m.final}]`, { fijo: true });
	return fila;
}

/** El contador es una variable más: una casilla con su nombre. */
function dibujarContador(l, m, x, y, enLinea = false) {
	l.casilla('contador', x, y, { w: 48, h: 38, texto: m.contador });
	const de = `de ${m.casillas.length}`;
	if (enLinea) {
		l.rotulo('contador.nombre', x - 34, y, 'contador', { ancla: 'fin' });
		l.rotulo('contador.total', x + 34, y, de, { ancla: 'inicio' });
	}
	else {
		l.rotulo('contador.nombre', x, y - 31, 'contador');
		l.rotulo('contador.total', x, y + 31, de);
	}
}

// ---- Dinámica -----------------------------------------------------------------

export function dibujarDinamica(l, m) {
	const nodos = m.enOrden;
	if (m.sale && !nodos.includes(m.sale)) {
		nodos.unshift(m.sale);
	}
	if (m.nuevo && !nodos.includes(m.nuevo)) {
		nodos.push(m.nuevo);
	}
	const { x1, x2 } = l.lista(nodos);
	senalarNodo(l, 'frente', m.frente, x1 - 48);
	senalarNodo(l, 'final', m.final, x2 + 48);
}

/** Un puntero de la cola: hacia su nodo o hacia la barra de nulo. */
function senalarNodo(l, nombre, nodo, xNulo) {
	if (!nodo) {
		l.nulo(`${nombre}.nulo`, xNulo, 0, { texto: 'nulo' });
	}
	l.puntero(nombre, nodo ? nodo.id : `${nombre}.nulo`, { fijo: true });
}

// ---- Común --------------------------------------------------------------------

/** Un dato que está fuera del arreglo, con su nombre: el que espera a entrar o el que ha salido. */
function datoFuera(l, nombre, dato, x, y, { dx = 0, dy = -33, ancla } = {}) {
	if (dato) {
		l.valor(dato, x, y);
		l.rotulo(nombre, x + dx, y + dy, nombre, { ancla });
	}
}

/** Dos esquinas invisibles que fijan el encuadre, para que el dibujo no salte de una operación a otra. */
function reservar(l, x1, y1, x2, y2) {
	l.rotulo('esquina1', x1, y1, '');
	l.rotulo('esquina2', x2, y2, '');
}
