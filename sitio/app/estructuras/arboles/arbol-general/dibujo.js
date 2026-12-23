import { colocarArbol } from '../../../vista/disposicion.js';
import { medir } from '../../../vista/medidas.js';

const NOMBRE = 34;
const anchoNombre = n => Math.max(46, Math.ceil(medir(n.v)) + 20);

export const conListado = dibujarArbol => (l, m) => {
	dibujarArbol(l, m);
	if (m.orden) {
		dibujarSalida(l, m);
	}
};

function dibujarVacio(l) {
	l.nulo('vacio', 0, 0, { texto: 'nulo' });
	l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
}

/**
 * El árbol tal como se coloca: el de verdad más la rama suelta, en el sitio que va
 * a ocupar o que acaba de dejar. Así nada salta entre un paso y el siguiente.
 */
function conSuelto(m, n = m.raiz) {
	const hijos = m.hijosDe(n);
	if (m.suelto?.padre === n.id) {
		hijos.splice(m.suelto.puesto, 0, m.suelto.nodo);
	}
	return { nodo: n, hijos: hijos.map(h => conSuelto(m, h)) };
}

/** Junto a cada nodo, lo que mide o el puesto en que ha salido. */
function insigniaDe(m, n) {
	const puesto = m.salida.findIndex(s => s.de === n.id);
	return m.medidas[n.id] ?? (puesto < 0 ? undefined : puesto + 1);
}

// ---- Lista de hijos ---------------------------------------------------------------

const RANURA = { w: 24, h: 18 };

/** Cada nodo es su nombre y, debajo, su lista: una casilla con un enlace por hijo. */
export function dibujarHijos(l, m) {
	if (!m.raiz) {
		dibujarVacio(l);
		return;
	}
	const ancho = ({ nodo }) => Math.max(anchoNombre(nodo), nodo.hijos.length * RANURA.w);
	const puestos = colocarArbol(conSuelto(m), v => v.hijos, ancho, 16);
	for (const { nodo: { nodo: n }, x, nivel } of puestos) {
		const y = nivel * 88;
		l.nodo(n.id, x, y, { texto: n.v, forma: 'caja', w: ancho({ nodo: n }), h: NOMBRE, insignia: insigniaDe(m, n), insigniaEn: 'arriba-izq' });
		n.hijos.forEach((h, i) => {
			l.casilla(`${n.id}.${h.id}.casilla`, x + (i - (n.hijos.length - 1) / 2) * RANURA.w, y + (NOMBRE + RANURA.h) / 2, { ...RANURA, texto: '•', lados: 'ninguno' });
		});
	}
	for (const n of m.enMemoria()) {
		n.hijos.forEach(h => l.arista(`${n.id}.${h.id}`, `${n.id}.${h.id}.casilla`, h.id, { puerto: 'centro', puertoFin: 'arriba' }));
	}
	l.puntero('raíz', m.raiz.id, { fijo: true });
}

// ---- Primer hijo y siguiente hermano --------------------------------------------------

const ALTO = 36;
/** hueco: lo que se separan dos fichas vecinas. */
const HOLGADO = { enlace: 22, margen: 14, hueco: 30 };
const COMPACTO = { enlace: 17, margen: 8, hueco: 17 };
const conAncho = medidas => ({ ...medidas, ancho: n => Math.max(26, Math.ceil(medir(n.v)) + medidas.margen) + 2 * medidas.enlace });

/** Cada nodo es una ficha con dos enlaces: su primer hijo y su siguiente hermano. */
export const dibujarHermanos = (l, m) => dibujarFichas(l, m, conAncho(HOLGADO));

/** Lo mismo con las fichas más juntas, para que quepa en un teléfono. */
export const dibujarHermanosCompacto = (l, m) => dibujarFichas(l, m, conAncho(COMPACTO));

