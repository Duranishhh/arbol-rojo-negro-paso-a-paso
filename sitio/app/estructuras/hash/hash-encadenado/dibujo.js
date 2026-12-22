// Las cubetas en fila y, debajo de cada una, sus claves: una cadena que cuelga o
// un árbol. Todos los enlaces salen de los nodos, así que se ve lo que hay en
// cada momento, también a mitad de una inserción o de un borrado.

import { anchoNodo } from '../../../vista/medidas.js';
import { colocarArbol } from '../../../vista/disposicion.js';
import { mostrar } from '../../../nucleo/textos.js';

const CUBETA = { w: 46, h: 40 };
const COLUMNA = 80;
/** Lo que se deja libre a cada lado de la tabla. */
const MARGEN = 9;
const FICHA = { dato: 40, enlace: 22, h: 34 };
/** Del centro de una ficha al punto del que sale su enlace. */
const SALIDA = FICHA.dato / 2;
const PRIMERA = 57;
const SALTO = 51;
const NIVEL = 62;
const HUECO = 16;
/** Con menos cubetas que estas, los rótulos del resumen van uno encima del otro: seguidos sobresaldrían mucho. */
const ANCHA = 5;

export function dibujar(l, m) {
	const { xs, ancho } = columnas(m);
	dibujarResumen(l, m);
	m.cubetas.forEach((cubeta, i) => {
		const ocupada = Boolean(cubeta.cabeza || cubeta.raiz);
		l.casilla(`t[${i}]`, xs[i], 0, { ...CUBETA, tono: ocupada ? 'normal' : 'vacio' });
		l.rotulo(`numero${i}`, xs[i], -33, i, { clase: 'dato' });
		if (ocupada) {
			l.nodo(`salida${i}`, xs[i], 0, { forma: 'punto', w: 5, h: 5, tono: 'tinta' });
		}
		if (cubeta.raiz) {
			dibujarArbol(l, i, cubeta.raiz, xs[i]);
		}
		else {
			dibujarCadena(l, i, m, xs[i]);
		}
	});
	if (m.calculo) {
		dibujarCalculo(l, m, xs[m.calculo.i], ancho);
	}
}

/** Centro de cada columna y ancho de todas. Las cadenas ocupan siempre lo mismo; un árbol, lo que necesite. */
function columnas(m) {
	let ancho = 0;
	const xs = m.cubetas.map(({ raiz }) => {
		const [izq, der] = raiz ? extremos(raiz) : [COLUMNA / 2, COLUMNA / 2];
		const x = ancho + izq;
		ancho = x + der;
		return x;
	});
	return { xs, ancho };
}

function extremos(raiz) {
	const puestos = colocarArbol(raiz, n => [n.izq, n.der], n => anchoNodo(n.v), HUECO);
	const lado = signo => Math.max(COLUMNA / 2, ...puestos.map(p => signo * p.x + anchoNodo(p.nodo.v) / 2 + 14));
	return [lado(-1), lado(1)];
}

// ---- Lo que cuelga de una cubeta -----------------------------------------------

function dibujarCadena(l, i, m, x) {
	const nodos = m.fila?.i === i ? m.fila.nodos : m.cadena(i);
	nodos.forEach((n, k) => {
		l.ficha(n.id, x, PRIMERA + k * SALTO, {
			campos: [{ nombre: 'dato', texto: n.v, w: FICHA.dato }, { nombre: 'sig', enlace: true, nulo: n.sig === null, w: FICHA.enlace }], h: FICHA.h, desde: n.desde
		});
	});
	const orden = new Map(nodos.map((n, k) => [n.id, k]));
	enlazar(l, `t[${i}]`, -1, m.cubetas[i].cabeza, orden);
	nodos.forEach((n, k) => enlazar(l, n.id, k, n.sig, orden));
}

/** Al siguiente se baja recto. Si hay un nodo en medio que no se toca, se rodea. */
function enlazar(l, origen, k, destino, orden) {
	if (!destino) {
		return;
	}
	const desdeCubeta = k < 0;
	if (orden.get(destino.id) === k + 1) {
		l.arista(`${origen}.sig`, origen, destino.id, { puerto: desdeCubeta ? 'centro' : 'sig', puertoFin: { lado: 'arriba', dx: desdeCubeta ? 0 : SALIDA } });
		return;
	}
	l.arista(`${origen}.sig`, origen, destino.id, { puerto: { lado: 'der' }, puertoFin: { lado: 'der' }, ruta: 'arco', curva: -0.12 });
}

function dibujarArbol(l, i, raiz, x) {
	l.arbol(raiz, { x, y: PRIMERA + 6, nivel: NIVEL, separacion: HUECO });
	l.arista(`t[${i}].sig`, `t[${i}]`, raiz.id, { puerto: 'centro', puertoFin: 'arriba' });
}

// ---- La cuenta y el resumen ------------------------------------------------------

/** La cuenta va encima de su cubeta, sin salirse de la tabla: en los extremos, la flecha no sale del centro. */
function dibujarCalculo(l, m, x, ancho) {
	const { dato, i } = m.calculo;
	const n = m.cubetas.length;
	const texto = `${dato.v} ÷ ${n} = ${Math.floor(dato.v / n)}, resto ${i}`;
	const tope = MARGEN + anchoNodo(texto) / 2;
	const centro = Math.max(tope, Math.min(ancho - tope, x));
	l.nodo(dato.id, centro, -84, { texto, forma: 'caja', h: 34 });
	l.arista('calculo', dato.id, `t[${i}]`, { puerto: { lado: 'abajo', dx: x - centro }, puertoFin: { lado: 'arriba', dy: -24 } });
}

function dibujarResumen(l, m) {
	const n = m.cubetas.length;
	const peor = m.peor();
	const carga = `Factor de carga: ${m.tamano} ${m.tamano === 1 ? 'clave' : 'claves'} ÷ ${n} cubetas = ${mostrar(m.carga())}`;
	const [dx, dy] = n < ANCHA ? [0, 24] : [330, 0];
	l.rotulo('carga', MARGEN, -124 - dy, carga, { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('peor', MARGEN + dx, -124, `Peor búsqueda: ${peor} ${peor === 1 ? 'comparación' : 'comparaciones'}`, { clase: 'titulo', ancla: 'inicio' });
}
