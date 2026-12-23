import { ponerArbol, ponerSalida } from '../arbol-2-3/dibujo.js';
import { negros } from './rojo-negro.js';

/** En el móvil van uno debajo del otro: los niveles se juntan para que todo se vea mayor. */
const NIVEL_ESTRECHO = 74;

export function dibujar(l, m) {
	ponerArbol(l, m);
	ponerSalida(l, m);
}

/** El 2-3-4 y su rojo-negro. Cada clave lleva el mismo color en los dos. */
export function dibujarConRojoNegro(l, m) {
	ponerArbol(l, m, l.estrecho ? { y: 0, nivel: NIVEL_ESTRECHO } : { y: 0 });
	const claves = m.enOrden();
	if (claves.length > 0) {
		claves.forEach(c => { l.piezas.get(c.id).tono = tonoDe(c); });
		l.rotulo('titulo', l.limites().x1, -50, `Árbol 2-3-4. Niveles: ${m.altura()}`, { clase: 'titulo', ancla: 'inicio' });
		l.grupo('rn', tituloDe(m.rojoNegro()), g => ponerRojoNegro(g, m), { donde: l.estrecho ? 'abajo' : 'derecha', separacion: l.estrecho ? 40 : 60, alinear: 'inicio' });
	}
	ponerSalida(l, m);
}

function ponerRojoNegro(g, m) {
	g.arbol(m.rojoNegro(), { tono: tonoDe, nivel: 56, separacion: 12 });
	const { x1, y2 } = g.limites();
	// El sitio de la nota se guarda siempre, para que el dibujo no salte cuando no hay nada que decir.
	g.reserva('sitio', x1 + 150, y2 + 28, 300, 20);
	if (m.cambio) {
		g.rotulo('cambio', x1, y2 + 28, m.cambio.texto, { clase: g.estrecho ? 'fuerte' : 'nota', ancla: 'inicio', estado: m.cambio.mal ? 'error' : undefined });
	}
}

function tituloDe(raiz) {
	const cuantos = raiz.doble ? null : negros(raiz);
	return cuantos === null ? 'Árbol rojo-negro' : `Árbol rojo-negro. Negros por camino: ${cuantos}`;
}

const tonoDe = ({ rojo, doble }) => (doble ? 'doble' : rojo ? 'rojo' : 'negro');
