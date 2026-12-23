import { colocarArbol } from '../../../vista/disposicion.js';
import { NODO } from '../../../vista/medidas.js';

const NIVEL = 66;
// Lo que sobresale por los lados el enlace que cierra la lista de raíces.
const VUELTA = 20;

export function dibujar(l, m, ajustes = {}) {
	if (m.raices.length === 0 && !m.otro) {
		l.nulo('vacio', 0, 0, { texto: 'nulo' });
		l.puntero('mín', 'vacio', { fijo: true, lado: 'izq' });
		return;
	}
	let sitioDelOtro = 0;
	if (m.raices.length > 0) {
		sitioDelOtro = dibujarLista(l, m.raices, 0, 'raices', { conGrado: Boolean(m.grados) }) + 110;
		l.puntero('mín', m.minimo?.id, { fijo: true });
	}
	if (m.otro) {
		dibujarLista(l, m.otro.raices, sitioDelOtro, 'otras');
		l.puntero('su mín', m.otro.minimo.id, { fijo: true });
	}
	if (m.grados) {
		dibujarGrados(l, m);
	}
	dibujarNotas(l, m, ajustes);
}

// ---- Las raíces y sus árboles -------------------------------------------------------

/** La lista de raíces en horizontal, con cada árbol colgando. Devuelve hasta dónde baja. */
function dibujarLista(l, raices, y, nombre, { conGrado = false } = {}) {
	const hueco = l.estrecho || raices.length > 10 ? 16 : 28;
	const arboles = raices.map(medirArbol);
	const total = arboles.reduce((suma, a) => suma + a.x2 - a.x1, 0) + (arboles.length - 1) * hueco;
	const niveles = Math.max(...arboles.flatMap(a => a.puestos.map(p => p.nivel)));
	let borde = -total / 2;
	const centros = [];
	for (const { puestos, x1, x2 } of arboles) {
		centros.push(borde - x1);
		for (const { nodo, x, nivel, padre } of puestos) {
			const cy = y + nivel * NIVEL;
			l.nodo(nodo.id, borde - x1 + x, cy, {
				texto: nodo.v, tono: nodo.marcado ? 'd' : 'normal', doble: nodo.marcado,
				insignia: conGrado && !padre ? nodo.hijos.length : undefined, insigniaEn: 'arriba-izq'
			});
			if (padre) {
				l.arista(`${nodo.id}.padre`, padre.id, nodo.id, { flecha: false });
			}
		}
		borde += x2 - x1 + hueco;
	}
	enlazarRaices(l, raices, centros, y, nombre);
	return y + niveles * NIVEL + NODO / 2;
}

function medirArbol(raiz) {
	const puestos = colocarArbol(raiz, n => n.hijos, () => NODO, 14);
	const xs = puestos.map(p => p.x);
	return { puestos, x1: Math.min(...xs) - NODO / 2, x2: Math.max(...xs) + NODO / 2 };
}

/** Cada raíz con la siguiente, y la última con la primera dando la vuelta por arriba. */
function enlazarRaices(l, raices, centros, y, nombre) {
	if (raices.length < 2) {
		return;
	}
	raices.slice(1).forEach((raiz, i) => l.arista(`${raices[i].id}.sig`, raices[i].id, raiz.id, { flecha: false }));
	const [izq, der] = [centros[0] - NODO / 2 - VUELTA, centros.at(-1) + NODO / 2 + VUELTA];
	l.ancla(`${nombre}.izq`, izq, y);
	l.ancla(`${nombre}.der`, der, y);
	l.arista(`${nombre}.entra`, `${nombre}.izq`, raices[0].id, { flecha: false });
	l.arista(`${nombre}.sale`, raices.at(-1).id, `${nombre}.der`, { flecha: false });
	l.arista(`${nombre}.cierre`, `${nombre}.der`, `${nombre}.izq`, { ruta: 'sobre', puerto: 'centro', puertoFin: 'centro', desvio: 46, flecha: false });
	l.reserva(`${nombre}.sitio`, (izq + der) / 2, y - 38, der - izq, 78);
}

// ---- Lo auxiliar ----------------------------------------------------------------------

/** Una casilla por grado, con la raíz que hay apuntada en ella. */
function dibujarGrados(l, m) {
	l.grupo('tabla', null, g => {
		const datos = m.grados.map(raiz => (raiz ? { id: `g${raiz.id}`, v: raiz.v, desde: `/${raiz.id}` } : null));
		const { x1 } = g.fila('g', datos, { w: 50, h: 36 });
		g.rotulo('titulo', x1 - 12, 0, 'raíz apuntada', { ancla: 'fin' });
		g.rotulo('grado', x1 - 12, 32, 'grado', { ancla: 'fin' });
	}, { donde: 'arriba', separacion: 22 });
}

function dibujarNotas(l, m, { deuda }) {
	const notas = [];
	if (m.nodos().some(n => n.marcado)) {
		notas.push('Doble contorno: marcado, ya ha perdido un hijo');
	}
	if (deuda) {
		const d = m.deuda();
		notas.push(`Deuda: raíces (${d.raices}) + 2 × marcados (${d.marcados}) = ${d.total}`);
	}
	if (notas.length > 0) {
		l.grupo('notas', null, g => notas.forEach((nota, i) => g.rotulo(`nota${i}`, 0, i * 20, nota)), { separacion: 24 });
	}
}
