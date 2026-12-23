// Arriba, la tabla; abajo, las entradas en el orden de la lista. Las flechas
// discontinuas van de la tabla a cada entrada; las continuas son la lista.

const RANURA = { w: 50, h: 42 };
const ALTO = 42;
const VALOR = { w: 56, h: 26 };
const TOPE = 26;
const Y = 200;
const Y_SUELTA = 90;
const Y_PETICION = -70;
/** Con pocas entradas, los dos topes no se acercan más que esto al centro. */
const MITAD_MINIMA = 118;

/** En el móvil las fichas son más estrechas y van más juntas. */
function medidas(estrecho) {
	const [clave, enlace, hueco] = estrecho ? [40, 14, 20] : [48, 20, 34];
	const ficha = clave + 2 * enlace;
	return { clave, enlace, hueco, ficha, salto: ficha + hueco, lado: (clave + enlace) / 2 };
}

/** Del centro a cada tope. Con pocas entradas se deja sitio para que una suelta quepa a la izquierda de las flechas de la tabla. */
function mitad(n, m, { salto, hueco, ficha }) {
	return Math.max(MITAD_MINIMA, (m.tabla.length * RANURA.w + ficha) / 2 + 30, (n * salto + hueco) / 2);
}

export function dibujar(l, m) {
	const medida = medidas(l.estrecho);
	const fila = m.visibles || m.entradas();
	const ancho = mitad(fila.length, m, medida);
	const maximo = mitad(m.tabla.length, m, medida) + TOPE + 24;
	l.reserva('sitio', 0, 85, 2 * maximo, 400);
	dibujarMarcador(l, m, 0, -112);
	dibujarTabla(l, m);

	const xDe = k => (k - (fila.length - 1) / 2) * medida.salto;
	dibujarTopes(l, m, ancho);
	fila.forEach((e, k) => dibujarEntrada(l, e, xDe(k), Y, medida));
	if (m.suelta) {
		dibujarEntrada(l, m.suelta, xSuelta(m, fila.length, ancho, medida), Y_SUELTA, medida);
	}
	dibujarEnlaces(l, m, [m.inicio, ...fila, m.fin], medida);
}

/** Encima del hueco en el que va a entrar, sin tapar las flechas que bajan de la tabla. */
function xSuelta(m, n, ancho, { salto, ficha }) {
	if (n === 0) {
		return 0;
	}
	const primera = -(n - 1) / 2 * salto - ficha / 2;
	return Math.min((primera - ancho) / 2, -(m.tabla.length * RANURA.w + ficha) / 2 - 8);
}

export function dibujarMarcador(l, m, x, y, ancla = 'medio') {
	l.rotulo('marcador', x, y, `Aciertos: ${m.aciertos}   ·   Fallos: ${m.fallos}`, { clase: 'titulo', ancla });
}

// ---- La tabla ------------------------------------------------------------------

function dibujarTabla(l, m) {
	const n = m.tabla.length;
	const xDe = i => (i - (n - 1) / 2) * RANURA.w;
	m.tabla.forEach((t, i) => {
		const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
		l.casilla(`t[${i}]`, xDe(i), 0, { ...RANURA, lados, tono: t ? 'normal' : 'vacio', texto: t?.v });
	});
	l.rotulo('tabla', xDe(0) - RANURA.w / 2 - 12, 0, 'tabla', { clase: 'titulo', ancla: 'fin' });
	if (!m.peticion) {
		return;
	}
	const i = m.tabla.findIndex(t => t?.v === m.peticion.v);
	l.nodo(m.peticion.id, 0, Y_PETICION, { texto: m.peticion.texto, forma: 'caja', h: 34 });
	if (i >= 0) {
		l.arista('peticion', m.peticion.id, `t[${i}]`, { puerto: 'abajo', puertoFin: 'arriba' });
	}
}

// ---- La lista ------------------------------------------------------------------

