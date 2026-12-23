import { anchoNodo, NODO } from '../../../vista/medidas.js';

const NIVEL = 82;

// Separación entre columnas y ancho de la columna del corte. En el móvil se juntan.
// Por niveles pueden hasta montarse un poco: dos columnas vecinas nunca están a la misma altura.
const NORMAL = { hueco: 14, corte: 18 };
const ESTRECHO = { niveles: { hueco: -8, corte: 32 }, alturas: { hueco: 5, corte: 18 } };

const BAJO_NODO = 39;

// Lo que está por repartir baja un poco más, para que se vea que no cuelga de nadie.
const CAIDA = 0.6;

// Cada nodo tiene su columna, por orden de valor. Partir, unir y girar solo lo
// mueven hacia arriba o hacia abajo: así se ve que el orden no cambia nunca.

/** Por niveles: cada hijo, justo debajo de su padre. */
export function dibujarNiveles(l, m) {
	const { x } = columnas(m, l.estrecho ? ESTRECHO.niveles : NORMAL);
	dibujar(l, m, { x, altura: (n, nivel) => nivel * NIVEL });
	if (m.hueco) {
		dibujarHueco(l, m, x, m.hueco.nivel * NIVEL);
	}
}

const PUNTO = 4.4;
const TOPE = 100;
const alto = prioridad => (TOPE - prioridad) * PUNTO;
const ESPERA = alto(TOPE) - 64;

/** Cada nodo, a la altura de su prioridad. Al girar solo cambian los enlaces. */
export function dibujarAlturas(l, m) {
	const { x, ancho } = columnas(m, l.estrecho ? ESTRECHO.alturas : NORMAL);
	for (const marca of [100, 75, 50, 25, 0]) {
		l.linea(`escala.${marca}`, -40, alto(marca), Math.max(ancho, 200) + 20, alto(marca), { tono: 'tenue', trazo: 'discontinuo' });
		l.rotulo(`escala.${marca}.texto`, -48, alto(marca), marca, { ancla: 'fin', clase: 'dato' });
	}
	l.rotulo('escala.titulo', -48, alto(TOPE) - 26, 'prioridad', { ancla: 'fin', clase: 'dato' });
	// El que llega espera arriba del todo: en su altura parecería colgado de alguien.
	const altura = n => (n === m.suelto ? ESPERA : alto(n.prioridad));
	dibujar(l, m, { x, altura, porAltura: true });
	if (m.hueco) {
		// El hueco no tiene prioridad: se pone un poco por debajo de quien lo espera.
		dibujarHueco(l, m, x, m.hueco.padre ? alto(m.hueco.padre.prioridad) + NIVEL / 2 : ESPERA);
	}
}

function dibujar(l, m, colocar) {
	const { x, porAltura } = colocar;
	const como = { ...colocar, tonos: tonosDe(m) };
	for (const { raiz, nivel } of m.arboles()) {
		dibujarRama(l, raiz, raiz === m.resto?.raiz ? nivel + CAIDA : nivel, como);
	}
	if (m.suelto) {
		dibujarRama(l, m.suelto, -1, como);
	}
	if (m.resto && !porAltura) {
		l.puntero('por repartir', m.resto.raiz.id, { lado: 'arriba' });
	}
	if (m.partido) {
		dibujarCorte(l, m, x);
	}
	else {
		nombrarRaiz(l, m, x, porAltura);
	}
	if (m.salida) {
		l.grupo('salida', 'Salida', g => g.fila('s', m.salida, { indices: false, w: 40, h: 36 }));
	}
}

/** Centro de cada columna, y lo que ocupan todas. */
function columnas(m, { hueco, corte }) {
	const nodos = new Map(m.arboles().flatMap(a => m.nodos(a.raiz)).concat(m.suelto || []).map(n => [n.id, n]));
	const x = new Map();
	let ancho = 0;
	for (const id of m.fila) {
		const w = id === 'corte' ? corte : id === 'hueco' ? NODO : anchoNodo(String(nodos.get(id).v));
		x.set(id, ancho + w / 2);
		ancho += w + hueco;
	}
	return { x, ancho: Math.max(0, ancho - hueco) };
}

