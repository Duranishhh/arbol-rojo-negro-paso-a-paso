// El trabajo casilla a casilla y, al lado, una barra por cada tamaño probado,
// junto al contorno de cuántos datos había. En pantallas estrechas, las barras
// van debajo.

import { FORMAS, TAMANOS } from './modelo.js';

const ANCHO = 280;
const COLUMNA = 76;

const SITIOS = {
	// El centro del trabajo queda a media altura de las barras.
	lado: { titulo: 'Lado a lado', grafica: { x0: ANCHO + 56, suelo: 0, alto: 132 }, centro: () => -66 },
	// El trabajo crece hacia arriba, y así las barras no se mueven ni sobra hueco.
	apilada: { titulo: 'Una encima de otra', grafica: { x0: ANCHO / 2 - 2 * COLUMNA, suelo: 175, alto: 100 }, centro: alto => -alto / 2 }
};

/** Las dos vistas de una variante. centro() dice a qué altura va el trabajo según lo que mida. */
export function vistasDe(trabajo) {
	return Object.fromEntries(Object.entries(SITIOS).map(([id, { titulo, grafica, centro }]) => [id, { titulo, dibujar: (l, m) => {
		if (m.tabla) {
			dibujarTabla(l, m.tabla);
			return;
		}
		trabajo(l, m, centro);
		dibujarBarras(l, m, grafica);
	} }]));
}

// ---- Los datos en filas de ocho --------------------------------------------------

export function dibujarDatos(l, m, centro) {
	const n = m.datos.length;
	const conIndices = m.forma === 'constante';
	const porFila = Math.min(8, n);
	const filas = n / porFila;
	const [w, salto] = [35, conIndices ? 58 : 41];
	const alto = (filas - 1) * salto + w + (conIndices ? salto - w : 0);
	const arriba = centro(alto) - alto / 2 + w / 2;
	const sitio = i => [ANCHO / 2 + ((i % porFila) - (porFila - 1) / 2) * w, arriba + Math.floor(i / porFila) * salto];
	m.datos.forEach((dato, i) => {
		const columna = i % porFila;
		l.casilla(`a[${i}]`, ...sitio(i), { w, h: w, indice: conIndices ? i : undefined, lados: columna === 0 ? 'izq' : columna === porFila - 1 ? 'der' : 'ninguno' });
	});
	m.datos.forEach((dato, i) => l.valor(dato, ...sitio(i), { w: 28, h: 28 }));
	titulo(l, `${n} datos`, m.objetivo, arriba - w / 2 - 22);
}

function titulo(l, texto, tarea, y) {
	l.rotulo('trabajo', ANCHO / 2, y, tarea ? `${tarea}, entre ${texto}` : texto, { clase: 'titulo' });
}

// ---- Todos con todos: una fila por pasada --------------------------------------------

const LADO = 208;

