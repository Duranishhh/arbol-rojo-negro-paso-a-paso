// Arriba el texto, con sus posiciones, y debajo el árbol, que crece hacia la derecha
// como se lee. El trozo que se busca va al lado del texto o, en el móvil, debajo.

import { idLetra, idTira } from './modelo.js';

const FILA = 40;
const LETRA = 22;
/** Del centro de un nodo a la tira de letras, y de ahí al nodo siguiente. */
const SALIDA = 34;
const LLEGADA = 24;
/** Con un nodo por letra no hacen falta tantas holguras. */
const SALIDA_CORTA = 18;
const LLEGADA_CORTA = 18;

const NODO = 16;
const HOJA = 26;
const CELDA = 34;

/** La altura del texto sobre el árbol. En el móvil sube para dejar sitio al trozo. */
const alturaTexto = l => (l.estrecho ? -116 : -86);
const Y_TROZO = -52;

export function dibujar(l, m, ajustes = {}) {
	const plano = m.desplegado
		? { raiz: desplegar(m.raiz), salida: SALIDA_CORTA, llegada: LLEGADA_CORTA, posiciones: false }
		: { raiz: m.raiz, salida: SALIDA, llegada: LLEGADA, posiciones: ajustes.posiciones ?? true };
	plano.sitios = colocar(plano);
	if (m.texto.length > 0) {
		dibujarTexto(l, m);
	}
	if (m.trozo) {
		dibujarTrozo(l, m);
	}
	if (m.zona) {
		enmarcar(l, plano.sitios, m.zona);
	}
	dibujarNodo(l, m, plano, plano.raiz);
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
}

// ---- El árbol ---------------------------------------------------------------------------

const largoDe = rama => rama.hasta - rama.desde + 1;

/** Cada hoja ocupa una fila; los demás nodos, el centro de sus ramas. */
function colocar({ raiz, salida, llegada }) {
	const sitios = new Map();
	let filas = 0;
	const poner = (nodo, x) => {
		const alturas = nodo.hijos.map(h => poner(h, x + salida + largoDe(h) * LETRA + llegada));
		const y = alturas.length > 0 ? (alturas[0] + alturas.at(-1)) / 2 : FILA * filas++;
		sitios.set(nodo, { x, y });
		return y;
	};
	poner(raiz, 0);
	return sitios;
}

/** El mismo árbol con una letra por rama. Los nodos que añade llevan trazo discontinuo. */
function desplegar(nodo) {
	return { ...nodo, hijos: nodo.hijos.map(rama => {
		let ultimo = { ...desplegar(rama), desde: rama.hasta };
		for (let i = rama.hasta - 1; i >= rama.desde; i--) {
			ultimo = { id: `${rama.tira}.paso${i}`, tira: rama.tira, desde: i, hasta: i, posicion: null, hijos: [ultimo], dePaso: true };
		}
		return ultimo;
	}) };
}

function dibujarNodo(l, m, plano, nodo) {
	const { x, y } = plano.sitios.get(nodo);
	const esHoja = nodo.posicion !== null;
	const w = esHoja ? HOJA : NODO;
	l.nodo(nodo.id, x, y, { w, h: w, texto: esHoja ? nodo.posicion : '', tono: nodo.dePaso ? 'tenue' : 'normal' });
	if (m.medidas && !esHoja && nodo !== m.raiz) {
		dibujarMedida(l, m, nodo, x, y);
	}
	for (const hijo of nodo.hijos) {
		dibujarRama(l, m, plano, nodo, hijo);
		dibujarNodo(l, m, plano, hijo);
	}
}

/** Cuántas letras se leen desde la raíz hasta un nodo. */
function dibujarMedida(l, m, nodo, x, y) {
	const camino = m.caminos().find(c => c.at(-1) === nodo);
	const letras = camino.slice(1).reduce((suma, rama) => suma + largoDe(rama), 0);
	l.rotulo(`${nodo.id}.medida`, x, y - 19, letras, { clase: 'fuerte' });
}

