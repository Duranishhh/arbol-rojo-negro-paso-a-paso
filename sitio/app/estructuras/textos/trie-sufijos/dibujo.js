// Arriba el texto, con sus posiciones. Debajo, el sufijo o el trozo con el que se
// trabaja, con cada letra encima de las ramas que pueden llevarla. Y el trie, que
// crece hacia la derecha como se lee.

const PASO = 62;
const FILA = 37;
/** Del centro de un nodo al centro de la letra que lleva cada rama. */
const LETRA = 29;
const ANCHO_LETRA = 24;
const NODO = 14;
const NODO_SENALADO = 20;
const NODO_CON_NUMERO = 26;
const CELDA_TEXTO = 38;

const Y_CINTA = -56;
const Y_TEXTO = -122;
/** Donde empiezan las dos tiras: encima de la primera letra. */
const IZQUIERDA = LETRA - PASO / 2;

export function dibujar(l, m) {
	const sitios = colocar(m.raiz);
	if (m.texto.length > 0) {
		dibujarTexto(l, m);
	}
	if (m.cinta) {
		dibujarCinta(l, m);
	}
	if (m.zona) {
		enmarcar(l, sitios, m.zona);
	}
	dibujarNodo(l, sitios, m.raiz, new Set(m.camino), m.conMarca);
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
}

/** Cada hoja ocupa una fila; los demás nodos, el centro de sus ramas. */
function colocar(raiz) {
	const sitios = new Map();
	let filas = 0;
	const poner = (nodo, x) => {
		const alturas = nodo.hijos.map(h => poner(h, x + PASO));
		const y = alturas.length > 0 ? (alturas[0] + alturas.at(-1)) / 2 : FILA * filas++;
		sitios.set(nodo, { x, y });
		return y;
	};
	poner(raiz, 0);
	return sitios;
}

function dibujarNodo(l, sitios, nodo, camino, conMarca) {
	const { x, y } = sitios.get(nodo);
	const numerado = nodo.posicion !== null;
	const w = numerado ? NODO_CON_NUMERO : l.estados.has(nodo.id) ? NODO_SENALADO : NODO;
	// Con la marca, el número ya está siempre en una hoja: el contorno doble sobra.
	l.nodo(nodo.id, x, y, { w, h: w, texto: numerado ? nodo.posicion : '', doble: numerado && !conMarca });
	for (const hijo of nodo.hijos) {
		dibujarRama(l, nodo, hijo, x, sitios.get(hijo).y, camino.has(hijo) ? 'fuerte' : 'normal');
		dibujarNodo(l, sitios, hijo, camino, conMarca);
	}
}

function dibujarRama(l, padre, hijo, x, y, tono) {
	const tira = `${hijo.id}.rama`;
	l.region(tira, x + LETRA, y, ANCHO_LETRA, 26, { tono: 'vacio' });
	l.valor(hijo.letra, x + LETRA, y, { w: ANCHO_LETRA - 2, h: 22 });
	l.arista(`${hijo.id}.sale`, padre.id, tira, { puertoFin: 'izq', flecha: false, tono });
	l.arista(`${hijo.id}.llega`, tira, hijo.id, { puerto: 'der', puertoFin: 'izq', flecha: false, tono });
}

// ---- El texto y la cinta --------------------------------------------------------------

function dibujarTexto(l, m) {
	l.rotulo('texto.titulo', IZQUIERDA - 14, Y_TEXTO, 'Texto', { clase: 'titulo', ancla: 'fin' });
	m.texto.forEach((letra, i) => {
		const x = IZQUIERDA + (i + 0.5) * CELDA_TEXTO;
		dibujarCasilla(l, `texto[${i}]`, letra, x, Y_TEXTO, { w: CELDA_TEXTO, h: 34, indice: i, apagada: i < m.desde });
	});
	if (m.apariciones) {
		dibujarApariciones(l, m.apariciones);
	}
}

/** Un corchete por aparición. Si se pisan, el siguiente sube un piso. */
function dibujarApariciones(l, { posiciones, largo }) {
	const pisos = [];
	posiciones.forEach(p => {
		const libre = pisos.findIndex(hasta => hasta <= p);
		const piso = libre < 0 ? pisos.length : libre;
		pisos[piso] = p + largo;
		const x = IZQUIERDA + p * CELDA_TEXTO;
		l.tramo(`aparicion${p}`, x + 4, x + largo * CELDA_TEXTO - 4, Y_TEXTO - 27 - piso * 11, '', { estado: 'encontrado' });
	});
}

function dibujarCinta(l, m) {
	l.rotulo('cinta.titulo', IZQUIERDA - 14, Y_CINTA, m.titulo, { clase: 'titulo', ancla: 'fin' });
	m.cinta.forEach((letra, i) => dibujarCasilla(l, `cinta[${i}]`, letra, LETRA + i * PASO, Y_CINTA, { w: PASO, h: 32, apagada: i < m.leidas }));
}

/** Una letra en su casilla. Apagada, ya no cuenta: solo queda su rastro. */
function dibujarCasilla(l, id, letra, x, y, { w, h, indice, apagada }) {
	l.casilla(id, x, y, { w, h, indice, lados: 'ninguno', tono: apagada ? 'tenue' : 'normal', texto: apagada ? letra.v : undefined });
	if (!apagada) {
		l.valor(letra, x, y, { w: 24, h: 24 });
	}
}

/** Rodea todo lo que hay a partir de un nodo. */
function enmarcar(l, sitios, nodo) {
	const dentro = [];
	const reunir = n => {
		dentro.push(sitios.get(n));
		n.hijos.forEach(reunir);
	};
	reunir(nodo);
	const x1 = sitios.get(nodo).x - 19;
	const x2 = Math.max(...dentro.map(s => s.x)) + 24;
	const y1 = Math.min(...dentro.map(s => s.y)) - 21;
	const y2 = Math.max(...dentro.map(s => s.y)) + 21;
	l.region('zona', (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, { trazo: 'discontinuo' });
}
