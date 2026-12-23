// Los cuatro cuadrantes, siempre en el mismo orden: el de lectura. Es el orden en
// el que se guardan los hijos, en el plano y en el árbol.

export const NOMBRES = ['noroeste', 'noreste', 'suroeste', 'sureste'];
export const SIGLAS = ['NO', 'NE', 'SO', 'SE'];

export const LADO = 64;

/** «35, 60» → { x: 35, y: 60 } */
export function leerPunto(texto) {
	const [x, y] = String(texto).match(/\d+/g).map(Number);
	return { x, y };
}

export const escribirPunto = ({ x, y }) => `${x}, ${y}`;

/** El centro de un cuadro { x, y, lado }, donde se cruzan sus divisiones. */
export const centroDe = c => ({ x: c.x + c.lado / 2, y: c.y + c.lado / 2 });

/** En qué cuadrante cae un punto. Los que están justo en la línea van a la derecha y arriba. */
export function cuadranteDe(cuadro, p) {
	const centro = centroDe(cuadro);
	return (p.y >= centro.y ? 0 : 2) + (p.x >= centro.x ? 1 : 0);
}

/** Los cuatro cuadros iguales en que se parte otro, en el orden de NOMBRES. */
export function cuartos({ x, y, lado }) {
	const m = lado / 2;
	return [{ x, y: y + m }, { x: x + m, y: y + m }, { x, y }, { x: x + m, y }].map(esquina => ({ ...esquina, lado: m }));
}

/** ¿Está el cuadro entero fuera del rectángulo? Un cuadro no incluye su borde derecho ni el de arriba. */
export const separados = (c, r) => c.x + c.lado <= r.x1 || c.x > r.x2 || c.y + c.lado <= r.y1 || c.y > r.y2;

/** ¿Cabe el cuadro entero en el rectángulo? */
export const dentroDe = (c, r) => r.x1 <= c.x && c.x + c.lado <= r.x2 && r.y1 <= c.y && c.y + c.lado <= r.y2;

export const puntoDentro = (p, r) => r.x1 <= p.x && p.x <= r.x2 && r.y1 <= p.y && p.y <= r.y2;
