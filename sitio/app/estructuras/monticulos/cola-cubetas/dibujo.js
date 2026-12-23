const TAREA = { w: 56, h: 32 };
const ALTO_TAREA = 38;
const ANCHO_TAREA = 62;
const ALTO_CABECERA = 44;
// Las cubetas crecen si hace falta, pero siempre se ve sitio para estas tareas.
const SITIO_MINIMO = 4;
// En pantallas estrechas, las tareas de una cubeta se parten en renglones de cuatro.
const POR_RENGLON = 4;

export function dibujarUnaPorNumero(l, m) {
	const mapa = l.estrecho ? enFilas(m, { cabecera: 44, izquierda: 100 }) : enColumnas(m, { ancho: 66, izquierda: 0 });
	dibujarCubetas(l, m, mapa, i => ({ texto: i }));
	l.puntero('cursor', 'cubeta[' + m.cursor + ']', { fijo: true, lado: l.estrecho ? 'izq' : 'arriba' });
	reservar(l, mapa);
}

export function dibujarRadix(l, m) {
	const mapa = l.estrecho ? enFilas(m, { cabecera: 78, izquierda: 40 }) : enColumnas(m, { ancho: 88, izquierda: 106 });
	dibujarCubetas(l, m, mapa, i => ({ texto: tramo(m.tramos[i]), vacia: !m.tramos[i] }));
	m.cubetas.forEach((_, i) => l.rotulo(`numero${i}`, ...mapa.numero(i), l.estrecho ? i : `cubeta ${i}`));
	if (l.estrecho) {
		l.rotulo('cabecera', mapa.numero(0)[0], -32, 'cubeta');
	}
	l.puntero('suelo', 'cubeta[0]', { fijo: true, lado: l.estrecho ? 'arriba' : 'izq', texto: `suelo: ${m.suelo}` });
	reservar(l, mapa);
}

const tramo = t => (t === null ? '—' : t.de === t.a ? t.de : `${t.de} a ${t.a}`);

// ---- Dónde va cada cosa ---------------------------------------------------------

const cuantasCaben = m => Math.max(SITIO_MINIMO, ...m.cubetas.map(c => c.length));

/** Las tareas cuelgan de su cubeta. Para pantallas anchas. */
function enColumnas(m, { ancho, izquierda }) {
	const n = m.cubetas.length;
	const arriba = ALTO_CABECERA / 2 + 5;
	const largo = cuantasCaben(m) * ALTO_TAREA + 8;
	return {
		cabecera: i => [i * ancho, 0, ancho, ALTO_CABECERA],
		cuerpo: i => [i * ancho, arriba + largo / 2, ancho - 6, largo],
		puesto: (i, k) => [i * ancho, arriba + 4 + (k + 0.5) * ALTO_TAREA],
		fuera: i => [i * ancho, -98],
		papel: [0, -28, 'medio'],
		numero: i => [i * ancho, -36],
		nota: [(n - 1) * ancho / 2, arriba + largo + 20],
		caja: [-ancho / 2 - izquierda, -138, (n - 0.5) * ancho, arriba + largo + 32]
	};
}

/** Cada cubeta es una fila. Para pantallas estrechas. */
function enFilas(m, { cabecera, izquierda }) {
	const n = m.cubetas.length;
	const inicio = cabecera / 2 + 5;
	const largo = POR_RENGLON * ANCHO_TAREA + 8;
	const altos = m.cubetas.map(c => ALTO_CABECERA + Math.max(0, Math.ceil(c.length / POR_RENGLON) - 1) * ALTO_TAREA);
	const arriba = i => altos.slice(0, i).reduce((suma, alto) => suma + alto, -ALTO_CABECERA / 2);
	const centro = i => arriba(i) + altos[i] / 2;
	const final = arriba(n);
	return {
		cabecera: i => [0, centro(i), cabecera, altos[i]],
		cuerpo: i => [inicio + largo / 2, centro(i), largo, altos[i] - 5],
		puesto: (i, k) => [inicio + 4 + (k % POR_RENGLON + 0.5) * ANCHO_TAREA, arriba(i) + ALTO_CABECERA / 2 + Math.floor(k / POR_RENGLON) * ALTO_TAREA],
		fuera: () => [inicio + 4 + 1.5 * ANCHO_TAREA, -56],
		papel: [TAREA.w / 2 + 8, 0, 'inicio'],
		numero: i => [-cabecera / 2 - 18, centro(i)],
		nota: [(inicio + largo - cabecera / 2) / 2, final + ALTO_CABECERA / 2],
		caja: [-cabecera / 2 - izquierda, -80, inicio + largo, final + ALTO_CABECERA / 2 + 12]
	};
}

// ---- Piezas -----------------------------------------------------------------------

function dibujarCubetas(l, m, mapa, rotuloDe) {
	m.cubetas.forEach((tareas, i) => {
		const [x, y, w, h] = mapa.cabecera(i);
		const { texto, vacia } = rotuloDe(i);
		l.region(`cuerpo${i}`, ...mapa.cuerpo(i));
		l.casilla(`cubeta[${i}]`, x, y, { w, h, texto, tono: vacia ? 'vacio' : 'normal' });
		tareas.forEach((t, k) => dibujarTarea(l, t, ...mapa.puesto(i, k)));
	});
	if (m.fuera) {
		const { tarea, sobre, papel } = m.fuera;
		const [x, y] = mapa.fuera(sobre);
		const [dx, dy, ancla] = mapa.papel;
		dibujarTarea(l, tarea, x, y);
		l.rotulo('papel', x + dx, y + dy, papel, { ancla });
	}
	l.rotulo('nota', ...mapa.nota, 'Cuanto menor es el número, antes sale.');
}

/** Una tarea: su letra y, en un disco, su número. */
function dibujarTarea(l, tarea, x, y) {
	l.valor(tarea, x, y, { ...TAREA, texto: '' });
	l.valor({ id: `${tarea.id}.nombre`, v: tarea.v }, x - 14, y, { w: 22, h: 20 });
	l.valor({ id: `${tarea.id}.numero`, v: tarea.prioridad }, x + 12, y, { w: 26, h: 26, forma: 'circulo', tono: 'tinta' });
}

/** Sitio para lo que aparece y desaparece, y así el dibujo no salta. */
function reservar(l, { caja: [x1, y1, x2, y2] }) {
	l.reserva('sitio', (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1);
}
