// Tres pisos: la entrada, la tabla con una columna por cada valor posible y la
// salida. Todo empieza en la misma vertical y los nombres van a la izquierda.

import { nombreDe } from './modelo.js';

// En pantallas estrechas las casillas se aprietan para que los números se lean.
const medidas = l => (l.estrecho
	? { dato: { w: 42, h: 42 }, columna: { w: 34, h: 34 } }
	: { dato: { w: 50, h: 42 }, columna: { w: 46, h: 34 } });
const Y = { entrada: 0, valor: 88, cuentas: 118, sitios: 152, salida: 236, tramos: 284 };

const centro = (i, ancho) => (i + 0.5) * ancho;
const nombrar = (l, id, y, texto) => l.rotulo(id, -16, y, texto, { clase: 'titulo', ancla: 'fin' });

export function dibujarConteo(l, m) {
	dibujarDatos(l, 'entrada', m.fila, Y.entrada, { tono: m.terminado && !m.salida ? 'c' : undefined });
	nombrar(l, 'nombreEntrada', Y.entrada, 'Entrada');
	if (m.cuentas) {
		dibujarTabla(l, m);
	}
	if (m.salida) {
		dibujarSalida(l, m);
	}
	if (m.mirando) {
		dibujarFlechas(l, m.mirando);
	}
}

function dibujarDatos(l, nombre, datos, y, { tono, indices = false }) {
	const { dato } = medidas(l);
	l.fila(nombre, datos, {
		x: datos.length * dato.w / 2, y, ...dato, indices, texto: nombreDe, tono: tono && (() => tono)
	});
}

function dibujarTabla(l, m) {
	const { columna } = medidas(l);
	const casilla = (id, v, y, texto) => l.casilla(id, centro(v, columna.w), y, {
		...columna, lados: 'ninguno', texto, tono: m.cuentas[v] ? 'normal' : 'vacio'
	});
	nombrar(l, 'nombreValor', Y.valor, 'Valor');
	nombrar(l, 'nombreCuentas', Y.cuentas, 'Cuántos hay');
	m.cuentas.forEach((cuenta, v) => {
		l.rotulo(`valor${v}`, centro(v, columna.w), Y.valor, v, { clase: 'fuerte' });
		casilla(`cuenta[${v}]`, v, Y.cuentas, cuenta);
	});
	if (m.sitios) {
		nombrar(l, 'nombreSitios', Y.sitios, 'Próximo sitio');
		m.sitios.forEach((sitio, v) => casilla(`sitio[${v}]`, v, Y.sitios, sitio));
	}
}

function dibujarSalida(l, m) {
	nombrar(l, 'nombreSalida', Y.salida, 'Salida');
	dibujarDatos(l, 'salida', m.salida, Y.salida, { tono: m.terminado ? 'c' : undefined, indices: true });
	const { w } = medidas(l).dato;
	const margen = w / 2 - 5;
	let desde = 0;
	m.cuentas.forEach((cuenta, v) => {
		// El trozo que le toca a cada valor, en cuanto se sabe dónde empieza.
		if (cuenta > 0 && m.sitios[v] !== null) {
			l.tramo(`trozo${v}`, centro(desde, w) - margen, centro(desde + cuenta - 1, w) + margen, Y.tramos, `los ${v}`, { lado: 'abajo' });
			desde += cuenta;
		}
	});
}

/** Del dato a la columna de su valor y, si ya se sabe, de ahí a su posición. */
function dibujarFlechas(l, { dato, sitio }) {
	l.arista('aColumna', dato.id, `cuenta[${dato.v}]`, { puerto: 'abajo', puertoFin: { lado: 'arriba', dy: -27 } });
	if (sitio !== null) {
		l.arista('aSalida', `sitio[${dato.v}]`, `salida[${sitio}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
}
