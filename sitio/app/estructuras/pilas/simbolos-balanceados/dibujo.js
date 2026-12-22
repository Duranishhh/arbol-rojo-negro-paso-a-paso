import { abre, cierra, tipoDe, PAREJAS } from './simbolos.js';

// El texto arriba, con cada pareja unida por encima; debajo, la pila y un
// recordatorio de quién va con quién.

const CELDA = 40;
/** Donde empieza lo que hay debajo del texto. */
const ABAJO = 104;
/** Lo que se separa cada unión de la que tiene dentro. */
const NIVEL = 13;
const HUECOS = 4;

/** Cada pareja tiene su color, el mismo en todas partes. */
const TONOS = ['a', 'b', 'd'];
const NOMBRES = ['paréntesis', 'corchetes', 'llaves'];
const tono = simbolo => TONOS[tipoDe(simbolo)];

export function dibujar(l, m) {
	const maxima = profundidad(m.simbolos);
	dibujarTexto(l, m);
	unirParejas(l, m);
	dibujarPila(l, m, -96, Math.max(HUECOS, maxima));
	dibujarParejas(l, 64);
	// Sitio para las uniones que falten por salir.
	const niveles = Math.min(maxima, m.simbolos.filter(cierra).length);
	l.reserva('uniones', 0, -CELDA / 2 - 9 - niveles * NIVEL / 2, 0, 18 + niveles * NIVEL);
}

/** Apagado se ve lo que se ha pasado de largo y el hueco de lo que espera en la pila. */
function dibujarTexto(l, m) {
	const casillas = m.simbolos.length ? m.simbolos : Array(6).fill(null);
	const x = i => (i - (casillas.length - 1) / 2) * CELDA;
	const apagado = s => m.pila.includes(s) || (s.lugar < m.atendidos && tipoDe(s) === undefined);
	casillas.forEach((s, i) => {
		l.casilla(`texto[${i}]`, x(i), 0, {
			w: CELDA, h: CELDA, indice: s ? i : undefined, lados: lados(i, casillas.length),
			tono: !s ? 'vacio' : apagado(s) ? 'tenue' : 'normal', texto: s && apagado(s) ? s.v : undefined
		});
	});
	casillas.filter(s => s && !apagado(s)).forEach(s => l.valor(s, x(s.lugar), 0, { w: 30, h: 30, tono: tono(s) }));
	if (m.leyendo !== null) {
		l.puntero('leyendo', `texto[${m.leyendo}]`);
	}
}

const lados = (i, n) => (n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno');

/** Cuántas aperturas llega a haber pendientes a la vez en todo el texto. */
function profundidad(simbolos) {
	let [ahora, maxima] = [0, 0];
	for (const s of simbolos) {
		ahora = Math.max(0, ahora + (abre(s) ? 1 : cierra(s) ? -1 : 0));
		maxima = Math.max(maxima, ahora);
	}
	return maxima;
}

/** Una unión pasa por encima de todas las que tiene dentro. */
function unirParejas(l, m) {
	const niveles = new Map();
	for (const p of m.parejas) {
		const dentro = m.parejas.filter(q => q.abre.lugar > p.abre.lugar && q.cierra.lugar < p.cierra.lugar);
		niveles.set(p, dentro.length ? 1 + Math.max(...dentro.map(q => niveles.get(q))) : 0);
		l.arista(p.id, `texto[${p.abre.lugar}]`, `texto[${p.cierra.lugar}]`, { ruta: 'sobre', flecha: false, desvio: niveles.get(p) * NIVEL - 14 });
	}
}

function dibujarPila(l, m, x, huecos) {
	const w = 60;
	// Con muchos esperando a la vez, casillas más bajas: si no, todo lo demás se vería diminuto.
	const h = Math.max(24, Math.min(CELDA, 320 / huecos));
	const casillas = Array.from({ length: huecos }, (_, i) => m.pila[i] || null);
	l.rotulo('pila.titulo', x - w / 2, ABAJO, 'Pila', { clase: 'titulo', ancla: 'inicio' });
	l.fila('pila', casillas, { x, y: ABAJO + 24 + (huecos - 0.5) * h, w, h, vertical: true, indices: false, tonoValor: (i, s) => tono(s) });
	if (m.pila.length > 0) {
		l.puntero('cima', `pila[${m.pila.length - 1}]`, { fijo: true, lado: 'izq' });
	}
}

/** El recordatorio: qué cierre le toca a cada apertura. */
function dibujarParejas(l, x) {
	l.rotulo('parejas.titulo', x, ABAJO, 'Quién va con quién', { clase: 'titulo', ancla: 'inicio' });
	PAREJAS.forEach((pareja, i) => {
		const y = ABAJO + 24 + (i + 0.5) * CELDA;
		pareja.forEach((v, k) => l.casilla(`parejas[${i},${k}]`, x + 17 + k * 40, y, { w: 34, h: 32, texto: v, tono: TONOS[i] }));
		l.rotulo(`parejas.${i}`, x + 86, y, NOMBRES[i], { ancla: 'inicio' });
	});
}
