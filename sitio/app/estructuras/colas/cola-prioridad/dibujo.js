import { MAXIMO, MENOS_URGENTE } from './modelo.js';

// ---- Sobre un arreglo ---------------------------------------------------------

const CASILLA = { w: 60, h: 66 };
// Encima del arreglo está quien llega, quien sale y la fila de los que ya salieron.
const ENCIMA = -96;
const ALTO_ROTULO = 42;

export function dibujarSinOrden(l, m) {
	dibujarArreglo(l, m);
	l.puntero('ganando', m.ganando === null ? null : `a[${m.ganando}]`, { texto: 'va ganando' });
}

export function dibujarOrdenada(l, m) {
	dibujarArreglo(l, m);
	// Mientras alguien entra hay un hueco en medio, pero el siguiente es siempre el de más a la derecha.
	const ultima = m.casillas.findLastIndex(Boolean);
	l.puntero('siguiente', ultima < 0 ? null : `a[${ultima}]`, { fijo: true, lado: 'abajo' });
}

function dibujarArreglo(l, m) {
	const vacias = Array(m.casillas.length).fill(null);
	const { pos, x1, x2 } = l.fila('a', vacias, { ...CASILLA, tono: i => (m.casillas[i] ? 'normal' : 'vacio') });
	m.casillas.forEach((persona, i) => {
		if (persona) {
			tarjeta(l, persona, ...pos(i));
		}
	});
	if (m.fuera) {
		const { persona, sobre, papel } = m.fuera;
		const [x] = pos(sobre);
		tarjeta(l, persona, x, ENCIMA);
		l.rotulo(papel, x, ENCIMA - ALTO_ROTULO, papel);
	}
	m.salidos.forEach((persona, i) => tarjeta(l, persona, pos(i)[0], ENCIMA));
	tituloSalidos(l, m, x1, ENCIMA - ALTO_ROTULO);
	acuerdo(l, [(x1 + x2) / 2, 126], MENOS_URGENTE);
	// Por los lados, lo que asoma un puntero en la primera casilla o en la última.
	reservar(l, x1 - 18, ENCIMA - 52, x2 + 18, 136);
}

/** Una persona: su nombre y, en un disco, su prioridad. */
function tarjeta(l, persona, x, y) {
	l.valor(persona, x, y, { w: 50, h: 56, texto: '' });
	nombreYPrioridad(l, persona, [x, y - 13], [x, y + 12]);
}

// ---- Una cola por nivel ---------------------------------------------------------

/** Cada cola es una fila. Es como se dibuja en una pantalla ancha. */
export function dibujarEnFilas(l, m) {
	const largo = MAXIMO * 78 + 16;
	const inicio = 74;
	dibujarNiveles(l, m, {
		nivel: i => ({ x: 33, y: i * 50, w: 66, h: 50, lados: ['arriba', 'abajo'] }),
		cola: i => ({ x: inicio + largo / 2, y: i * 50, w: largo, h: 44 }),
		puesto: (i, k) => [inicio + 8 + (k + 0.5) * 78, i * 50],
		fuera: papel => [papel === 'sale' ? inicio + 47 : inicio + largo - 47, -72],
		salido: k => [inicio + 8 + (k + 0.5) * 78, -72],
		titulo: [inicio + 8, -106]
	});
	const abajo = m.colas.length * 50;
	acuerdo(l, [(inicio + largo) / 2, abajo + 6], m.colas.length);
	reservar(l, 0, -116, inicio + largo, abajo + 16);
}

/** Cada cola es una columna, y lo que está fuera va a la derecha. Para pantallas estrechas. */
export function dibujarEnColumnas(l, m) {
	const largo = MAXIMO * 40 + 12;
	const n = m.colas.length;
	const lado = n * 88 + 16;
	dibujarNiveles(l, m, {
		nivel: i => ({ x: (i + 0.5) * 88, y: 0, w: 88, h: 40, lados: ['izq', 'der'] }),
		cola: i => ({ x: (i + 0.5) * 88, y: 28 + largo / 2, w: 82, h: largo }),
		puesto: (i, k) => [(i + 0.5) * 88, 34 + (k + 0.5) * 40],
		fuera: () => [lado + 41, 14],
		salido: k => [lado + 41, 34 + (k + 0.5) * 40],
		titulo: [lado + 4, 0]
	});
	acuerdo(l, [0, largo + 48], n, true);
	reservar(l, 0, -30, lado + 84, largo + 76);
}

function dibujarNiveles(l, m, { nivel, cola: sitioCola, puesto, fuera, salido, titulo }) {
	m.colas.forEach((cola, i) => {
		const { x, y, w, h, lados: [primero, ultimo] } = nivel(i);
		l.casilla(`nivel[${i}]`, x, y, { w, h, texto: `Cola ${i + 1}`, lados: i === 0 ? primero : i === m.colas.length - 1 ? ultimo : 'ninguno' });
		const s = sitioCola(i);
		l.region(`cola${i}`, s.x, s.y, s.w, s.h);
		if (cola.length === 0) {
			l.rotulo(`nadie${i}`, ...puesto(i, 0), 'nadie');
		}
		cola.forEach((persona, k) => ficha(l, persona, ...puesto(i, k)));
	});
	if (m.fuera) {
		const [x, y] = fuera(m.fuera.papel);
		ficha(l, m.fuera.persona, x, y);
		l.rotulo(m.fuera.papel, x, y - 34, m.fuera.papel);
	}
	m.salidos.forEach((persona, k) => ficha(l, persona, ...salido(k)));
	tituloSalidos(l, m, ...titulo);
}

/** Lo mismo que la tarjeta, pero apaisada: así caben más colas. */
function ficha(l, persona, x, y) {
	l.valor(persona, x, y, { w: 74, h: 34, texto: '' });
	nombreYPrioridad(l, persona, [x - 12, y], [x + 22, y]);
}

// ---- Común --------------------------------------------------------------------

function nombreYPrioridad(l, persona, sitioNombre, sitioPrioridad) {
	l.valor({ id: `${persona.id}.nombre`, v: persona.v }, ...sitioNombre, { w: 44, h: 20 });
	l.valor({ id: `${persona.id}.prioridad`, v: persona.prioridad }, ...sitioPrioridad, { w: 25, h: 25, forma: 'circulo', tono: 'tinta' });
}

function tituloSalidos(l, m, x, y) {
	if (m.salidos.length > 0) {
		l.rotulo('salidos', x, y, 'Ya fuera', { clase: 'titulo', ancla: 'inicio' });
	}
}

/** Sin decirlo, nadie sabe si la prioridad 1 es la más alta o la más baja. */
function acuerdo(l, [x, y], ultima, enDosLineas = false) {
	const [una, otra] = ['Prioridad 1: lo más urgente.', `Prioridad ${ultima}: lo que más puede esperar.`];
	if (enDosLineas) {
		l.rotulo('acuerdo1', x, y, una, { ancla: 'inicio' });
		l.rotulo('acuerdo2', x, y + 20, otra, { ancla: 'inicio' });
	}
	else {
		l.rotulo('acuerdo', x, y, `${una} ${otra}`);
	}
}

/** Sitio para lo que aparece y desaparece, y así el dibujo no salta. */
function reservar(l, x1, y1, x2, y2) {
	l.reserva('sitio', (x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1);
}
