import { colocarArbol } from '../../../vista/disposicion.js';
import { EJES, LADO, centroDe } from './espacio.js';

// A la izquierda, el cubo visto desde una esquina; a la derecha, la suma que elige
// el octante y el árbol. Cada cubo partido es una fila de ocho casillas, una por octante.

export function dibujarAmbos(l, m) {
	l.grupo('espacio', null, g => dibujarEspacio(g, m));
	l.grupo('arbol', null, g => dibujarSumaYArbol(g, m), { donde: 'derecha', separacion: 46, alinear: 'inicio' });
}

export const dibujarSoloCubo = (l, m) => l.grupo('espacio', null, g => dibujarEspacio(g, m));

export const dibujarSoloArbol = (l, m) => l.grupo('arbol', null, g => dibujarSumaYArbol(g, m));

// ---- El cubo --------------------------------------------------------------------

/** Con esta inclinación, dos casillas distintas nunca caen en el mismo sitio de la pantalla. */
const pantalla = (x, y, z) => [31 * x + 14 * y, 7 * x - 16.5 * y - 29 * z];

/** Un punto ocupa una casilla: se dibuja en su centro. */
const enCasilla = p => pantalla(p.x + 0.5, p.y + 0.5, p.z + 0.5);

/** Las doce aristas de un cubo, como parejas de esquinas. Las tres últimas quedan detrás. */
const ARISTAS = [[0, 1], [1, 3], [1, 5], [0, 4], [4, 5], [5, 7], [3, 7], [4, 6], [6, 7], [0, 2], [2, 3], [2, 6]];
const VISIBLES = 9;

const esquinas = ({ x, y, z, lado }) => Array.from({ length: 8 }, (_, i) => pantalla(x + (i & 1 ? lado : 0), y + (i & 2 ? lado : 0), z + (i & 4 ? lado : 0)));

function dibujarEspacio(l, m) {
	const partidos = m.nodos().filter(n => n.hijos);
	partidos.forEach(n => dibujarCortes(l, n));
	partidos.filter(n => n !== m.raiz).forEach(n => dibujarBordes(l, n, 'tenue'));
	dibujarBordes(l, m.raiz, 'normal');
	dibujarNumeros(l);
	const puntos = [...m.puntos(), ...(m.nuevo ? [m.nuevo] : [])];
	puntos.forEach(p => dibujarTallo(l, p.id, p));
	if (m.buscado) {
		dibujarTallo(l, 'buscado', m.buscado);
		l.nodo('buscado', ...enCasilla(m.buscado), { tono: 'tenue', w: 24, h: 24, estado: 'comparando' });
	}
	dibujarSenalado(l, m);
	const nombres = colocarNombres(puntos);
	for (const p of puntos) {
		l.nodo(p.id, ...enCasilla(p), { forma: 'punto', w: 12, h: 12, tono: 'tinta' });
		l.rotulo(`${p.id}.nombre`, ...nombres.get(p), p.v, { clase: 'fuerte' });
	}
}

function dibujarBordes(l, n, tono) {
	const e = esquinas(n);
	ARISTAS.forEach(([a, b], i) => l.linea(`${n.id}.borde${i}`, ...e[a], ...e[b], { tono: i < VISIBLES ? tono : 'tenue' }));
}

/** Las cruces de las tres caras que se ven, donde el cubo se parte. */
function dibujarCortes(l, n) {
	const { x, y, z, lado } = n;
	const c = centroDe(n);
	const [X, Y, Z] = [x + lado, y + lado, z + lado];
	const cortes = [
		[[c.x, y, z], [c.x, y, Z]], [[x, y, c.z], [X, y, c.z]],
		[[X, c.y, z], [X, c.y, Z]], [[X, y, c.z], [X, Y, c.z]],
		[[c.x, y, Z], [c.x, Y, Z]], [[x, c.y, Z], [X, c.y, Z]]
	];
	cortes.forEach(([a, b], i) => l.linea(`${n.id}.corte${i}`, ...pantalla(...a), ...pantalla(...b), { tono: 'b' }));
}