/** Las letras van en una tira a mitad de la rama, y debajo las dos posiciones que se guardan. */
function dibujarRama(l, m, { sitios, salida, posiciones }, padre, rama) {
	const x = sitios.get(padre).x + salida;
	const { y } = sitios.get(rama);
	const ancho = largoDe(rama) * LETRA;
	const tira = idTira(rama);
	const tono = m.camino.some(n => n.id === rama.id) ? 'fuerte' : 'normal';
	l.region(tira, x + ancho / 2, y, ancho, 22, { tono: 'vacio' });
	for (let i = rama.desde; i <= rama.hasta; i++) {
		const letra = m.texto[i];
		l.valor({ id: idLetra(rama, i), v: letra.v, desde: letra.id }, x + (i - rama.desde + 0.5) * LETRA, y, { w: LETRA - 2, h: 18 });
	}
	if (posiciones) {
		l.rotulo(`${tira}.posiciones`, x + ancho / 2, y + 18, rama.desde === rama.hasta ? rama.desde : `${rama.desde}–${rama.hasta}`);
	}
	l.arista(`${rama.id}.sale`, padre.id, tira, { puertoFin: 'izq', flecha: false, tono });
	l.arista(`${rama.id}.llega`, tira, rama.id, { puerto: 'der', puertoFin: 'izq', flecha: false, tono });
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
	const y1 = Math.min(...dentro.map(s => s.y)) - 16;
	const y2 = Math.max(...dentro.map(s => s.y)) + 25;
	l.region('zona', (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, { trazo: 'discontinuo' });
}

// ---- El texto y el trozo -------------------------------------------------------------------

const centro = i => (i + 0.5) * CELDA;

function dibujarTexto(l, m) {
	const construyendo = m.sufijo !== null;
	const y = alturaTexto(l);
	l.rotulo('texto.titulo', -14, y, 'Texto', { clase: 'titulo', ancla: 'fin' });
	m.texto.forEach((letra, i) => dibujarCasilla(l, `texto[${i}]`, letra, centro(i), y, { indice: i, apagada: construyendo && i < m.sufijo }));
	if (construyendo) {
		l.tramo('sufijo', m.sufijo * CELDA + 4, m.texto.length * CELDA - 4, y + 40, `Sufijo ${m.sufijo}`, { lado: 'abajo' });
	}
	if (m.apariciones) {
		dibujarApariciones(l, m.apariciones, y);
	}
}

/** Un corchete por aparición. Si se pisan, el siguiente sube un piso. */
function dibujarApariciones(l, { posiciones, largo }, y) {
	const pisos = [];
	posiciones.forEach(p => {
		const libre = pisos.findIndex(hasta => hasta <= p);
		const piso = libre < 0 ? pisos.length : libre;
		pisos[piso] = p + largo;
		l.tramo(`aparicion${p}`, p * CELDA + 4, (p + largo) * CELDA - 4, y - 25 - piso * 11, '', { estado: 'encontrado' });
	});
}

function dibujarTrozo(l, m) {
	const [x, y] = l.estrecho ? [0, Y_TROZO] : [m.texto.length * CELDA + 84, alturaTexto(l)];
	l.rotulo('trozo.titulo', x - 14, y, 'Trozo', { clase: 'titulo', ancla: 'fin' });
	m.trozo.forEach((letra, i) => dibujarCasilla(l, `trozo[${i}]`, letra, x + centro(i), y, { apagada: i < m.leidas }));
}

/** Una letra en su casilla. Apagada, ya no cuenta: solo queda su rastro. */
function dibujarCasilla(l, id, letra, x, y, { indice, apagada }) {
	l.casilla(id, x, y, { w: CELDA, h: 32, indice, lados: 'ninguno', tono: apagada ? 'tenue' : 'normal', texto: apagada ? letra.v : undefined });
	if (!apagada) {
		l.valor(letra, x, y, { w: 24, h: 24 });
	}
}
