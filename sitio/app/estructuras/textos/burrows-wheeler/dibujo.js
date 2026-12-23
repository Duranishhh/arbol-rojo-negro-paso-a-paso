// En las tres variantes la primera columna de la tabla va en amarillo y la última
// en azul: son las dos únicas que hacen falta, y así se reconocen siempre.

import { rachas, rotar } from './modelo.js';

const FILA = 32;
// En pantallas estrechas las filas van más juntas, para que quepan más grandes.
const FILA_ESTRECHA = 25;
const LETRA = 26;
const TIRA = 32;
const [ULTIMA, PRIMERA] = ['a', 'b'];

// ---- Piezas comunes ---------------------------------------------------------------

/** Una columna de fondo que abarca todas las filas, con su nombre encima. */
function fondoDeColumna(l, id, x, filas, tono, titulo, alto = FILA) {
	l.region(id, x, (filas - 1) * alto / 2, LETRA + 8, filas * alto, { tono });
	l.rotulo(`${id}.titulo`, x, -alto / 2 - 14, titulo);
}

/** Letras en fila, cada una en su casilla. Las que faltan dejan el hueco. */
function tira(l, nombre, letras, { indices = false } = {}) {
	letras.forEach((dato, i) => l.casilla(`${nombre}[${i}]`, i * TIRA, 0, { w: TIRA, h: 36, lados: 'ninguno', tono: dato ? 'normal' : 'vacio', indice: indices ? i : undefined }));
	letras.forEach((dato, i) => dato && l.valor(dato, i * TIRA, 0, { w: TIRA - 8, h: 26 }));
}

/** El texto, con las posiciones debajo. */
function tiraDeTexto(l, texto) {
	[...texto].forEach((letra, i) => l.casilla(`texto[${i}]`, i * TIRA, 0, { w: TIRA, h: 36, lados: 'ninguno', texto: letra, indice: i }));
}

/** Corchetes en las letras iguales que van seguidas, con cuántas son. */
function marcarRachas(l, nombre, texto, lado) {
	rachas(texto).filter(r => r.hasta > r.desde).forEach(({ desde, hasta }) => {
		l.tramo(`${nombre}.${desde}`, desde * TIRA - 12, hasta * TIRA + 12, lado === 'arriba' ? -26 : 26, hasta - desde + 1, { lado });
	});
}

// ---- Transformar --------------------------------------------------------------------

export const transformarAlLado = (l, m) => dibujarTransformar(l, m, 'derecha');
export const transformarDebajo = (l, m) => dibujarTransformar(l, m, 'abajo');

function dibujarTransformar(l, m, donde) {
	const texto = m.texto || '    ';
	if (!m.texto) {
		l.region('vacia', 0, 0, 4 * LETRA, 4 * FILA, { tono: 'vacio' });
	}
	else if (m.halladas) {
		dibujarFinales(l, m);
	}
	else {
		dibujarTabla(l, m);
	}
	l.grupo('lado', null, lado => {
		lado.grupo('texto', 'Texto', g => {
			tiraDeTexto(g, texto);
			if (m.contadas) {
				marcarRachas(g, 'racha', m.texto, 'arriba');
			}
		});
		lado.grupo('salida', 'Transformada', g => {
			tira(g, 'casilla', m.salida || Array(texto.length).fill(null));
			g.reserva('corchetes', 0, 35, 1, 34);
			if (m.contadas) {
				marcarRachas(g, 'grupo', m.ultimaColumna, 'abajo');
			}
		}, { separacion: l.estrecho ? 14 : 40, alinear: 'inicio' });
	}, { donde, separacion: donde === 'derecha' ? 60 : 14 });
}