/** El cubo del que habla el paso. Va hecho de enlaces para que quede por delante de las líneas. */
function dibujarSenalado(l, m) {
	const n = m.nodos().find(k => l.estados.has(k.id));
	if (!n) {
		return;
	}
	esquinas(n).forEach(([x, y], i) => l.ancla(`esquina${i}`, x, y));
	ARISTAS.forEach(([a, b], i) => l.arista(`senalado${i}`, `esquina${a}`, `esquina${b}`, {
		flecha: false, puerto: 'centro', puertoFin: 'centro', estado: l.estados.get(n.id), trazo: i < VISIBLES ? 'solido' : 'discontinuo'
	}));
}

/** Del punto al suelo, para que se sepa a qué altura está y sobre qué casilla. */
function dibujarTallo(l, id, p) {
	const suelo = pantalla(p.x + 0.5, p.y + 0.5, 0);
	l.linea(`${id}.tallo`, ...enCasilla(p), ...suelo, { tono: 'tenue' });
	l.circulo(`${id}.pie`, ...suelo, 3);
}

function dibujarNumeros(l) {
	for (let v = 0; v < LADO; v++) {
		const [ax, ay] = pantalla(v + 0.5, 0, 0);
		const [bx, by] = pantalla(LADO, v + 0.5, 0);
		const [cx, cy] = pantalla(0, 0, v + 0.5);
		l.rotulo(`x${v}`, ax - 2, ay + 15, v, { clase: 'mono' });
		l.rotulo(`y${v}`, bx + 13, by + 7, v, { clase: 'mono' });
		l.rotulo(`z${v}`, cx - 13, cy, v, { clase: 'mono' });
	}
	const [ax, ay] = pantalla(LADO / 2, 0, 0);
	const [bx, by] = pantalla(LADO, LADO / 2, 0);
	const [cx, cy] = pantalla(0, 0, LADO);
	l.rotulo('eje.x', ax - 6, ay + 38, 'x, ancho', { clase: 'titulo' });
	l.rotulo('eje.y', bx + 30, by + 22, 'y, fondo', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('eje.z', cx - 8, cy - 4, 'z, alto', { clase: 'titulo', ancla: 'fin' });
}

/** El nombre de cada punto va en el lado más despejado, para que dos vecinos no se pisen. */
function colocarNombres(puntos) {
	const nombres = new Map();
	for (const p of puntos) {
		const [x, y] = enCasilla(p);
		const estorbos = [...puntos.filter(q => q !== p).map(enCasilla), ...nombres.values()];
		const sitios = [[15, -12], [-15, -12], [16, 8], [-16, 8], [0, -20]].map(([dx, dy]) => [x + dx, y + dy]);
		const holgura = ([a, b]) => Math.min(30, ...estorbos.map(([ex, ey]) => Math.hypot(ex - a, ey - b)));
		nombres.set(p, sitios.reduce((a, b) => (holgura(b) > holgura(a) + 2 ? b : a)));
	}
	return nombres;
}

// ---- La suma y el árbol -----------------------------------------------------------

const CASILLA = 32;
const CASILLA_ESTRECHA = 24;
const NIVEL = 92;
const ANCHO_EJE = 82;
const ALTO_FILA = 28;

function dibujarSumaYArbol(l, m) {
	dibujarSuma(l, m.calculo);
	l.grupo('niveles', null, g => dibujarArbol(g, m), { separacion: 22 });
}

/** Cómo se elige el octante: se mira cada eje por separado y se suman tres números. */
function dibujarSuma(l, calculo) {
	const total = calculo && calculo.octante !== null;
	const filas = calculo ? [
		EJES.map(({ eje }) => calculo[eje]), EJES.map(({ eje }) => calculo.centro[eje]),
		calculo.mitades?.map(m => m.mitad), calculo.mitades?.map(m => m.suma)
	] : [EJES.map(e => e.menor), [0, 0, 0], EJES.map(e => e.mayor), EJES.map(e => e.suma)];
	const nombres = calculo ? [calculo.nombre, 'corte', 'mitad', 'suma'] : ['mitad', 'suma', 'mitad', 'suma'];
	l.matriz('suma', 4, 3, (f, c) => ({ texto: String(filas[f]?.[c] ?? '') }), {
		w: ANCHO_EJE, h: ALTO_FILA, cabFilas: f => nombres[f], cabColumnas: c => EJES[c].eje
	});
	const letrero = total ? `Octante ${calculo.octante}` : calculo ? 'Derecha suma 1, detrás 2 y arriba 4' : 'Lo que suma cada mitad';
	l.rotulo('regla', 0, ALTO_FILA * 2 + 16, letrero, { clase: total ? 'fuerte' : 'nota' });
}

function dibujarArbol(l, m) {
	// Guarda sitio para los tres niveles y sus rótulos, y así el cubo no se mueve al crecer el árbol.
	l.reserva('sitio', -25, NIVEL, CASILLA * 8 + 60, NIVEL * 2 + CASILLA + 20);
	if (!m.raiz.hijos) {
		l.casilla(m.raiz.id, 0, 0, { w: CASILLA * 2, h: CASILLA });
		l.rotulo('entero', 0, -CASILLA / 2 - 13, 'cubo entero, sin partir');
		ponerPunto(l, m.raiz, 0, 0);
		return;
	}
	const ancho = anchoDeCasilla(m);
	const puestos = colocarArbol(m.raiz, n => n.hijos.filter(h => h.hijos), () => ancho * 8, 24);
	puestos.forEach(({ nodo, x, nivel }) => dibujarFila(l, nodo, x, nivel * NIVEL, ancho));
	for (const { nodo, padre } of puestos.filter(p => p.padre)) {
		l.arista(`enlace.${nodo.id}`, `salida.${nodo.id}`, `techo.${nodo.id}`, { puerto: 'centro', puertoFin: 'centro', estado: l.estados.get(padre.id) && l.estados.get(nodo.id) });
	}
	const izquierda = Math.min(...puestos.map(p => p.x)) - ancho * 4 - 16;
	for (let k = 0; k <= Math.max(...puestos.map(p => p.nivel)); k++) {
		l.rotulo(`lado${k}`, izquierda, k * NIVEL, `lado ${LADO / 2 ** (k + 1)}`, { ancla: 'fin' });
	}
}

/** Con tres filas o más en un mismo nivel, las casillas se estrechan para que el dibujo no encoja. */
function anchoDeCasilla(m) {
	const partidos = m.nodos().filter(n => n.hijos);
	const seguidas = partidos.map(n => partidos.filter(k => k.lado === n.lado).length);
	return Math.max(...seguidas) > 2 ? CASILLA_ESTRECHA : CASILLA;
}

/** Un cubo partido: ocho casillas numeradas. De las que están partidas sale una flecha. */
function dibujarFila(l, n, x, y, ancho) {
	l.ancla(`techo.${n.id}`, x, y - CASILLA / 2 - 23);
	l.region(n.id, x, y - 9, ancho * 8 + 10, CASILLA + 28, { tono: 'vacio' });
	n.hijos.forEach((h, i) => {
		const cx = x + (i - 3.5) * ancho;
		l.casilla(h.hijos ? `casilla.${h.id}` : h.id, cx, y, { w: ancho, h: CASILLA, indice: i, ladoIndice: 'arriba', estado: l.estados.get(h.id) });
		if (h.hijos) {
			l.ancla(`salida.${h.id}`, cx, y + CASILLA / 2);
		}
		ponerPunto(l, h, cx, y, ancho);
	});
}

function ponerPunto(l, n, x, y, ancho = CASILLA) {
	if (n.punto) {
		l.valor(n.punto, x, y, { w: ancho - 8, h: CASILLA - 8, exacto: true });
	}
}
