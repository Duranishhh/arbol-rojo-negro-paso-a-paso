// Por dónde se abre la flecha de marcha atrás para no tapar a las demás ni sus números.

const CURVAS = [0.16, -0.16, 0.12, -0.12, 0.22, -0.22, 0.3, -0.3];
const TRAMOS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];

/** aristas: { p, q, letras } con los dos extremos y lo que mide su número. La primera es la suya. */
export function curvaLibre(desde, hasta, letras, aristas) {
	const molestias = curva => estorbos(desde, hasta, curva, letras, aristas);
	return CURVAS.reduce((mejor, curva) => (molestias(curva) < molestias(mejor) ? curva : mejor));
}

function estorbos(desde, hasta, curva, letras, [propia, ...otras]) {
	const pegados = TRAMOS.map(t => enElArco(desde, hasta, curva, t)).filter(punto => otras.some(e => alSegmento(punto, e.p, e.q) < 14));
	const numero = enElArco(desde, hasta, curva, 0.5);
	const encima = [propia, ...otras].filter(e => {
		const [x, y] = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];
		return Math.abs(x - numero[0]) < 4 * (letras + e.letras) + 14 && Math.abs(y - numero[1]) < 21;
	});
	return encima.length * 3 + pegados.length;
}

/** Con el mismo punto de control con el que el lápiz traza los arcos. */
function enElArco([x1, y1], [x2, y2], curva, t) {
	const [cx, cy] = [(x1 + x2) / 2 - (y2 - y1) * curva * 2, (y1 + y2) / 2 + (x2 - x1) * curva * 2];
	return [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2];
}

function alSegmento([x, y], [x1, y1], [x2, y2]) {
	const [dx, dy] = [x2 - x1, y2 - y1];
	const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
	return Math.hypot(x1 + t * dx - x, y1 + t * dy - y);
}
