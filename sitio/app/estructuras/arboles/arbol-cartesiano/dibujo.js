import { mostrar } from '../../../nucleo/textos.js';
import { NODO, medir } from '../../../vista/medidas.js';

// Cada nodo cae justo debajo de su casilla: hacia la derecha manda la posición y
// hacia abajo, el valor. Son los dos ejes que dan nombre al árbol.

const RADIO = NODO / 2;
const ARREGLO = -124;
const CASILLA = 44;
const PILA = 34;

/** Hacia abajo, los niveles del árbol. */
export function dibujarPorNiveles(l, m) {
	dibujar(l, m, m => {
		const nivel = nivelesDe(m);
		const alto = repartir(Math.max(0, ...nivel.values()), 70, 44);
		return n => nivel.get(n.id) * alto;
	});
}

/** Hacia abajo, el valor: cuanto mayor, más abajo. Cada uno tiene su altura desde el principio. */
export function dibujarPorValor(l, m) {
	dibujar(l, m, m => {
		const orden = [...new Set(m.valores.map(d => d.v))].sort((a, b) => a - b);
		const alto = repartir(orden.length - 1, 46, 28);
		return n => orden.indexOf(n.v) * alto;
	});
}

function dibujar(l, m, alturas) {
	if (m.valores.length === 0) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	const ancho = Math.max(56, ...m.valores.map(d => Math.ceil(medir(mostrar(d.v))) + 20));
	const x = i => (i - (m.valores.length - 1) / 2) * ancho;
	const nodos = todos(m);
	const y = alturas(m);
	const abajo = Math.max(0, ...nodos.map(y)) + RADIO;

	if (m.pedido) {
		dibujarFranja(l, m, x, ancho, abajo);
	}
	const llegados = nodos.length;
	l.fila('a', m.valores, { y: ARREGLO, w: ancho, h: CASILLA, tono: i => (i < llegados ? 'normal' : 'vacio') });
	const enPila = new Set(m.pedido ? [] : m.pila);
	nodos.forEach(n => l.nodo(n.id, x(n.i), y(n), { texto: n.v, tono: enPila.has(n) ? 'd' : 'normal', desde: n.desde }));
	nodos.forEach(n => ['izq', 'der'].filter(lado => n[lado]).forEach(lado => l.arista(`${n.id}.${lado}`, n.id, n[lado].id, { flecha: false })));
	if (m.raiz) {
		l.puntero('raíz', m.raiz.id, { fijo: true });
	}
	if (!m.pedido) {
		dibujarPila(l, m, x(m.valores.length - 1) + ancho / 2);
	}
}

/** Los del árbol y, si lo hay, el que aún busca su sitio. */
function todos(m) {
	return [...m.nodos(), ...(m.nuevo ? [m.nuevo] : [])];
}

const repartir = (cuantos, normal, minimo) => Math.max(minimo, Math.min(normal, 350 / Math.max(1, cuantos)));

/**
 * El nivel de cada nodo. El nuevo se pone justo debajo de la cima de la pila, con
 * lo que ya tenga a su izquierda: por eso se ve subir mientras van saliendo otros.
 */
function nivelesDe(m) {
	const nivel = new Map();
	const poner = (n, k) => {
		if (n && !nivel.has(n.id)) {
			nivel.set(n.id, k);
			poner(n.izq, k + 1);
			poner(n.der, k + 1);
		}
	};
	poner(m.nuevo, m.pila.length);
	poner(m.raiz, 0);
	return nivel;
}

/** El tramo, de arriba abajo: del árbol solo interesa lo que cae dentro. */
function dibujarFranja(l, m, x, ancho, abajo) {
	const { desde, hasta } = m.pedido;
	const [y1, y2] = [ARREGLO - CASILLA / 2 - 10, abajo + 14];
	const centro = (x(desde) + x(hasta)) / 2;
	l.region('pedido', centro, (y1 + y2) / 2, (hasta - desde + 1) * ancho, y2 - y1, { tono: 'vacio', trazo: 'discontinuo' });
	l.rotulo('pedido.texto', centro, y1 - 13, desde === hasta ? `Posición ${desde}` : `Posiciones ${desde} a ${hasta}`, { clase: 'titulo' });
}

/** Con sitio para todos los que llegará a haber, para que no cambie de tamaño a mitad. */
function dibujarPila(l, m, derecha) {
	const datos = m.pila.map(n => ({ id: `p-${n.id}`, v: n.v, desde: `/${n.id}` }));
	const caben = Math.max(3, m.sitioEnPila());
	const casillas = [...datos, ...Array(caben - datos.length).fill(null)];
	const comun = { indices: false, w: 50, h: PILA, tono: (i, d) => (d ? 'd' : 'vacio') };
	const titulo = 'La pila: la rama derecha';
	if (l.estrecho) {
		l.grupo('pila', titulo, g => g.fila('p', casillas, comun), { separacion: 30, alinear: 'inicio' });
		return;
	}
	l.grupo('pila', titulo, g => g.fila('p', casillas, { ...comun, x: derecha + 85, y: (caben - 1) * PILA, vertical: true }), { donde: 'aqui' });
}