function dibujarFichas(l, m, medidas) {
	if (!m.raiz) {
		dibujarVacio(l);
		return;
	}
	const { enlace, ancho } = medidas;
	const arbol = conSuelto(m);
	const enFilas = colocarEnFilas(arbol, medidas);
	const sitios = m.girado ? centrar(colocarGirado(arbol, medidas), medio(enFilas)) : enFilas;
	for (const [n, [x, y]] of sitios) {
		l.ficha(n.id, x, y, {
			// En filas, a la esquina de arriba a la izquierda llega el enlace del padre.
			h: ALTO, insignia: insigniaDe(m, n), insigniaEn: m.girado ? 'arriba-izq' : 'abajo-der',
			campos: [
				{ nombre: 'hijo', enlace: true, nulo: !n.hijo, w: enlace },
				{ nombre: 'dato', texto: n.v, w: ancho(n) - 2 * enlace },
				{ nombre: 'sig', enlace: true, nulo: !n.sig, w: enlace }
			]
		});
	}
	const vecinos = enlacesEsperados(arbol);
	const camino = (n, campo) => {
		const directo = vecinos.has(`${n.id}.${campo}.${n[campo].id}`);
		if (m.girado) {
			return directo ? { puertoFin: 'arriba' } : { puertoFin: 'arriba', ...rodearGirado(sitios, n, campo, medidas) };
		}
		return directo ? { puertoFin: campo === 'sig' ? 'izq' : { lado: 'arriba', dx: (enlace - ancho(n.hijo)) / 2 } } : POR_FUERA[campo];
	};
	for (const n of m.enMemoria()) {
		['hijo', 'sig'].filter(campo => n[campo]).forEach(campo => enlazar(l, n, campo, camino(n, campo)));
	}
	l.puntero('raíz', m.raiz.id, { fijo: true });
	dibujarClave(l);
}

// Cuando un enlace salta por encima de la rama suelta, la rodea.
const POR_FUERA = { hijo: { puertoFin: 'arriba' }, sig: { ruta: 'sobre', puertoFin: 'arriba' } };

const CURVAS = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8];

/** Girado, el enlace se curva hacia la derecha lo justo para no pisar ninguna ficha. */
function rodearGirado(sitios, n, campo, { ancho, enlace }) {
	const destino = n[campo];
	const [x, y] = sitios.get(n);
	const [dx, dy] = sitios.get(destino);
	const inicio = [x + (campo === 'hijo' ? -1 : 1) * (ancho(n) - enlace) / 2, y];
	const fin = [dx, dy - ALTO / 2];
	const otras = [...sitios].filter(([f]) => f !== n && f !== destino);
	const libre = (curva, margen) => puntosDeArco(inicio, fin, curva).every(([px, py]) =>
		otras.every(([f, [fx, fy]]) => Math.abs(px - fx) > ancho(f) / 2 + margen || Math.abs(py - fy) > ALTO / 2 + margen));
	// Mejor si deja sitio para el anillo de la ficha suelta; si no cabe, más justo.
	const curva = [10, 5, 1].flatMap(margen => CURVAS.filter(c => libre(c, margen)))[0] ?? 0.3;
	return curva > 0 ? { ruta: 'arco', curva: -curva } : {};
}

/** Por dónde pasa un arco del lápiz que se abre hacia la derecha. */
function puntosDeArco([x1, y1], [x2, y2], curva) {
	const [cx, cy] = [(x1 + x2) / 2 + (y2 - y1) * curva * 2, (y1 + y2) / 2 - (x2 - x1) * curva * 2];
	return Array.from({ length: 19 }, (_, k) => {
		const t = (k + 1) / 20;
		const en = (a, c, b) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b;
		return [en(x1, cx, x2), en(y1, cy, y2)];
	});
}

/** Cada clase de enlace tiene su color. */
const TONO = { hijo: 'a', sig: 'b' };
const enlazar = (l, n, campo, camino) => l.arista(`${n.id}.${campo}`, n.id, n[campo].id, { puerto: campo, ...camino, tono: TONO[campo] });

/** Los enlaces entre fichas contiguas. Los demás saltan a alguien y van por fuera. */
function enlacesEsperados({ nodo, hijos }) {
	const propios = hijos.map((h, i) => (i === 0 ? `${nodo.id}.hijo.${h.nodo.id}` : `${hijos[i - 1].nodo.id}.sig.${h.nodo.id}`));
	return new Set([...propios, ...hijos.flatMap(h => [...enlacesEsperados(h)])]);
}

/** Qué significa cada color, siempre a la vista. */
function dibujarClave(l) {
	const muestra = (g, id, x, tono, texto) => {
		g.ancla(`${id}.a`, x, 0);
		g.reserva(`${id}.b`, x + 26, 0, 0, 0);
		g.arista(id, `${id}.a`, `${id}.b`, { tono });
		g.rotulo(`${id}.texto`, x + 36, 0, texto, { clase: 'dato', ancla: 'inicio' });
	};
	l.grupo('clave', null, g => {
		muestra(g, 'hijo', 0, 'a', 'a su primer hijo');
		muestra(g, 'sig', 190, 'b', 'a su siguiente hermano');
	}, { separacion: 26 });
}

