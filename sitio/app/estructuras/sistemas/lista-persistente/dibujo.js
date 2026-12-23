import { medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

// Las listas se alinean por el final, que es lo que comparten: en cada columna
// están los nodos a los que les faltan los mismos saltos para acabar. Cada
// bifurcación abre un renglón nuevo debajo.

const RENGLON = 72;
const ALTO_NOMBRE = 26;
/** Lo que se separa un nombre del nodo que señala. */
const FLECHA = 24;
/** Cada versión pinta los nodos que creó. La primera, v0, los deja en blanco. */
const TONOS = ['normal', 'a', 'b', 'c', 'd'];
/** Adonde señalan las versiones vacías. */
const NULO = 'vacia';

export function dibujar(l, m) {
	dibujarMemoria(l, m);
	l.grupo('lecturas', 'Lo que se lee en cada versión', g => dibujarLecturas(g, m), { donde: 'derecha', alinear: 'inicio', separacion: 60 });
}

/** Los nodos que existen, con los enlaces de verdad y el nombre de cada versión. */
export function dibujarMemoria(l, m) {
	const medidas = l.estrecho ? { dato: 40, enlace: 22, hueco: 26, nombre: 36, entreNombres: 5 } : { dato: 52, enlace: 28, hueco: 44, nombre: 42, entreNombres: 14 };
	const nombres = nombresPorDestino(m);
	const sitios = colocar(m, medidas, nombres);
	for (const n of m.memoria) {
		const { x, y } = sitios.get(n.id);
		const campos = [{ nombre: 'dato', texto: n.v, w: anchoDelDato(n, medidas) }, { nombre: 'sig', enlace: true, nulo: n.sig === null, w: medidas.enlace }];
		l.ficha(n.id, x, y, { campos, tono: TONOS[n.color], desde: n.desde });
	}
	const elegidos = m.actual ? m.nodosDe(m.actual) : [];
	m.memoria.filter(n => n.sig).forEach(n => enlazar(l, n, sitios, elegidos.includes(n) ? 'fuerte' : 'normal'));
	if (nombres.has(NULO)) {
		const { x, y } = sitios.get(NULO);
		l.nulo(NULO, x, y, { texto: 'nulo' });
		l.reserva('nulo.texto', x, y + 20, 30, 16);
	}
	nombres.forEach((versiones, destino) => dibujarNombres(l, m, versiones, destino, sitios.get(destino), medidas));
	contarNodos(l, m);
}

const anchoDelDato = (n, { dato }) => Math.max(dato, Math.ceil(medir(mostrar(n.v)) + 16));

/** Qué versiones empiezan en cada nodo. */
function nombresPorDestino(m) {
	const nombres = new Map();
	for (const version of m.versiones) {
		const destino = version.primero?.id ?? NULO;
		nombres.set(destino, [...(nombres.get(destino) || []), version]);
	}
	return nombres;
}

// ---- Dónde va cada nodo ---------------------------------------------------------

/** El sitio de cada nodo: { columna, renglon, esPrimero, x, y }. */
function colocar(m, medidas, nombres) {
	const llegan = new Map(m.memoria.map(n => [n.id, []]));
	m.memoria.filter(n => n.sig).forEach(n => llegan.get(n.sig.id).push(n));
	const sitios = new Map();
	let renglones = 0;
	const poner = (n, columna, renglon) => {
		sitios.set(n.id, { columna, renglon, esPrimero: llegan.get(n.id).length === 0 });
		// El que llegó antes sigue en el renglón; los demás abren el suyo.
		llegan.get(n.id).forEach((anterior, i) => poner(anterior, columna + 1, i === 0 ? renglon : renglones++));
	};
	m.memoria.filter(n => !n.sig).forEach(n => poner(n, 0, renglones++));
	situarColumnas(m, sitios, medidas, nombres);
	if (nombres.has(NULO)) {
		sitios.set(NULO, { renglon: renglones++, esPrimero: true, x: -40 });
	}
	situarRenglones(sitios, renglones, nombres);
	return sitios;
}

/** De derecha a izquierda, tan anchas como su nodo más ancho o los nombres que lleve encima. */
function situarColumnas(m, sitios, medidas, nombres) {
	const anchos = [];
	for (const n of m.memoria) {
		const { columna, esPrimero } = sitios.get(n.id);
		const encima = esPrimero ? 0 : (nombres.get(n.id) || []).length * (medidas.nombre + medidas.entreNombres);
		anchos[columna] = Math.max(anchos[columna] || 0, anchoDelDato(n, medidas) + medidas.enlace, encima - medidas.hueco);
	}
	const centros = [];
	let x = 0;
	anchos.forEach((ancho, i) => {
		centros[i] = x - ancho / 2;
		x -= ancho + medidas.hueco;
	});
	sitios.forEach(sitio => { sitio.x = centros[sitio.columna]; });
}

/** Un renglón con nombres encima, o con muchos delante, necesita más sitio. */
function situarRenglones(sitios, renglones, nombres) {
	const encima = Array(renglones).fill(0);
	const aLosLados = Array(renglones).fill(0);
	nombres.forEach((versiones, destino) => {
		const { renglon, esPrimero } = sitios.get(destino);
		if (esPrimero) {
			aLosLados[renglon] = Math.max(0, versiones.length - 2) * ALTO_NOMBRE / 2;
		}
		else {
			encima[renglon] = ALTO_NOMBRE + FLECHA - 8;
		}
	});
	const alturas = [];
	for (let i = 0; i < renglones; i++) {
		alturas.push(i === 0 ? 0 : alturas[i - 1] + aLosLados[i - 1] + RENGLON + encima[i] + aLosLados[i]);
	}
	sitios.forEach(sitio => { sitio.y = alturas[sitio.renglon]; });
}

// ---- Enlaces y nombres --------------------------------------------------------------

/** En el mismo renglón va recto. Si no, sube hasta el nodo compartido y entra por debajo. */
function enlazar(l, n, sitios, tono) {
	const [de, a] = [sitios.get(n.id), sitios.get(n.sig.id)];
	const recto = de.renglon === a.renglon;
	l.arista(`${n.id}.sig`, n.id, n.sig.id, {
		puerto: 'sig', puertoFin: recto ? 'izq' : 'abajo', ruta: recto ? 'recta' : 'arco', curva: recto ? 0 : (a.x - de.x) / (4 * (de.y - a.y)), tono
	});
}

/**
 * Una versión es solo un nombre que señala a su primer nodo. Va delante de él o, si
 * ahí hay otro nodo, encima. La elegida se pinta en oscuro.
 */
function dibujarNombres(l, m, versiones, destino, { esPrimero, x, y }, { nombre, entreNombres }) {
	const { w, h } = l.piezas.get(destino);
	versiones.forEach((version, i) => {
		const aparte = i - (versiones.length - 1) / 2;
		const esLaElegida = version.id === m.elegida;
		const [nx, ny] = esPrimero
			? [x - w / 2 - FLECHA - nombre / 2, y + aparte * (ALTO_NOMBRE + 6)]
			: [x + aparte * (nombre + entreNombres), y - h / 2 - FLECHA - ALTO_NOMBRE / 2];
		l.nodo(version.id, nx, ny, { w: nombre, h: ALTO_NOMBRE, texto: version.v, tono: esLaElegida ? 'tinta' : TONOS[version.color] });
		l.arista(`${version.id}.primero`, version.id, destino, {
			puerto: esPrimero ? 'der' : 'abajo', puertoFin: esPrimero ? 'izq' : 'arriba', tono: esLaElegida ? 'fuerte' : 'normal'
		});
	});
}

// ---- Las cuentas y lo que se lee --------------------------------------------------------

function contarNodos(l, m) {
	const enteras = m.versiones.reduce((total, version) => total + m.nodosDe(version).length, 0);
	// Con una versión a medio hacer, o con una sola, la comparación no dice nada.
	const comparar = m.versiones.length > 1 && !m.obra ? ` Si cada versión tuviera los suyos: ${enteras}.` : '';
	const { x1, x2, y2 } = l.limites();
	l.rotulo('cuenta', (x1 + x2) / 2, y2 + 26, `Nodos en memoria: ${m.memoria.length}.${comparar}`);
}

/** Cada versión leída de principio a fin. */
function dibujarLecturas(l, m) {
	const [alto, salto] = [24, 32];
	m.versiones.forEach((version, i) => {
		const y = i * salto;
		l.nodo(`${version.id}.lee`, 17, y, { texto: version.v, tono: TONOS[version.color], w: 34, h: 22 });
		let x = 44;
		m.nodosDe(version).forEach((n, k) => {
			const w = Math.max(34, Math.ceil(medir(mostrar(n.v))) + 10);
			l.casilla(`${version.id}[${k}]`, x + w / 2, y, { w, h: alto, texto: n.v, tono: TONOS[n.color] });
			x += w;
		});
		if (!version.primero) {
			l.rotulo(`${version.id}.vacia`, x, y, 'vacía', { ancla: 'inicio' });
		}
	});
	if (m.creadas > 1) {
		const y = m.versiones.length * salto + 4;
		l.rotulo('color', 0, y, 'El color de un nodo es el de la versión que lo creó.', { ancla: 'inicio' });
		if (hayColorOlvidado(m)) {
			l.rotulo('olvidado', 0, y + 18, 'Algún color es de una versión ya olvidada.', { ancla: 'inicio' });
		}
	}
}

/** Si queda algún nodo de una versión que ya no está. Los que se están creando no cuentan. */
function hayColorOlvidado(m) {
	const conocidos = m.versiones.map(version => version.color);
	if (m.obra) {
		conocidos.push(m.color);
	}
	return m.memoria.some(n => !conocidos.includes(n.color));
}
