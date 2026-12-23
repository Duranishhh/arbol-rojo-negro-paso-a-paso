// El árbol, con su sitio libre a la vista. Mientras se reparten claves se ven
// todas en fila debajo, y las que irán al padre, un poco más arriba.

import { colocarArbol } from '../../../vista/disposicion.js';
import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';
import { arbolB } from './comparado.js';

const ALTO = 40;
const ESQUINA = 9;
// En el móvil todo va más apretado, para que la letra no quede diminuta.
const NORMAL = { ranura: 38, margen: 16, separacion: 20, valor: 28 };
const ESTRECHO = { ranura: 30, margen: 13, separacion: 10, valor: 26 };

export function dibujarArbol(l, m, { huecos }) {
	const limites = `de ${m.minimo} a ${m.maximo} claves por nodo${m.maximoRaiz > m.maximo ? `; la raíz, hasta ${m.maximoRaiz}` : ''}`;
	l.rotulo('orden', 0, m.raiz ? -80 : -58, `Orden ${m.orden}: ${limites}`);
	if (!m.raiz) {
		dibujarVacio(l);
		return;
	}
	l.rotulo('ocupacion', 0, -56, ocupacion(m.llegadas.length, m.capacidad()), { clase: 'titulo' });
	ponerArbol(l, m.raiz, { orden: m.orden, capacidad: n => m.maximoDe(n), huecos, nivel: 78 + 7 * m.orden, contar: true, estrecho: l.estrecho });
	dibujarFila(l, m.fila);
}

/** El árbol y, debajo, un árbol B con las mismas claves llegadas en el mismo orden. Todo más apretado, para que quepan los dos. */
export function dibujarComparado(l, m, { huecos }) {
	if (!m.raiz) {
		dibujarVacio(l);
		return;
	}
	const opciones = { orden: m.orden, huecos, nivel: 62 + 4 * m.orden, estrecho: l.estrecho };
	l.rotulo('ocupacion', 0, -46, `Árbol B*. ${ocupacion(m.llegadas.length, m.capacidad())}`, { clase: 'titulo' });
	ponerArbol(l, m.raiz, { ...opciones, capacidad: n => m.maximoDe(n) });
	const raiz = conIds(arbolB(m.llegadas, m.orden));
	const titulo = `Árbol B con las mismas claves. ${ocupacion(m.llegadas.length, contarNodos(raiz) * m.maximo)}`;
	l.grupo('arbolB', '', g => {
		g.rotulo('ocupacion', 0, -46, titulo, { clase: 'titulo' });
		ponerArbol(g, raiz, { ...opciones, capacidad: () => m.maximo });
	}, { separacion: 40 });
	dibujarFila(l, m.fila);
}

function dibujarVacio(l) {
	l.nulo('vacio', 0, 0, { texto: 'nulo' });
	l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
}

const ocupacion = (claves, sitios) => `Ocupación: ${claves} de ${sitios} sitios, ${Math.round(100 * claves / sitios)} %`;

/** capacidad(nodo): cuántas claves admite, que en la raíz pueden ser más. */
function ponerArbol(l, raiz, { orden, capacidad, huecos, nivel, contar, estrecho }) {
	const medidas = estrecho ? ESTRECHO : NORMAL;
	const ranura = Math.min(medidas.ranura, orden < 6 ? 38 : 34);
	const cortesDe = nodo => cortes(nodo, ranura, medidas.margen, huecos ? capacidad(nodo) : 1);
	const sitios = colocarArbol(raiz, n => n.hijos, n => 2 * cortesDe(n).at(-1), medidas.separacion);
	for (const { nodo, x, nivel: k, padre, indice } of sitios) {
		const y = k * nivel;
		dibujarNodo(l, nodo, x, y, cortesDe(nodo), medidas.valor);
		if (contar) {
			contarClaves(l, nodo, x, y, cortesDe(nodo).at(-1), `${nodo.claves.length} de ${capacidad(nodo)}`);
		}
		if (padre) {
			// Cuelga de la línea que separa a sus claves vecinas, sin tocar las esquinas.
			const lineas = cortesDe(padre);
			const tope = lineas.at(-1) - ESQUINA;
			const dx = Math.max(-tope, Math.min(tope, lineas[indice]));
			l.arista(`${padre.id}.h${indice}`, padre.id, nodo.id, { puerto: { dx, dy: ALTO / 2 }, puertoFin: 'arriba', flecha: false });
		}
	}
}

/** Las líneas verticales de un nodo, de borde a borde, medidas desde su centro. */
function cortes(nodo, ranura, margen, capacidad) {
	const anchos = nodo.claves.map(c => Math.max(ranura, medir(mostrar(c.v)) + margen));
	while (anchos.length < capacidad) {
		anchos.push(ranura);
	}
	const total = anchos.reduce((a, b) => a + b, 0);
	return anchos.reduce((lista, w) => [...lista, lista.at(-1) + w], [-total / 2]);
}

function dibujarNodo(l, nodo, x, y, lineas, ancho) {
	l.poner('marco', nodo.id, { x, y, w: 2 * lineas.at(-1), h: ALTO, cortes: lineas.slice(1, -1), usadas: nodo.claves.length, tono: 'normal' });
	nodo.claves.forEach((c, i) => l.valor(c, x + (lineas[i] + lineas[i + 1]) / 2, y, { w: ancho, h: ALTO - 12 }));
}

/** Cuánto lleva cada nodo: bajo las hojas y al lado de los demás, donde no hay enlaces. */
function contarClaves(l, nodo, x, y, medioAncho, texto) {
	if (nodo.hijos.length === 0) {
		l.rotulo(`${nodo.id}.lleva`, x, y + ALTO / 2 + 16, texto, { clase: 'mono' });
	}
	else {
		l.rotulo(`${nodo.id}.lleva`, x + medioAncho + 12, y, texto, { clase: 'mono', ancla: 'inicio' });
	}
}

function dibujarFila(l, fila) {
	if (!fila) {
		return;
	}
	l.grupo('fila', 'Las claves que se reparten, en orden', g => fila.claves.forEach((c, i) => {
		const [x, y] = [i * 42, fila.cortes.includes(i) ? 0 : 30];
		g.casilla(`c${i}`, x, y, { w: 42, h: 36 });
		g.valor(c, x, y, { w: 30, h: 26 });
	}));
}

/** Cada clave conserva su id entre pasos, para que se la vea moverse. */
function conIds({ claves, hijos }, id = 'b') {
	return { id, claves: claves.map(v => ({ id: `b${v}`, v })), hijos: hijos.map((h, i) => conIds(h, `${id}.${i}`)) };
}

const contarNodos = nodo => nodo.hijos.reduce((suma, h) => suma + contarNodos(h), 1);
