import { dibujarArbol } from '../../_comun/arbol.js';
import { FINAL } from './modelo.js';

const UNIDAD = 14;
const GRUESO = 12;
/** Alto de cada renglón y tamaño de los nombres. Debajo del árbol, más juntos y con letra mayor: es la vista del móvil. */
const AL_LADO = { renglon: 28, letra: 'nota' };
const DEBAJO = { renglon: 24, letra: 'dato' };
/** La recta se aparta del árbol a saltos: si el árbol se ensancha un poco, no se mueve. */
const SALTO = 60;
/** Sitio a la izquierda de la recta para el nombre del primer intervalo. */
const NOMBRE = 52;

/** El árbol y, a su derecha, los mismos intervalos sobre la recta. */
export function dibujarAlLado(l, m) {
	dibujarSoloArbol(l, m);
	const hasta = Math.max(l.limites().x2, 2 * SALTO);
	dibujarRecta(l, m, Math.ceil(hasta / SALTO) * SALTO + NOMBRE, 0, AL_LADO);
}

export function dibujarDebajo(l, m) {
	dibujarSoloArbol(l, m);
	dibujarRecta(l, m, -FINAL * UNIDAD / 2, l.limites().y2 + 52, DEBAJO);
}

function dibujarSoloArbol(l, m) {
	dibujarArbol(l, m, { separacion: 26, insignia: n => n.nota ?? '?', insigniaGrande: true });
}

/** Un renglón por intervalo, en el mismo orden en que se lee el árbol. x0, y0: el punto 0 y el primer renglón. */
function dibujarRecta(l, m, x0, y0, { renglon, letra }) {
	const filas = enFilas(m);
	const x = t => x0 + t * UNIDAD;
	const y = fila => y0 + fila * renglon;
	const [arriba, abajo] = [y(-0.5) - 4, y(Math.max(filas.length, 4) - 0.5) + 4];
	const sitio = { x, y, arriba, abajo };

	for (let t = 0; t <= FINAL; t += 5) {
		if (t % 10 === 0) {
			l.linea(`eje${t}`, x(t), arriba, x(t), abajo, { tono: 'tenue' });
		}
		l.rotulo(`hora${t}`, x(t), abajo + 12, t, { clase: letra });
	}
	filas.forEach(({ intervalo, nodo }, i) => dibujarBarra(l, intervalo, nodo, y(i), x, letra));
	// Sitio para la consulta y el tope, que van y vienen.
	l.reserva('sitio', x(FINAL / 2), arriba - 14, FINAL * UNIDAD + 2 * NOMBRE, 28);
	if (m.consulta) {
		dibujarConsulta(l, m.consulta, sitio);
	}
	if (m.tope) {
		dibujarTope(l, m, filas, sitio);
	}
}

/**
 * Los intervalos guardados, cada uno con su nodo. Al eliminar, uno puede estar un
 * momento en dos nodos: es el mismo intervalo y se dibuja una vez.
 */
function enFilas(m) {
	const filas = new Map(m.nodos().map(n => [n.intervalo.id, n]));
	return [...filas.values()].map(n => ({ intervalo: n.intervalo, nodo: n }));
}

/** La barra lleva siempre la misma marca que su nodo. */
function dibujarBarra(l, { id, inicio, fin, v }, nodo, y, x, letra) {
	const w = Math.max(6, (fin - inicio) * UNIDAD);
	l.nodo(`b${id}`, x((inicio + fin) / 2), y, { forma: 'caja', w, h: GRUESO, estado: l.estados.get(nodo.id) });
	l.rotulo(`t${id}`, x(inicio) - 10, y, v, { ancla: 'fin', clase: letra });
}

/** La consulta es una franja que cruza todos los renglones: se solapa quien la toca. */
function dibujarConsulta(l, { inicio, fin, v }, { x, arriba, abajo }) {
	const centro = x((inicio + fin) / 2);
	l.region('consulta', centro, (arriba + abajo) / 2, Math.max(4, (fin - inicio) * UNIDAD), abajo - arriba, { tono: 'vacio' });
	l.rotulo('consulta.texto', centro, arriba - 12, v, { clase: 'titulo' });
}

/** Hasta dónde llega una rama: ninguno de sus renglones pasa de esa raya. */
function dibujarTope(l, m, filas, { x, y }) {
	const suyos = m.nodos(m.tope.rama).map(n => filas.findIndex(f => f.nodo === n));
	const [primero, ultimo] = [suyos[0], suyos.at(-1)];
	const tope = x(m.tope.hasta);
	l.linea('tope', tope, y(primero - 0.5), tope, y(ultimo + 0.5), { estado: 'comparando' });
	l.rotulo('tope.texto', tope + 7, y((primero + ultimo) / 2), `hasta ${m.tope.hasta}`, { ancla: 'inicio', clase: 'fuerte' });
}
