// El azul es siempre el papel de mínimo y el amarillo, el de máximo: por niveles
// enteros en el mín-máx y por lados del nodo en el de intervalos. Los nodos son
// posiciones fijas y los valores viajan entre ellas, igual que en el arreglo.

import { esDeMinimos } from './modelo.js';

const NIVEL = 78;
const TONOS = ['a', 'b'];

export function dibujarNiveles(l, m) {
	dibujarSoloNiveles(l, m);
	if (m.datos.length > 0) {
		l.grupo('arreglo', 'Así se guarda', g => arregloDeNiveles(g, m), { separacion: 48 });
	}
}

export function dibujarSoloNiveles(l, m) {
	if (m.datos.length === 0) {
		l.grupo('arreglo', null, g => g.fila('a', [null], { w: 44, h: 44 }));
		return;
	}
	l.grupo('arbol', null, g => arbolDeNiveles(g, m));
}

export function dibujarIntervalos(l, m) {
	dibujarSoloIntervalos(l, m);
	if (m.datos.length > 0) {
		l.grupo('arreglo', 'Así se guarda: dos casillas seguidas por nodo', g => arregloDePares(g, m), { separacion: 48 });
	}
}

export function dibujarSoloIntervalos(l, m) {
	if (m.datos.length === 0) {
		l.grupo('arreglo', null, g => arregloDePares(g, m));
		return;
	}
	l.grupo('arbol', null, g => arbolDeIntervalos(g, m));
}

// ---- Niveles alternos ---------------------------------------------------------

const tonoDeNivel = i => TONOS[esDeMinimos(i) ? 0 : 1];

function arbolDeNiveles(l, m) {
	const nodo = i => (i < m.datos.length ? { id: `p${i}`, i } : null);
	const puestos = l.arbol(nodo(0), { hijos: n => [nodo(2 * n.i + 1), nodo(2 * n.i + 2)], texto: () => '', tono: n => tonoDeNivel(n.i), nivel: NIVEL });
	for (const { nodo: n, x, nivel } of puestos) {
		l.valor(m.datos[n.i], x, nivel * NIVEL, { w: 40, h: 40, forma: 'circulo', tono: tonoDeNivel(n.i) });
	}
	const margen = Math.min(...puestos.map(p => p.x)) - 40;
	for (let nivel = 0; nivel <= Math.max(...puestos.map(p => p.nivel)); nivel++) {
		l.rotulo(`nivel${nivel}`, margen, nivel * NIVEL, nivel % 2 ? 'máximos' : 'mínimos', { ancla: 'fin', clase: 'titulo' });
	}
	if (m.salto) {
		dibujarSalto(l, m.salto);
	}
}

/** Une a un nodo con su abuelo. Si está por fuera, se curva para no pisar al padre. */
function dibujarSalto(l, [nieto, abuelo]) {
	const porFuera = nieto === 4 * abuelo + 3 ? 1 : nieto === 4 * abuelo + 6 ? -1 : 0;
	l.arista('salto', `p${nieto}`, `p${abuelo}`, { flecha: false, estado: 'comparando', ...(porFuera ? { ruta: 'arco', curva: 0.13 * porFuera } : {}) });
}

function arregloDeNiveles(l, m) {
	const w = m.datos.length > 16 ? 36 : 44;
	l.fila('a', m.datos, { w, h: w, tono: tonoDeNivel, tonoValor: tonoDeNivel });
}

// ---- Intervalos ---------------------------------------------------------------

const NODO = { w: 98, h: 44 };
const MITAD = { w: 44, h: 34 };

/** Un valor sin pareja no lleva color: hace de mínimo y de máximo a la vez. */
const tonoDeLado = (m, i) => (m.estaCompleto(i >> 1) ? TONOS[i % 2] : 'normal');

function arbolDeIntervalos(l, m) {
	const nodo = k => (k < m.nodos ? { id: `p${k}`, k } : null);
	const puestos = l.arbol(nodo(0), { hijos: n => [nodo(2 * n.k + 1), nodo(2 * n.k + 2)], texto: () => '', forma: () => 'caja', w: NODO.w, nivel: NIVEL, separacion: 14 });
	for (const { nodo: n, x, nivel } of puestos) {
		[2 * n.k, 2 * n.k + 1].filter(i => m.datos[i]).forEach(i => {
			l.valor(m.datos[i], x + (i % 2 ? 23 : -23), nivel * NIVEL, { ...MITAD, tono: tonoDeLado(m, i) });
		});
	}
	l.rotulo('lado0', -7, -38, 'mínimos', { clase: 'titulo', ancla: 'fin' });
	l.rotulo('lado1', 7, -38, 'máximos', { clase: 'titulo', ancla: 'inicio' });
}

function arregloDePares(l, m) {
	const casillas = Math.max(2, 2 * m.nodos);
	const w = casillas > 16 ? 34 : 42;
	const x = i => i * w + (i >> 1) * 10;
	for (let i = 0; i < casillas; i++) {
		l.casilla(`a[${i}]`, x(i), 0, { w, h: 42, indice: i, lados: i % 2 ? 'der' : 'izq', tono: m.datos[i] ? tonoDeLado(m, i) : 'vacio' });
	}
	m.datos.forEach((dato, i) => l.valor(dato, x(i), 0, { w: w - 10, h: 32, tono: tonoDeLado(m, i) }));
}

