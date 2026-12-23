import { colocarArbol } from '../../../vista/disposicion.js';
import { LADO, partir } from './plano.js';

// El mismo árbol dos veces: a la izquierda, el plano con los cortes; a la derecha,
// los nodos. Un punto tiene el mismo id en los dos sitios, así que se señala a la
// vez. El color dice por dónde corta: azul por x, amarillo por y.

const ESCALA = 3.4;
const NIVEL = 84;
const NIVEL_JUNTO = 58;
const NODO = 44;
const TONO = { x: 'a', y: 'b' };
const LADOS_CIRCULO = 72;

const px = x => x * ESCALA;
const py = y => -y * ESCALA;

export function dibujarAmbos(l, m) {
	l.grupo('plano', null, g => dibujarPlano(g, m));
	l.grupo('arbol', null, g => dibujarArbol(g, m), { donde: 'derecha', separacion: 56, alinear: m.raiz ? 'inicio' : 'centro' });
}

export const dibujarSoloPlano = (l, m) => l.grupo('plano', null, g => dibujarPlano(g, m));

export const dibujarSoloArbol = (l, m) => l.grupo('arbol', null, g => dibujarArbol(g, m));

// ---- El plano -------------------------------------------------------------------

function dibujarPlano(l, m) {
	dibujarFondo(l);
	m.apagados.forEach(a => region(l, `apagado.${a.id}`, a.trozo, { tono: 'vacio' }));
	if (m.rect) {
		// Uno sin ancho o sin alto también se tiene que ver.
		region(l, 'rectangulo', m.rect, { estado: 'comparando' }, 10);
	}
	if (m.trozo) {
		// Sobre un rectángulo, el trozo se marca solo con su borde, para no taparlo.
		region(l, 'trozo', m.trozo, { estado: 'activo', tono: m.rect ? 'borde' : 'normal' });
	}
	const lugares = m.recorrido();
	lugares.forEach(r => dibujarCorte(l, r));
	if (m.marca) {
		dibujarMarca(l, m);
	}
	lugares.filter(r => r.nodo.p).forEach(r => ponerPunto(l, r.nodo.p, TONO[r.eje]));
	m.sueltos.forEach(p => ponerPunto(l, p, 'normal'));
	if (m.nuevo) {
		ponerPunto(l, m.nuevo, 'normal');
	}
}

function dibujarFondo(l) {
	region(l, 'fondo', { x1: 0, x2: LADO, y1: 0, y2: LADO }, { tono: 'borde' });
	for (let v = 0; v <= LADO; v += 20) {
		l.rotulo(`x${v}`, px(v), py(0) + 15, v, { clase: 'mono' });
		l.rotulo(`y${v}`, px(0) - 9, py(v), v, { clase: 'mono', ancla: 'fin' });
	}
	l.rotulo('eje.x', px(LADO) + 24, py(0) + 14, 'x', { clase: 'titulo' });
	l.rotulo('eje.y', px(0) - 12, py(LADO) - 17, 'y', { clase: 'titulo', ancla: 'fin' });
}

function region(l, id, { x1, x2, y1, y2 }, opciones, minimo = 0) {
	l.region(id, px(x1 + x2) / 2, py(y1 + y2) / 2, Math.max(minimo, px(x2 - x1)), Math.max(minimo, px(y2 - y1)), opciones);
}

/** La raya de un nodo, sin salirse de su trozo. La de un hueco queda discontinua. */
function dibujarCorte(l, { nodo, eje, trozo }) {
	const donde = (nodo.p || nodo.corte)[eje];
	const mitad = partir(trozo, eje, donde).izq;
	const id = `corte.${nodo.id}`;
	const [desde, hasta] = eje === 'x' ? [[donde, mitad.y1], [donde, mitad.y2]] : [[mitad.x1, donde], [mitad.x2, donde]];
	l.ancla(`${id}.1`, px(desde[0]), py(desde[1]));
	l.ancla(`${id}.2`, px(hasta[0]), py(hasta[1]));
	l.arista(id, `${id}.1`, `${id}.2`, { flecha: false, tono: nodo.p ? TONO[eje] : 'tenue' });
}

function ponerPunto(l, p, tono) {
	l.nodo(`punto.${p.id}`, px(p.x), py(p.y), { forma: 'punto', w: 26, h: 26, tono });
	l.valor(p, px(p.x), py(p.y), { w: 22, h: 22, exacto: true, forma: 'circulo', tono });
}