/** Todas las rotaciones. Cada letra conserva su nombre, así que las filas se ven moverse al ordenar. */
function dibujarTabla(l, m) {
	const n = m.texto.length;
	const alto = l.estrecho ? FILA_ESTRECHA : FILA;
	// La columna que se está mirando se separa un poco del resto.
	const x = c => c * LETRA + (m.salida && c === n - 1 ? 9 : 0) - (m.porPrimera && c === 0 ? 9 : 0);
	// El sitio de la tabla entera se guarda desde el principio.
	l.reserva('sitio', (n - 1) * LETRA / 2, (n - 1) * alto / 2, n * LETRA + 28, n * alto + 60);
	if (m.salida) {
		fondoDeColumna(l, 'ultima', x(n - 1), n, ULTIMA, 'Última', alto);
	}
	if (m.porPrimera) {
		fondoDeColumna(l, 'primera', x(0), n, PRIMERA, 'Primera', alto);
	}
	if (m.bloque) {
		const { desde, hasta } = m.bloque;
		l.region('bloque', x((n - 1) / 2), (desde + hasta) * alto / 2, n * LETRA + 10, (hasta - desde + 1) * alto);
	}
	m.filas.forEach((inicio, k) => {
		[...rotar(m.texto, inicio)].forEach((v, c) => {
			// La fila de abajo nace de la de arriba, corrida un puesto.
			const desde = inicio > 0 ? m.letra(inicio - 1, (c + 1) % n) : undefined;
			l.valor({ id: m.letra(inicio, c), v, desde }, x(c), k * alto, { w: LETRA - 4, h: Math.min(alto - 3, 24) });
		});
	});
}

/** Sin tabla: de cada fila, su posición y el final del texto que empieza ahí. Aparte, la última columna. */
function dibujarFinales(l, m) {
	const n = m.texto.length;
	const xUltima = n * LETRA + 16;
	const alto = l.estrecho ? FILA_ESTRECHA : FILA;
	l.rotulo('posicion.titulo', -34, -alto / 2 - 14, 'Empieza en');
	fondoDeColumna(l, 'ultima', xUltima, n, ULTIMA, 'Última', alto);
	m.filas.forEach((inicio, k) => {
		l.rotulo(`posicion.${inicio}`, -34, k * alto, inicio, { clase: 'dato' });
		[...m.texto.slice(inicio)].forEach((v, c) => l.valor({ id: m.letra(inicio, c), v }, c * LETRA, k * alto, { w: LETRA - 4, h: Math.min(alto - 3, 24) }));
		if (m.halladas.includes(k)) {
			const previa = (inicio + n - 1) % n;
			l.valor({ id: `ultima.${k}`, v: m.texto[previa], desde: `/lado/texto/texto[${previa}]` }, xUltima, k * alto, { w: LETRA, h: Math.min(alto - 3, 24) });
		}
	});
}

// ---- Deshacer -----------------------------------------------------------------------

export function dibujarDeshacer(l, m) {
	const n = m.ultima.length || 4;
	const x = 190;
	fondoDeColumna(l, 'primera', 0, n, m.primera.length ? PRIMERA : 'vacio', 'Primera');
	fondoDeColumna(l, 'ultima', x, n, m.ultima.length ? ULTIMA : 'vacio', 'Última');
	for (let k = 0; k < n; k++) {
		l.rotulo(`fila.${k}`, -32, k * FILA, k, { clase: 'mono' });
		l.linea(`resto.${k}`, 24, k * FILA, x - 24, k * FILA, { tono: 'tenue' });
	}
	columnaDeLetras(l, m, m.primera, 0);
	columnaDeLetras(l, m, m.ultima, x);
	if (m.arco) {
		l.arista('salto', m.ultima[m.arco.de].id, m.primera[m.arco.a].id, { puerto: 'izq', puertoFin: 'der', estado: 'activo' });
	}
	l.grupo('texto', 'Texto', g => tira(g, 'hueco', m.recuperado.length ? m.recuperado : [null, null, null, null]), l.estrecho ? { separacion: 30 } : { donde: 'derecha', separacion: 60 });
}

function columnaDeLetras(l, m, columna, x) {
	columna.forEach((dato, k) => l.valor(dato, x, k * FILA, { w: LETRA, h: FILA - 8, texto: m.rotulo(columna, k) }));
}

// ---- Buscar -------------------------------------------------------------------------

export const buscarEnTabla = (l, m) => dibujarBuscar(l, m, true);
export const buscarEnColumnas = (l, m) => dibujarBuscar(l, m, false);

