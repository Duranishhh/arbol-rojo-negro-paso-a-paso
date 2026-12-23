// El plano con los puntos y, al lado, el árbol. Cada punto es también un nodo, y los
// dos llevan el mismo nombre: lo que se señala en un sitio se señala en el otro.

import { PLANO } from './modelo.js';

// Un cuadro mide lo que la retícula de puntos del lienzo, y el plano empieza justo
// en un punto: así las coordenadas se pueden contar a ojo.
const CUADRO = 24;
const ORIGEN = 12;
const px = x => ORIGEN + x * CUADRO;
const py = y => ORIGEN - y * CUADRO;

export function dibujarAlLado(l, m) {
	dibujarPlano(l, m);
	l.grupo('arbol', '', g => dibujarArbol(g, m), { donde: 'derecha', separacion: 44 });
}

/** En una pantalla estrecha no caben los dos: se elige uno. */
export const dibujarSoloArbol = (l, m) => dibujarArbol(l, m);
export const dibujarSoloPlano = (l, m) => dibujarPlano(l, m);

// ---- El plano -----------------------------------------------------------------------------

function dibujarPlano(l, m) {
	const { ancho, alto } = PLANO;
	l.region('plano', px(ancho / 2), py(alto / 2), ancho * CUADRO, alto * CUADRO);
	for (let x = 0; x <= ancho; x += 5) {
		l.rotulo(`x${x}`, px(x), py(0) + 15, x, { clase: 'mono' });
	}
	for (let y = 5; y <= alto; y += 5) {
		l.rotulo(`y${y}`, px(0) - 9, py(y), y, { clase: 'mono', ancla: 'fin' });
	}
	l.rotulo('eje.x', px(ancho) + 14, py(0), 'x', { clase: 'mono' });
	l.rotulo('eje.y', px(0), py(alto) - 12, 'y', { clase: 'mono' });
	dibujarReparto(l, m, m.raiz, 0, ancho);
	if (m.pedido) {
		dibujarPedido(l, m.pedido);
	}
	const cortes = m.nodos().filter(n => n.der).map(n => dondeCorta(m, n));
	for (const p of m.nodos()) {
		l.nodo(p.id, px(p.x), py(p.y), { forma: 'punto' });
		const apagado = l.estados.get(p.id) === 'descartado' ? 'descartado' : undefined;
		l.valor({ id: `${p.id}.letra`, v: p.v }, px(p.x) + 14 * ladoLetra(m, p, cortes), py(p.y) - 13, { w: 0, h: 0, exacto: true, estado: apagado });
	}
}

/**
 * La letra va en diagonal, a la derecha del punto. Si por ahí pasa una vertical de
 * reparto, o hay otro punto, va a la izquierda, siempre que ese lado esté libre.
 */
function ladoLetra(m, p, cortes) {
	const libre = lado => !cortes.includes(p.x + lado / 2) && !m.nodos().some(q => q.x === p.x + lado && q.y === p.y + 1);
	return !libre(1) && libre(-1) && p.x > 0 ? -1 : 1;
}

/**
 * Cada nodo manda en una banda del plano. Por su punto pasa una horizontal, con todo
 * lo suyo encima, y desde ella sube la vertical que reparte la banda en dos.
 */
function dibujarReparto(l, m, n, x1, x2) {
	const poda = m.podas.find(p => p.id === n.id);
	if (poda) {
		const alto = PLANO.alto - poda.y;
		l.region(`${n.id}.tapado`, px((x1 + x2) / 2), py(poda.y + alto / 2), (x2 - x1) * CUADRO, alto * CUADRO, { estado: 'descartado', trazo: 'discontinuo' });
		return;
	}
	if (!n.puesto) {
		return;
	}
	l.linea(`${n.id}.suelo`, px(x1), py(n.y), px(x2), py(n.y), { tono: 'tenue' });
	if (!n.repartido || !n.izq) {
		return;
	}
	if (!n.der) {
		dibujarReparto(l, m, n.izq, x1, x2);
		return;
	}
	const corte = dondeCorta(m, n);
	l.linea(`${n.id}.corte`, px(corte), py(n.y), px(corte), py(PLANO.alto), { tono: 'tenue' });
	dibujarReparto(l, m, n.izq, x1, corte);
	dibujarReparto(l, m, n.der, corte, x2);
}

