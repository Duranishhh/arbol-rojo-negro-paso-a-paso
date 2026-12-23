import { mostrar } from '../../../nucleo/textos.js';
import { dibujarGrafo } from '../../_comun/grafo.js';
import { casilla } from './modelo.js';

// De dónde sale cada número: su color y cómo se explica debajo de la tabla.
const DIRECTA = 'a';
const CON_ESCALAS = 'd';
const MAX_SUMAS = 3;
const RENGLON = 21;
/** Lo que ocupan las letras de las filas y las de las columnas. */
const MARGEN = 30;
const DEBAJO = 3 * RENGLON + MAX_SUMAS * RENGLON + 14;

/** El grafo y, al lado, la tabla. En pantallas estrechas, la tabla debajo. */
export function dibujar(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true });
	const zona = zonaDelGrafo(m, ajustes);
	const { ancho, alto } = medidasDeTabla(m);
	const [x, y] = l.estrecho
		? [(zona.x1 + zona.x2 - ancho) / 2 + MARGEN / 2, zona.y2 + 90]
		: [zona.x2 + 90, (zona.y1 + zona.y2 - alto - DEBAJO / 2) / 2];
	dibujarTabla(l, m, x, y);
}

export function dibujarSoloTabla(l, m) {
	dibujarTabla(l, m, 0, 0);
}

export function dibujarSoloGrafo(l, m, ajustes) {
	dibujarGrafo(l, m, ajustes, { peso: true });
}

function zonaDelGrafo(m, ajustes) {
	const sitios = m.vertices.length > 0 ? m.vertices.map(v => ajustes.posiciones?.[v.id] || [v.x, v.y]) : [[0, 0]];
	const [xs, ys] = [0, 1].map(i => sitios.map(s => s[i]));
	return { x1: Math.min(...xs) - 24, x2: Math.max(...xs) + 24, y1: Math.min(...ys) - 24, y2: Math.max(...ys) + 24 };
}

// ---- La tabla -------------------------------------------------------------------

/** Las casillas menguan con muchos vértices, pero de ancho siempre caben la letra y un −12 sin tocarse. */
function medidasDeTabla(m) {
	const n = m.vertices.length;
	const [w, h] = n > 7 ? [58, 34] : n > 5 ? [66, 38] : [66, 46];
	return { w, h, ancho: n * w, alto: n * h };
}

/** La esquina de arriba a la izquierda de la primera casilla queda en (x0, y0). */
function dibujarTabla(l, m, x0, y0) {
	if (m.vertices.length === 0) {
		l.rotulo('tabla.vacia', x0, y0, 'Sin vértices no hay distancias.', { ancla: 'inicio' });
		return;
	}
	const { w, h, alto } = medidasDeTabla(m);
	// En las casillas pequeñas un rótulo taparía el número: ahí la letra va más discreta.
	const apretada = m.vertices.length > 7;
	l.rotulo('tabla.titulo', x0 - MARGEN + 8, y0 - 42, 'Distancias: desde (fila), hasta (columna)', { clase: 'titulo', ancla: 'inicio' });
	m.vertices.forEach((v, f) => {
		l.rotulo(`fila:${v.id}`, x0 - 17, y0 + (f + 0.5) * h, v.v, { clase: 'fuerte' });
		l.rotulo(`columna:${v.id}`, x0 + (f + 0.5) * w, y0 - 15, v.v, { clase: 'fuerte' });
		m.vertices.forEach((u, c) => {
			const id = casilla(v.id, u.id);
			const previo = m.filas?.[v.id]?.[u.id]?.previo;
			l.casilla(id, x0 + (c + 0.5) * w, y0 + (f + 0.5) * h, { w, h, lados: 'ninguno', esquina: apretada && previo ? previo : undefined, ...queDice(m, v.id, u.id) });
			if (previo && !apretada) {
				l.rotulo(`previo:${id}`, x0 + c * w + 11, y0 + f * h + 12, previo);
			}
		});
	});
	enmarcar(l, m, x0, y0);
	dibujarClave(l, m, x0 - MARGEN + 8, y0 + alto + 20);
	dibujarSumas(l, m, x0 - MARGEN + 8, y0 + alto + 24 + 3 * RENGLON);
}

/** El número y de qué color. */
function queDice(m, de, a) {
	const dato = m.filas?.[de]?.[a];
	if (!dato) {
		return { texto: m.conInfinitos ? '∞' : undefined, tono: 'vacio' };
	}
	const { total, previo } = dato;
	return { texto: total, tono: previo === null ? 'normal' : previo === de ? DIRECTA : CON_ESCALAS };
}

/** Al calcular, la fila y la columna de la escala; al consultar, las que se leen. */
function enmarcar(l, m, x0, y0) {
	const { w, h, ancho, alto } = medidasDeTabla(m);
	const { fila, columna } = m.escala ? { fila: m.escala, columna: m.escala } : m.mira ?? {};
	const marco = (id, x, y, lado, altura) => l.valor({ id, v: '' }, x + lado / 2, y + altura / 2, { w: lado, h: altura, tono: 'marco', estado: 'activo' });
	const sitio = id => m.vertices.findIndex(v => v.id === id);
	if (fila) {
		marco('marco:fila', x0, y0 + sitio(fila) * h, ancho, h);
		marco('marco:columna', x0 + sitio(columna) * w, y0, w, alto);
	}
}

/** Qué significan los colores y la letra de la esquina, y qué escalas se han probado. */
function dibujarClave(l, m, x, y) {
	const muestra = (tono, nombre, dx) => {
		l.casilla(`clave:${tono}`, x + dx + 8, y, { w: 16, h: 16, tono });
		l.rotulo(`clave:${tono}:nombre`, x + dx + 23, y, nombre, { ancla: 'inicio' });
	};
	muestra(DIRECTA, 'una flecha', 0);
	muestra(CON_ESCALAS, 'con escalas', 112);
	l.rotulo('clave:esquina', x, y + RENGLON, 'Letra pequeña: la parada anterior a la llegada', { ancla: 'inicio' });
	l.rotulo('probadas', x, y + 2 * RENGLON, `Escalas probadas: ${m.probadas.join(', ') || 'ninguna'}`, { ancla: 'inicio' });
}

/** La cuenta de cada viaje que se compara. Su sitio se guarda siempre para que nada salte. */
function dibujarSumas(l, m, x, y) {
	l.reserva('sumas.sitio', x + 120, y + RENGLON * MAX_SUMAS / 2, 240, RENGLON * MAX_SUMAS);
	const caben = m.sumas.length > MAX_SUMAS ? MAX_SUMAS - 1 : m.sumas.length;
	m.sumas.slice(0, caben).forEach((suma, i) => {
		l.rotulo(`suma:${i}`, x, y + (i + 0.5) * RENGLON, escribirSuma(suma), { clase: 'fuerte', ancla: 'inicio' });
	});
	if (caben < m.sumas.length) {
		l.rotulo('suma:resto', x, y + (caben + 0.5) * RENGLON, `y otras ${m.sumas.length - caben} que tampoco mejoran`, { ancla: 'inicio' });
	}
}

function escribirSuma({ de, a, ida, resto, total, antes }) {
	const segundo = resto < 0 ? `(${mostrar(resto)})` : mostrar(resto);
	const final = total < antes ? 'antes' : 'ya había';
	return `${de} → ${a}:  ${mostrar(ida)} + ${segundo} = ${mostrar(total)},  ${final} ${mostrar(antes)}`;
}
