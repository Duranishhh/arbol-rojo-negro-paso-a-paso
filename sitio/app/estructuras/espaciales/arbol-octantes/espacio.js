// El espacio es un cubo de 8 × 8 × 8 casillas. Cada eje aporta una cantidad al
// número del octante, y con las tres sumas salen los ocho números de 0 a 7.

export const LADO = 8;

export const EJES = [
	{ eje: 'x', suma: 1, menor: 'izquierda', mayor: 'derecha' },
	{ eje: 'y', suma: 2, menor: 'delante', mayor: 'detrás' },
	{ eje: 'z', suma: 4, menor: 'abajo', mayor: 'arriba' }
];

/** «5, 2, 6» → { x: 5, y: 2, z: 6 } */
export function leerPunto(texto) {
	const [x, y, z] = String(texto).match(/\d+/g).map(Number);
	return { x, y, z };
}

export const escribirPunto = ({ x, y, z }) => `${x}, ${y}, ${z}`;

export const mismoSitio = (p, q) => p.x === q.x && p.y === q.y && p.z === q.z;

/** Por dónde se corta un cubo { x, y, z, lado }. */
export function centroDe({ x, y, z, lado }) {
	const m = lado / 2;
	return { x: x + m, y: y + m, z: z + m };
}

/** En qué mitad de cada eje cae un punto y cuánto suma eso: tres { mitad, suma }. */
export function mitadesDe(cubo, p) {
	const centro = centroDe(cubo);
	return EJES.map(({ eje, suma, menor, mayor }) => (p[eje] >= centro[eje] ? { mitad: mayor, suma } : { mitad: menor, suma: 0 }));
}

export const octanteDe = (cubo, p) => mitadesDe(cubo, p).reduce((total, { suma }) => total + suma, 0);

/** Los ocho cubos iguales en que se parte otro, del octante 0 al 7. */
export function octavos(cubo) {
	const lado = cubo.lado / 2;
	return Array.from({ length: 8 }, (_, i) => {
		const [x, y, z] = EJES.map(({ eje, suma }) => cubo[eje] + (i & suma ? lado : 0));
		return { x, y, z, lado };
	});
}

export const estaDentro = (c, p) => EJES.every(({ eje }) => c[eje] <= p[eje] && p[eje] < c[eje] + c.lado);
