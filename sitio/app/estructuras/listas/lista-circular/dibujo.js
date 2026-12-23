import { mostrar } from '../../../nucleo/textos.js';

const SEPARACION = 92;
const AFUERA = 66;
const MUESTRAS = 720;

/** El anillo: así se entiende que no hay ni principio ni final. */
export function dibujarAnillo(l, m) {
	const puestos = colocar(m, l.estrecho);
	if (m.circulo.length === 0) {
		l.nulo('vacia', 0, 0, { texto: 'nulo' });
		l.puntero(m.puntero, 'vacia', { fijo: true, lado: 'izq' });
	}
	for (const { nodo, x, y } of puestos.values()) {
		l.nodo(nodo.id, x, y, aspecto(m, nodo));
	}
	for (const p of puestos.values()) {
		if (!m.salidos.includes(p.nodo)) {
			enlazar(l, puestos, p, 'sig');
			enlazar(l, puestos, p, 'ant');
		}
	}
	senalar(l, m, puestos);
	explicarFlechas(l, m);
}

function aspecto(m, n) {
	if (n === m.centinela) {
		return { texto: m.clave === null ? 'centinela' : `centinela: ${mostrar(m.clave)}`, forma: 'caja', tono: 'tinta' };
	}
	const orden = m.salidos.indexOf(n);
	return orden < 0 ? { texto: n.v } : { texto: n.v, tono: 'tenue', insignia: orden + 1 };
}

// ---- Dónde va cada nodo ---------------------------------------------------------

/** Sitio de cada nodo a la vista: { nodo, i, x, y, nx, ny }, con (nx, ny) hacia fuera. */
function colocar(m, estrecho) {
	const n = m.circulo.length;
	const sitio = sitiosPara(n, Boolean(m.centinela), estrecho);
	const puestos = new Map();
	m.circulo.forEach((nodo, i) => {
		const fuera = m.salidos.includes(nodo) || nodo === m.suelto?.nodo;
		puestos.set(nodo.id, { nodo, i, n, fuera, ...(fuera ? alejar(sitio(i), AFUERA) : sitio(i)) });
	});
	const nuevo = m.suelto?.nodo;
	if (nuevo && !puestos.has(nuevo.id)) {
		// Algo más lejos, para no pisar los punteros de sus vecinos.
		puestos.set(nuevo.id, { nodo: nuevo, n, fuera: true, ...alejar(sitio(m.suelto.sitio - 0.5), AFUERA + 34) });
	}
	return puestos;
}

const alejar = (p, distancia) => ({ ...p, x: p.x + p.nx * distancia, y: p.y + p.ny * distancia });

// El reparto depende solo de cuántos son, así que se calcula una vez para cada caso.
const YA_REPARTIDOS = new Map();

/** Con centinela, él va arriba del todo y, como es más ancho, ocupa sitio y medio. */
function sitiosPara(n, conCentinela, estrecho) {
	const clave = `${n}|${conCentinela}|${estrecho}`;
	if (!YA_REPARTIDOS.has(clave)) {
		const lugar = repartir(conCentinela && n > 1 ? n + 1 : n, estrecho);
		YA_REPARTIDOS.set(clave, i => lugar(conCentinela && i === 0 ? 0 : i + 0.5));
	}
	return YA_REPARTIDOS.get(clave);
}

/** Con muchos nodos en una pantalla estrecha, el anillo se hace casi redondo para verse mayor. */
const esRedondo = (n, estrecho) => Boolean(estrecho) && n >= 8;

/** Medidas de la elipse. Con pocos nodos no se encoge más: hace falta sitio alrededor. */
function semiejes(n, estrecho) {
	if (esRedondo(n, estrecho)) {
		const b = (n * SEPARACION) / 6.76;
		return { a: b * 1.15, b };
	}
	const b = Math.max(78, (n * SEPARACION) / 9.15);
	return { a: b * 1.8, b };
}

/**
 * Reparte n sitios por una elipse, todos a la misma distancia del siguiente. La
 * elipse se mide en trozos pequeños, porque en ella los ángulos iguales no dan
 * separaciones iguales. Empieza arriba y avanza como las agujas del reloj.
 */
function repartir(n, estrecho) {
	if (n < 2) {
		return () => ({ x: 0, y: 0, nx: 0, ny: -1 });
	}
	const { a, b } = semiejes(n, estrecho);
	const punto = k => [a * Math.sin(k / MUESTRAS * 2 * Math.PI), -b * Math.cos(k / MUESTRAS * 2 * Math.PI)];
	const recorrido = [0];
	for (let k = 1; k <= MUESTRAS; k++) {
		const [x1, y1] = punto(k - 1);
		const [x2, y2] = punto(k);
		recorrido.push(recorrido[k - 1] + Math.hypot(x2 - x1, y2 - y1));
	}
	return i => {
		const parte = ((i / n) % 1 + 1) % 1;
		const [x, y] = punto(recorrido.findIndex(largo => largo >= parte * recorrido[MUESTRAS]));
		const largo = Math.hypot(x / (a * a), y / (b * b));
		return { x, y, nx: x / (a * a) / largo, ny: y / (b * b) / largo };
	};
}

// ---- Enlaces --------------------------------------------------------------------

