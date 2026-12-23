// De arriba abajo, de lo más nuevo a lo más viejo: la memoria y los niveles del
// disco. Es el mismo orden en que se busca. Las versiones tapadas por otra más
// nueva, y lo ya mezclado, se dibujan en tenue.

import { TRAMOS_NIVEL_0 } from './modelo.js';

/** Una clave con su contenido debajo. */
const W = 44;
const H = 54;
/** El filtro: cuatro casillas bajo cada clave, altas si están encendidas. */
const FILTRO = 24;
const ENTRE_LINEAS = 10;
const ENTRE_TRAMOS = 28;
const ENTRE_NIVELES = { ancha: 22, movil: 18 };

const IZQUIERDA = { ancha: 156, movil: 8 };

export function dibujar(l, m, ajustes) {
	// Al mezclar no se consultan los filtros: en el móvil se quitan para que quepa todo más grande.
	const filtros = ajustes.filtros && !(l.estrecho && m.mezcla);
	const entre = l.estrecho ? ENTRE_NIVELES.movil : ENTRE_NIVELES.ancha;
	const medidas = {
		porLinea: l.estrecho ? 8 : 16, filtros, tenues: tenues(m), consulta: m.consulta,
		izquierda: l.estrecho ? -IZQUIERDA.movil : -IZQUIERDA.ancha, ancho: (l.estrecho ? 8 : 9) * W + (l.estrecho ? 20 : 0)
	};
	let y = nombrar(l, 'memoria', 0, 'Memoria', `hasta ${m.capacidad} claves`);
	y += dibujarTramo(l, { id: 'memoria', claves: m.memoria }, 0, y, { ...medidas, filtros: false, capacidad: m.capacidad }) + entre + 14;

	const arriba = y - 14;
	const notas = ['más nuevo a la izquierda', `hasta ${m.limiteNivel1} claves`, 'el último'];
	m.niveles.forEach((nivel, k) => {
		y = nombrar(l, `nivel${k}`, y, `Nivel ${k}`, notas[k]);
		y += (k === 0 ? dibujarNivel0(l, m, y, medidas) : dibujarNivel(l, k, nivel[0], y, medidas)) + entre;
		if (m.mezcla?.destino === k) {
			y = nombrar(l, 'mezcla', y, 'Tramo nuevo', `irá al nivel ${k}`);
			y += dibujarNivel(l, 'mezcla', m.mezcla.nuevo, y, medidas) + entre;
		}
	});
	encerrarDisco(l, medidas, arriba, y - 12);
}

/** Pone el nombre a la izquierda o, en el móvil, encima. Devuelve dónde empieza el tramo. */
function nombrar(l, id, y, titulo, nota) {
	if (l.estrecho) {
		l.rotulo(`nombre.${id}`, 0, y, `${titulo}: ${nota}`, { ancla: 'inicio' });
		return y + 16;
	}
	l.rotulo(`nombre.${id}`, -18, y + H / 2 - 9, titulo, { clase: 'titulo', ancla: 'fin' });
	l.rotulo(`nota.${id}`, -18, y + H / 2 + 9, nota, { ancla: 'fin' });
	return y;
}

/** En el nivel 0 el sitio del más viejo queda a la derecha. */
function dibujarNivel0(l, m, y, medidas) {
	const [tramos, salto] = [m.niveles[0], m.capacidad * W + ENTRE_TRAMOS - (l.estrecho ? 10 : 0)];
	const altos = Array.from({ length: TRAMOS_NIVEL_0 }, (_, i) => (tramos[i]
		? dibujarTramo(l, tramos[i], i * salto, y, medidas) : dibujarHueco(l, `hueco0.${i}`, i * salto, y, m.capacidad * W)));
	return Math.max(...altos);
}

function dibujarNivel(l, id, tramo, y, medidas) {
	return tramo && tramo.claves.length > 0 ? dibujarTramo(l, tramo, 0, y, medidas) : dibujarHueco(l, `hueco${id}`, 0, y, 3 * W);
}

function dibujarHueco(l, id, x, y, w) {
	// En el móvil, lo vacío se encoge para dejar sitio a los tramos.
	const h = l.estrecho ? 34 : H;
	l.region(id, x + w / 2, y + h / 2, w, h, { trazo: 'discontinuo' });
	l.rotulo(`${id}.texto`, x + w / 2, y + h / 2, 'vacío');
	return l.estrecho ? h : H + FILTRO;
}