function dibujarRama(l, n, nivel, como) {
	l.nodo(n.id, como.x.get(n.id), como.altura(n, nivel), { texto: n.v, tono: como.tonos.get(n.id) });
	l.rotulo(`${n.id}.prioridad`, como.x.get(n.id), como.altura(n, nivel) + BAJO_NODO, n.prioridad, { clase: 'dato' });
	for (const lado of ['izq', 'der']) {
		if (n[lado]) {
			dibujarRama(l, n[lado], nivel + 1, como);
			l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: false, ...(como.porAltura && rodeo(n, lado, como)) });
		}
	}
}

const RODEO = 0.75;

/**
 * El nodo que se va a quitar está abajo del todo, con sus hijos por encima. Sus
 * enlaces dan un rodeo por arriba, para no pasar por los nodos de en medio.
 */
function rodeo(padre, lado, { x, altura }) {
	const hijo = padre[lado];
	const dentro = lado === 'izq' ? hijo.der : hijo.izq;
	if (!dentro || (hijo.prioridad < padre.prioridad && dentro.prioridad < hijo.prioridad)) {
		return {};
	}
	const dx = x.get(hijo.id) - x.get(padre.id);
	const dy = altura(hijo) - altura(padre);
	return { ruta: 'arco', curva: -RODEO * dx * Math.abs(dy) / (dx * dx + dy * dy) };
}

/** Mientras hay dos partes, cada una con su color. */
function tonosDe(m) {
	const pintar = (raiz, tono) => m.nodos(raiz || null).map(n => [n.id, tono]);
	const [izq, der] = m.partido ? [m.raiz, m.mayores] : [m.hueco?.izq, m.hueco?.der];
	return new Map([...pintar(izq, 'a'), ...pintar(der, 'b')]);
}

function nombrarRaiz(l, m, x, porAltura) {
	if (m.raiz) {
		// Por alturas, a su izquierda puede haber otro nodo casi igual de alto.
		l.puntero('raíz', m.raiz.id, { fijo: true, lado: !porAltura ? 'izq' : m.raiz.prioridad > 0 ? 'arriba' : 'der' });
	}
	else if (!m.hueco) {
		// Con un nodo por llegar, la raíz nula espera debajo de él.
		l.nulo('vacio', m.suelto ? x.get(m.suelto.id) : 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: porAltura ? 'der' : 'izq' });
	}
}

function dibujarHueco(l, m, x, y) {
	const { padre } = m.hueco;
	l.nodo('hueco', x.get('hueco'), y, { tono: 'vacio' });
	if (padre) {
		l.arista('hueco.enlace', padre.id, 'hueco', { flecha: false, trazo: 'discontinuo', tono: 'tenue' });
	}
	else {
		l.puntero('raíz', 'hueco', { fijo: true, lado: 'izq' });
	}
}

/** La línea del corte y, a cada lado, qué valores van ahí. */
function dibujarCorte(l, m, x) {
	const caja = l.limites();
	const cx = x.get('corte');
	const y = caja.y1 - 20;
	l.linea('corte', cx, y - 10, cx, caja.y2 + 6, { trazo: 'discontinuo' });
	l.rotulo('corte.texto', cx, y - 26, `corte: ${m.corte}`, { clase: 'dato' });
	if (!m.raiz && !m.mayores) {
		return;
	}
	l.rotulo('corte.izq', cx - 12, y, `hasta ${m.corte}${m.raiz ? '' : ': vacío'}`, { clase: 'dato', ancla: 'fin' });
	l.rotulo('corte.der', cx + 12, y, `más de ${m.corte}${m.mayores ? '' : ': vacío'}`, { clase: 'dato', ancla: 'inicio' });
}