export function dibujarPasadas(l, m, centro) {
	const n = m.datos.length;
	const lado = LADO / n;
	const medio = centro(LADO);
	const [x1, y1] = [ANCHO / 2 - LADO / 2, medio - LADO / 2];
	const mitad = i => (i + 0.5) * lado;
	const [desde, hasta] = m.pasadas;
	const franja = (id, a, b, estado) => l.region(id, ANCHO / 2, y1 + (a + b) / 2 * lado, LADO, (b - a) * lado, { estado });
	// Las tres están siempre, aunque midan cero, para que las rayas queden encima.
	franja('hechas', 0, m.creciendo ? 0 : desde, 'visitado');
	franja('tanda', desde, hasta);
	const nuevas = m.creciendo ? LADO / 2 : 0;
	l.region('columnas', x1 + LADO - nuevas / 2, y1 + nuevas / 2, nuevas, nuevas);
	for (let i = 0; i < n; i++) {
		l.region(`columna${i}`, x1 + mitad(i), medio, lado, LADO);
		l.region(`fila${i}`, ANCHO / 2, y1 + mitad(i), LADO, lado);
	}
	const conNombres = n <= 8;
	m.datos.forEach((d, i) => {
		// En los cuadrados grandes solo cabe el nombre de la pasada que se cuenta.
		const sola = i === desde && hasta === desde + 1;
		if (conNombres) {
			l.rotulo(`col${i}`, x1 + mitad(i), y1 - 12, d.v);
		}
		if (conNombres || sola) {
			l.rotulo(`dato${i}`, x1 - 9, y1 + mitad(i), d.v, { ancla: 'fin' });
		}
		if ((conNombres && i < hasta && !m.creciendo) || sola) {
			l.rotulo(`puesto${i}`, x1 + LADO + 9, y1 + mitad(i), `${m.puesto(d)}.º`, { ancla: 'inicio' });
		}
	});
	if (m.comparando) {
		[[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([c, f], k) => {
			l.region(`cuarto${k}`, x1 + (c + 0.5) * LADO / 2, y1 + (f + 0.5) * LADO / 2, LADO / 2, LADO / 2, { tono: 'tenue', estado: 'comparando' });
		});
	}
	l.rotulo('trabajo', ANCHO / 2, y1 - (conNombres ? 36 : 18), `${n} datos frente a los mismos ${n}`, { clase: 'titulo' });
}

// ---- Las barras ----------------------------------------------------------------------

const RITMO = { constante: 'igual', logaritmico: 'una más', lineal: 'el doble', cuadratico: '4 veces' };

function dibujarBarras(l, m, { x0, suelo, alto: tope }) {
	const alto = cuanto => Math.max(1.5, cuanto * tope / m.escala);
	const x = k => x0 + (k + 0.5) * COLUMNA;
	l.linea('suelo', x0, suelo, x0 + TAMANOS.length * COLUMNA, suelo);
	TAMANOS.forEach((n, k) => {
		l.barra({ id: `datos${n}` }, x(k) - 13, suelo, { w: 22, alto: alto(n), tono: 'tenue', texto: '' });
		l.rotulo(`tamano${n}`, x(k), suelo + 16, `${n} datos`);
		const barra = m.barra(n);
		if (barra) {
			// Un anillo sobre una barra de dos puntos la haría parecer mucho más alta.
			l.barra(barra, x(k) + 13, suelo, { w: 22, alto: alto(barra.miradas), texto: '', estado: alto(barra.miradas) < 3 ? '' : undefined });
			l.rotulo(`miradas${n}`, x(k) + 13, suelo - alto(barra.miradas) - 13, barra.miradas, { clase: 'dato' });
		}
		if (barra && m.barra(n * 2)) {
			l.tramo(`ritmo${n}`, x(k) + 6, x(k + 1) - 6, suelo + 36, RITMO[m.forma], { lado: 'abajo' });
		}
	});
	dibujarClave(l, x0, suelo - tope - 40);
}

function dibujarClave(l, x, y) {
	l.barra({ id: 'clave:datos' }, x + 7, y + 6, { w: 13, alto: 13, tono: 'tenue', texto: '' });
	l.rotulo('clave:datos.texto', x + 20, y, 'datos que hay', { ancla: 'inicio' });
	l.barra({ id: 'clave:miradas' }, x + 127, y + 6, { w: 13, alto: 13, texto: '' });
	l.rotulo('clave:miradas.texto', x + 140, y, 'miradas que hacen falta', { ancla: 'inicio' });
}

// ---- De diez a mil --------------------------------------------------------------------

const mostrarMiles = v => (v === 1e6 ? 'un millón' : v);

function dibujarTabla(l, { columnas, forma }) {
	const [w, h] = [130, 48];
	const filas = Object.entries(FORMAS);
	const celda = ([, { miradas, tiempo }], c) => [miradas(10), mostrarMiles(miradas(1000)), tiempo][c];
	const { pos } = l.matriz('t', filas.length, 3, (f, c) => (c < columnas ? { texto: celda(filas[f], c) } : null), { w, h });
	['10 datos', '1000 datos', 'tiempo con 1000'].forEach((texto, c) => {
		l.rotulo(`columna${c}`, pos(0, c)[0], pos(0, c)[1] - h / 2 - 14, texto, { clase: 'titulo' });
	});
	filas.forEach(([id, { tarea }], f) => {
		// En dos renglones, para que la tabla se lea también en el móvil.
		const [verbo, ...resto] = tarea.split(' ');
		const [x, y] = [pos(f, 0)[0] - w / 2 - 12, pos(f, 0)[1]];
		const estilo = { clase: id === forma ? 'fuerte' : 'nota', ancla: 'fin' };
		l.rotulo(`verbo${f}`, x, y - 8, verbo[0].toUpperCase() + verbo.slice(1), estilo);
		l.rotulo(`tarea${f}`, x, y + 8, resto.join(' '), estilo);
	});
}
