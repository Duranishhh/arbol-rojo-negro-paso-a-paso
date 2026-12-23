// Símbolos, prioridades, cuentas y las tres maneras de escribir un árbol.
//
// Un nodo es { id, v, izq, der }. Los operandos no tienen hijos. El cambio de
// signo se escribe ~ y tiene un solo hijo, el derecho.

import { operar, escribir } from '../../pilas/expresiones/lectura.js';

/** Símbolos que caben en la cinta. */
export const MAXIMO = 15;

const PRIORIDAD = { '+': 1, '−': 1, '×': 2, '÷': 2, '~': 3, '^': 4 };
const DEL_TECLADO = { '*': '×', '·': '×', '/': '÷', ':': '÷', '-': '−', '–': '−' };

/** '3*(a-1)' → ['3', '×', '(', 'a', '−', '1', ')'] */
export function separar(escrito) {
	const limpio = [...escrito.toLowerCase()].map(letra => DEL_TECLADO[letra] || letra).join('');
	return limpio.match(/\d+|[a-z]|[+−×÷^~()]/g) || [];
}

export const esOperando = s => /^[\da-z]+$/.test(s.v);
export const esLetra = s => /^[a-z]$/.test(s.v);
export const esOperador = s => Boolean(s) && s.v in PRIORIDAD;
export const prioridad = s => PRIORIDAD[s.v];

/** Con prioridades iguales va antes el de la izquierda, salvo en las potencias. */
export function saleAntes(cima, signo) {
	return prioridad(cima) > prioridad(signo) || (prioridad(cima) === prioridad(signo) && signo.v !== '^');
}

// ---- Recorridos -----------------------------------------------------------------

export const hijosDe = n => [n.izq, n.der].filter(Boolean);
export const preorden = n => [n, ...hijosDe(n).flatMap(preorden)];
export const postorden = n => [...hijosDe(n).flatMap(postorden), n];
export const niveles = n => 1 + Math.max(0, ...hijosDe(n).map(niveles));

/**
 * La infija como lista de trozos { id, v }. Solo se escriben los paréntesis de
 * los nodos indicados: así se puede ver cómo queda antes de ponerlos todos.
 */
export function trozosInfija(n, encerrados) {
	const dentro = [
		...(n.izq ? trozosInfija(n.izq, encerrados) : []),
		{ id: n.id, v: n.v === '~' ? '−' : n.v },
		...(n.der ? trozosInfija(n.der, encerrados) : [])
	];
	return encerrados.includes(n.id) ? [{ id: `${n.id}.abre`, v: '(' }, ...dentro, { id: `${n.id}.cierra`, v: ')' }] : dentro;
}

/** Por qué un hijo necesita paréntesis en la infija: menor, igual, signos o null si no los necesita. */
export function motivoDeParentesis(padre, hijo) {
	const aLaDerecha = hijo === padre.der;
	if (aLaDerecha && hijo.v === '~') {
		return 'signos';
	}
	if (prioridad(hijo) < prioridad(padre)) {
		return 'menor';
	}
	if (prioridad(hijo) === prioridad(padre) && aLaDerecha === (padre.v !== '^')) {
		return 'igual';
	}
	return aLaDerecha && empiezaPorMenos(hijo) ? 'signos' : null;
}

function empiezaPorMenos(n) {
	return n.v === '~' || Boolean(n.izq && esOperador(n.izq) && !motivoDeParentesis(n, n.izq) && empiezaPorMenos(n.izq));
}

/** Los pares [padre, hijo] en los que hay que decidir si van paréntesis. */
export const paresDeOperadores = raiz => preorden(raiz).flatMap(p => hijosDe(p).filter(esOperador).map(h => [p, h]));

/** La infija con los paréntesis justos, por trozos y en una línea. */
export function trozosConParentesis(raiz) {
	const encerrados = paresDeOperadores(raiz).filter(([p, h]) => motivoDeParentesis(p, h)).map(([, h]) => h.id);
	return trozosInfija(raiz, encerrados);
}

export const enInfija = raiz => enTexto(trozosConParentesis(raiz));

