import { dibujarArbol } from '../../_comun/arbol.js';
import { anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

const NIVEL = 74;
const NIVEL_BAJO = 56;
const HACIA_LA_FILA = 290;

/** Con un árbol ancho o una fila larga, uno al lado del otro quedarían pequeños. */
const cabenAlLado = m => m.tamano <= 12 && !(m.fila?.casillas.length > 7);

export const dibujarAlLado = (l, m, ajustes) => dibujar(l, m, ajustes, cabenAlLado(m));
export const dibujarDebajo = (l, m, ajustes) => dibujar(l, m, ajustes, false);

/**
 * El árbol, con sus cuentas a los lados de la raíz (nunca hay nadie más en ese
 * nivel), la raya del límite y, cuando se rehace una rama, la fila.
 */
function dibujar(l, m, { tamanos }, alLado) {
	const nivel = nivelesOcupados(m) > 7 ? NIVEL_BAJO : NIVEL;
	dibujarArbol(l, m, {
		nivel, separacion: 26, insigniaGrande: true,
		insignia: n => m.tamanos[n.id] ?? (tamanos ? m.nodos(n).length : undefined)
	});
	dibujarRaya(l, m, nivel, alLado);
	if (m.fila) {
		dibujarFila(l, m.fila, nivel, alLado);
	}
	cuenta(l, 'nodos', 'Nodos', m.tamano, -206);
	cuenta(l, 'record', 'Récord', m.record, -128);
	cuenta(l, 'limite', 'Límite', m.limite, 128);
	cuenta(l, 'profundidad', 'Profundidad', m.profundidad ?? '', 206);
}

/** Mientras se rehace una rama se cuenta lo que medía antes, para que nada salte. */
const nivelesOcupados = m => Math.max(m.altura(), m.fila?.suelo ?? 0);

function cuenta(l, id, titulo, valor, x) {
	l.casilla(id, x, 0, { w: 58, h: 36, texto: valor, tono: valor === '' ? 'vacio' : 'normal' });
	l.rotulo(`${id}.titulo`, x, -30, titulo);
}

/** Por debajo de la raya no debería haber nadie. Si queda muy lejos, no se dibuja. */
function dibujarRaya(l, m, nivel, alLado) {
	const hayAlgoDebajo = m.salida || (m.fila && !alLado);
	if (!m.tamano || m.limite > nivelesOcupados(m) - (hayAlgoDebajo ? 1 : 0)) {
		return;
	}
	const { x1, x2 } = l.limites();
	const [desde, hasta] = [Math.min(x1 - 20, -170), Math.max(x2 + 20, 170)];
	const y = (m.limite + 0.5) * nivel;
	l.linea('raya', desde, y, hasta, y, { trazo: 'discontinuo' });
	l.rotulo('raya.texto', hasta + 8, y, `límite: ${m.limite}`, { ancla: 'inicio' });
}

/** Los nodos de la rama que se rehace, en orden. Son los mismos del árbol y vuelven a él. */
function dibujarFila(l, { casillas, suelo }, nivel, alLado) {
	const w = 10 + Math.max(...casillas.map(n => (n ? anchoNodo(mostrar(n.v)) : 0)), 44);
	const ancho = casillas.length * w;
	const desde = alLado ? HACIA_LA_FILA : -ancho / 2;
	const y = alLado ? 1.5 * nivel : (suelo - 1) * nivel + 98;
	casillas.forEach((n, i) => {
		const x = desde + (i + 0.5) * w;
		l.casilla(`fila[${i}]`, x, y, { w, h: 54, tono: n ? 'normal' : 'vacio' });
		if (n) {
			l.nodo(n.id, x, y, { texto: n.v });
		}
	});
	l.rotulo('fila.texto', desde, y - 42, 'De menor a mayor', { ancla: 'inicio' });
}
