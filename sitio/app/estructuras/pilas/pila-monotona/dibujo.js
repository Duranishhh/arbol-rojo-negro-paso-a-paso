import { NINGUNO } from './modelo.js';

// A un lado, los que todavía importan (la pila o la bicola). Al otro, la fila de
// valores como barras, con una casilla debajo de cada una para su respuesta.

const COLUMNA = 46;
const BARRA = { w: 34, base: 14, crece: 100 };
const TECHO = -(BARRA.base + BARRA.crece) - 34;
/** Sitio que se guarda aunque hayan llegado menos: así el dibujo no cambia de tamaño a cada paso. */
const COLUMNAS_MINIMAS = 6;
const COLUMNAS_EN_MOVIL = 4;
const Y_POSICION = 15;
const Y_RESPUESTA = 48;

const HUECO = { w: 56, h: 32 };
const HUECOS_MINIMOS = 4;

const centro = i => (i + 0.5) * COLUMNA;

/** La altura que corresponde al borde de arriba. Cambia a saltos, para que no baile con cada valor. */
function escala(fila) {
	const mayor = Math.max(0, ...fila.map(d => d.v));
	return [10, 20, 50].find(tope => mayor <= tope) || 99;
}

/** Las barras, sus posiciones y el suelo. importa(i): si el valor sigue contando o ya va apagado. */
function dibujarFila(l, m, importa, minimas) {
	const tope = escala(m.fila);
	const ancho = Math.max(minimas, m.fila.length) * COLUMNA;
	l.linea('suelo', 0, 0, ancho, 0);
	m.fila.forEach((d, i) => {
		const alto = BARRA.base + BARRA.crece * d.v / tope;
		l.barra(d, centro(i), 0, { w: BARRA.w, alto, tono: importa(i) ? 'normal' : 'tenue', texto: '' });
		l.rotulo(`valor.${i}`, centro(i), -alto - 16, d.v, { clase: 'fuerte' });
		l.rotulo(`pos.${i}`, centro(i), Y_POSICION, i, { clase: 'mono' });
	});
	l.reserva('sitio.fila', ancho / 2, (TECHO + Y_RESPUESTA + 46) / 2, ancho, Y_RESPUESTA + 46 - TECHO);
}

function dibujarRespuesta(l, nombre, i, respuesta) {
	const nadie = respuesta === NINGUNO;
	l.casilla(`${nombre}[${i}]`, centro(i), Y_RESPUESTA, { w: 40, h: 32, tono: respuesta ? 'normal' : 'vacio', texto: nadie ? '—' : undefined });
	if (respuesta && !nadie) {
		l.valor(respuesta, centro(i), Y_RESPUESTA, { w: 32, h: 25 });
	}
}

const tituloRespuestas = (l, texto) => l.rotulo('respuestas', 2, Y_RESPUESTA + 34, texto, { ancla: 'inicio' });

// ---- Pila ---------------------------------------------------------------------

export function dibujarPila(l, m) {
	const esperan = new Set(m.pila.map(d => d.pos));
	const ultima = m.fila.length - 1;
	// El recién llegado aún no está en la pila, pero cuenta: es con quien se compara.
	dibujarFila(l, m, i => esperan.has(i) || (i === ultima && !m.respuestas[i]), l.estrecho ? COLUMNAS_EN_MOVIL : COLUMNAS_MINIMAS);
	m.fila.forEach((_, i) => dibujarRespuesta(l, 'r', i, m.respuestas[i]));
	tituloRespuestas(l, 'Siguiente mayor de cada uno');
	if (m.fila.length === 0) {
		l.rotulo('fila.vacia', centro(1.5), -40, 'aún no ha llegado nadie');
	}

	const x = -100;
	const suelo = Y_RESPUESTA + 16;
	const huecos = Math.max(HUECOS_MINIMOS, m.pila.length);
	const alto = huecos * HUECO.h + 8;
	l.region('pila', x, suelo - alto / 2, HUECO.w + 8, alto);
	l.rotulo('pila.titulo', x, suelo - alto - 16, 'Pila de espera', { clase: 'titulo' });
	l.rotulo('pila.base', x, suelo + 18, 'base');
	m.pila.forEach((d, i) => {
		const y = suelo - 4 - (i + 0.5) * HUECO.h;
		l.valor(d, x, y, { w: 46, h: 25 });
		l.rotulo(`${d.id}.pos`, x + HUECO.w / 2 + 10, y, `pos. ${d.pos}`, { ancla: 'inicio' });
	});
	if (m.pila.length > 0) {
		l.puntero('cima', m.pila.at(-1).id, { fijo: true, lado: 'izq' });
	}
	else {
		l.rotulo('pila.vacia', x, suelo - alto / 2, 'vacía');
	}
	l.reserva('sitio.cima', x - 92, suelo - 20, 0, 40);
}

// ---- Bicola -------------------------------------------------------------------

export function dibujarVentana(l, m) {
	const dentro = new Set(m.bicola.map(d => d.pos));
	const ultima = m.fila.length - 1;
	dibujarFila(l, m, i => dentro.has(i) || i === ultima, Math.max(COLUMNAS_MINIMAS, m.ancho + 2));
	const ancho = m.ancho * COLUMNA;
	l.region('ventana', m.desde * COLUMNA + ancho / 2, (TECHO + 26) / 2, ancho, 26 - TECHO);
	l.rotulo('ventana.nombre', m.desde * COLUMNA + ancho / 2, TECHO - 13, `ventana de ${m.ancho}`);
	for (let i = m.ancho - 1; i < m.fila.length; i++) {
		dibujarRespuesta(l, 'r', i, m.maximos[i]);
	}
	if (m.fila.length >= m.ancho) {
		tituloRespuestas(l, 'Máximo de la ventana que acaba ahí');
	}

	const largo = m.ancho * HUECO.w + 8;
	if (l.estrecho) {
		dibujarBicola(l, m, 40, Y_RESPUESTA + 142);
	}
	else {
		dibujarBicola(l, m, -largo - 50, -30);
	}
}

function dibujarBicola(l, m, x1, y) {
	const largo = m.ancho * HUECO.w + 8;
	l.region('bicola', x1 + largo / 2, y, largo, HUECO.h + 12);
	l.rotulo('bicola.titulo', x1 + largo / 2, y - 76, 'Bicola de candidatos', { clase: 'titulo' });
	m.bicola.forEach((d, i) => {
		const x = x1 + 4 + (i + 0.5) * HUECO.w;
		l.valor(d, x, y, { w: 44, h: 28 });
		l.rotulo(`${d.id}.pos`, x, y + 34, `pos. ${d.pos}`);
	});
	if (m.bicola.length > 0) {
		l.puntero('frente', m.bicola[0].id, { fijo: true, lado: 'izq' });
		l.puntero('final', m.bicola.at(-1).id, { fijo: true, lado: 'arriba' });
	}
	else {
		l.rotulo('bicola.vacia', x1 + largo / 2, y, 'vacía');
	}
	l.reserva('sitio.bicola', x1 + largo / 2 - 40, y - 20, largo + 80, 130);
}
