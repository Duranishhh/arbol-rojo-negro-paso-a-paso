// Cada resumen va encima de los bloques que resume, y cada bloque, debajo de su hoja.
// Cuando hay un segundo resumen que comparar (el que nos sale o el de la otra copia),
// se pega por debajo del primero, en otro color.

// En una pantalla ancha, los resúmenes van más separados para que sus marcas no se toquen.
const COLUMNA = { ancha: 78, estrecha: 68 };
const NIVEL = 84;
const HASTA_BLOQUE = 82;
const RESUMEN = { w: 58, h: 34 };
const OTRO = { w: 58, h: 26 };
const BLOQUE = { w: 60, h: 36 };

export function dibujar(l, m) {
	const n = m.bloques.length;
	const altura = Math.ceil(Math.log2(n));
	const columna = l.estrecho ? COLUMNA.estrecha : COLUMNA.ancha;
	const x = nodo => ((nodo.desde + nodo.hasta) / 2 - (n - 1) / 2) * columna;
	const y = nodo => (altura - nodo.altura) * NIVEL;
	const suelo = altura * NIVEL + HASTA_BLOQUE;
	// La raíz tiene su sitio guardado desde el principio, para que nada salte al construir.
	l.reserva('sitio-raiz', 0, 0, RESUMEN.w, RESUMEN.h);
	dibujarBloques(l, m, x, suelo);
	for (const nodo of m.nodos()) {
		dibujarResumen(l, m, nodo, x(nodo), y(nodo));
		dibujarEnlaces(l, m, nodo);
	}
	dibujarRotulos(l, m, x, altura * NIVEL, suelo);
}

function dibujarBloques(l, m, x, y) {
	m.bloques.forEach((bloque, i) => {
		const visible = !m.prueba || m.prueba.posicion === i;
		const cx = x({ desde: i, hasta: i });
		l.casilla(`b[${i}]`, cx, y, { ...BLOQUE, indice: i, tono: visible ? 'normal' : 'vacio' });
		if (visible) {
			l.valor(m.prueba?.recibido ?? bloque, cx, y, { w: BLOQUE.w - 6, h: BLOQUE.h - 8, exacto: true, tono: m.prueba ? 'b' : 'normal' });
		}
	});
}

function dibujarResumen(l, m, nodo, x, y) {
	const { texto, tono } = queSeVe(m, nodo);
	l.nodo(nodo.id, x, y, { ...RESUMEN, forma: 'caja', texto, tono });
	const otro = otroResumen(m, nodo);
	if (otro) {
		l.nodo(`${nodo.id}.otro`, x, y + (RESUMEN.h + OTRO.h) / 2 + 1, { ...OTRO, forma: 'caja', texto: otro, tono: 'b' });
	}
}

/** Quien comprueba un bloque solo tiene la raíz, los hermanos y lo que va calculando. */
function queSeVe(m, nodo) {
	if (!m.prueba || nodo === m.raiz || m.prueba.hermanos.includes(nodo.id)) {
		return { texto: nodo.resumen, tono: 'normal' };
	}
	const cuenta = m.prueba.cuentas[nodo.id];
	return cuenta ? { texto: cuenta, tono: 'b' } : { texto: '', tono: 'vacio' };
}

function otroResumen(m, nodo) {
	return m.pedidos?.[nodo.id] ?? (nodo === m.raiz ? m.prueba?.cuentas[nodo.id] : undefined);
}

function dibujarEnlaces(l, m, nodo) {
	const abajo = { dx: 0, dy: RESUMEN.h / 2 + (otroResumen(m, nodo) ? OTRO.h + 1 : 0) };
	if (!nodo.izq) {
		l.arista(`${nodo.id}.bloque`, nodo.id, `b[${nodo.desde}]`, { puerto: abajo, puertoFin: 'arriba', flecha: false, trazo: 'discontinuo', tono: 'tenue' });
		return;
	}
	for (const lado of ['izq', 'der']) {
		l.arista(`${nodo.id}.${lado}`, nodo.id, nodo[lado].id, { puerto: abajo, puertoFin: 'arriba', flecha: false });
	}
}

function dibujarRotulos(l, m, x, hojas, suelo) {
	if (m.cimas.length === 1 && m.nodos().length === 2 * m.bloques.length - 1) {
		const alLado = RESUMEN.w / 2 + 12;
		l.rotulo('raiz', alLado, 0, m.prueba ? 'la raíz de confianza' : m.pedidos ? 'la raíz de aquí' : 'raíz', { ancla: 'inicio' });
		if (otroResumen(m, m.raiz)) {
			l.rotulo('raiz.otro', alLado, (RESUMEN.h + OTRO.h) / 2 + 1, m.prueba ? 'lo que nos sale' : 'la de la otra copia', { ancla: 'inicio' });
		}
	}
	// En una pantalla estrecha, ese margen encogería todo lo demás.
	if (!l.estrecho) {
		const margen = x({ desde: 0, hasta: 0 }) - BLOQUE.w / 2 - 14;
		if (m.bloques.length > 1 && m.cimas.length > 0) {
			l.rotulo('fila.resumenes', margen, hojas, 'resúmenes', { ancla: 'fin' });
		}
		l.rotulo('fila.bloques', margen, suelo, 'bloques', { ancla: 'fin' });
	}
}
