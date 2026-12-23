// Cuentas sobre caminos que no se narran: sirven para comparar unos con otros.
// Un camino es la lista de sus aristas, en orden.

import { mostrar } from '../../../nucleo/textos.js';

export const pesoReal = e => e.peso;
export const medir = (aristas, pesoDe) => aristas.reduce((suma, e) => suma + pesoDe(e), 0);

// ---- Cómo se escriben -----------------------------------------------------------

export const entreParentesis = n => (n < 0 ? `(${mostrar(n)})` : mostrar(n));

/** «−4 + 0 − (−3)»: el peso, más el potencial de donde sale, menos el de donde llega. */
export const cuentaDe = (peso, sale, llega) => `${mostrar(peso)} + ${entreParentesis(sale)} − ${entreParentesis(llega)}`;

/** «0 − 4 = −4»: sumar un peso negativo se escribe como una resta. */
export const sumaDe = (base, peso) => `${mostrar(base)} ${peso < 0 ? '−' : '+'} ${Math.abs(peso)} = ${mostrar(base + peso)}`;

export const conSigno = n => (n > 0 ? `+${n}` : mostrar(n));

/** «A → C → B» */
export const escribirCamino = aristas => [aristas[0].de, ...aristas.map(e => e.a)].join(' → ');

// ---- Buscarlos ------------------------------------------------------------------

/**
 * Los mejores caminos desde un vértice, repasando todas las aristas hasta que
 * nada mejora. Solo termina si no hay ciclos que resten.
 */
export function caminosDesde(origen, aristas, pesoDe) {
	const distancia = { [origen]: 0 };
	const llegada = {};
	while (repasar(aristas, pesoDe, distancia, llegada)) {
		// Otra vuelta.
	}
	return { distancia, hasta: destino => aristasHasta(destino, llegada) };
}

/** Una vuelta a todas las aristas. Devuelve el último vértice que mejora, o null. */
function repasar(aristas, pesoDe, distancia, llegada) {
	let mejora = null;
	for (const e of aristas) {
		if (e.de in distancia && distancia[e.de] + pesoDe(e) < (distancia[e.a] ?? Infinity)) {
			distancia[e.a] = distancia[e.de] + pesoDe(e);
			llegada[e.a] = e;
			mejora = e.a;
		}
	}
	return mejora;
}

/** De cada vértice se sabe por qué arista se llega: se lee de atrás hacia delante. */
export function aristasHasta(destino, llegada) {
	const camino = [];
	for (let e = llegada[destino]; e; e = llegada[e.de]) {
		camino.unshift(e);
	}
	return camino;
}

/** El mejor de los que se apartan en algo del camino dado. Vacío si no hay otro. */
export function otroCamino(camino, aristas) {
	const [origen, destino] = [camino[0].de, camino.at(-1).a];
	const candidatos = camino
		.map(quitada => caminosDesde(origen, aristas.filter(e => e !== quitada), pesoReal).hasta(destino))
		.filter(c => c.length > 0);
	return candidatos.sort((p, q) => medir(p, pesoReal) - medir(q, pesoReal) || p.length - q.length)[0] ?? [];
}

// ---- Ciclos que restan ----------------------------------------------------------

/** Las aristas de un ciclo que suma menos de cero, o null si no hay ninguno. */
export function cicloQueResta(vertices, aristas) {
	const distancia = Object.fromEntries(vertices.map(v => [v.id, 0]));
	const llegada = {};
	let mejora = null;
	for (let vuelta = 1; vuelta <= vertices.length; vuelta++) {
		mejora = repasar(aristas, pesoReal, distancia, llegada);
		if (mejora === null) {
			return null;
		}
	}
	return cicloDesde(mejora, llegada, vertices.length);
}

/** Volviendo atrás tantas veces como vértices hay, se cae seguro dentro del ciclo. */
export function cicloDesde(v, llegada, cuantos) {
	for (let i = 0; i < cuantos; i++) {
		v = llegada[v].de;
	}
	const ciclo = [];
	for (let e = llegada[v]; !ciclo.includes(e); e = llegada[e.de]) {
		ciclo.unshift(e);
	}
	// Que empiece siempre por la primera letra del alfabeto.
	const primera = ciclo.reduce((menor, e, i) => (e.de < ciclo[menor].de ? i : menor), 0);
	return [...ciclo.slice(primera), ...ciclo.slice(0, primera)];
}