/** Entre los puntos de un lado y los del otro. Si comparten la x, justo por ella. */
function dondeCorta(m, n) {
	const siguiente = Math.min(...m.nodos(n.der).map(p => p.x));
	return siguiente > n.sep ? n.sep + 0.5 : n.sep;
}

/** Lo que se pide solo tiene tres lados: por abajo queda abierto. */
function dibujarPedido(l, { x1, x2, y }) {
	const esquinas = [[x1, 0], [x1, y], [x2, y], [x2, 0]];
	esquinas.forEach(([ex, ey], i) => l.ancla(`pedido.esquina${i}`, px(ex), py(ey) + (ey === 0 && i % 3 === 0 ? 8 : 0)));
	for (let i = 0; i < 3; i++) {
		l.arista(`pedido.lado${i}`, `pedido.esquina${i}`, `pedido.esquina${i + 1}`, { flecha: false, estado: 'comparando' });
	}
}

// ---- El árbol -----------------------------------------------------------------------------

const HUECO = 66;
const NIVEL = 128;
// Del centro de un nodo al de su reparto, y a los puntos que aún esperan debajo.
const A_REPARTO = 62;
const REPARTO = { w: 34, h: 22 };

function dibujarArbol(l, m) {
	const niveles = Math.max(...m.nodos().map(n => n.nivel));
	const sitio = (nivel, i) => ({ x: (i + 0.5) * HUECO * 2 ** (niveles - nivel), y: nivel * NIVEL });
	const visitar = (n, i) => {
		const { x, y } = sitio(n.nivel, i);
		if (!n.puesto) {
			dibujarGrupo(l, `${n.id}.grupo`, x, y, m.puntos(n));
			return;
		}
		l.nodo(n.id, x, y, { texto: n.v, pie: `(${n.x},${n.y})` });
		if (!n.izq) {
			return;
		}
		if (!n.repartido) {
			dibujarGrupo(l, `${n.id}.resto`, x, y + A_REPARTO + 6, m.puntos(n).filter(p => p !== n));
			return;
		}
		const hijos = [n.izq, n.der].filter(Boolean);
		hijos.forEach((h, k) => visitar(h, i * 2 + k));
		dibujarEnlaces(l, n, hijos, x, y);
	};
	visitar(m.raiz, 0);
	dibujarSalida(l, m, niveles * NIVEL + 68);
	l.puntero('raíz', m.raiz.puesto ? m.raiz.id : null, { fijo: true, lado: 'izq' });
	if (m.raiz.repartido && m.raiz.der) {
		// Qué es cada número. Basta con decirlo una vez, en el nodo de arriba.
		const { x } = sitio(0, 0);
		l.rotulo('es.punto', x + 32, 0, 'su punto: (x,y)', { ancla: 'inicio' });
		l.rotulo('es.reparto', x + 24, A_REPARTO - 6, 'x en la que reparte', { ancla: 'inicio' });
	}
}

/** Lo que ha salido hasta ahora. El sitio se guarda siempre, para que el dibujo no salte al consultar. */
function dibujarSalida(l, m, y) {
	l.reserva('sitio.salida', 60, y, 120, 20);
	if (m.pedido) {
		l.rotulo('salida', 0, y, `Salen: ${m.vistos.encontrado.map(n => n.v).join(', ') || 'ninguno'}`, { clase: 'fuerte', ancla: 'inicio' });
	}
}

/** Con dos hijos, los enlaces salen de la x que los separa. Con uno, no hay reparto. */
function dibujarEnlaces(l, n, hijos, x, y) {
	const reparte = hijos.length === 2;
	if (reparte) {
		l.nodo(`${n.id}.sep`, x, y + A_REPARTO, { texto: n.sep, forma: 'caja', tono: 'tenue', ...REPARTO });
	}
	else {
		l.ancla(`${n.id}.sep`, x, y + A_REPARTO - 14);
	}
	hijos.forEach((h, k) => {
		const destino = h.puesto ? h.id : `${h.id}.grupo`;
		l.arista(`${n.id}.${k === 0 ? 'izq' : 'der'}`, `${n.id}.sep`, destino, { puerto: reparte ? 'abajo' : 'centro', puertoFin: 'arriba', flecha: false });
	});
}

/** Puntos que todavía no tienen su sitio en el árbol. */
function dibujarGrupo(l, id, x, y, puntos) {
	l.nodo(id, x, y, { texto: puntos.map(p => p.v).join(' '), forma: 'caja', tono: 'vacio', w: 20 + puntos.length * 17, h: 32 });
}
