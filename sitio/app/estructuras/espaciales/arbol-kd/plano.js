// Cuentas con los trozos del plano. Un trozo es { x1, x2, y1, y2 }: incluye su
// borde izquierdo y el de abajo, pero no el derecho ni el de arriba, porque los
// puntos que caen justo en un corte van siempre a la derecha.

export const LADO = 100;
export const PLANO = { x1: 0, x2: LADO, y1: 0, y2: LADO };

/** «35, 60» → { x: 35, y: 60 } */
export function leerPunto(texto) {
	const [x, y] = String(texto).match(/\d+/g).map(Number);
	return { x, y };
}

export const escribirPunto = ({ x, y }) => `${x}, ${y}`;

/** Las dos mitades que deja un corte por ese eje. */
export function partir(trozo, eje, donde) {
	return {
		izq: { ...trozo, [`${eje}2`]: donde },
		der: { ...trozo, [`${eje}1`]: donde }
	};
}

export const contiene = (t, { x, y }) => t.x1 <= x && x < t.x2 && t.y1 <= y && y < t.y2;

/** El sitio del trozo más próximo a la marca, y a qué distancia queda. */
export function distanciaAl(t, { x, y }) {
	const punto = { x: Math.max(t.x1, Math.min(t.x2, x)), y: Math.max(t.y1, Math.min(t.y2, y)) };
	return { punto, distancia: Math.hypot(punto.x - x, punto.y - y) };
}

/** ¿Está el trozo entero fuera del rectángulo? El rectángulo incluye sus cuatro bordes. */
export const separados = (t, r) => t.x2 <= r.x1 || t.x1 > r.x2 || t.y2 <= r.y1 || t.y1 > r.y2;

/** ¿Cabe el trozo entero en el rectángulo? */
export const dentroDe = (t, r) => r.x1 <= t.x1 && t.x2 <= r.x2 && r.y1 <= t.y1 && t.y2 <= r.y2;
