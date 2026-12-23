// Cada nodo lleva escrito el texto que se lee hasta él. Así se comprueba de un
// vistazo que un enlace de fallo va a un final suyo: de «she» a «he».
// Los enlaces que van a la raíz son casi todos: se escriben junto al nodo, porque
// dibujados taparían los demás.

import { anchoNodo } from '../../../vista/medidas.js';
import { finalMasLargo } from './modelo.js';

const ALTO = 44;
const FILA = 80;
const HUECO = 60;
const HUECO_ESTRECHO = 54;
const A_LA_RAIZ = '← raíz';

export function dibujar(l, m) {
	const nodos = m.nodos();
	const sitios = colocar(m, nodos, l.estrecho ? HUECO_ESTRECHO : HUECO);
	const camino = m.actual ? m.actual.texto : null;
	for (const nodo of nodos) {
		const { x, y } = sitios.get(nodo);
		l.nodo(nodo.id, x, y, { texto: nodo === m.raiz ? 'raíz' : nodo.texto, doble: nodo.fin, tono: nodo === m.raiz ? 'tenue' : 'normal' });
		for (const hijo of nodo.hijos) {
			const recorrida = camino?.startsWith(hijo.texto);
			l.arista(`${nodo.id}.${hijo.letra}`, nodo.id, hijo.id, { flecha: false, peso: hijo.letra, tono: recorrida ? 'fuerte' : 'normal' });
		}
	}
	if (nodos.some(n => n.fallo)) {
		dibujarEnlaces(l, m, nodos, sitios);
	}
	if (m.cola) {
		l.grupo('cola', 'Cola', g => dibujarCola(g, m), { donde: 'arriba', separacion: 34 });
	}
	if (m.texto) {
		l.grupo('texto', 'Texto', g => dibujarTexto(g, m), { donde: 'arriba', separacion: 30 });
	}
}

// ---- Dónde va cada nodo -----------------------------------------------------------

const anchoDe = nodo => anchoNodo(nodo.texto || 'raíz');

/** Cada hoja ocupa su fila y los demás nodos se centran frente a sus hijos. */
function repartirAlturas(nodo, siguienteFila, alturas = new Map()) {
	nodo.hijos.forEach(h => repartirAlturas(h, siguienteFila, alturas));
	const extremos = [nodo.hijos[0], nodo.hijos.at(-1)].map(h => alturas.get(h));
	alturas.set(nodo, nodo.hijos.length === 0 ? siguienteFila() : (extremos[0] + extremos[1]) / 2);
	return alturas;
}

/** De izquierda a derecha: una columna por cada letra de más. */
function colocar(m, nodos, hueco) {
	let filas = 0;
	const alturas = repartirAlturas(m.raiz, () => FILA * filas++);
	const anchos = [];
	nodos.forEach(n => { anchos[n.texto.length] = Math.max(anchos[n.texto.length] ?? 0, anchoDe(n)); });
	let borde = 0;
	const columnas = anchos.map(ancho => {
		borde += ancho + hueco;
		return borde - hueco - ancho / 2;
	});
	return new Map(nodos.map(n => [n, { x: columnas[n.texto.length], y: alturas.get(n), w: anchoDe(n) }]));
}

// ---- Enlaces de fallo y de salida ---------------------------------------------------

const CURVAS = [0, 0.06, -0.06, 0.12, -0.12, 0.2, -0.2, 0.28, -0.28, 0.36, -0.36, 0.45, -0.45, 0.6, -0.6, 0.8, -0.8];
const TRAMOS = 30;
const RONDAS = 3;
/** Lo que se ensancha cada nodo para que ningún enlace lo roce al pasar. */
const AIRE = 12;
/** Diferencia mínima entre las curvas de dos enlaces que unen los mismos nodos. */
const SEPARACION = 0.12;
const OPCIONES = { fallo: { trazo: 'discontinuo', tono: 'a' }, salida: { tono: 'c' } };

/** El último trazado: mientras no cambien las palabras, sirve el mismo. */
let ultimo = { clave: null, curvas: null, rotulos: null };

function dibujarEnlaces(l, m, nodos, sitios) {
	const clave = JSON.stringify([l.estrecho, nodos.map(n => [n.texto, n.fin])]);
	if (ultimo.clave !== clave) {
		ultimo = { clave, ...trazar(m, nodos, sitios) };
	}
	for (const nodo of nodos) {
		if (nodo.fallo === m.raiz) {
			const [dx, dy] = ultimo.rotulos.get(nodo.texto) ?? SITIOS_ROTULO[0];
			l.rotulo(`${nodo.id}.aRaiz`, sitios.get(nodo).x + dx, sitios.get(nodo).y + dy, A_LA_RAIZ);
		}
	}
	for (const clase of ['fallo', 'salida']) {
		for (const nodo of nodos.filter(n => n[clase] && n[clase] !== m.raiz)) {
			const curva = ultimo.curvas.get(`${nodo.texto}.${clase}`) ?? 0;
			l.arista(`${nodo.id}.${clase}`, nodo.id, nodo[clase].id, { ruta: curva ? 'arco' : 'recta', curva, ...OPCIONES[clase] });
		}
	}
}