function enlazar(l, puestos, p, campo) {
	const id = `${p.nodo.id}.${campo}`;
	const destino = p.nodo[campo];
	const trazo = campo === 'sig' ? 'solido' : 'discontinuo';
	if (destino === undefined) {
		return; // En la simple no hay enlace al anterior.
	}
	if (destino === null) {
		l.nulo(`${id}.nulo`, p.x + (campo === 'sig' ? 58 : -58), p.y);
		l.arista(id, p.nodo.id, `${id}.nulo`, { trazo });
		return;
	}
	const q = puestos.get(destino.id);
	if (q === p) {
		l.arista(id, p.nodo.id, p.nodo.id, { ...LAZOS[campo], trazo });
		// Los enlaces no cuentan para encuadrar; con este sitio reservado, el lazo no se corta.
		l.reserva(`${id}.sitio`, p.x, p.y + (campo === 'sig' ? -40 : 40), 30, 36);
	}
	else if (q) {
		l.arista(id, p.nodo.id, destino.id, { ruta: 'arco', curva: curvaDe(p, q, campo), trazo });
	}
}

/** El enlace a uno mismo sale y vuelve por arriba (siguiente) o por abajo (anterior). */
const LAZOS = {
	sig: { ruta: 'sobre', puerto: { dx: -11, dy: -20 }, puertoFin: { dx: 11, dy: -23 } },
	ant: { ruta: 'bajo', puerto: { dx: 11, dy: 20 }, puertoFin: { dx: -11, dy: 23 } }
};

/** Los «siguiente» van por fuera del círculo y los «anterior», por dentro. */
function curvaDe(p, q, campo) {
	const signo = campo === 'sig' ? -1 : 1;
	const distancia = Math.hypot(q.x - p.x, q.y - p.y);
	if (p.fuera || q.fuera) {
		const f = p.fuera ? p : q;
		if (f.n === 1 || f.nodo.sig === f.nodo.ant) {
			// Sus dos vecinos son el mismo: hasta cuatro flechas entre dos nodos.
			return signo * (p.fuera ? 46 : 21) / distancia;
		}
		return signo * (p.fuera ? -0.05 : -0.18);
	}
	if (p.nodo.sig === p.nodo.ant) {
		return campo === 'sig' ? -0.18 : 0.07;
	}
	if (campo === 'ant') {
		return -12 / distancia;
	}
	// Cuantos más son, más plano es el trozo de anillo entre dos vecinos.
	const seguidos = q.i - p.i === 1 || q.i - p.i === 1 - p.n;
	return seguidos ? Math.max(-0.14, -0.8 / p.n) : -0.05;
}

/** En las dobles, qué flecha es cada una. */
function explicarFlechas(l, m) {
	if (m.primero?.ant === undefined || m.salidos.length > 0) {
		return;
	}
	const n = m.circulo.length + (m.centinela ? 1 : 0);
	const { a, b } = semiejes(n, l.estrecho);
	// Si el anillo es redondo, dentro sobra sitio y a los lados falta.
	const [x, arriba] = esRedondo(n, l.estrecho) ? [-50, -11] : [a + 36, b + 8];
	[['siguiente', 'solido'], ['anterior', 'discontinuo']].forEach(([nombre, trazo], i) => {
		const y = arriba + i * 22;
		l.linea(`leyenda.${nombre}`, x, y, x + 32, y, { trazo, flecha: true });
		l.rotulo(`leyenda.${nombre}.texto`, x + 40, y, nombre, { ancla: 'inicio' });
	});
}

// ---- Punteros -------------------------------------------------------------------

function senalar(l, m, puestos) {
	const poner = (nombre, nodo, opciones) => {
		const p = nodo && puestos.get(nodo.id);
		if (p) {
			l.puntero(nombre, nodo.id, { lado: ladoLibre(m, p), ...opciones });
		}
	};
	if (!m.centinela) {
		poner(m.puntero, m.puntero === 'primero' ? m.primero : m.ultimo, { fijo: true });
		rotularElOtro(l, m, puestos);
	}
	poner('anterior', m.anterior);
	poner('actual', m.actual);
	poner('turno', m.turno?.nodo, { texto: `«${m.turno?.numero}»` });
}

/** Por fuera del anillo, salvo si está lleno y hay un nodo nuevo esperando justo ahí. */
function ladoLibre(m, { nodo, n, nx, ny }) {
	if (nodo.sig === nodo) {
		return 'izq'; // Arriba y abajo están los enlaces a sí mismo.
	}
	const llegaUno = m.suelto && !m.circulo.includes(m.suelto.nodo);
	const s = llegaUno && n > 6 ? -1 : 1;
	return Math.abs(nx) > 0.8 ? (nx * s < 0 ? 'izq' : 'der') : (ny * s < 0 ? 'arriba' : 'abajo');
}

/** El otro extremo no tiene puntero propio: se deduce. Por eso va sin recuadro. */
function rotularElOtro(l, m, puestos) {
	const [nombre, nodo] = m.puntero === 'primero' ? ['último', m.ultimo] : ['primero', m.primero];
	const p = nodo && m.primero !== m.ultimo && puestos.get(nodo.id);
	// Mientras no se decida qué es el recién llegado, el rótulo adelantaría la respuesta.
	if (!p || p.fuera || nodo === m.porDecidir || [m.actual, m.anterior, m.turno?.nodo].includes(nodo) || m.salidos.length > 0) {
		return;
	}
	// Con pocos nodos cabe al lado, y ahí no estorba a las flechas que llegan de arriba.
	const cabeAlLado = p.n <= 6 && Math.abs(p.nx) > 0.3;
	const donde = cabeAlLado ? (p.nx < 0 ? 'izq' : 'der') : ladoLibre(m, p);
	const [dx, dy] = { arriba: [0, -40], abajo: [0, 40], izq: [-54, 0], der: [54, 0] }[donde];
	l.rotulo('otro', p.x + dx, p.y + dy, nombre);
}
