// Una cubeta por renglón. A su derecha, lo que se ha desbordado; a su izquierda, la
// cuenta que dice a qué cubeta va la clave, o las claves que esperan turno. En una
// pantalla estrecha, lo de la izquierda pasa arriba.

import { medir } from '../../../vista/medidas.js';

const RENGLON = 50;
const CELDA = 42;
const ALTO = 38;
const BORDE = 3;
/** Donde empieza la primera plaza de cada cubeta. El número de la cubeta está en el 0. */
const INICIO = 30;
const ENLACE = 28;
const ENTRE_PAGINAS = 36;
const PLAZA_ZONA = 36;
const LETRERO_ZONA = 'desbordamiento';

const yDe = (m, i) => (i - (m.m - 1) / 2) * RENGLON;
const finDe = (m, x) => x + m.plazas * CELDA;

export function dibujarZona(l, m) {
	m.cubetas.forEach((cubeta, i) => {
		dibujarNumero(l, m, i);
		dibujarPagina(l, m, cubeta, INICIO, yDe(m, i));
	});
	l.rotulo('cubetas', (INICIO + finDe(m, INICIO)) / 2, yDe(m, 0) - 38, 'cubetas');
	const x = finDe(m, INICIO) + (l.estrecho ? 74 : 96);
	const alto = m.zona.length * PLAZA_ZONA;
	dibujarPlazasDeZona(l, m, x, alto);
	const arriba = Math.min(yDe(m, 0) - 46, -alto / 2 - 48);
	dibujarLoDeFuera(l, m, arriba, (x + 60) / 2);
}

/** La zona, de arriba abajo. Junto a cada clave, la cubeta en la que no cupo. */
function dibujarPlazasDeZona(l, m, x, alto) {
	const y = k => (k + 0.5) * PLAZA_ZONA - alto / 2;
	l.region('zona', x, 0, CELDA + 2 * BORDE, alto + 2 * BORDE);
	l.rotulo('zona.titulo1', x, -alto / 2 - 34, 'zona de');
	l.rotulo('zona.titulo2', x, -alto / 2 - 17, LETRERO_ZONA);
	m.zona.forEach((dato, k) => {
		const lados = k === 0 ? 'arriba' : k === m.zona.length - 1 ? 'abajo' : 'ninguno';
		l.casilla(`z[${k}]`, x, y(k), { w: CELDA, h: PLAZA_ZONA, lados, tono: dato ? 'normal' : 'vacio' });
		if (dato) {
			l.valor(dato, x, y(k), { w: CELDA - 8, h: PLAZA_ZONA - 8 });
			l.rotulo(`z[${k}].de`, x + CELDA / 2 + 10, y(k), `de la ${m.cubetaDe(dato.v)}`, { ancla: 'inicio' });
		}
	});
}

export function dibujarPaginas(l, m) {
	const ancho = m.plazas * CELDA + ENLACE + ENTRE_PAGINAS;
	const largo = Math.max(...m.cubetas.map((_, i) => m.cadena(i).length));
	m.cubetas.forEach((_, i) => {
		dibujarNumero(l, m, i);
		m.cadena(i).forEach((pagina, k) => {
			const x = INICIO + k * ancho;
			dibujarPagina(l, m, pagina, x, yDe(m, i), ENLACE);
			l.ficha(`${pagina.id}.enlace`, finDe(m, x) + ENLACE / 2, yDe(m, i), { h: ALTO, campos: [{ nombre: 'sig', enlace: true, nulo: pagina.sig === null, w: ENLACE }] });
			if (pagina.sig) {
				l.arista(`${pagina.id}.sig`, `${pagina.id}.enlace`, pagina.sig.id, { puerto: 'sig', puertoFin: 'izq' });
			}
		});
	});
	for (let k = 0; k < largo; k++) {
		l.rotulo(`titulo${k}`, INICIO + k * ancho + (ancho - ENTRE_PAGINAS) / 2, yDe(m, 0) - 38, `página ${k + 1}`);
	}
	dibujarLoDeFuera(l, m, yDe(m, 0) - 46, (INICIO + largo * ancho - ENTRE_PAGINAS) / 2);
}

function dibujarNumero(l, m, i) {
	l.nodo(`cubeta${i}`, 0, yDe(m, i), { texto: i, forma: 'caja', tono: 'tenue', w: 32, h: 32 });
}

