// Cada registro ocupa una columna según su nombre y una fila según su edad. Así
// la lista por nombre siempre avanza hacia la derecha y la lista por edad siempre
// baja, y las dos se ven a la vez sobre los mismos nodos.

import { ORDEN } from './modelo.js';

const ANCHO = 92;
const ALTO = 54;
const COLUMNA = 148;
const FILA = 79;
const TONO = { nombre: 'a', edad: 'b' };
const TRAZO = { nombre: 'solido', edad: 'discontinuo' };

/** Los nodos en el orden de una lista, estén ya enganchados en ella o no. */
const enOrden = (m, lista) => m.registros.filter(n => m.moviendo?.nodo !== n || m.moviendo[lista]).sort(ORDEN[lista]);

export function dibujarPlano(l, m) {
	const nodos = m.registros;
	if (nodos.length === 0) {
		dibujarVacia(l);
		return;
	}
	const suelto = m.moviendo?.nodo;
	const [porNombre, porEdad] = [enOrden(m, 'nombre'), enOrden(m, 'edad')];
	const x = i => (i - (porNombre.length - 1) / 2) * COLUMNA;
	const ancho = nodos.length * COLUMNA;
	const alto = nodos.length * FILA;
	// Quien todavía no tiene sitio espera debajo de todos, en el centro.
	const sitio = n => [porNombre.includes(n) ? x(porNombre.indexOf(n)) : 0, (porEdad.includes(n) ? porEdad.indexOf(n) : nodos.length - 1) * FILA];

	nodos.forEach(n => dibujarRegistro(l, n, ...sitio(n)));
	nodos.forEach(n => {
		// El nodo suelto no estorba a los enlaces que salen de él o llegan a él.
		const estorba = lista => suelto && n !== suelto && n.sig[lista] !== suelto ? sitio(suelto) : null;
		dibujarPorNombre(l, n, sitio(n), sitio, estorba('nombre'));
		dibujarPorEdad(l, n, sitio(n), sitio, estorba('edad'));
	});
	dibujarNulos(l, nodos, sitio);
	dibujarCabezas(l, m, 'izq', 'arriba');
	dibujarEjes(l, ancho, alto);
}

function dibujarVacia(l) {
	l.nulo('vacia', 0, 0, { texto: 'nulo' });
	l.puntero('por nombre', 'vacia', { fijo: true, lado: 'izq' });
	l.puntero('por edad', 'vacia', { fijo: true, lado: 'der' });
}

/** Una tarjeta con el nombre arriba y la edad debajo. */
function dibujarRegistro(l, n, x, y) {
	l.nodo(n.id, x, y, { texto: null, forma: 'caja', w: ANCHO, h: ALTO });
	l.valor({ id: `${n.id}.v`, v: n.v }, x, y - 11, { w: ANCHO - 20, h: 22 });
	l.valor(n.edad, x, y + 12, { w: 40, h: 22 });
}

/**
 * El enlace de un nodo en una lista. Cada lista tiene su color y su trazo, para no
 * confundirlas; si el enlace está señalado, manda el color de la señal.
 */
function enlazar(l, n, lista, camino) {
	const id = `${n.id}.${lista}`;
	l.arista(id, n.id, n.sig[lista].id, { ...camino, tono: l.estados.has(id) ? 'normal' : TONO[lista], trazo: TRAZO[lista] });
}

/** De un costado al otro: sale por la derecha y entra por la izquierda. */
function dibujarPorNombre(l, n, origen, sitio, suelto) {
	if (n.sig.nombre) {
		const destino = sitio(n.sig.nombre);
		const s = Math.sign(destino[1] - origen[1]);
		const recto = { puerto: { lado: 'der', dy: s * 10 }, puertoFin: { lado: 'izq', dy: -s * 8 } };
		const rodeo = { ...recto, puertoFin: { lado: s > 0 ? 'arriba' : 'abajo', dx: -30 } };
		enlazar(l, n, 'nombre', elegirCamino(origen, destino, suelto, recto, rodeo, -s));
	}
}

/** De arriba abajo: sale por debajo y entra por encima. */
function dibujarPorEdad(l, n, origen, sitio, suelto) {
	if (n.sig.edad) {
		const destino = sitio(n.sig.edad);
		const s = Math.sign(destino[0] - origen[0]);
		const recto = { puerto: { lado: 'abajo', dx: s * 30 }, puertoFin: { lado: 'arriba', dx: -s * 26 } };
		const rodeo = { ...recto, puertoFin: { lado: s > 0 ? 'izq' : 'der', dy: 12 } };
		enlazar(l, n, 'edad', elegirCamino(origen, destino, suelto, recto, rodeo, s));
	}
}

/**
 * Un nodo a medio entrar o a medio salir puede quedar justo en el camino de un
 * enlace que se lo salta. Entonces la flecha se curva lo necesario para rodearlo,
 * cada lista por su lado.
 */
function elegirCamino(origen, destino, suelto, recto, rodeo, sentido) {
	const choca = (camino, curva) => suelto && puntosDelArco(puntoDe(origen, camino.puerto), puntoDe(destino, camino.puertoFin), curva)
		.some(([x, y]) => Math.abs(x - suelto[0]) < ANCHO / 2 + 10 && Math.abs(y - suelto[1]) < ALTO / 2 + 10);
	if (!choca(recto, 0)) {
		return recto;
	}
	const curva = [0.1, 0.2, 0.3, 0.4, 0.5].map(c => c * sentido).find(c => !choca(rodeo, c));
	return { ...rodeo, ruta: 'arco', curva: curva ?? 0.6 * sentido };
}

