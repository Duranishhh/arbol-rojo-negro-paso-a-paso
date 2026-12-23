import { dibujarGrafo } from '../../_comun/grafo.js';
import { nombrar, fila, enGrupo } from './modelo.js';

const MAX_FILAS = 9;
const FILA = { ancho: 92, alto: 28, saltoX: 116, saltoY: 42 };
const CASILLA = 34;

/** El grafo con un color por grupo; debajo, los grupos; al lado, la lista de aristas. */
export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true, tono: v => m.grupoDe(v)?.tono });
	if (m.lista.length === 0) {
		return;
	}
	const { x1, x2 } = l.limites();
	const debajo = { separacion: 34, alinear: 'inicio' };
	const ponerGrupos = () => m.grupos.length > 0 && l.grupo('grupos', `Grupos: ${m.grupos.length}`, g => dibujarGrupos(g, m), debajo);
	if (l.estrecho) {
		// En una pantalla estrecha no cabe nada al lado del grafo.
		const columnas = Math.max(3, Math.floor((x2 - x1 + FILA.saltoX - FILA.ancho) / FILA.saltoX));
		l.grupo('lista', 'Aristas', g => dibujarLista(g, m, columnas), debajo);
		ponerGrupos();
		return;
	}
	ponerGrupos();
	const columnas = Math.ceil(m.lista.length / MAX_FILAS);
	l.grupo('lista', 'Aristas', g => dibujarLista(g, m, columnas), { donde: 'derecha', separacion: 54, alinear: 'inicio' });
}

/** Los vértices de un mismo grupo van pegados y del mismo color. */
function dibujarGrupos(l, m) {
	let x = 0;
	for (const { miembros, tono } of m.grupos) {
		miembros.forEach((id, i) => {
			const lados = miembros.length === 1 ? 'todos' : i === 0 ? 'izq' : i === miembros.length - 1 ? 'der' : 'ninguno';
			l.casilla(enGrupo({ id }), x + CASILLA / 2, 0, { w: CASILLA, h: CASILLA, texto: id, tono, lados });
			x += CASILLA;
		});
		x += 12;
	}
}

/** De arriba abajo y, si hay varias columnas, luego a la derecha. */
function dibujarLista(l, m, columnas) {
	const filas = Math.ceil(m.lista.length / columnas);
	m.lista.forEach((id, i) => {
		const e = m.arista(id);
		l.ficha(fila(e), Math.floor(i / filas) * FILA.saltoX, (i % filas) * FILA.saltoY, {
			campos: [{ nombre: 'dato', texto: nombrar(e).texto, w: 54 }, { nombre: 'dato', texto: e.peso, w: 38 }], h: FILA.alto
		});
	});
}