/**
 * Busca sitio para todos los enlaces que habrá al final, aunque aún falten
 * algunos: así los ya dibujados no se mueven al poner los siguientes.
 */
function trazar(m, nodos, sitios) {
	const porTexto = new Map(nodos.map(n => [n.texto, n]));
	const destinos = (clase, sirve) => nodos
		.map(nodo => ({ id: `${nodo.texto}.${clase}`, nodo, destino: porTexto.get(finalMasLargo(nodo.texto, sirve)) }))
		.filter(e => e.destino && e.destino !== m.raiz);
	const enlaces = [
		...destinos('fallo', t => porTexto.has(t)),
		...destinos('salida', t => porTexto.get(t)?.fin)
	];
	const conEnlace = new Set(enlaces.map(e => e.nodo));
	const conRotulo = nodos.filter(n => n !== m.raiz && !conEnlace.has(n));
	return acomodar(enlaces, conRotulo, nodos, sitios);
}

/** Coloca enlaces y rótulos por turnos: en cada ronda, cada uno se aparta de los demás. */
function acomodar(enlaces, conRotulo, nodos, sitios) {
	const fijas = estorbos(nodos, sitios);
	const parejas = emparejar(enlaces);
	let rotulos = new Map();
	for (let ronda = 0; ronda < RONDAS; ronda++) {
		const cajas = [...fijas, ...[...rotulos].map(([texto, [dx, dy]]) => cajaRotulo(sitios.get(conRotulo.find(n => n.texto === texto)), dx, dy))];
		parejas.forEach(pareja => elegirCurvas(pareja, parejas, cajas, sitios));
		rotulos = colocarRotulos(conRotulo, nodos, parejas.flatMap(p => p.puntos), sitios);
	}
	return { curvas: new Map(parejas.flatMap(p => p.ids.map((id, i) => [id, p.curvas[i]]))), rotulos };
}

/** Si el enlace de fallo y el de salida unen los mismos nodos, se colocan a la vez. */
function emparejar(enlaces) {
	const parejas = [];
	for (const { id, nodo, destino } of enlaces) {
		const gemelo = parejas.find(p => p.nodo === nodo && p.destino === destino);
		if (gemelo) {
			gemelo.ids.push(id);
		}
		else {
			parejas.push({ ids: [id], nodo, destino, curvas: [], puntos: [] });
		}
	}
	return parejas;
}

/** La curva que menos estorba a los nodos, a los rótulos y a los otros enlaces. Si son dos, bien separadas. */
function elegirCurvas(pareja, parejas, cajas, sitios) {
	const { nodo, destino, ids } = pareja;
	const [o, d] = [sitios.get(nodo), sitios.get(destino)];
	const libres = cajas.filter(c => !c.nodo || (c.nodo !== nodo && c.nodo !== destino));
	const otros = parejas.filter(p => p !== pareja).flatMap(p => p.puntos);
	const notas = CURVAS.map((curva, i) => molestia(puntosDeArco(o, d, curva), libres, otros) + i);
	const mejorCon = i => masBaja(notas.map((nota, j) => (Math.abs(CURVAS[i] - CURVAS[j]) < SEPARACION ? Infinity : nota)));
	const primera = masBaja(ids.length === 1 ? notas : notas.map((nota, i) => nota + notas[mejorCon(i)]));
	const elegidas = ids.length === 1 ? [primera] : [primera, mejorCon(primera)];
	pareja.curvas = elegidas.map(i => CURVAS[i]);
	pareja.puntos = pareja.curvas.flatMap(curva => puntosDeArco(o, d, curva));
}

const masBaja = notas => notas.indexOf(Math.min(...notas));

/** Lo que un enlace no debe tapar: sobre todo los nodos, y también las letras de las ramas. */
function estorbos(nodos, sitios) {
	const cuerpos = nodos.map(nodo => ({ nodo, ...sitios.get(nodo), w: anchoDe(nodo) + AIRE, h: ALTO + AIRE, peso: 40 }));
	const letras = nodos.flatMap(n => n.hijos.map(h => {
		const [a, b] = [sitios.get(n), sitios.get(h)];
		return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: 20, h: 20, peso: 7 };
	}));
	return [...cuerpos, ...letras];
}

const dentro = ([x, y], c, margen) => Math.abs(x - c.x) < c.w / 2 + margen && Math.abs(y - c.y) < c.h / 2 + margen;