/** Dónde cae un puerto de un nodo colocado en (x, y). */
function puntoDe([x, y], { lado, dx = 0, dy = 0 }) {
	const [h, v] = { der: [1, 0], izq: [-1, 0], arriba: [0, -1], abajo: [0, 1] }[lado];
	return [x + h * ANCHO / 2 + dx, y + v * ALTO / 2 + dy];
}

/** Puntos repartidos por la misma curva que dibuja una arista con ruta «arco». */
function puntosDelArco([x1, y1], [x2, y2], curva) {
	return Array.from({ length: 21 }, (_, i) => {
		const t = i / 20;
		const alto = 4 * t * (1 - t) * curva;
		return [x1 + (x2 - x1) * t - (y2 - y1) * alto, y1 + (y2 - y1) * t + (x2 - x1) * alto];
	});
}

function dibujarNulos(l, nodos, sitio) {
	for (const n of nodos) {
		const [x, y] = sitio(n);
		if (!n.sig.nombre) {
			l.rotulo(`${n.id}.nombre.nulo`, x + ANCHO / 2 + 10, y, 'nulo', { ancla: 'inicio' });
		}
		if (!n.sig.edad) {
			l.rotulo(`${n.id}.edad.nulo`, x, y + ALTO / 2 + 15, 'nulo');
		}
	}
}

function dibujarCabezas(l, m, ladoNombre, ladoEdad) {
	dibujarCabeza(l, 'nombre', m.cabeza.nombre, ladoNombre);
	dibujarCabeza(l, 'edad', m.cabeza.edad, ladoEdad);
}

/** Una cabeza nula también se dibuja: pasa cuando entra el primer nodo o sale el último. */
function dibujarCabeza(l, lista, primero, lado) {
	const nulo = `cabeza.${lista}.nulo`;
	if (!primero) {
		const [x, y] = lado === 'arriba' ? [0, -ALTO / 2 - 36] : [-ANCHO / 2 - 40, 0];
		l.nulo(nulo, x, y, { texto: 'nulo' });
	}
	l.puntero(`por ${lista}`, primero?.id ?? nulo, { fijo: true, lado });
}

/**
 * Dos flechas que dicen qué significa ir a la derecha y qué significa bajar. Llevan
 * el color y el trazo de los enlaces de su lista: hacen también de leyenda.
 */
function dibujarEjes(l, ancho, alto) {
	const [x, y] = [ancho / 2 + 26, alto - FILA / 2 + 22];
	l.linea('eje:nombre', -ancho / 2 + 26, y, ancho / 2 - 30, y, { tono: TONO.nombre, trazo: TRAZO.nombre, flecha: true });
	l.rotulo('eje:a', -ancho / 2 + 18, y, 'nombre: A', { ancla: 'fin' });
	l.rotulo('eje:z', ancho / 2 - 22, y, 'Z', { ancla: 'inicio' });
	l.linea('eje:edad', x, -ALTO / 2 + 18, x, alto - FILA / 2 - 24, { tono: TONO.edad, trazo: TRAZO.edad, flecha: true });
	l.rotulo('eje:menor', x, -ALTO / 2 + 4, 'menor edad');
	l.rotulo('eje:mayor', x, alto - FILA / 2 - 10, 'mayor edad');
}

// ---- En columna: para pantallas estrechas ---------------------------------------

const SALTO = 82;
const CARRIL = 22;

/** Los registros por orden de nombre y, por fuera, los enlaces por edad. */
export function dibujarColumna(l, m) {
	const nodos = m.registros;
	if (nodos.length === 0) {
		dibujarVacia(l);
		return;
	}
	const orden = enOrden(m, 'nombre');
	nodos.filter(n => !orden.includes(n)).forEach(n => orden.push(n));
	const y = n => orden.indexOf(n) * SALTO;
	orden.forEach(n => {
		dibujarRegistro(l, n, 0, y(n));
		if (!n.sig.edad) {
			l.rotulo(`${n.id}.edad.nulo`, ANCHO / 2 + 8, y(n) + 14, 'nulo', { ancla: 'inicio' });
		}
		if (!n.sig.nombre) {
			l.rotulo(`${n.id}.nombre.nulo`, 0, y(n) + ALTO / 2 + 12, 'nulo');
		}
	});
	const carriles = repartirCarriles(orden);
	orden.forEach((n, i) => {
		if (n.sig.nombre) {
			const vecino = orden.indexOf(n.sig.nombre) === i + 1;
			enlazar(l, n, 'nombre', vecino ? { puerto: 'abajo', puertoFin: 'arriba' } : { ruta: 'izq', puerto: { lado: 'izq', dy: 10 }, puertoFin: { lado: 'izq', dy: -10 } });
		}
		if (n.sig.edad) {
			enlazar(l, n, 'edad', { ruta: 'der', puerto: { lado: 'der', dy: 14 }, puertoFin: { lado: 'der', dy: -12 }, desvio: 14 + carriles.get(n) * CARRIL });
		}
	});
	dibujarCabezas(l, m, 'arriba', 'izq');
}

/** Cada enlace por edad va por el carril libre más cercano a los nodos. */
function repartirCarriles(orden) {
	const carriles = new Map();
	const ocupados = [];
	const tramos = orden.filter(n => n.sig.edad).map(n => ({ n, de: orden.indexOf(n), a: orden.indexOf(n.sig.edad) }));
	tramos.sort((s, t) => Math.abs(s.a - s.de) - Math.abs(t.a - t.de));
	for (const { n, de, a } of tramos) {
		const [desde, hasta] = [Math.min(de, a), Math.max(de, a)];
		let k = 0;
		while (ocupados.some(o => o.k === k && o.desde <= hasta && desde <= o.hasta)) {
			k++;
		}
		ocupados.push({ k, desde, hasta });
		carriles.set(n, k);
	}
	return carriles;
}
