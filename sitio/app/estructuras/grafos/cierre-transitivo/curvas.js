// Por dónde se curva una flecha deducida para que se vea bien.
//
// Las dos flechas de una pareja (A a C y C a A) se curvan con el mismo signo: como
// van en sentidos contrarios, cada una se dobla hacia un lado y no se tapan.

const CURVAS = [0.22, 0.1, 0.36];
const TRAMOS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

// Mientras el grafo no cambia, las curvas tampoco: se calculan una vez y no en cada paso.
let firma = '';
let curvas = new Map();

/** sitios: { A: [x, y], ... }. aristas: las flechas del grafo, que son rectas. */
export function curvaDe(sitios, aristas, de, a) {
	const actual = JSON.stringify([sitios, aristas.map(e => e.id)]);
	if (actual !== firma) {
		firma = actual;
		curvas = new Map();
	}
	const id = `${de}>${a}`;
	if (!curvas.has(id)) {
		curvas.set(id, elegirCurva(sitios, aristas, de, a));
	}
	return curvas.get(id);
}

function elegirCurva(sitios, aristas, de, a) {
	const [p, q] = de < a ? [de, a] : [a, de];
	const mejor = (desde, hasta, candidatas) => candidatas.map(c => [c, estorbos(sitios, aristas, desde, hasta, c)]).sort((x, y) => x[1] - y[1])[0][0];
	const signo = Math.sign(mejor(p, q, CURVAS.flatMap(c => [-c, c])));
	return mejor(de, a, CURVAS.map(c => signo * c));
}

/** Cuánto molesta una curva: pegarse a un vértice es peor que ir junto a una flecha. */
function estorbos(sitios, aristas, de, a, curva) {
	const puntos = puntosDelArco(sitios[de], sitios[a], curva);
	const vertices = Object.keys(sitios).filter(v => v !== de && v !== a && puntos.some(p => distancia(p, sitios[v]) < 34));
	const pegados = puntos.filter(p => aristas.some(e => alSegmento(p, sitios[e.de], sitios[e.a]) < 9));
	return vertices.length * 10 + pegados.length;
}

/** Con el mismo punto de control con el que el lápiz traza los arcos. */
function puntosDelArco([x1, y1], [x2, y2], curva) {
	const [cx, cy] = [(x1 + x2) / 2 - (y2 - y1) * curva * 2, (y1 + y2) / 2 + (x2 - x1) * curva * 2];
	return TRAMOS.map(t => [
		(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t ** 2 * x2,
		(1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t ** 2 * y2
	]);
}

const distancia = ([x1, y1], [x2, y2]) => Math.hypot(x1 - x2, y1 - y2);

function alSegmento([x, y], [x1, y1], [x2, y2]) {
	const [dx, dy] = [x2 - x1, y2 - y1];
	const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
	return Math.hypot(x1 + t * dx - x, y1 + t * dy - y);
}
