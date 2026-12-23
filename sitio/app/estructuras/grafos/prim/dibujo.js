import { dibujarGrafo } from '../../_comun/grafo.js';
import { nombrar, fila } from './modelo.js';

const FICHA = { nombre: 44, peso: 28, ancho: 72, alto: 28 };
const SALTO = { x: 83, y: 42 };
const MAX_FILAS = 8;

/** El grafo; debajo, el árbol que va saliendo; al lado, la frontera. */
export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true });
	if (m.dentro.length === 0) {
		return;
	}
	const { x1, x2 } = l.limites();
	const porFila = Math.max(3, Math.floor((x2 - x1 + SALTO.x - FICHA.ancho) / SALTO.x));
	const enRenglones = i => [(i % porFila) * SALTO.x, Math.floor(i / porFila) * SALTO.y];
	const debajo = { separacion: 30, alinear: 'inicio', mismosIds: true };
	if (l.estrecho) {
		// En una pantalla estrecha no cabe nada al lado.
		l.grupo('frontera', TITULO, g => ponerFichas(g, m, 'frontera', m.frontera, enRenglones), debajo);
		l.grupo('arbol', tituloDelArbol(m), g => ponerFichas(g, m, 'arbol', m.elegidas, enRenglones), debajo);
		return;
	}
	l.grupo('arbol', tituloDelArbol(m), g => ponerFichas(g, m, 'arbol', m.elegidas, enRenglones), debajo);
	const enColumnas = i => [Math.floor(i / MAX_FILAS) * SALTO.x, (i % MAX_FILAS) * SALTO.y];
	l.grupo('frontera', TITULO, g => ponerFichas(g, m, 'frontera', m.frontera, enColumnas), { donde: 'derecha', separacion: 54, alinear: 'inicio', mismosIds: true });
}

const TITULO = 'Frontera';
const tituloDelArbol = m => `Aristas del árbol. Peso total: ${m.pesoTotal()}`;

/** Una ficha por arista, con su peso. Al elegirla, viaja de la frontera al árbol. */
function ponerFichas(l, m, nombre, ids, sitio) {
	if (ids.length === 0) {
		l.casilla(`${nombre}.vacio`, FICHA.ancho / 2, 0, { w: FICHA.ancho, h: FICHA.alto, tono: 'vacio' });
	}
	ids.forEach((id, i) => {
		const e = m.arista(id);
		const [x, y] = sitio(i);
		l.ficha(fila(e), x + FICHA.ancho / 2, y, { campos: [{ nombre: 'dato', texto: nombrar(e).texto, w: FICHA.nombre }, { nombre: 'dato', texto: e.peso, w: FICHA.peso }], h: FICHA.alto });
	});
}