function dibujarTopes(l, m, ancho) {
	const x = ancho + TOPE / 2;
	l.ficha(m.inicio.id, -x, Y, { campos: [{ nombre: 'sig', enlace: true, w: TOPE }], h: ALTO, tono: 'tenue' });
	l.ficha(m.fin.id, x, Y, { campos: [{ nombre: 'ant', enlace: true, w: TOPE }], h: ALTO, tono: 'tenue' });
	// Los nombres se apartan hacia fuera para dejar paso a los enlaces que van por debajo.
	l.rotulo('inicio', -x - 5, Y + 34, 'inicio', { ancla: 'fin' });
	l.rotulo('fin', x + 5, Y + 34, 'fin', { ancla: 'inicio' });
	const [primera, ultima] = m.rotulos();
	l.rotulo('primera', -x - TOPE / 2, Y + 84, primera, { ancla: 'inicio' });
	l.rotulo('ultima', x + TOPE / 2, Y + 84, ultima, { ancla: 'fin' });
}

function dibujarEntrada(l, e, x, y, { clave, enlace }) {
	l.ficha(e.id, x, y, {
		campos: [
			{ nombre: 'ant', enlace: true, nulo: e.ant === null, w: enlace },
			{ nombre: 'dato', texto: e.v, w: clave },
			{ nombre: 'sig', enlace: true, nulo: e.sig === null, w: enlace }
		], h: ALTO, desde: e.desde
	});
	const yValor = y + (ALTO + VALOR.h) / 2;
	l.casilla(`${e.id}.valor`, x, yValor, { ...VALOR, lados: 'abajo' });
	l.valor(e.valor, x, yValor, { w: VALOR.w - 4, h: VALOR.h - 6, exacto: true });
}

function dibujarEnlaces(l, m, fila, medida) {
	const orden = new Map(fila.map((e, k) => [e.id, k]));
	const todas = m.suelta ? [...fila, m.suelta] : fila;
	const lado = e => (e === m.inicio || e === m.fin ? 0 : medida.lado);
	for (const e of todas) {
		for (const campo of ['sig', 'ant'].filter(c => e[c])) {
			const destino = e[campo];
			const id = `${e.id}.${campo}`;
			if (e === m.suelta) {
				l.arista(id, e.id, destino.id, { puerto: campo, puertoFin: { lado: 'arriba', dx: destino === m.inicio ? -6 : 10 - lado(destino) } });
			}
			else if (destino === m.suelta) {
				const signo = campo === 'sig' ? -1 : 1;
				l.arista(id, e.id, `${destino.id}.valor`, { puerto: { lado: 'arriba', dx: e === m.inicio ? 6 : -lado(e) - 4 }, puertoFin: { lado: 'abajo', dx: 14 * signo } });
			}
			else {
				l.arista(id, e.id, destino.id, enFila(campo, orden.get(destino.id) - orden.get(e.id), lado(destino)));
			}
		}
	}
	m.tabla.forEach((t, i) => {
		if (t) {
			l.arista(`t[${i}].entrada`, `t[${i}]`, t.entrada.id, { puerto: 'abajo', puertoFin: 'arriba', trazo: 'discontinuo' });
		}
	});
}

/** Entre vecinas van rectos; los que saltan una entrada, por fuera: el siguiente por abajo y el anterior por arriba. */
function enFila(campo, distancia, lado) {
	const vecina = Math.abs(distancia) === 1;
	if (campo === 'sig') {
		return vecina
			? { puerto: { campo, dy: -7 }, puertoFin: { lado: 'izq', dy: -7 } }
			: { puerto: campo, puertoFin: { lado: 'abajo', dx: -lado || -6 }, ruta: 'bajo', desvio: 10 };
	}
	return vecina
		? { puerto: { campo, dy: 7 }, puertoFin: { lado: 'der', dy: 7 } }
		: { puerto: campo, puertoFin: { lado: 'arriba', dx: lado }, ruta: 'sobre', desvio: 10 };
}
