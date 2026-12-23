import { medir } from '../../../vista/medidas.js';

// La hoja arriba y las dos pilas debajo, enfrentadas. Entre ellas hay un hueco por
// el que pasa la acción que se está deshaciendo o rehaciendo.

/** Lo que mide de ancho una acción, el aire a los lados de su texto y el hueco entre columnas. */
const ANCHA = { carta: 156, aire: 24, hueco: 24 };
const ESTRECHA = { carta: 124, aire: 16, hueco: 12 };
const ALTO = 36;
const RENGLON = 36;
/** Donde empiezan las pilas, por debajo de la hoja. */
const PILAS = 96;
const TONO = { escribir: 'a', borrar: 'b', cambiar: 'd' };

export function dibujar(l, m) {
	const medidas = l.estrecho ? ESTRECHA : ANCHA;
	const carta = anchoDeCarta(m, medidas);
	const lado = carta + medidas.hueco;
	const base = PILAS + (m.limite - 0.5) * ALTO;
	dibujarHoja(l, m, 2 * lado + carta);
	dibujarPila(l, m, 'deshacer', m.hechas, { x: -lado, base, carta });
	dibujarPila(l, m, 'rehacer', m.deshechas, { x: lado, base, carta });
	dibujarPaso(l, m, PILAS + m.limite * ALTO / 2, carta);
	if (m.olvidadas > 0) {
		l.rotulo('olvidadas', -lado, base + 34, `Acciones olvidadas: ${m.olvidadas}`);
	}
}

/** Lo normal es que baste con la medida de partida; solo crece si hay palabras muy anchas, en las pilas o en la hoja. */
function anchoDeCarta(m, { carta, aire }) {
	const acciones = [...m.hechas, ...m.deshechas, m.enCurso].filter(Boolean);
	const textos = [...acciones.map(accion => accion.v), ...m.documento.map(palabra => `Escribir ${palabra.v}`)];
	return Math.max(carta, ...textos.map(texto => Math.ceil(medir(texto)) + aire));
}

function dibujarHoja(l, m, ancho) {
	const alto = 2 * RENGLON + 16;
	const izquierda = -ancho / 2;
	const arriba = -alto / 2;
	l.rotulo('hoja.titulo', izquierda, arriba - 16, 'Documento', { clase: 'titulo', ancla: 'inicio' });
	l.region('hoja', 0, 0, ancho, alto);

	const margen = 12;
	let x = izquierda + margen;
	let y = arriba + 8 + RENGLON / 2;
	for (const palabra of m.documento) {
		const w = Math.ceil(medir(palabra.v) + 12);
		if (x + w > -izquierda - margen) {
			x = izquierda + margen;
			y += RENGLON;
		}
		l.valor(palabra, x + w / 2, y, { w, h: 28 });
		x += w + 2;
	}
	l.linea('cursor', x + 6, y - 11, x + 6, y + 11);
}

function dibujarPila(l, m, nombre, acciones, { x, base, carta }) {
	l.rotulo(`${nombre}.titulo`, x - carta / 2, PILAS - 16, `Pila de ${nombre}`, { clase: 'titulo', ancla: 'inicio' });
	const casillas = Array.from({ length: m.limite }, (_, i) => acciones[i] || null);
	l.fila(nombre, casillas, { x, y: base, w: carta, h: ALTO, vertical: true, indices: false, tonoValor: (i, accion) => TONO[accion.tipo] });
}

/** El camino entre las dos pilas. Si la flecha está apagada, su botón no haría nada. */
function dibujarPaso(l, m, y, carta) {
	const largo = 56;
	const tono = (nombre, pila) => (pila.length > 0 || l.estados.has(`flecha.${nombre}`) ? 'normal' : 'tenue');
	l.rotulo('flecha.deshacer.nombre', 0, y - 52, 'deshacer');
	l.linea('flecha.deshacer', -largo, y - 36, largo, y - 36, { flecha: true, tono: tono('deshacer', m.hechas) });
	l.casilla('enCurso', 0, y, { w: carta, h: ALTO, tono: m.enCurso ? 'normal' : 'vacio' });
	if (m.enCurso) {
		l.valor(m.enCurso, 0, y, { w: carta - 10, h: ALTO - 10, tono: TONO[m.enCurso.tipo] });
	}
	l.linea('flecha.rehacer', largo, y + 36, -largo, y + 36, { flecha: true, tono: tono('rehacer', m.deshechas) });
	l.rotulo('flecha.rehacer.nombre', 0, y + 52, 'rehacer');
}