/** Un marco con sus plazas. extra es el ancho que ocupa el enlace, si lo hay. */
function dibujarPagina(l, m, pagina, x, y, extra = 0) {
	const ancho = m.plazas * CELDA + extra;
	l.region(pagina.id, x + ancho / 2, y, ancho + 2 * BORDE, ALTO + 2 * BORDE);
	pagina.claves.forEach((dato, k) => {
		const cx = x + (k + 0.5) * CELDA;
		const lados = extra === 0 && m.plazas === 1 ? 'todos' : k === 0 ? 'izq' : k === m.plazas - 1 && extra === 0 ? 'der' : 'ninguno';
		l.casilla(`${pagina.id}[${k}]`, cx, y, { w: CELDA, h: ALTO, lados, tono: dato ? 'normal' : 'vacio' });
		if (dato) {
			l.valor(dato, cx, y, { w: CELDA - 8, h: ALTO - 8 });
		}
	});
}

// ---- La cuenta y las que esperan ---------------------------------------------------

/** arriba: lo más alto que llega la tabla. centro: su mitad, para lo que va encima. */
function dibujarLoDeFuera(l, m, arriba, centro) {
	if (m.viaje) {
		dibujarCuenta(l, m, arriba, centro);
	}
	if (m.pendientes.length > 0) {
		dibujarPendientes(l, m, arriba, centro);
	}
}

function dibujarCuenta(l, m, arriba, centro) {
	const { dato, natural } = m.viaje;
	const cajas = [
		{ id: 'clave', texto: dato.v, nombre: 'clave' }, '=', { id: 'veces', texto: Math.floor(dato.v / m.m), nombre: 'veces' }, '×',
		{ id: 'cuantas', texto: m.m, nombre: 'cubetas' }, '+', { id: 'resto', texto: natural, nombre: 'resto' }
	].map(p => (p.id ? { ...p, w: Math.max(50, Math.ceil(medir(String(p.texto))) + 22) } : { signo: p, w: 24 }));
	const total = cajas.reduce((s, p) => s + p.w, 0);
	let x = l.estrecho ? centro - total / 2 : -84 - total;
	const y = l.estrecho ? arriba - 32 : 0;
	cajas.forEach((p, k) => {
		const cx = x + p.w / 2;
		x += p.w;
		if (p.signo) {
			l.rotulo(`signo${k}`, cx, y, p.signo, { clase: 'dato' });
			return;
		}
		dibujarCaja(l, m, p, cx, y);
		l.rotulo(`${p.id}.nombre`, cx, y - 33, p.nombre);
	});
	if (l.estrecho) {
		l.puntero('clave', `cubeta${natural}`, { lado: 'izq', texto: String(dato.v) });
	}
	else {
		l.arista('destino', 'resto', `cubeta${natural}`, { puerto: 'der', puertoFin: 'izq' });
	}
}

/** La clave que está por entrar sale de su caja de la cuenta y viaja a su plaza. */
function dibujarCaja(l, m, { id, texto, w }, x, y) {
	const { dato, papel } = m.viaje;
	const porEntrar = id === 'clave' && papel === 'entra' && !m.claves.includes(dato);
	if (porEntrar) {
		l.casilla(id, x, y, { w, h: ALTO });
		l.valor(dato, x, y, { w: w - 8, h: ALTO - 8 });
		return;
	}
	l.nodo(id, x, y, { texto, forma: 'caja', w, h: ALTO });
}

function dibujarPendientes(l, m, arriba, centro) {
	const columnas = Math.min(m.pendientes.length, l.estrecho ? 5 : 3);
	const filas = Math.ceil(m.pendientes.length / columnas);
	const [w, h] = [48, 40];
	const izq = l.estrecho ? centro - columnas * w / 2 : -70 - columnas * w;
	const alto = l.estrecho ? arriba - 34 - filas * h : -filas * h / 2;
	m.pendientes.forEach((dato, k) => {
		if (dato) {
			l.valor(dato, izq + (k % columnas + 0.5) * w, alto + (Math.floor(k / columnas) + 0.5) * h, { w: w - 6, h: h - 8, tono: 'a' });
		}
	});
	l.reserva('sitioDeEspera', izq + columnas * w / 2, alto + filas * h / 2, columnas * w, filas * h);
	if (m.pendientes.some(Boolean)) {
		l.rotulo('espera', izq + columnas * w / 2, alto + filas * h + 12, 'esperan turno');
	}
}
