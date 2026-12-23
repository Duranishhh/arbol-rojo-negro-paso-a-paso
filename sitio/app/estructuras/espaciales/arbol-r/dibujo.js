// Dos dibujos de lo mismo: el plano, con los rectángulos y las cajas en su sitio,
// y el árbol, con una casilla por cada uno. Las cajas son moradas en los dos.

import { PLANO, cajaDe, cajasDe } from './modelo.js';

// Un cuadro mide lo que la retícula de puntos del lienzo, y el plano empieza
// justo en un punto: así los cuadros se pueden contar a ojo.
const CUADRO = 24;
const ORIGEN = 12;
const px = x => ORIGEN + x * CUADRO;
const py = y => ORIGEN - y * CUADRO;

export function dibujarAlLado(l, m) {
	dibujarPlano(l, m);
	l.grupo('arbol', '', g => {
		dibujarArbol(g, m);
		// Un árbol bajo no se queda pegado al borde de arriba.
		g.reserva('techo', 0, -60 - 26 * (2 - m.raiz.altura), 1, 1);
	}, { donde: 'derecha', alinear: 'inicio', separacion: 40 });
}

/** En una pantalla estrecha no caben los dos: se elige uno. */
export const dibujarSoloPlano = (l, m) => dibujarPlano(l, m);
export const dibujarSoloArbol = (l, m) => dibujarArbol(l, m);

// ---- El plano -----------------------------------------------------------------------------

function dibujarPlano(l, m) {
	const { ancho, alto } = PLANO;
	l.region('plano', px(ancho / 2), py(alto / 2), ancho * CUADRO, alto * CUADRO);
	for (let x = 0; x <= ancho; x += 5) {
		l.rotulo(`x${x}`, px(x), py(0) + 15, x, { clase: 'mono' });
	}
	for (let y = 5; y <= alto; y += 5) {
		l.rotulo(`y${y}`, px(0) - 9, py(y), y, { clase: 'mono', ancla: 'fin' });
	}
	for (const r of m.rectangulos()) {
		const [x, y] = [px((r.x1 + r.x2) / 2), py((r.y1 + r.y2) / 2)];
		l.region(r.id, x, y, (r.x2 - r.x1) * CUADRO, (r.y2 - r.y1) * CUADRO, { tono: tonoDe(m, r) });
		l.rotulo(`${r.id}.letra`, x, y, r.v, { clase: 'fuerte' });
	}
	m.nodos().filter(n => n.caja).forEach(n => dibujarCaja(l, m, n));
	m.grupos?.forEach((g, i) => contorno(l, `grupo${i}`, g.caja, { margen: 5, tono: 'ab'[i] }));
	if (m.tanteo) {
		contorno(l, 'tanteo', m.tanteo, { margen: 9, trazo: 'discontinuo', estado: 'activo' });
	}
	if (m.zona) {
		contorno(l, 'zona', m.zona, { margen: 0, estado: 'comparando' });
		l.rotulo('zona.nombre', px(m.zona.x2) + 5, py(m.zona.y1) + 13, 'zona', { clase: 'titulo', ancla: 'fin' });
	}
}

/** Las que llevan rectángulos, a trazos y pegadas a ellos; las de encima, seguidas y algo más fuera. */
function dibujarCaja(l, m, nodo) {
	const { caja, altura } = nodo;
	const margen = altura === 0 ? 4 : 9;
	const tono = tonoDe(m, caja, 'd');
	contorno(l, caja.id, caja, { margen, tono, trazo: altura === 0 ? 'discontinuo' : 'solido', estado: l.estados.get(caja.id) });
	const x = altura === 0 ? px(caja.x1) - margen + 18 : px(caja.x2) + margen - 18;
	l.valor(caja, x, py(caja.y2) - margen, { w: 32, h: 19, tono, exacto: true });
}

/** Solo el borde, para que se vea lo que hay dentro. */
function contorno(l, id, { x1, y1, x2, y2 }, { margen, ...estilo }) {
	const esquinas = [[px(x1) - margen, py(y1) + margen], [px(x2) + margen, py(y1) + margen], [px(x2) + margen, py(y2) - margen], [px(x1) - margen, py(y2) - margen]];
	esquinas.forEach(([x, y], i) => l.ancla(`${id}.esquina${i}`, x, y));
	esquinas.forEach((_, i) => l.arista(`${id}.lado${i}`, `${id}.esquina${i}`, `${id}.esquina${(i + 1) % 4}`, { flecha: false, ...estilo }));
}

/** Al dividir un nodo, lo que ya tiene grupo toma el color de su grupo. */
function tonoDe(m, rect, normal = 'normal') {
	const i = m.grupos?.findIndex(g => g.entradas.some(e => cajaDe(e) === rect)) ?? -1;
	return i < 0 ? normal : 'ab'[i];
}

// ---- El árbol -----------------------------------------------------------------------------

const RANURA = 36;
const ALTO = 40;

function dibujarArbol(l, m) {
	dibujarRama(l, m, m.raiz);
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
	if (m.fuera.length > 0) {
		l.grupo('fuera', 'Por colocar', g => dibujarFuera(g, m), { alinear: 'inicio', separacion: 30 });
	}
}

/** Un nodo con todo lo que cuelga de él. */
function dibujarRama(l, m, raiz, x = 0, y = 0) {
	const puestos = l.arbolMulti(raiz, { claves: cajasDe, hijos: n => (n.altura > 0 ? n.entradas : []), ranura: RANURA, alto: ALTO, separacion: 14, nivel: 94, x, y });
	for (const entrada of puestos.flatMap(p => p.nodo.entradas)) {
		const caja = cajaDe(entrada);
		const pieza = l.piezas.get(l.claveDe(caja.id));
		pieza.tono = tonoDe(m, caja, entrada.caja ? 'd' : 'normal');
		if (m.crecen && caja.id in m.crecen) {
			l.rotulo(`${caja.id}.crece`, pieza.x, pieza.y - ALTO / 2 - 11, `+${m.crecen[caja.id]}`, { estado: l.estados.get(caja.id) });
		}
	}
}

/** Lo que espera a entrar: rectángulos sueltos o nodos con lo suyo. */
function dibujarFuera(l, m) {
	let x = RANURA / 2;
	for (const entrada of m.fuera) {
		const caja = cajaDe(entrada);
		l.casilla(`sitio.${caja.id}`, x, 0, { w: RANURA, h: RANURA });
		l.valor(caja, x, 0, { w: 28, h: 26, tono: entrada.caja ? 'd' : 'normal' });
		x += RANURA + 12;
		if (entrada.caja) {
			const ancho = entrada.entradas.length * RANURA;
			dibujarRama(l, m, entrada, x + 12 + ancho / 2, 0);
			l.arista(`${caja.id}.nodo`, `sitio.${caja.id}`, entrada.id, { flecha: false });
			x += ancho + 48;
		}
	}
}
