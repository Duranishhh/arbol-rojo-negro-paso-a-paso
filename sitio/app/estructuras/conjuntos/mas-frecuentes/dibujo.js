// Arriba, el flujo entero, que solo está para que lo vea el alumno. Debajo, lo
// único que guardan los métodos: los contadores, con una ficha por cada letra
// contada. Y las letras anuladas, en grupos, que hacen ver por qué funciona.
//
// Cada letra tiene su color, el mismo en todas partes. A partir de la quinta van en gris.

import { casillaCuenta, casillaLetra } from './modelo.js';

const LETRA = { w: 28, h: 28, exacto: true };
const PASO = { x: 34, y: 36 };
const POR_FILA = 12;
const ANCHO = POR_FILA * PASO.x;
const CONTADOR = { w: 44, h: 38, salto: 46 };
/** Donde empiezan las fichas de un contador, a la derecha de su cuenta. */
const FICHAS = 2 * CONTADOR.w + 12;
/** Dónde van las letras anuladas, al lado de los contadores, y cuántos grupos caben en cada fila. */
const ANULADAS = { x: 316, porFila: 6 };
const ANULADAS_MOVIL = { x: 262, porFila: 4 };
const ANULADA = { w: 24, h: 21, salto: 24, exacto: true };
const GRUPO = { w: 30, salto: 36 };
const TONOS = ['a', 'b', 'c', 'd'];
const GRIS = 'vacio';

export function dibujar(l, m) {
	const letras = [...new Set(m.flujo.map(d => d.v))];
	const tono = letra => TONOS[letras.indexOf(letra)] ?? GRIS;
	const anuladas = l.estrecho ? ANULADAS_MOVIL : ANULADAS;
	const y = dibujarFlujo(l, m, tono) + 44;
	dibujarContadores(l, m, { y, tono, hasta: m.grupos ? anuladas.x - 16 : ANCHO });
	if (m.grupos) {
		dibujarAnuladas(l, m, { ...anuladas, y, tono });
	}
}

/** Las que ya han pasado, de color; las que esperan, apagadas. Devuelve hasta dónde llega. */
function dibujarFlujo(l, m, tono) {
	l.rotulo('titulo.flujo', 0, -36, 'El flujo. Está dibujado para ti: el método no lo guarda', { clase: 'titulo', ancla: 'inicio' });
	l.reserva('sitio.flujo', ANCHO / 2, 0, ANCHO, LETRA.h);
	m.flujo.forEach((dato, i) => {
		const [columna, fila] = [i % POR_FILA, Math.floor(i / POR_FILA)];
		l.valor(dato, (columna + 0.5) * PASO.x, fila * PASO.y, { ...LETRA, tono: i < m.pasadas || l.estados.has(dato.id) ? tono(dato.v) : 'tenue' });
	});
	if (m.flujo.length === 0) {
		l.rotulo('sin.flujo', 0, 0, 'Todavía no ha llegado ninguna letra', { ancla: 'inicio' });
	}
	const filas = Math.max(1, Math.ceil(m.flujo.length / POR_FILA));
	return (filas - 1) * PASO.y + LETRA.h / 2;
}

function dibujarContadores(l, m, { y, tono, hasta }) {
	const unico = m.contadores.length === 1;
	l.rotulo('titulo.contadores', 0, y, unico ? 'Candidata: lo único que se guarda' : 'Contadores: lo único que se guarda', { clase: 'titulo', ancla: 'inicio' });
	// Las fichas se estrechan si no caben. Todas igual, para poder comparar unas cuentas con otras.
	const mayor = Math.max(1, ...m.contadores.map(c => c.fichas.length));
	const salto = Math.min(PASO.x - 2, (hasta - FICHAS) / mayor);
	const libre = unico ? 'nadie va por delante' : 'libre';
	m.contadores.forEach((contador, i) => dibujarContador(l, contador, i, { y: y + 38 + i * CONTADOR.salto, tono, salto, libre }));
	const abajo = y + 38 + (m.contadores.length - 1) * CONTADOR.salto + CONTADOR.h / 2;
	l.rotulo('limite', 0, abajo + 20, `${unico ? 'Mayoría' : 'Frecuente'}: más de ${m.fraccion} de las veces`, { ancla: 'inicio' });
}

function dibujarContador(l, { letra, fichas }, i, { y, tono, salto, libre }) {
	const { w, h } = CONTADOR;
	const vacio = letra === null;
	// El gris es de los contadores libres: si tiene dueña, la casilla va en blanco.
	const color = tono(letra) === GRIS ? 'normal' : tono(letra);
	l.casilla(casillaLetra(i), w / 2, y, { w, h, texto: letra ?? undefined, tono: vacio ? 'vacio' : color, lados: 'izq' });
	l.casilla(casillaCuenta(i), w * 1.5, y, { w, h, texto: fichas.length, tono: vacio ? 'vacio' : 'normal', lados: 'der' });
	if (vacio) {
		l.rotulo(`libre${i}`, FICHAS, y, libre, { ancla: 'inicio' });
	}
	fichas.forEach((ficha, k) => {
		l.valor(ficha, FICHAS + (k + 0.5) * salto, y, {
			w: salto - 4, h: LETRA.h, exacto: true, tono: ficha.ajena ? 'tenue' : tono(ficha.v), texto: salto < 19 ? '' : ficha.ajena ? '?' : ficha.v
		});
	});
}

/** Cada grupo, en una columna: letras distintas que se han ido juntas. */
function dibujarAnuladas(l, m, { x, y, porFila, tono }) {
	l.rotulo('titulo.anuladas', x, y, `Anuladas, de ${m.partes} en ${m.partes}`, { clase: 'titulo', ancla: 'inicio' });
	const alto = m.partes * ANULADA.salto + 6;
	const arriba = y + 19;
	l.reserva('sitio.anuladas', x + porFila * GRUPO.salto / 2, arriba + alto / 2, porFila * GRUPO.salto, alto);
	if (m.grupos.length === 0) {
		l.rotulo('sin.anuladas', x, arriba + 19, 'ninguna todavía', { ancla: 'inicio' });
	}
	m.grupos.forEach((grupo, g) => {
		const cx = x + GRUPO.w / 2 + (g % porFila) * GRUPO.salto;
		const cy = arriba + alto / 2 + Math.floor(g / porFila) * (alto + 8);
		l.region(grupo.id, cx, cy, GRUPO.w, alto);
		grupo.fichas.forEach((ficha, k) => {
			l.valor(ficha, cx, cy + (k - (m.partes - 1) / 2) * ANULADA.salto, { ...ANULADA, tono: tono(ficha.v) });
		});
	});
}
