// Cada bloque es un recuadro con su resumen y sus valores. En pantalla ancha van
// uno al lado del otro, con el resumen encima; en el móvil, uno debajo de otro,
// con el resumen a la izquierda. Lo que se va tomando se junta debajo o, en el
// móvil, a la derecha.

const CELDA = 46;
const ALTO = 42;
const PASO = 74;
const CAJA = 50;
// La del total es más ancha: una suma puede tener cuatro cifras y signo.
const CAJA_TOTAL = 64;

export const dibujarSuma = (l, m) => dibujar(l, m, { resumenes: 'sumas', signo: '+', total: 'llevamos' });
export const dibujarMinimo = (l, m) => dibujar(l, m, { resumenes: 'mínimos', signo: '', total: 'el menor' });

function dibujar(l, m, nombres) {
	const sitio = l.estrecho ? unoDebajoDeOtro(m) : unoAlLadoDeOtro(m);
	m.resumenes.forEach((resumen, b) => dibujarBloque(l, m, b, resumen, sitio(b)));
	const primero = sitio(0);
	if (l.estrecho) {
		l.rotulo('nombre.resumenes', primero.resumen.x, -44, nombres.resumenes);
		l.rotulo('nombre.valores', primero.x + (m.delBloque(0).length - 1) * CELDA / 2, -44, 'valores');
	}
	else {
		const borde = primero.marco.x - primero.marco.w / 2 - 12;
		l.rotulo('nombre.resumenes', borde, primero.resumen.y, nombres.resumenes, { ancla: 'fin' });
		l.rotulo('nombre.valores', borde, primero.y, 'valores', { ancla: 'fin' });
	}
	dibujarReunido(l, m.reunido, l.estrecho ? enColumna(primero) : enRenglon, nombres);
}

// ---- Dónde va cada bloque -----------------------------------------------------------

/** (x, y) es el centro del primer valor del bloque. */
function unoAlLadoDeOtro(m) {
	const hueco = 28;
	const ancho = m.valores.length * CELDA + (m.resumenes.length - 1) * hueco;
	return b => {
		const w = m.delBloque(b).length * CELDA;
		const izquierda = -ancho / 2 + b * (m.tamano * CELDA + hueco);
		const centro = izquierda + w / 2;
		return {
			x: izquierda + CELDA / 2, y: 0,
			resumen: { x: centro, y: -62, w },
			marco: { x: centro, y: -23, w: w + 16, h: 136 },
			titulo: { x: centro, y: -104 }
		};
	};
}

function unoDebajoDeOtro(m) {
	const anchoResumen = 60;
	const x = -(m.tamano - 1) * CELDA / 2 + 36;
	return b => {
		const y = b * 98;
		const w = m.delBloque(b).length * CELDA;
		const izquierda = x - CELDA / 2 - 14 - anchoResumen;
		const derecha = x - CELDA / 2 + w;
		return {
			x, y,
			resumen: { x: izquierda + anchoResumen / 2, y, w: anchoResumen },
			marco: { x: (izquierda + derecha) / 2, y: y + 8, w: derecha - izquierda + 16, h: 74 },
			titulo: { x: izquierda + anchoResumen / 2, y: y + 33 }
		};
	};
}

/** Las cajas de lo reunido: todas seguidas y centradas. */
const enRenglon = (i, cajas) => ({ x: (i - (cajas - 1) / 2) * PASO, y: 138 });

/** O de dos en dos, a la derecha de los bloques. */
function enColumna({ marco }) {
	const x = marco.x + marco.w / 2 + 52;
	return i => ({ x: x + (i % 2) * 68, y: Math.floor(i / 2) * 73 });
}

// ---- Las piezas ------------------------------------------------------------------------

function dibujarBloque(l, m, b, resumen, { x, y, resumen: r, marco, titulo }) {
	l.region(`marco${b}`, marco.x, marco.y, marco.w, marco.h);
	l.rotulo(`titulo${b}`, titulo.x, titulo.y, `bloque ${b}`);
	l.casilla(`r[${b}]`, r.x, r.y, { w: r.w, h: ALTO, tono: resumen ? 'normal' : 'vacio' });
	if (resumen) {
		l.valor(resumen, r.x, r.y, { w: Math.min(r.w - 10, 60), h: ALTO - 12, tono: 'a' });
	}
	const principio = b * m.tamano;
	const dentro = m.delBloque(b);
	dentro.forEach((dato, k) => {
		l.casilla(`v[${principio + k}]`, x + k * CELDA, y, { w: CELDA, h: ALTO, indice: principio + k });
		l.valor(dato, x + k * CELDA, y, { w: CELDA - 10, h: ALTO - 12 });
	});
	if (m.tramo) {
		dibujarTramo(l, m.tramo, b, principio, dentro.length, x, y + 56);
	}
}

/** El trozo del tramo pedido que cae en este bloque. */
function dibujarTramo(l, { desde, hasta }, b, principio, cuantos, x, y) {
	const primero = Math.max(desde - principio, 0);
	const ultimo = Math.min(hasta - principio, cuantos - 1);
	if (primero > ultimo) {
		return;
	}
	l.tramo(`tramo${b}`, x + (primero - 0.5) * CELDA + 3, x + (ultimo + 0.5) * CELDA - 3, y, '', { lado: 'abajo' });
}

/** Lo que se ha tomado, en orden, y a cuánto asciende hasta ahora. */
function dibujarReunido(l, reunido, lugar, { signo, total }) {
	const alSigno = l.estrecho ? 34 : PASO / 2;
	if (!l.estrecho) {
		l.reserva('sitio', 0, 146, 100, 60);
	}
	if (!reunido) {
		return;
	}
	const cajas = reunido.piezas.length + 1;
	reunido.piezas.forEach(({ dato, bloque }, i) => {
		const p = lugar(i, cajas);
		dibujarCaja(l, `reunido[${i}]`, p, dato, bloque === null ? 'suelto' : `bloque ${bloque}`, bloque === null ? 'normal' : 'a');
		if (i > 0 && signo) {
			l.rotulo(`signo${i}`, p.x - alSigno, p.y, signo, { clase: 'fuerte' });
		}
	});
	const p = lugar(cajas - 1, cajas);
	const centro = { x: p.x + (CAJA_TOTAL - CAJA) / 2, y: p.y };
	dibujarCaja(l, 'reunido.total', centro, reunido.total, total, 'normal', CAJA_TOTAL);
	if (cajas > 1) {
		l.rotulo('igual', p.x - alSigno, p.y, signo ? '=' : '→', { clase: 'fuerte' });
	}
}

function dibujarCaja(l, id, { x, y }, dato, pie, tono, w = CAJA) {
	l.casilla(id, x, y, { w, h: 38, tono: dato ? 'normal' : 'vacio', texto: dato ? undefined : '?' });
	l.rotulo(`${id}.pie`, x, y + 32, pie);
	if (dato) {
		l.valor(dato, x, y, { w: w - 10, h: 28, tono });
	}
}
