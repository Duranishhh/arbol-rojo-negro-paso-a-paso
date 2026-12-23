// Arriba, la matriz completa, tal y como se piensa. Debajo, lo que de verdad se
// guarda. Un mismo valor lleva la misma marca en los dos sitios, y el color dice
// de qué fila es.

const ANCHO = 40;
const ALTO = 32;
const CELDA = 40;
const FILA = 34;
const HUECO = 62;
const TONOS = ['a', 'b', 'c', 'd', 'normal'];

const tonoDeFila = f => TONOS[f % TONOS.length];

/** La matriz completa con su esquina superior izquierda en (0, 0). */
export function dibujarMatriz(l, m, { w = ANCHO, h = ALTO, tono = tonoDeFila } = {}) {
	const x = c => (c + 0.5) * w;
	const y = f => (f + 0.5) * h;
	m.matriz.forEach((fila, f) => {
		fila.forEach((dato, c) => {
			l.casilla(`m[${f},${c}]`, x(c), y(f), { w, h, lados: 'ninguno', tono: dato ? tono(f) : 'vacio', texto: dato ? undefined : '0', mono: true });
			if (dato) {
				l.valor(dato, x(c), y(f), { clave: `m.${dato.id}`, w: w - 8, h: h - 6 });
			}
		});
		l.rotulo(`m.fila${f}`, -10, y(f), `fila ${f}`, { clase: 'mono', ancla: 'fin' });
	});
	m.matriz[0].forEach((_, c) => l.rotulo(`m.columna${c}`, x(c), -12, c, { clase: 'mono' }));
	l.rotulo('m.columna', -10, -12, 'columna', { clase: 'mono', ancla: 'fin' });
}

/** Cuántas casillas de memoria cuesta cada forma de guardarla. */
export function dibujarCuenta(l, m, x, y) {
	const { cuenta, total } = m.ocupa;
	l.rotulo('cuenta.titulo', x, y, 'Casillas de memoria', { clase: 'titulo', ancla: 'inicio' });
	l.rotulo('cuenta.completa', x, y + 24, `Entera: ${m.filas} × ${m.columnas} = ${m.filas * m.columnas}`, { ancla: 'inicio' });
	l.rotulo('cuenta.asi', x, y + 45, m.cargando ? 'Así: …' : `Así: ${cuenta} = ${total}`, { ancla: 'inicio' });
}

/** En el móvil, casillas más estrechas: con quince valores, los números se leen mejor. */
const anchoDe = l => (l.estrecho ? 36 : CELDA);

/** Arreglos paralelos: cada columna del dibujo es una posición. */
function dibujarArreglos(l, m, y0, nombres, tono) {
	const cuantas = Math.max(1, m.entradas.length);
	const ancho = anchoDe(l);
	const xDe = i => (i + 0.5) * ancho;
	nombres.forEach(([nombre, dato], k) => {
		const y = y0 + (k + 0.5) * FILA;
		l.rotulo(`rotulo.${nombre}`, -10, y, nombre, { clase: 'mono', ancla: 'fin' });
		for (let i = 0; i < cuantas; i++) {
			const e = m.entradas[i];
			l.casilla(`${nombre}[${i}]`, xDe(i), y, {
				w: ancho, h: FILA, lados: 'ninguno', tono: e ? tono(e, i) : m.entradas.length ? 'vacio' : 'tenue', indice: k === nombres.length - 1 && m.entradas.length ? i : undefined
			});
			if (e) {
				l.valor(dato(e), xDe(i), y, { w: ancho - 8, h: FILA - 6 });
			}
		}
	});
	const abajo = y0 + nombres.length * FILA;
	if (m.tramo && m.tramo.hasta > m.tramo.desde) {
		l.tramo('tramo', m.tramo.desde * ancho + 3, m.tramo.hasta * ancho - 3, abajo + 24, `fila ${m.tramo.fila}`, { lado: 'abajo' });
	}
	// El corchete aparece y desaparece: su sitio se guarda siempre.
	l.reserva('sitio', ancho / 2, abajo + 36, ancho, 30);
}

function dibujarArriba(l, m) {
	dibujarMatriz(l, m);
	dibujarCuenta(l, m, m.columnas * ANCHO + 34, m.filas * ALTO / 2 - 24);
	return m.filas * ALTO;
}

export function dibujarCoordenadas(l, m) {
	const y = dibujarArriba(l, m) + HUECO;
	l.rotulo('memoria', 0, y - 20, 'Lo que se guarda: una tripleta por valor', { clase: 'titulo', ancla: 'inicio' });
	dibujarArreglos(l, m, y, [['fila', e => e.f], ['columna', e => e.c], ['valor', e => e.dato]], e => tonoDeFila(e.f.v));
}

// ---- Filas comprimidas ------------------------------------------------------------

const PASO = 60;
const CAIDA = 50;

export function dibujarFilas(l, m) {
	const y = dibujarArriba(l, m) + HUECO + 14;
	l.rotulo('memoria', 0, y - 38, 'Lo que se guarda: tres arreglos', { clase: 'titulo', ancla: 'inicio' });
	dibujarInicios(l, m, y);
	const abajo = y + FILA + CAIDA;
	// El color sale de los inicios: si aún no se han corregido, sale mal, y se nota.
	const filaDe = i => m.inicio.findLastIndex((d, f) => d && d.v <= i && f < m.filas);
	const dentro = i => m.cargando || i < m.inicio[m.filas].v;
	dibujarArreglos(l, m, abajo, [['columna', e => e.c], ['valor', e => e.dato]], (_, i) => (dentro(i) ? tonoDeFila(filaDe(i)) : 'vacio'));
	dibujarFlechas(l, m, abajo);
}

function dibujarInicios(l, m, y) {
	l.rotulo('rotulo.inicio', -10, y + FILA / 2, 'inicio', { clase: 'mono', ancla: 'fin' });
	m.inicio.forEach((dato, f) => {
		const ultimo = f === m.filas;
		const x = (f + 0.5) * PASO;
		l.casilla(`inicio[${f}]`, x, y + FILA / 2, { w: CELDA, h: FILA, tono: !dato ? 'tenue' : ultimo ? 'vacio' : tonoDeFila(f) });
		l.rotulo(`inicio.de${f}`, x, y - 12, ultimo ? 'final' : `fila ${f}`, { clase: 'mono' });
		if (dato) {
			l.valor(dato, x, y + FILA / 2, { w: CELDA - 8, h: FILA - 6 });
		}
	});
}

/** De cada inicio a la posición que dice. El final señala justo detrás del último. */
function dibujarFlechas(l, m, y) {
	const n = m.entradas.length;
	const ancho = anchoDe(l);
	l.ancla('detras', (n + 0.5) * ancho, y + FILA / 2, ancho, FILA);
	m.inicio.forEach((dato, f) => {
		if (!dato || dato.v > n) {
			return;
		}
		const id = `inicio[${f}].flecha`;
		const destino = dato.v < n ? `columna[${dato.v}]` : 'detras';
		const senalada = l.estados.get(id) ?? l.estados.get(dato.id);
		l.arista(id, `inicio[${f}]`, destino, {
			puerto: 'abajo', puertoFin: { lado: 'arriba', dx: 5 - ancho / 2 }, estado: senalada,
			tono: senalada ? 'normal' : f === m.filas ? 'tenue' : tonoDeFila(f)
		});
	});
}