function dibujarBuscar(l, m, entera) {
	const n = m.texto.length || 4;
	const xUltima = entera ? 26 + (n - 2) * 18 + 26 : 150;
	const xLetra = c => (c === 0 ? 0 : 26 + (c - 0.5) * 18);
	fondoDeColumna(l, 'primera', 0, n, m.texto ? PRIMERA : 'vacio', 'Primera');
	fondoDeColumna(l, 'ultima', xUltima, n, m.texto ? ULTIMA : 'vacio', 'Última');
	for (let k = 0; k < n; k++) {
		l.rotulo(`fila.${k}`, -36, k * FILA, k, { clase: 'mono' });
	}
	const dentro = k => m.tramo && k >= m.tramo.desde && k <= m.tramo.hasta;
	if (entera) {
		m.inicios.forEach((inicio, k) => {
			const leidas = dentro(k) ? m.leidas : 0;
			[...rotar(m.texto, inicio)].slice(1, -1).forEach((v, c) => l.rotulo(`medio.${k}.${c + 1}`, xLetra(c + 1), k * FILA, v, { clase: c + 1 < leidas ? 'fuerte' : 'nota' }));
		});
	}
	columnaDeLetras(l, m, m.primera, 0);
	columnaDeLetras(l, m, m.ultima, xUltima);
	if (m.tramo) {
		const { desde, hasta } = m.tramo;
		l.region('tramo', xUltima / 2, (desde + hasta) * FILA / 2, xUltima + 52, (hasta - desde + 1) * FILA);
	}
	m.arcos.forEach(({ de, a }) => l.arista(`salto.${m.ultima[de].id}`, m.ultima[de].id, m.primera[a].id, { puerto: 'izq', puertoFin: 'der', estado: 'comparando' }));
	const xPosicion = xUltima + 66;
	l.reserva('posiciones', xPosicion, 0, 74, 10);
	if (m.situadas) {
		l.rotulo('posicion.titulo', xPosicion, -FILA / 2 - 14, 'Empieza en');
		m.inicios.forEach((inicio, k) => dentro(k) && l.rotulo(`posicion.${k}`, xPosicion, k * FILA, inicio, { clase: 'dato' }));
	}
	if (!m.texto) {
		return;
	}
	l.grupo('lado', null, lado => {
		dibujarApoyos(lado, m);
		if (!l.estrecho) {
			dibujarTexto(lado, m);
		}
	}, { donde: 'derecha', separacion: l.estrecho ? 0 : 30 });
	// En pantallas estrechas el texto va debajo de todo: al lado no cabe a buen tamaño.
	if (l.estrecho) {
		dibujarTexto(l, m);
	}
}

/** A la derecha: el patrón y dónde empieza cada letra. */
function dibujarApoyos(l, m) {
	l.grupo('patron', 'Patrón', g => dibujarPatron(g, m));
	l.grupo('comienzos', 'Primera fila de cada letra', g => m.comienzos().forEach(({ letra, fila }, i) => {
		g.casilla(`inicial.${letra}`, i * TIRA, 0, { w: TIRA, h: 30, lados: 'ninguno', texto: letra, tono: PRIMERA });
		g.casilla(`comienzo.${letra}`, i * TIRA, 30, { w: TIRA, h: 30, lados: 'ninguno', texto: m.numeradas ? fila : undefined, tono: m.numeradas ? 'normal' : 'vacio' });
	}), { separacion: 30, alinear: 'inicio' });
}

/** El texto, con un corchete en cada aparición encontrada. */
function dibujarTexto(l, m) {
	l.grupo('texto', 'Texto', g => {
		tiraDeTexto(g, m.texto);
		g.reserva('corchetes', 0, 60, 1, 48);
		if (m.situadas) {
			marcarApariciones(g, m.inicios.slice(m.tramo.desde, m.tramo.hasta + 1).sort((a, b) => a - b), m.patron.length);
		}
	}, { separacion: 24, alinear: 'inicio' });
}

/** Un corchete por aparición. Si pisa al anterior, baja un poco. */
function marcarApariciones(l, inicios, largo) {
	let altura = 0;
	inicios.forEach((inicio, i) => {
		altura = i > 0 && inicios[i - 1] + largo > inicio ? (altura + 1) % 3 : 0;
		l.tramo(`vez.${inicio}`, inicio * TIRA - 12, (inicio + largo - 1) * TIRA + 12, 46 + altura * 7, '', { lado: 'abajo' });
	});
}

/** Lo leído queda a la derecha, en trazo discontinuo: el patrón se lee hacia atrás. */
function dibujarPatron(l, m) {
	const letras = m.patron || [null, null, null];
	letras.forEach((dato, i) => {
		const tono = !dato ? 'vacio' : i >= letras.length - m.leidas ? 'tenue' : 'normal';
		l.casilla(`patron[${i}]`, i * TIRA, 0, { w: TIRA, h: 36, lados: 'ninguno', tono });
	});
	letras.forEach((dato, i) => dato && l.valor(dato, i * TIRA, 0, { w: TIRA - 8, h: 26 }));
}
