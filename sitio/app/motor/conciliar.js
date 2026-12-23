// Compara dos figuras y dice qué cambia entre ellas. Es lo que en el motor
// original de Galles había que escribir a mano como lista de comandos (crear,
// mover, conectar, borrar); aquí se deduce, y retroceder es comparar al revés.

const GEOMETRIA = ['x', 'y', 'w', 'h', 'x2', 'y2'];

/**
 * @returns {{ entran: object[], salen: object[], siguen: Array<[object, object]>,
 *             distancia: number, cambia: boolean }}
 */
export function conciliar(antes, despues) {
	const entran = [];
	const siguen = [];
	let distancia = 0;
	let cambia = false;
	for (const [clave, nueva] of despues.piezas) {
		const vieja = antes?.piezas.get(clave);
		// Una pieza que cambia de tipo es otra pieza.
		if (!vieja || vieja.tipo !== nueva.tipo) {
			entran.push(nueva);
			continue;
		}
		siguen.push([vieja, nueva]);
		if (nueva.x !== undefined) {
			distancia = Math.max(distancia, Math.hypot(nueva.x - vieja.x, nueva.y - vieja.y));
		}
		cambia ||= GEOMETRIA.some(g => vieja[g] !== nueva[g]) || vieja.a !== nueva.a || vieja.de !== nueva.de || vieja.curva !== nueva.curva;
	}
	const salen = [];
	for (const [clave, vieja] of antes?.piezas || []) {
		const nueva = despues.piezas.get(clave);
		if (!nueva || nueva.tipo !== vieja.tipo) {
			salen.push(vieja);
		}
	}
	return { entran, salen, siguen, distancia, cambia: cambia || entran.length > 0 || salen.length > 0 };
}
