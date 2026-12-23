import { mostrar } from '../../../nucleo/textos.js';
import { casilla, costeDelArbol, nodosDe } from './modelo.js';

const ANCHO = 68;
const ALTO = 54;
const RENGLON = 30;
/** La zona de al lado de la tabla guarda siempre este sitio, para que nada salte. */
const PANEL = 270;
const RAMA = { w: 112, h: 48 };

const NOMBRE_DEL_OTRO = { bajo: 'El más bajo', voraz: 'El más buscado arriba', fila: 'En fila' };

export function dibujar(l, m) {
	if (m.datos.length === 0) {
		l.rotulo('sin', 0, 0, 'Todavía no hay valores.');
		return;
	}
	if (m.otro) {
		dibujarComparacion(l, m);
		return;
	}
	dibujarTabla(l, m);
	if (m.tabla) {
		dibujarPanel(l, m);
	}
}

const comparaciones = n => `${n} ${n === 1 ? 'comparación' : 'comparaciones'}`;

// ---- La tabla ---------------------------------------------------------------------

/** Una columna por valor. Solo existe la mitad de arriba: un tramo no acaba antes de empezar. */
function dibujarTabla(l, m) {
	const x = j => j * ANCHO;
	const y = i => i * ALTO;
	m.datos.forEach((d, i) => {
		l.nodo(d.id, x(i), -102, { texto: d.v, pie: `${d.veces} ${d.veces === 1 ? 'vez' : 'veces'}` });
		l.rotulo(`fila:${d.id}`, x(i) - ANCHO / 2 - 9, y(i), `del ${mostrar(d.v)}`, { ancla: 'fin' });
		l.rotulo(`columna:${d.id}`, x(i), -ALTO / 2 - 11, `al ${mostrar(d.v)}`);
		for (let j = i; j < m.datos.length; j++) {
			dibujarCasilla(l, m, i, j, x(j), y(i));
		}
	});
}

/** El coste, grande, y debajo la raíz que lo consigue. */
function dibujarCasilla(l, m, i, j, x, y) {
	const id = casilla(i, j);
	const dicho = m.leer(i, j);
	l.casilla(id, x, y, { w: ANCHO, h: ALTO, lados: 'ninguno', tono: dicho ? 'normal' : 'vacio' });
	if (dicho) {
		l.rotulo(`${id}.coste`, x, y - 10, dicho.coste, { clase: 'fuerte' });
		l.rotulo(`${id}.raiz`, x, y + 11, `raíz ${mostrar(m.datos[dicho.raiz].v)}`);
	}
}

// ---- Al lado: la cuenta de un tramo o el árbol ---------------------------------------

function dibujarPanel(l, m) {
	const donde = l.estrecho ? 'abajo' : 'derecha';
	l.grupo('panel', tituloDelPanel(m), g => {
		const n = m.datos.length;
		const ancho = Math.max(PANEL, n * ANCHO);
		const alto = l.estrecho ? 36 + n * RENGLON : Math.max(70 + n * ALTO, 170 + n * RENGLON);
		g.reserva('panel.sitio', 0, alto / 2 - 22, ancho, alto);
		if (m.prueba) {
			dibujarPrueba(g, m);
		}
		else if (m.arbol) {
			dibujarArbol(g, m, m.arbol);
		}
	}, { donde, separacion: l.estrecho ? 24 : 56, alinear: l.estrecho ? 'centro' : 'inicio', mismosIds: true });
}

/**
 * Cada valor en su columna, como en la tabla: así un nodo no se mueve cuando
 * cuelgan otros y las cuentas de debajo no tapan los enlaces.
 */
function dibujarArbol(l, m, raiz) {
	// En estrecho todo va en una columna: niveles más juntos para que se lea.
	const nivel = l.estrecho ? 54 : 74;
	const nodos = nodosDe(raiz);
	for (const n of nodos) {
		const columna = m.datos.findIndex(d => d.v === n.v) - (m.datos.length - 1) / 2;
		l.nodo(n.id, columna * ANCHO, (n.nivel - 1) * nivel, { texto: n.v, pie: `${n.veces} × ${n.nivel}`, desde: n.desde });
	}
	for (const n of nodos) {
		for (const lado of ['izq', 'der'].filter(cual => n[cual])) {
			l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: false });
		}
	}
}

function tituloDelPanel(m) {
	if (m.prueba) {
		const { de, a } = m.extremos(m.prueba.i, m.prueba.j);
		return `Raíces posibles del ${mostrar(de.v)} al ${mostrar(a.v)}`;
	}
	if (m.arbol) {
		return m.completo ? `Árbol: ${comparaciones(costeDelArbol(m.arbol))}` : 'Árbol';
	}
	return '';
}

/** La raíz que se prueba con sus dos ramas y, debajo, todas las sumas. En estrecho, solo las sumas. */
function dibujarPrueba(l, m) {
	if (!l.estrecho) {
		const { i, j, raiz } = m.prueba;
		l.nodo('prueba.raiz', 0, 0, { texto: m.datos[raiz].v });
		dibujarRama(l, m, 'izq', -PANEL / 4, i, raiz - 1);
		dibujarRama(l, m, 'der', PANEL / 4, raiz + 1, j);
	}
	dibujarSumas(l, m, l.estrecho ? -8 : 122);
}

function dibujarSumas(l, m, y) {
	l.rotulo('sumas.titulo', 0, y, 'izquierda + derecha + búsquedas');
	m.prueba.sumas.forEach((s, k) => {
		const alto = y + 28 + k * RENGLON;
		l.casilla(`suma:${s.r}`, 0, alto, { w: PANEL - 8, h: RENGLON, lados: 'ninguno' });
		l.rotulo(`suma:${s.r}.cuenta`, 0, alto, `Raíz ${mostrar(m.datos[s.r].v)}:  ${s.izq} + ${s.der} + ${s.peso} = ${s.total}`, { clase: 'fuerte' });
	});
}

function dibujarRama(l, m, lado, x, i, j) {
	const id = `rama.${lado}`;
	const y = 76;
	const vacia = i > j;
	l.casilla(id, x, y, { ...RAMA, tono: vacia ? 'vacio' : 'normal' });
	const [de, a] = vacia ? [] : [m.datos[i], m.datos[j]].map(d => mostrar(d.v));
	l.rotulo(`${id}.quien`, x, y - 10, vacia ? 'nada' : i === j ? `solo ${de}` : `del ${de} al ${a}`);
	l.rotulo(`${id}.coste`, x, y + 11, `cuesta ${m.costeDe(i, j)}`);
	if (!vacia) {
		l.arista(`prueba.${lado}`, 'prueba.raiz', id, { puertoFin: 'arriba', flecha: false });
	}
}

// ---- Dos árboles -------------------------------------------------------------------------

function dibujarComparacion(l, m) {
	const { raiz, forma, coste } = m.otro;
	const nombre = NOMBRE_DEL_OTRO[forma];
	l.grupo('mio', `El de la tabla${coste === null ? '' : `: ${costeDelArbol(m.arbol)}`}`, g => dibujarArbol(g, m, m.arbol), { mismosIds: true });
	l.grupo('suyo', `${nombre}${coste === null ? '' : `: ${coste}`}`, g => dibujarArbol(g, m, raiz),
		{ donde: l.estrecho ? 'abajo' : 'derecha', alinear: 'inicio', separacion: l.estrecho ? 24 : 80, mismosIds: true });
}
