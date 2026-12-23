import { numeroDe } from './rabin-karp.js';

// En el móvil las casillas se estrechan, y más si el texto es largo, para que quepa entero.
const ANCHO = 44;
const ANCHO_MOVIL = 32;
const ANCHO_MOVIL_LARGO = 26;
const LETRAS_LARGO = 15;
const ALTO = 44;
const Y_PALABRA = 58;
const Y_CUENTA = 98;

function ancho(l, m) {
	if (!l.estrecho) {
		return ANCHO;
	}
	return m.texto.length < LETRAS_LARGO ? ANCHO_MOVIL : ANCHO_MOVIL_LARGO;
}

/** El texto, la palabra debajo y, al pie, un número por cada letra del texto. */
function dibujarTexto(l, m, pie, titulo) {
	const w = ancho(l, m);
	const x = i => (i - (m.texto.length - 1) / 2) * w;
	const cubierta = i => m.apariciones.some(s => i >= s && i < s + m.palabra.length);
	m.texto.forEach((dato, i) => {
		l.casilla(`t[${i}]`, x(i), 0, { w, h: ALTO, indice: i, ladoIndice: 'arriba' });
		l.valor(dato, x(i), 0, { w: w - 8, h: ALTO - 10, tono: cubierta(i) ? 'a' : 'normal' });
	});
	// Sitio para las señales de aparición, para que nada salte al llegar la primera.
	l.reserva('sitio', 0, -52, w, 16);
	m.apariciones.forEach(s => l.rotulo(`aqui[${s}]`, x(s), -52, l.estrecho ? '▼' : 'aquí', { clase: 'titulo' }));
	// Mientras se prepara la palabra, lo auxiliar aprovecha este sitio.
	if (m.inicio !== null) {
		m.texto.forEach((_, i) => l.rotulo(`pie[${i}]`, x(i), Y_CUENTA, pie(i), { clase: 'mono' }));
		l.rotulo('pie', 0, Y_CUENTA + 22, titulo);
		m.palabra.forEach((dato, j) => {
			l.casilla(`p[${j}]`, x(m.inicio + j), Y_PALABRA, { w, h: ALTO });
			l.valor(dato, x(m.inicio + j), Y_PALABRA, { w: w - 8, h: ALTO - 10 });
		});
	}
}

const conMiradas = (l, m) => dibujarTexto(l, m, i => m.miradas[i], 'Veces que se ha mirado cada letra');

export function dibujarIngenua(l, m) {
	conMiradas(l, m);
}

/** La palabra con una fila de números debajo y, encima, su copia desplazada. */
function dibujarTablaPalabra(g, m, { nombre, rotulo, datos, copiaHasta }) {
	const w = ancho(g, m);
	const enTabla = m.inicio === null;
	m.palabra.forEach((dato, j) => {
		g.casilla(`q[${j}]`, j * w, 0, { w, h: 38, indice: j, ladoIndice: 'arriba' });
		g.valor(dato, j * w, 0, { w: w - 8, h: 28 });
		g.casilla(`${nombre}[${j}]`, j * w, 38, { w, h: 34, texto: datos[j] ?? '', tono: datos[j] === null ? 'vacio' : 'normal' });
	});
	g.rotulo('letras', -w / 2 - 10, 0, 'letra', { ancla: 'fin' });
	g.rotulo('numeros', -w / 2 - 10, 38, rotulo, { ancla: 'fin' });
	if (!enTabla) {
		return;
	}
	// Mientras se construye la tabla, la copia se mueve por debajo.
	g.reserva('sitio', (copiaHasta - 1) * w / 2, 86, copiaHasta * w, 38);
	if (m.copia !== null) {
		m.palabra.forEach((dato, k) => g.casilla(`copia[${k}]`, (m.copia + k) * w, 86, { w, h: 38, texto: dato.v, tono: 'tenue' }));
		g.rotulo('copia', -w / 2 - 10, 86, 'copia', { ancla: 'fin' });
	}
}

export function dibujarKmp(l, m) {
	conMiradas(l, m);
	if (m.bordes) {
		l.grupo('tabla', 'Tabla de bordes', g => dibujarTablaPalabra(g, m, { nombre: 'borde', rotulo: 'borde', datos: m.bordes, copiaHasta: 2 * m.palabra.length - 1 }), { separacion: 30 });
	}
}

export function dibujarBoyerMoore(l, m) {
	conMiradas(l, m);
	if (!m.finales && !m.ultimas) {
		return;
	}
	l.grupo('tablas', '', zona => {
		if (m.finales) {
			zona.grupo('finales', 'Si falla aquí, avanza…', g => dibujarTablaPalabra(g, m, { nombre: 'final', rotulo: 'avance', datos: m.finales, copiaHasta: 2 * m.palabra.length }));
		}
		if (m.ultimas) {
			zona.grupo('ultimas', 'Última posición de cada letra', g => dibujarUltimas(g, m), { donde: l.estrecho ? 'abajo' : 'derecha', alinear: 'inicio', separacion: l.estrecho ? 24 : 60 });
		}
	}, { separacion: 30 });
}

function dibujarUltimas(g, m) {
	const w = Math.max(ancho(g, m), 38);
	const columnas = [...m.ultimas.map(u => [u.letra, u.posicion]), ['otra', 'no está']];
	let x = 0;
	columnas.forEach(([letra, posicion]) => {
		const suyo = letra === 'otra' ? 66 : w;
		g.casilla(`letra[${letra}]`, x + suyo / 2, 0, { w: suyo, h: 38, texto: letra, tono: letra === 'otra' ? 'tenue' : 'normal' });
		g.casilla(`ultima[${letra}]`, x + suyo / 2, 38, { w: suyo, h: 34, texto: posicion });
		x += suyo;
	});
}

export function dibujarRabinKarp(l, m) {
	dibujarTexto(l, m, i => numeroDe(m.texto[i].v), 'El número de cada letra');
	if (m.huella.palabra === null) {
		return;
	}
	l.grupo('huellas', 'Huellas', g => {
		const caja = (id, x, texto, pie) => g.nodo(id, x, 0, { texto: texto ?? '?', pie, forma: 'caja', w: 84, h: 42, tono: texto === null ? 'tenue' : 'normal' });
		if (m.inicio === null) {
			// La palabra todavía no está bajo el texto: se ve aquí, con el número de cada letra.
			const w = ancho(l, m);
			m.palabra.forEach((dato, j) => {
				const x = (j - (m.palabra.length - 1) / 2) * w;
				g.casilla(`q[${j}]`, x, -88, { w, h: 38 });
				g.valor(dato, x, -88, { w: w - 8, h: 28, clave: `/${dato.id}` });
				g.rotulo(`n[${j}]`, x, -56, numeroDe(dato.v), { clase: 'mono' });
			});
		}
		caja('huella.palabra', -120, m.huella.palabra, 'de la palabra');
		caja('huella.trozo', 0, m.huella.trozo, 'del trozo');
		caja('peso', 120, m.peso, 'peso');
		g.reserva('sitio.cuenta', 0, 68, 330, 22);
		if (m.cuentaEscrita) {
			g.rotulo('cuenta', 0, 68, m.cuentaEscrita, { clase: 'dato' });
		}
	}, { separacion: 30 });
}