function dibujarMarca(l, m) {
	const [x, y] = [px(m.marca.x), py(m.marca.y)];
	l.nodo('marca', x, y, { forma: 'punto', w: 12, h: 12, tono: 'tinta' });
	l.rotulo('marca.nombre', ...junto(x, y, m.puntos()), 'marca', { clase: 'fuerte' });
	if (m.radio) {
		dibujarCirculo(l, m.marca, m.radio);
	}
	if (m.hasta) {
		l.ancla('hasta.fin', px(m.hasta.x), py(m.hasta.y));
		l.arista('hasta', 'marca', 'hasta.fin', { flecha: false, estado: 'comparando' });
	}
}

/** Sitio para el nombre de la marca: debajo si está despejado; si no, el lado con menos puntos cerca. */
function junto(x, y, puntos) {
	const lejos = ([a, b]) => Math.min(200, ...puntos.map(p => Math.hypot((px(p.x) - a) / 1.6, py(p.y) - b)));
	const dentro = ([a, b]) => a > 26 && a < px(LADO) - 26 && b < -10 && b > py(LADO) + 10;
	const sitios = [[x, y + 20], [x, y - 19], [x + 36, y], [x - 36, y]].filter(dentro);
	return sitios.find(s => lejos(s) >= 30) || sitios.reduce((a, b) => (lejos(b) > lejos(a) + 4 ? b : a), sitios[0] || [x, y + 20]);
}

/** El círculo que hay que mejorar, hecho de rayas cortas para no salirse del plano. */
function dibujarCirculo(l, { x, y }, radio) {
	const en = i => {
		const a = (i / LADOS_CIRCULO) * 2 * Math.PI;
		return [x + radio * Math.cos(a), y + radio * Math.sin(a)];
	};
	const cabe = ([a, b]) => a >= 0 && a <= LADO && b >= 0 && b <= LADO;
	for (let i = 0; i < LADOS_CIRCULO; i++) {
		const [de, a] = [en(i), en(i + 1)];
		if (cabe(de) && cabe(a)) {
			const id = `circulo.${i}`;
			l.ancla(`${id}.1`, px(de[0]), py(de[1]));
			l.ancla(`${id}.2`, px(a[0]), py(a[1]));
			l.arista(id, `${id}.1`, `${id}.2`, { flecha: false, estado: 'activo' });
		}
	}
}

// ---- El árbol -------------------------------------------------------------------

function dibujarArbol(l, m) {
	if (!m.raiz) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('raíz', 'vacio', { fijo: true, lado: 'izq' });
	}
	// Un árbol muy hondo se aprieta un poco para no quedar diminuto.
	const nivel = m.altura() > 6 ? NIVEL_JUNTO : NIVEL;
	const puestos = colocarArbol(m.raiz, n => [n.izq, n.der], () => NODO, l.estrecho ? 44 : 52);
	for (const { nodo, x, nivel: k, padre, indice } of puestos) {
		const tono = k % 2 ? TONO.y : TONO.x;
		l.nodo(nodo.id, x, k * nivel, { tono: nodo.p ? tono : 'vacio', pie: nodo.p ? `${nodo.p.x}, ${nodo.p.y}` : undefined });
		if (nodo.p) {
			l.valor(nodo.p, x, k * nivel, { w: 40, h: 40, exacto: true, forma: 'circulo', tono });
		}
		if (padre) {
			// Sale de un costado, para no cruzar las coordenadas que hay debajo del nodo.
			l.arista(`${padre.id}.${indice ? 'der' : 'izq'}`, padre.id, nodo.id, { flecha: false, puerto: { dx: indice ? 17 : -17, dy: 14 }, puertoFin: 'arriba' });
		}
	}
	if (m.nuevo) {
		l.puntero('nuevo', m.actual.id, { texto: m.nuevo.v, lado: 'arriba' });
	}
	const izquierda = Math.min(0, ...puestos.map(p => p.x)) - 40;
	for (let k = 0; k < m.altura(); k++) {
		l.rotulo(`nivel${k}`, izquierda, k * nivel, k % 2 ? 'por y' : 'por x', { ancla: 'fin' });
	}
	dibujarSueltos(l, m, nivel);
}

/** Los puntos que aún no tienen sitio en el árbol, mientras se rehace. */
function dibujarSueltos(l, m, nivel) {
	if (m.sueltos.length === 0) {
		return;
	}
	const y = Math.max(m.altura(), 1) * nivel + 30;
	m.sueltos.forEach((p, i) => {
		const x = (i - (m.sueltos.length - 1) / 2) * 50;
		l.nodo(`suelto.${p.id}`, x, y, { texto: '' });
		l.valor(p, x, y, { w: 40, h: 40, exacto: true, forma: 'circulo' });
	});
	l.rotulo('sueltos', -(m.sueltos.length - 1) * 25 - 22, y - 42, 'Sin colocar todavía', { clase: 'titulo', ancla: 'inicio' });
}