/** El primer hijo, justo debajo de su padre; los hermanos, en la misma fila. */
function colocarEnFilas(arbol, medidas) {
	const sitios = new Map();
	(function poner(rama, izquierda, nivel) {
		sitios.set(rama.nodo, [izquierda + medidas.ancho(rama.nodo) / 2, nivel * 86]);
		rama.hijos.forEach(h => poner(h, izquierda + h.dx, nivel + 1));
	})(medirFilas(arbol, medidas), 0, 0);
	return sitios;
}

/** Separa a los hermanos lo justo para que ninguna rama pise a otra. */
function medirFilas({ nodo, hijos }, medidas) {
	const contorno = { izq: [], der: [] };
	const ramas = hijos.map(h => medirFilas(h, medidas));
	ramas.forEach((rama, i) => {
		rama.dx = i === 0 ? 0 : Math.max(...rama.izq.map((x, k) => (contorno.der[k] ?? -Infinity) - x + medidas.hueco));
		rama.izq.forEach((x, k) => { contorno.izq[k] = Math.min(contorno.izq[k] ?? Infinity, x + rama.dx); });
		rama.der.forEach((x, k) => { contorno.der[k] = Math.max(contorno.der[k] ?? -Infinity, x + rama.dx); });
	});
	return { nodo, hijos: ramas, izq: [0, ...contorno.izq], der: [medidas.ancho(nodo), ...contorno.der] };
}

/** Los mismos nodos como árbol binario: hijo a la izquierda, hermano a la derecha. */
function colocarGirado(arbol, { ancho, hueco }) {
	const comoBinario = ({ nodo, hijos: [hijo, ...resto] }, [hermano, ...detras] = []) => ({
		nodo, hijos: [hijo ? comoBinario(hijo, resto) : null, hermano ? comoBinario(hermano, detras) : null]
	});
	const puestos = colocarArbol(comoBinario(arbol), v => v.hijos, v => ancho(v.nodo), hueco);
	return new Map(puestos.map(({ nodo, x, nivel }) => [nodo.nodo, [x, nivel * 62]]));
}

/** El centro de un dibujo, de izquierda a derecha. */
function medio(sitios) {
	const equis = [...sitios.values()].map(([x]) => x);
	return (Math.min(...equis) + Math.max(...equis)) / 2;
}

/** Al girar, el árbol se queda en el mismo sitio del lienzo. */
function centrar(sitios, x) {
	const desvio = x - medio(sitios);
	return new Map([...sitios].map(([n, [sx, sy]]) => [n, [sx + desvio, sy]]));
}

// ---- El listado que va dejando un recorrido -------------------------------------------

const TITULOS = { preorden: 'Preorden', postorden: 'Postorden', niveles: 'Por niveles' };
const FILA = 27;
const SANGRIA = 24;
const anchoSalida = v => Math.ceil(medir(v)) + 14;

function dibujarSalida(l, m) {
	const todos = m.nodos().map(n => ({ v: n.v, nivel: m.nivelDe(n) }));
	const { x1, x2, y1, y2 } = l.limites();
	// Las filas de un listado por niveles son largas: junto a un árbol ancho no caben.
	const debajo = m.orden === 'niveles' && x2 - x1 > 2 * (y2 - y1);
	l.grupo('salida', TITULOS[m.orden], g => {
		// Se guarda desde el principio todo el sitio que hará falta.
		sitiosDeSalida(m.orden, todos).forEach(([x, y], i) => g.reserva(`sitio-${i}`, x, y, anchoSalida(todos[i].v), FILA));
		sitiosDeSalida(m.orden, m.salida).forEach(([x, y], i) => g.valor(m.salida[i], x, y, { w: anchoSalida(m.salida[i].v), h: FILA - 3, exacto: true }));
	}, debajo ? { separacion: 30 } : { donde: 'derecha', separacion: 60 });
}

/** Dónde se escribe cada uno. En preorden, cuanto más hondo, más a la derecha. */
function sitiosDeSalida(orden, lista) {
	const lleno = {};
	return lista.map(({ v, nivel }, i) => {
		const w = anchoSalida(v);
		if (orden === 'niveles') {
			const x = lleno[nivel] ?? 0;
			lleno[nivel] = x + w + 4;
			return [x + w / 2, (nivel - 1) * (FILA + 8)];
		}
		return [(orden === 'preorden' ? (nivel - 1) * SANGRIA : 0) + w / 2, i * FILA];
	});
}