function molestia(puntos, cajas, puestos) {
	const tapa = p => cajas.reduce((suma, c) => suma + (dentro(p, c, 2) ? c.peso : 0), 0);
	const roza = ([x, y]) => puestos.some(([px, py]) => (x - px) ** 2 + (y - py) ** 2 < 81);
	return puntos.reduce((suma, p) => suma + tapa(p) + (roza(p) ? 2 : 0), 0);
}

/** Puntos repartidos por el arco que une dos nodos. */
function puntosDeArco(o, d, curva) {
	const control = [(o.x + d.x) / 2 - (d.y - o.y) * curva * 2, (o.y + d.y) / 2 + (d.x - o.x) * curva * 2];
	return Array.from({ length: TRAMOS - 1 }, (_, i) => {
		const t = (i + 1) / TRAMOS;
		const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
		return [a * o.x + b * control[0] + c * d.x, a * o.y + b * control[1] + c * d.y];
	});
}

// ---- El rótulo de los enlaces que van a la raíz -------------------------------------------

/** Debajo del nodo o encima y, si pasa por ahí algún enlace, un poco a un lado. */
const SITIOS_ROTULO = [[0, 34], [0, -34], [-14, 34], [14, 34], [-14, -34], [14, -34], [-26, 36], [26, 36], [-26, -36], [26, -36]];
const cajaRotulo = ({ x, y }, dx, dy) => ({ x: x + dx, y: y + dy, w: 44, h: 18, peso: 15 });

/** Cada rótulo toma el primer sitio que no pisa ningún enlace, rama, nodo ni otro rótulo. */
function colocarRotulos(conRotulo, nodos, puntosDeEnlaces, sitios) {
	const ramas = nodos.flatMap(n => n.hijos.flatMap(h => puntosDeArco(sitios.get(n), sitios.get(h), 0)));
	const puntos = [...puntosDeEnlaces, ...ramas];
	const cajas = estorbos(nodos, sitios);
	const elegidos = new Map();
	for (const nodo of conRotulo) {
		const notas = SITIOS_ROTULO.map(([dx, dy], i) => {
			const caja = cajaRotulo(sitios.get(nodo), dx, dy);
			const pisadas = cajas.filter(c => c.nodo !== nodo && seTocan(c, caja)).length;
			return puntos.filter(p => dentro(p, caja, 2)).length * 5 + pisadas * 50 + i;
		});
		const [dx, dy] = SITIOS_ROTULO[masBaja(notas)];
		elegidos.set(nodo.texto, [dx, dy]);
		cajas.push(cajaRotulo(sitios.get(nodo), dx, dy));
	}
	return elegidos;
}

const seTocan = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

// ---- La cola y el texto ----------------------------------------------------------------

function dibujarCola(l, m) {
	if (m.cola.length === 0) {
		l.casilla('vacia', 32, 0, { w: 64, h: 38, tono: 'tenue', texto: 'vacía' });
		return;
	}
	let x = 0;
	for (const nodo of m.cola) {
		const w = anchoDe(nodo) + 6;
		l.casilla(`cola.${nodo.id}.hueco`, x + w / 2, 0, { w, h: 38 });
		// Solo se señala al entrar: la cola dice quién espera, no por dónde vamos.
		const estado = l.estados.get(nodo.id) === 'frontera' ? 'frontera' : undefined;
		l.valor({ id: `cola.${nodo.id}`, v: nodo.texto }, x + w / 2, 0, { w: w - 8, h: 30, estado });
		x += w;
	}
}

const FILA_APARICION = 27;

/** El texto, con las letras del nodo actual en color y cada aparición debajo de donde está. */
function dibujarTexto(l, m) {
	const w = l.estrecho ? 34 : 40;
	const enCurso = m.leidas - m.actual.texto.length;
	[...m.texto].forEach((letra, i) => {
		const tono = i >= m.leidas ? 'normal' : i >= enCurso ? 'a' : 'tenue';
		l.casilla(m.casillaDe(i), i * w, 0, { w, h: 38, texto: letra, indice: i + 1, ladoIndice: 'arriba', tono });
	});
	const finales = [];
	for (const aparicion of m.apariciones) {
		const libre = finales.findIndex(fin => fin <= aparicion.inicio);
		const fila = libre < 0 ? finales.length : libre;
		finales[fila] = aparicion.fin;
		const ancho = (aparicion.fin - aparicion.inicio) * w;
		l.valor(aparicion, aparicion.inicio * w - w / 2 + ancho / 2, 35 + fila * FILA_APARICION, { w: ancho - 4, h: 23, exacto: true, tono: 'c' });
	}
	// Sitio para dos renglones: así el dibujo no salta con cada aparición.
	l.reserva('hueco', 0, 35 + FILA_APARICION / 2, w, FILA_APARICION * 2);
}
