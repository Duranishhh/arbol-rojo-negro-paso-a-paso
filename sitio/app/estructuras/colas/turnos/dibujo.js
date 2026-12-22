import { INSTANTES, MAX_PROCESOS, MAX_DURACION } from './modelo.js';

// Cada proceso tiene su color, y sus trozos lo conservan en la línea de tiempo.
const TONOS = ['a', 'b', 'c', 'd', 'normal'];

const TROZO = 13;
const ALTO_ZONA = 96;
const FILA = 32;
// Dónde empieza la línea de tiempo y cuántas filas se reservan de entrada.
const Y_LINEA = 124;
const FILAS_MINIMAS = 3;

export function dibujarCompleto(l, m) {
	dibujar(l, m, { puesto: 68, procesador: 84, separacion: 44, instante: 22 });
	const x = INSTANTES * 22;
	dibujarTurno(l, m.turno, x - 32);
	m.procesos.forEach((p, fila) => l.rotulo(`${p.id}.nota`, x + 10, enY(fila), nota(p), { ancla: 'inicio' }));
	reservar(l, m, x + 120);
}

/** Lo mismo, sin las notas y más junto, para pantallas estrechas. */
export function dibujarCompacto(l, m) {
	dibujar(l, m, { puesto: 58, procesador: 68, separacion: 28, instante: 16.5 });
	reservar(l, m, INSTANTES * 16.5 + 27);
}

function dibujar(l, m, medidas) {
	const tono = p => TONOS[m.procesos.indexOf(p)];
	dibujarProcesador(l, m, medidas, tono);
	dibujarCola(l, m, medidas, tono);
	dibujarLinea(l, m, medidas.instante, tono);
}

// ---- Arriba: quién usa el procesador y quién espera --------------------------------

function dibujarProcesador(l, m, { procesador: w }, tono) {
	l.region('cpu', w / 2, 0, w, ALTO_ZONA);
	titulo(l, 'cpu.titulo', 0, -ALTO_ZONA / 2 - 14, 'Procesador');
	if (m.enProcesador) {
		dibujarProceso(l, m.enProcesador, w / 2, tono(m.enProcesador));
	}
	else {
		l.rotulo('cpu.libre', w / 2, 0, 'libre');
	}
}

function dibujarCola(l, m, { puesto, procesador, separacion }, tono) {
	const x1 = procesador + separacion;
	const largo = MAX_PROCESOS * puesto + 8;
	l.region('cola', x1 + largo / 2, 0, largo, ALTO_ZONA);
	titulo(l, 'cola.titulo', x1, -ALTO_ZONA / 2 - 14, 'Cola de espera');
	if (m.cola.length === 0) {
		l.rotulo('cola.nadie', x1 + largo / 2, 0, 'no espera nadie');
	}
	m.cola.forEach((p, i) => dibujarProceso(l, p, x1 + 4 + (i + 0.5) * puesto, tono(p)));
	l.linea('entrada', x1 - 5, 0, procesador + 5, 0, { flecha: true });
	l.arista('vuelta', 'cpu', 'cola', { ruta: 'bajo', puertoFin: { lado: 'abajo', dx: largo / 2 - puesto / 2 }, desvio: -10, tono: 'tenue' });
}

/** El proceso y, debajo, un cuadrito por cada instante que le falta. */
function dibujarProceso(l, p, x, tono) {
	l.nodo(p.id, x, -18, { texto: p.v, tono });
	const porFila = MAX_DURACION / 2;
	const columnas = Math.min(porFila, p.trozos.length);
	p.trozos.forEach((trozo, i) => {
		const [columna, fila] = [i % porFila, Math.floor(i / porFila)];
		cuadro(l, trozo, x + (columna - (columnas - 1) / 2) * TROZO, 18 + fila * TROZO, tono);
	});
}

/** Para no tener que recordar cuánto dura un turno. */
function dibujarTurno(l, turno, x) {
	titulo(l, 'turno.titulo', x, -ALTO_ZONA / 2 - 14, 'Un turno');
	for (let i = 0; i < turno; i++) {
		cuadro(l, `turno[${i}]`, x + (i + 0.5) * TROZO, -36, 'vacio');
	}
}

const cuadro = (l, id, x, y, tono) => l.casilla(id, x, y, { w: TROZO, h: TROZO, lados: 'ninguno', tono });

const titulo = (l, id, x, y, texto) => l.rotulo(id, x, y, texto, { clase: 'titulo', ancla: 'inicio' });

// ---- Abajo: la línea de tiempo ------------------------------------------------------

const enY = fila => Y_LINEA + 4 + (fila + 0.5) * FILA;
const altoLinea = m => Math.max(FILAS_MINIMAS, m.procesos.length) * FILA + 8;

function dibujarLinea(l, m, w, tono) {
	const enX = instante => instante * w;
	const alto = altoLinea(m);
	titulo(l, 'linea.titulo', 0, Y_LINEA - 32, 'Línea de tiempo');
	l.region('linea', enX(INSTANTES / 2), Y_LINEA + alto / 2, enX(INSTANTES), alto);
	for (let t = 0; t <= INSTANTES; t += 2) {
		l.rotulo(`marca${t}`, enX(t), Y_LINEA - 11, t, { clase: 'mono' });
	}
	m.procesos.forEach((p, fila) => {
		l.nodo(`${p.id}.fila`, -24, enY(fila), { w: 28, h: 22, texto: p.v, tono: tono(p) });
		dibujarEsperas(l, m, p, enX, enY(fila));
	});
	m.linea.forEach(({ trozo, proceso }, t) => {
		l.casilla(trozo, enX(t + 0.5), enY(m.procesos.indexOf(proceso)), { w, h: FILA - 10, lados: 'ninguno', tono: tono(proceso) });
	});
	if (m.recienteDesde !== null) {
		const { proceso } = m.linea.at(-1);
		l.region('reciente', enX((m.recienteDesde + m.reloj) / 2), enY(m.procesos.indexOf(proceso)), enX(m.reloj - m.recienteDesde) + 10, FILA);
	}
	l.linea('ahora.linea', enX(m.reloj), Y_LINEA, enX(m.reloj), Y_LINEA + alto);
	l.ancla('ahora', enX(m.reloj), Y_LINEA + alto - 4);
	l.puntero('ahora', 'ahora', { fijo: true, lado: 'abajo' });
}

/** Una raya en los ratos en que el proceso está en la cola: desde que llega hasta que termina. */
function dibujarEsperas(l, m, p, enX, y) {
	let desde = p.llegada;
	const raya = hasta => {
		if (hasta > desde) {
			l.linea(`${p.id}.espera${desde}`, enX(desde) + 3, y, enX(hasta) - 3, y, { tono: 'tenue' });
		}
	};
	const fin = p.fin ?? m.reloj;
	for (let t = p.llegada; t < fin; t++) {
		if (m.linea[t].proceso === p) {
			raya(t);
			desde = t + 1;
		}
	}
	raya(fin);
}

function nota(p) {
	const falta = p.trozos.length;
	if (p.fin !== null) {
		return `esperó ${p.fin - p.llegada - p.duracion}`;
	}
	return falta === 0 ? 'no le falta nada' : `le ${falta === 1 ? 'falta' : 'faltan'} ${falta}`;
}

/** Sitio para lo que aparece y desaparece, y así el dibujo no salta durante una operación. */
function reservar(l, m, derecha) {
	const [arriba, abajo] = [-ALTO_ZONA / 2 - 26, Y_LINEA + altoLinea(m) + 36];
	l.reserva('sitio', (derecha - 46) / 2, (arriba + abajo) / 2, derecha + 46, abajo - arriba);
}