/** Símbolos en una línea: los paréntesis, pegados a lo que encierran, y el menos de cambio de signo, a su operando. */
export function enTexto(trozos) {
	const texto = trozos.map((t, i) => {
		const anterior = trozos[i - 1];
		const cambiaDeSigno = t.v === '−' && (!anterior || anterior.v === '(' || esOperador(anterior));
		return cambiaDeSigno ? '−' : `${t.v} `;
	}).join('');
	return texto.trim().replaceAll('( ', '(').replaceAll(' )', ')');
}

// ---- Cuentas --------------------------------------------------------------------

/** Con más cifras que estas, los enteros dejarían de ser exactos al multiplicar. */
const TOPE_FRACCION = 5e7;
/** Lo más lejos de cero que cabe junto a un nodo. */
const TOPE_VALOR = 9999;

const cabe = f => Math.abs(f.n) <= TOPE_FRACCION && f.d <= TOPE_FRACCION;

/** El resultado como fracción { n, d }, o { error } con lo que lo impide. */
export function calcular(signo, izq, der) {
	const f = signo === '~' ? { n: 0 - der.n, d: der.d } : signo === '^' ? elevar(izq, der) : operar(izq, signo, der);
	if (!f) {
		return { error: 'cero' };
	}
	return f.error || (cabe(f) && Math.abs(f.n / f.d) <= TOPE_VALOR) ? f : { error: 'enorme' };
}

function elevar(base, exponente) {
	if (exponente.d !== 1) {
		return { error: 'potencia' };
	}
	const uno = { n: 1, d: 1 };
	let f = uno;
	for (let i = 0; i < Math.abs(exponente.n) && cabe(f); i++) {
		f = operar(f, '×', base);
	}
	return exponente.n < 0 ? operar(uno, '÷', f) : f;
}

/** Un valor listo para enseñarlo: la fracción y cómo se escribe. */
export function conTexto(f) {
	const { texto, exacto } = escribir(f);
	return { v: texto, exacto, n: f.n, d: f.d };
}

/** Lo que valdrá un nodo, o null si no se puede saber. */
export function prever(n, variables) {
	if (!esOperador(n)) {
		return esLetra(n) ? variables[n.v] ?? null : { n: Number(n.v), d: 1 };
	}
	const valores = hijosDe(n).map(h => prever(h, variables));
	if (valores.includes(null)) {
		return null;
	}
	const f = calcular(n.v, valores[0], valores.at(-1));
	return f.error ? null : f;
}

/** Una cuenta en una línea. Los negativos van entre paréntesis si hacen falta: 5 − (−3), (−2) ^ 2. */
export function escribirCuenta(izq, signo, der) {
	const encerrar = (valor, hace) => (hace && valor.v.startsWith('−') ? `(${valor.v})` : valor.v);
	return `${encerrar(izq, signo === '^')} ${signo} ${encerrar(der, true)}`;
}

// ---- Expresiones al azar ----------------------------------------------------------

function inventar(azar, operandos) {
	const nodo = { id: `i${azar.entre(1, 1e9)}`, izq: null, der: null };
	if (operandos === 1) {
		return { ...nodo, v: azar.real() < 0.3 ? azar.elegir(['a', 'b', 'c']) : String(azar.entre(1, 9)) };
	}
	if (azar.real() < 0.12) {
		return { ...nodo, v: '~', der: inventar(azar, operandos) };
	}
	const v = azar.elegir(['+', '−', '×', '÷', '+', '−', '×', '^']);
	const aLaIzquierda = azar.entre(1, operandos - 1);
	const der = v === '^' ? { ...nodo, id: `${nodo.id}e`, v: String(azar.entre(1, 3)) } : inventar(azar, operandos - aLaIzquierda);
	return { ...nodo, v, izq: inventar(azar, aLaIzquierda), der };
}

const inventarArbol = azar => inventar(azar, azar.entre(3, 4));
export const inventarPostfija = azar => postorden(inventarArbol(azar)).map(n => n.v).join(' ');

/** Con muchos paréntesis podría no caber en la cinta: entonces se inventa otra. */
export function inventarInfija(azar) {
	const escrita = enInfija(inventarArbol(azar));
	return separar(escrita).length > MAXIMO ? inventarInfija(azar) : escrita;
}
