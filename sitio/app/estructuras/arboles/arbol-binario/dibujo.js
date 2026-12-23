import { colocarArbol } from '../../../vista/disposicion.js';
import { FORMAS } from './modelo.js';

const NIVEL = 72;
const LADOS = ['izq', 'der'];

/** El círculo es el nodo; el valor va encima, para que pueda cambiar de nodo. */
function dibujarNodo(l, id, x, y, dato, numero, insigniaEn = 'arriba-izq') {
	// Lo que se señala del valor se señala en el nodo: el anillo no tapa el número.
	const estado = l.estados.get(id) ?? l.estados.get(dato?.id);
	l.nodo(id, x, y, { insignia: numero, insigniaEn, estado });
	if (dato) {
		l.valor(dato, x, y, { w: 40, h: 40, forma: 'circulo', estado: '' });
	}
}

/** Las cuatro formas, que se van decidiendo una a una: en columna a un lado o, debajo, de dos en dos. */
function dibujarFormas(l, m, debajo = false) {
	if (!m.formas) {
		return;
	}
	l.grupo('formas', 'Qué forma tiene', g => FORMAS.forEach((forma, i) => {
		const es = m.formas[forma];
		const [x, y] = debajo ? [i % 2 * 190, Math.floor(i / 2) * 50] : [0, i * 46];
		const estado = es === null ? undefined : es ? 'encontrado' : 'descartado';
		g.nodo(forma, x + 62, y, { texto: forma[0].toUpperCase() + forma.slice(1), forma: 'caja', w: 124, h: 34, tono: es === null ? 'vacio' : 'normal', estado });
		g.rotulo(`${forma}.dice`, x + 138, y, es === null ? '¿?' : es ? 'sí' : 'no', { clase: 'fuerte', ancla: 'inicio' });
	}), debajo ? { donde: 'abajo', separacion: 36 } : { donde: 'derecha', separacion: 56 });
}

// ---- Con enlaces -----------------------------------------------------------------------

export function dibujarEnlazado(l, m, { nulos = true } = {}) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	// Entre dos nodos vecinos tienen que caber sus dos números.
	const puestos = colocarArbol(conHuecos(m, m.raiz, nulos), v => v.hijos, v => (v.nodo ? 44 : 18), nulos ? 20 : 26);
	const sitio = new Map(puestos.map(({ nodo: v, x, nivel }) => [v.id, [x, nivel * NIVEL]]));
	for (const { nodo: v } of puestos) {
		const [x, y] = sitio.get(v.id);
		if (v.nodo) {
			// El número, en el lado contrario al que llega el enlace de su padre.
			dibujarNodo(l, v.id, x, y, v.nodo.dato, m.medidas[v.nodo.dato?.id], v.lado === 'der' ? 'arriba-der' : 'arriba-izq');
		}
		else {
			l.nulo(v.id, x, y - 14, { forma: 'hoja' });
		}
	}
	for (const { nodo: v, padre } of puestos) {
		if (padre && v.id !== m.suelto?.nodo.id) {
			l.arista(`${padre.id}.${v.lado}`, padre.id, v.id, { flecha: Boolean(v.nodo) });
		}
	}
	dibujarEnlacePendiente(l, m, sitio, nulos);
	l.puntero('raíz', m.raiz.id, { fijo: true });
	const equis = puestos.map(p => p.x);
	dibujarFormas(l, m, l.estrecho && Math.max(...equis) - Math.min(...equis) > 300);
}

/** El árbol con sus enlaces nulos y, si lo hay, el nodo que va a colgarse. */
function conHuecos(m, nodo, nulos, lado = null) {
	const hijos = LADOS.map(l => {
		const hijo = nodo[l] ?? (m.suelto?.padre === nodo.id && m.suelto.lado === l ? m.suelto.nodo : null);
		return hijo ? conHuecos(m, hijo, nulos, l) : nulos ? { id: `${nodo.id}.${l}.nulo`, lado: l } : null;
	});
	return { id: nodo.id, nodo, lado, hijos };
}

