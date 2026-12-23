import { dibujarArbol } from '../../_comun/arbol.js';

export const dibujarAlLado = (l, m, ajustes) => dibujar(l, m, ajustes, true);
export const dibujarDebajo = (l, m, ajustes) => dibujar(l, m, ajustes, false);

function dibujar(l, m, { pesos }, alLado) {
	dibujarArbol(l, m, {
		separacion: 26,
		insignia: n => n.tam ?? '?',
		pie: n => pesos && (n.tam === null ? '?' : n.tam + 1)
	});
	if (m.balanza) {
		const { x1, x2, y2 } = l.limites();
		// Al lado de un árbol muy ancho, todo quedaría pequeño.
		if (alLado && x2 - x1 < 460) {
			dibujarBalanza(l, m.balanza, x2 + 60 + BRAZO, 92, BRAZO);
		}
		else {
			dibujarBalanza(l, m.balanza, 0, y2 + 88, Math.max(BRAZO, (x2 - x1) / 2));
		}
	}
}

// ---- La balanza ---------------------------------------------------------------
//
// Desde el eje sale una barra hacia cada lado, con tantos cuadros como pesa esa
// rama. El primero, vacío, es el uno que se suma siempre; los demás, sus nodos.

const ALTO = 26;
const BRAZO = 180;
const EJE = 8;
const SENTIDO = { izq: -1, der: 1 };
const CONTRARIO = { izq: 'der', der: 'izq' };

function dibujarBalanza(l, b, cx, cy, brazo) {
	const tope = b.veces * b[CONTRARIO[b.lado]];
	const masPesada = Math.max(b.izq, b.der);
	// Si las dos pesan parecido, el tope queda lejos y no hace falta verlo.
	const cerca = tope <= 2 * masPesada;
	const w = Math.min(ALTO, (brazo - EJE) / Math.max(masPesada, cerca ? tope : 0));
	const letra = { clase: l.estrecho ? 'dato' : 'nota' };
	const x = (lado, cuadros) => cx + SENTIDO[lado] * (EJE + cuadros * w);

	l.rotulo('balanza.titulo', cx, cy - 58, b.dentro ? `¿Llega la rama de dentro de ${b.v} al doble de la de fuera?` : `¿Pesa una rama de ${b.v} más del triple que la otra?`, letra);
	l.linea('balanza.eje', cx, cy - ALTO, cx, cy + ALTO);
	for (const lado of ['izq', 'der']) {
		for (let i = 0; i < b[lado]; i++) {
			const sobra = !b.dentro && lado === b.lado && i >= tope;
			l.casilla(`balanza.${lado}[${i}]`, x(lado, i + 0.5), cy, { w, h: ALTO, lados: 'ninguno', tono: sobra ? 'normal' : i === 0 ? 'vacio' : 'a', estado: sobra ? 'error' : undefined });
		}
		// Los nombres, «dentro» y «fuera», necesitan algo de sitio para no tocarse.
		const centro = b.dentro ? Math.max(28 / w, b[lado] / 2) : b[lado] / 2;
		l.rotulo(`balanza.${lado}.peso`, x(lado, centro), cy + 32, b[lado], { clase: 'fuerte' });
		if (b.dentro) {
			l.rotulo(`balanza.${lado}.nombre`, x(lado, centro), cy + 51, lado === b.dentro ? 'dentro' : 'fuera', letra);
		}
	}
	if (cerca) {
		l.linea('balanza.tope', x(b.lado, tope), cy - 24, x(b.lado, tope), cy + 20, { trazo: 'discontinuo' });
		l.rotulo('balanza.tope.texto', x(b.lado, tope), cy - 34, `el ${b.dentro ? 'doble' : 'triple'}: ${tope}`, letra);
	}
	l.rotulo('balanza.nota', cx, cy + 72, 'Un cuadro por nodo, más uno vacío que siempre se suma', letra);
}