/** Dibuja un tramo con su esquina de arriba a la izquierda en (x, y). Devuelve lo que ocupa hacia abajo. */
function dibujarTramo(l, { id, claves, filtro }, x, y, { porLinea, filtros, tenues, consulta, capacidad = claves.length }) {
	const altoLinea = H + (filtros ? FILTRO : 0);
	const sitio = i => [x + (i % porLinea + 0.5) * W, y + Math.floor(i / porLinea) * (altoLinea + ENTRE_LINEAS)];
	const lineas = Math.ceil(capacidad / porLinea);
	const alto = lineas * altoLinea + (lineas - 1) * ENTRE_LINEAS;
	const ancho = Math.min(capacidad, porLinea) * W;
	l.region(id, x + ancho / 2, y + alto / 2, ancho + 10, alto + 10);
	for (let i = 0; i < capacidad; i++) {
		const [cx, cy] = sitio(i);
		dibujarHuecoDeClave(l, `${id}[${i}]`, cx, cy, i % porLinea === 0, i === capacidad - 1 || i % porLinea === porLinea - 1, claves[i]);
	}
	claves.forEach((e, i) => dibujarEntrada(l, e, ...sitio(i), tenues.has(e.id)));
	if (filtros && filtro) {
		dibujarFiltro(l, { id, filtro }, sitio, consulta?.tramo === id ? consulta.casillas : []);
	}
	return alto;
}

/** Las casillas por las que se pregunta llevan una raya debajo. */
function dibujarFiltro(l, { id, filtro }, sitio, consultadas) {
	filtro.forEach((encendida, i) => {
		const [cx, cy] = sitio(Math.floor(i / 4));
		const [x, base, alto] = [cx + (i % 4 - 1.5) * 10.5, cy + H + 17, encendida ? 14 : 4];
		l.valor({ id: `${id}.f${i}`, v: '' }, x, base - alto / 2, { w: 7, h: alto, exacto: true, tono: encendida ? 'a' : 'neutro' });
		if (consultadas.includes(i)) {
			l.linea(`${id}.f${i}.raya`, x - 5, base + 4, x + 5, base + 4, { estado: 'comparando' });
		}
	});
}

function dibujarHuecoDeClave(l, id, cx, cy, primera, ultima, entrada) {
	l.casilla(id, cx, cy + H / 2, {
		w: W, h: H, tono: !entrada ? 'vacio' : entrada.contenido === null ? 'borrada' : 'normal', lados: primera && ultima ? 'todos' : primera ? 'izq' : ultima ? 'der' : 'ninguno'
	});
}

/** La clave arriba y su contenido debajo. Los dos viajan juntos. */
function dibujarEntrada(l, e, cx, cy, tenue) {
	const lapida = e.contenido === null;
	l.valor(e, cx, cy + 18, { w: W - 6, h: 26, exacto: true, tono: tenue ? 'tenue' : lapida ? 'borrada' : 'normal' });
	const contenido = l.rotulo(`${e.id}.c`, cx, cy + 42, lapida ? 'lápida' : e.contenido, { clase: lapida ? 'nota' : 'dato', estado: tenue ? 'descartado' : undefined });
	contenido.desde = e.desde && `${e.desde}.c`;
}

/** Las que ya no cuentan: tapadas por una más nueva o dejadas atrás por la mezcla. */
function tenues(m) {
	const lista = m.tapadas();
	m.mezcla?.nuevo.claves.filter(e => m.enMemoria(e.v)).forEach(e => lista.add(e.id));
	m.mezcla?.origenes.forEach(o => o.tramo.claves.slice(0, o.i).forEach(e => lista.add(e.id)));
	return lista;
}

function encerrarDisco(l, { izquierda, ancho, porLinea }, y1, y2) {
	const mayor = Math.max(ancho, ...[...l.piezas.values()].filter(p => p.tipo === 'casilla').map(p => p.x + p.w / 2));
	const [x1, x2] = [izquierda, mayor + (porLinea === 8 ? 8 : 18)];
	l.linea('frontera', x1, y1 - 10, x2, y1 - 10, { trazo: 'discontinuo' });
	l.rotulo('disco', x2, y1 - 24, 'debajo, el disco', { ancla: 'fin' });
	l.reserva('fondo', (x1 + x2) / 2, y2, x2 - x1, 1);
}