/** Mientras el nodo nuevo está suelto, el enlace de su padre sigue siendo nulo. */
function dibujarEnlacePendiente(l, m, sitio, nulos) {
	if (!m.suelto || !nulos) {
		return;
	}
	const { nodo, padre, lado } = m.suelto;
	const [[px, py], [x, y]] = [sitio.get(padre), sitio.get(nodo.id)];
	const id = `${padre}.${lado}`;
	l.nulo(`${id}.nulo`, px + (x - px) * 0.45, py + (y - py) * 0.45, { forma: 'hoja' });
	l.arista(id, padre, `${id}.nulo`, { flecha: false });
}

// ---- En un arreglo -----------------------------------------------------------------------

const PISO = 66;
const HUECO = 28;

/** Arriba, el árbol que imaginamos, con todos sus sitios; debajo, lo que se guarda. */
export function dibujarAmbos(l, m) {
	l.grupo('arbol', null, g => {
		const paso = m.casillas.length > 15 ? 56 : 66;
		dibujarArbolDelArreglo(g, m, i => sitioFijo(i, m.casillas.length, paso), true);
		dibujarFormas(g, m);
	});
	l.grupo('arreglo', tituloDelArreglo(m), g => dibujarCasillas(g, m, m.casillas.length > 15 ? 30 : 44, m.casillas.length), { separacion: 40 });
}

/** Lo mismo sin los sitios vacíos del árbol y con el arreglo partido en filas. */
export function dibujarEstrecho(l, m) {
	l.grupo('arbol', null, g => {
		const nodo = i => (m.casillas[i] ? { i } : null);
		const puestos = colocarArbol(nodo(0), n => [nodo(2 * n.i + 1), nodo(2 * n.i + 2)], () => 44, 16);
		const sitio = new Map(puestos.map(({ nodo: n, x, nivel }) => [n.i, [x, nivel * PISO]]));
		dibujarArbolDelArreglo(g, m, i => sitio.get(i), false);
		dibujarFormas(g, m);
	});
	l.grupo('arreglo', tituloDelArreglo(m), g => dibujarCasillas(g, m, 42, 8), { separacion: 36 });
}

/** Cada nivel reparte el mismo ancho entre el doble de sitios que el anterior. */
function sitioFijo(i, casillas, paso) {
	const nivel = Math.floor(Math.log2(i + 1));
	const enNivel = 2 ** nivel;
	const ancho = (casillas + 1) / 2 * paso;
	return [((i + 1 - enNivel + 0.5) / enNivel - 0.5) * ancho, nivel * PISO];
}

/** Junto a cada valor, su posición. En los sitios vacíos solo está la posición. */
function dibujarArbolDelArreglo(l, m, sitio, conVacios) {
	const seVe = i => Boolean(m.casillas[i]) || conVacios;
	m.casillas.forEach((dato, i) => {
		if (dato) {
			dibujarNodo(l, `p${i}`, ...sitio(i), dato, i);
		}
		else if (conVacios) {
			l.nodo(`p${i}`, ...sitio(i), { texto: i, tono: 'tenue', w: HUECO, h: HUECO });
		}
	});
	m.casillas.forEach((dato, i) => {
		if (i > 0 && seVe(i)) {
			l.arista(`p${i}.padre`, `p${(i - 1) >> 1}`, `p${i}`, { flecha: false, tono: dato ? 'normal' : 'tenue' });
		}
	});
	if (!m.casillas[0] && !conVacios) {
		l.nulo('vacio', 0, 0, { texto: 'vacío' });
	}
}

const tituloDelArreglo = m => `Así se guarda: ${m.valores().length} de ${m.casillas.length} casillas ocupadas`;

function dibujarCasillas(l, m, w, porFila) {
	m.casillas.forEach((dato, i) => {
		const x = (i % porFila - (Math.min(porFila, m.casillas.length) - 1) / 2) * w;
		const y = Math.floor(i / porFila) * 68;
		const enFila = i % porFila;
		const lados = enFila === 0 ? 'izq' : enFila === porFila - 1 || i === m.casillas.length - 1 ? 'der' : 'ninguno';
		l.casilla(`a[${i}]`, x, y, { w, h: 40, indice: i, lados, tono: dato ? 'normal' : 'vacio' });
		if (dato) {
			l.valor(dato, x, y, { w: w - 6, h: 34, exacto: true });
		}
	});
}
