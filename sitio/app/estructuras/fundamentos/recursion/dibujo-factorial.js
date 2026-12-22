import { mostrar } from '../../../nucleo/textos.js';
import { dibujarPila, dibujarHueco, escribir, altoPila, TITULO } from './dibujo.js';
import { TOPE, nombre } from './modelo-factorial.js';

const W = 352;
const H = 38;
/** Dónde cae cada cosa dentro de un marco, desde su borde izquierdo. */
const SITIO = { nombre: 11, por: 154, recibido: 206, base: 185, igual: 248, resultado: 303 };
/** Al subir y bajar por toda la pila se escriben dos renglones por marco. */
const RENGLON = altoPila(TOPE, H) / (2 * TOPE);

export function dibujar(l, m) {
	dibujarSoloPila(l, m);
	dibujarCuenta(l, m, W / 2 + 60);
}

export function dibujarSoloPila(l, m) {
	dibujarPila(l, m.marcos, { w: W, h: H, alto: TOPE, tope: TOPE, contenido: (marco, x, y) => dibujarMarco(l, marco, x - W / 2, y) });
	dibujarPedido(l, m);
}

function dibujarMarco(l, marco, x, y) {
	const { id, n, multiplica, recibido, resultado, lleva } = marco;
	escribir(l, `${id}.nombre`, x + SITIO.nombre, y, nombre(n), 'inicio');
	if (lleva) {
		escribir(l, `${id}.lleva`, x + SITIO.recibido, y, 'lleva:');
		dibujarHueco(l, `${id}.resultado`, x + SITIO.resultado, y, lleva, { w: 78 });
		return;
	}
	if (multiplica) {
		escribir(l, `${id}.por`, x + SITIO.por, y, `${mostrar(n)} ×`);
		dibujarHueco(l, `${id}.recibido`, x + SITIO.recibido, y, recibido, { w: 56, espera: '?' });
	}
	else if (resultado) {
		escribir(l, `${id}.base`, x + SITIO.base, y, 'caso base');
	}
	else {
		// Recién llegada: todavía no se sabe qué hará.
		dibujarHueco(l, `${id}.duda`, x + SITIO.base, y, null, { w: 98, espera: '?' });
	}
	escribir(l, `${id}.igual`, x + SITIO.igual, y, '=');
	dibujarHueco(l, `${id}.resultado`, x + SITIO.resultado, y, resultado, { w: 78 });
}

/** Quien pidió la cuenta espera debajo de la pila. */
function dibujarPedido(l, m) {
	const [x, y] = [-W / 2, 34];
	const { n, respuesta } = m.pedido || {};
	l.rotulo('pedido', x + SITIO.igual + 6, y, m.pedido ? `Se ha pedido el ${nombre(n)}:` : 'Aquí saldrá la respuesta:', { ancla: 'fin' });
	dibujarHueco(l, 'respuesta', x + SITIO.resultado, y, respuesta, { w: 78, espera: '?' });
}

/** La cuenta escrita renglón a renglón: se alarga y se encoge con la pila. */
function dibujarCuenta(l, m, x) {
	const arriba = -altoPila(TOPE, H);
	l.rotulo('cuenta.titulo', x, arriba - TITULO, 'La cuenta, renglón a renglón', { clase: 'titulo', ancla: 'inicio' });
	l.reserva('cuenta.sitio', x + 135, arriba / 2, 270, -arriba);
	m.lineas.forEach((linea, i) => {
		const ultima = i === m.lineas.length - 1;
		l.rotulo(`cuenta.${i}`, x, arriba + RENGLON * (i + 0.5), linea, { clase: ultima ? 'fuerte' : 'nota', ancla: 'inicio' });
	});
}
