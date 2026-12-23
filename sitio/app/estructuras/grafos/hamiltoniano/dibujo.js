import { dibujarGrafo } from '../../_comun/grafo.js';

const FILA = 30;
const COLUMNA = { vertice: 34, coste: 38, vecino: 28 };
/** Cuántos niveles se ven a la vez. En los grafos grandes, los últimos. */
const CABEN = 12;

/** El grafo y, al lado, el camino en orden con lo que queda por probar en cada vértice. */
export function dibujarBusqueda(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes);
	dibujarCamino(l, m, false);
}

/** Lo mismo, con el gasto acumulado y la mejor ruta que se conoce. */
export function dibujarRutas(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true });
	if (m.mejor) {
		l.grupo('mejor', `Mejor ruta conocida: cuesta ${m.mejor.coste}`, g => ponerLetras(g, m, m.mejor.ruta), { separacion: 34 });
	}
	dibujarCamino(l, m, true);
}

function dibujarCamino(l, m, conCoste) {
	if (m.camino.length === 0) {
		return;
	}
	if (l.estrecho) {
		// En una pantalla estrecha no cabe nada al lado: solo el camino y cuánto queda por probar.
		const gasto = conCoste ? `: cuesta ${gastado(m)}` : '';
		// En un ciclo cerrado ya no importa, y con más de doce vértices no se leería.
		const conPendientes = !m.cerrado && m.vertices.length <= CABEN;
		const titulo = `${m.cerrado ? 'Ciclo' : 'Camino'}${gasto}${conPendientes ? ' (debajo, vecinos por probar)' : ''}`;
		l.grupo('camino', titulo, g => {
			ponerLetras(g, m, m.ruta(), conPendientes ? FILA + 24 : FILA + 6);
			if (conPendientes) {
				ponerPendientes(g, m);
			}
		}, { separacion: m.mejor ? 22 : 34 });
		return;
	}
	const titulo = conCoste ? 'Camino, gasto y vecinos' : 'Camino y vecinos';
	l.grupo('niveles', titulo, g => ponerNiveles(g, m, conCoste), { donde: 'derecha', separacion: 60 });
}

const gastado = m => (m.cerrado ? m.costeCerrado() : m.camino.at(-1).coste);

const letrasPorFila = m => Math.min(11, m.vertices.length + 1);

/** Una tira de casillas con los vértices de una ruta, en varios renglones si es larga. */
function ponerLetras(l, m, ruta, renglon = FILA + 6) {
	const porFila = letrasPorFila(m);
	l.reserva('sitio', porFila * FILA / 2, 0, porFila * FILA, FILA);
	ruta.forEach((v, i) => {
		const [x, y] = [(i % porFila + 0.5) * FILA, Math.floor(i / porFila) * renglon];
		l.casilla(`letra[${i}]`, x, y, { w: FILA, h: FILA });
		// El primero se repite al final de una ruta cerrada: necesita otro nombre.
		l.valor({ id: `en.${v}.${i > 0 && v === ruta[0] ? 'fin' : ''}`, v, desde: `/${v}` }, x, y, { w: FILA - 6, h: FILA - 6 });
	});
}

/** Debajo de cada letra, cuántos vecinos le quedan por probar. */
function ponerPendientes(l, m) {
	const porFila = letrasPorFila(m);
	const renglon = FILA + 24;
	m.camino.forEach((nivel, i) => {
		const quedan = nivel.vecinos.filter(v => m.queda(nivel, v)).length;
		l.rotulo(`quedan.${i}`, (i % porFila + 0.5) * FILA, Math.floor(i / porFila) * renglon + FILA / 2 + 11, quedan);
	});
}

/** Una fila por vértice del camino, de arriba abajo. */
function ponerNiveles(l, m, conCoste) {
	const masVecinos = Math.max(...m.vertices.map(v => m.vecinos(v.id).length), 1);
	const inicio = COLUMNA.vertice + (conCoste ? COLUMNA.coste : 0) + 10;
	const ancho = inicio + masVecinos * COLUMNA.vecino;
	const alto = Math.min(CABEN, m.vertices.length) * FILA;
	const tapados = Math.max(0, m.camino.length - CABEN);
	l.reserva('sitio', ancho / 2, alto / 2, ancho, alto);
	m.camino.slice(tapados).forEach((nivel, k) => {
		const y = (k + 0.5) * FILA;
		ponerVertice(l, m, nivel, y, tapados + k);
		if (conCoste) {
			l.rotulo(`gasto.${nivel.v}`, COLUMNA.vertice + COLUMNA.coste / 2 + 3, y, nivel.coste, { clase: 'dato' });
		}
		nivel.vecinos.forEach((v, i) => {
			l.valor({ id: `${nivel.v}.${v}`, v }, inicio + (i + 0.5) * COLUMNA.vecino, y, { w: COLUMNA.vecino - 5, h: FILA - 7, estado: estadoDe(m, nivel, v) });
		});
	});
	l.rotulo('nota', 0, alto + 16, m.mejor ? 'En gris: ya usados, probados o caros.' : 'En gris: ya usados o probados.', { ancla: 'inicio' });
	if (tapados) {
		l.rotulo('tapados', 0, alto + 34, `Más arriba, sin dibujar: ${tapados}.`, { ancla: 'inicio' });
	}
}

function ponerVertice(l, m, nivel, y, puesto) {
	const x = COLUMNA.vertice / 2;
	l.casilla(`nivel.${puesto}`, x, y, { w: COLUMNA.vertice, h: FILA });
	l.valor({ id: `en.${nivel.v}`, v: nivel.v, desde: `/${nivel.v}` }, x, y, { w: COLUMNA.vertice - 8, h: FILA - 6 });
}

/** El vecino por el que sigue el camino, los que ya no se pueden elegir y los que quedan. */
function estadoDe(m, nivel, v) {
	// En un camino cerrado, del último se vuelve al primero.
	const siguiente = m.ruta()[m.camino.indexOf(nivel) + 1];
	if (siguiente === v) {
		return 'solucion';
	}
	return m.queda(nivel, v) ? undefined : 'descartado';
}
