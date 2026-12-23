// La lista escrita con paréntesis: partirla en piezas, revisarla y volver a escribirla.

export const MAX_NODOS = 9;
export const MAX_NIVELES = 4;
/** Las inventadas son más cortas, para que se lean también en el móvil. */
const MAX_AL_AZAR = 6;
const LARGO_CORTO = 21;

/** '(a, (b))' → ['(', 'a', ',', '(', 'b', ')', ')'] */
export const partir = texto => texto.match(/[(),]|[\p{L}\d]+/gu) || [];

export const escribir = piezas => piezas.join('').replaceAll(',', ', ');

export const esDato = pieza => !['(', ')', ','].includes(pieza);

/** Para nombrar una lista larga sin escribirla entera: «(a, (b, c…». */
export function abreviar(piezas) {
	const entera = escribir(piezas);
	if (entera.length <= LARGO_CORTO) {
		return entera;
	}
	let hasta = 1;
	while (escribir(piezas.slice(0, hasta + 1)).length < LARGO_CORTO) {
		hasta++;
	}
	return `${escribir(piezas.slice(0, hasta)).replace(/[, ]+$/, '')}…`;
}

/** Dónde se cierra el paréntesis que se abre en «desde». */
export function cierreDe(piezas, desde) {
	let abiertos = 0;
	for (let i = desde; i < piezas.length; i++) {
		abiertos += piezas[i] === '(' ? 1 : piezas[i] === ')' ? -1 : 0;
		if (abiertos === 0) {
			return i;
		}
	}
	return -1;
}

/** Cuántos paréntesis llega a haber abiertos a la vez. */
export function nivelesDe(piezas) {
	let [abiertos, maximo] = [0, 0];
	for (const p of piezas) {
		abiertos += p === '(' ? 1 : p === ')' ? -1 : 0;
		maximo = Math.max(maximo, abiertos);
	}
	return maximo;
}

function encajan(a, b) {
	const empiezaElemento = b === '(' || esDato(b);
	if (a === ',') {
		return empiezaElemento;
	}
	return a === '(' ? empiezaElemento || b === ')' : !empiezaElemento;
}

/** Por qué no se puede construir, o null si está bien escrita y cabe en el dibujo. */
export function buscarFallo(piezas) {
	if (piezas[0] !== '(') {
		return { clave: 'mal.sinAbrir', datos: {} };
	}
	const i = piezas.findIndex((p, k) => k > 0 && !encajan(piezas[k - 1], p));
	const cierre = cierreDe(piezas, 0);
	if (cierre >= 0 && cierre < piezas.length - 1 && (i < 0 || i > cierre)) {
		return { clave: 'mal.sobra', datos: { resto: escribir(piezas.slice(cierre + 1)) } };
	}
	if (i > 0) {
		return { clave: 'mal.orden', datos: { antes: piezas[i - 1], despues: piezas[i] } };
	}
	if (cierre < 0) {
		return { clave: 'mal.sinCerrar', datos: { faltan: contar(piezas, '(') - contar(piezas, ')') } };
	}
	if (nivelesDe(piezas) > MAX_NIVELES) {
		return { clave: 'mal.honda', datos: { maximo: MAX_NIVELES } };
	}
	// Cada dato y cada sublista ocupan un nodo; la lista principal, ninguno.
	const nodos = piezas.filter(esDato).length + contar(piezas, '(') - 1;
	return nodos > MAX_NODOS ? { clave: 'mal.larga', datos: { nodos, maximo: MAX_NODOS } } : null;
}

const contar = (piezas, cual) => piezas.filter(p => p === cual).length;

/** Una lista al azar que cabe en el dibujo. */
export function inventar(azar) {
	let quedan = azar.entre(1, MAX_AL_AZAR);
	const inventarLista = nivel => {
		const elementos = [];
		while (quedan > 0 && azar.real() < (nivel === 1 ? 0.92 : 0.65)) {
			quedan--;
			elementos.push(nivel < MAX_NIVELES && azar.real() < 0.4 ? inventarLista(nivel + 1) : azar.elegir([...'abcdefgh']));
		}
		return `(${elementos.join(', ')})`;
	};
	return inventarLista(1);
}
