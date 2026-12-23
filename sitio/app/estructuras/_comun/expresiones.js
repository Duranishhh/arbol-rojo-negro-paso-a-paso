// Lo que se lee en una expresión y las cuentas que se hacen con ello.

const PRIORIDAD = { '×': 2, '÷': 2, '+': 1, '−': 1 };
const DEL_TECLADO = { '*': '×', x: '×', X: '×', '·': '×', '/': '÷', ':': '÷', '-': '−', '–': '−' };

/** '3*(4-1)' → ['3', '×', '(', '4', '−', '1', ')'] */
export function separar(escrito) {
	const limpio = [...escrito].map(letra => DEL_TECLADO[letra] || letra).join('');
	return limpio.match(/\d+|[+−×÷()]/g) || [];
}

export const esNumero = simbolo => Boolean(simbolo) && 'n' in simbolo;
export const esSigno = simbolo => Boolean(simbolo) && simbolo.v in PRIORIDAD;
export const prioridad = signo => PRIORIDAD[signo.v];

// ---- Cuánto crecerán las pilas ---------------------------------------------------

// Se ensaya la lectura antes de empezar para dibujar cada pila con la altura que
// va a necesitar. Si creciera a mitad de camino, su base se movería.

/** Cuántos números llegan a esperar a la vez al evaluar una postfija. */
export function alturaPostfija(simbolos) {
	let esperan = 0;
	let altura = 0;
	for (const s of simbolos) {
		esperan += esNumero(s) ? 1 : -1;
		altura = Math.max(altura, esperan);
	}
	return altura;
}

/** Cuántos signos y cuántos números llegan a esperar a la vez al leer una infija. */
export function alturasInfija(simbolos) {
	const espera = [];
	const alturas = { signos: 0, numeros: 0 };
	for (const s of simbolos) {
		while (esSigno(s) && esSigno(espera.at(-1)) && prioridad(espera.at(-1)) >= prioridad(s)) {
			espera.pop();
		}
		if (s.v === ')') {
			espera.length = Math.max(0, espera.findLastIndex(p => p.v === '('));
		}
		else if (!esNumero(s)) {
			espera.push(s);
		}
		alturas.signos = Math.max(alturas.signos, espera.length);
		// Los números que esperan son, como mucho, uno más que los signos.
		alturas.numeros = Math.max(alturas.numeros, espera.filter(esSigno).length + 1);
	}
	return alturas;
}

// ---- Cuentas ------------------------------------------------------------------

// Los números se guardan como fracciones (n entre d). Con decimales, 1 ÷ 3 × 3
// podría no dar 1, y un cero podría no parecerlo justo antes de dividir.

const mcd = (a, b) => (b === 0 ? a : mcd(b, a % b));

/** Devuelve la fracción resultante, o null si habría que dividir entre cero. */
export function operar(izq, signo, der) {
	const [n, d] = {
		'+': [izq.n * der.d + der.n * izq.d, izq.d * der.d],
		'−': [izq.n * der.d - der.n * izq.d, izq.d * der.d],
		'×': [izq.n * der.n, izq.d * der.d],
		'÷': [izq.n * der.d, izq.d * der.n]
	}[signo];
	if (d === 0) {
		return null;
	}
	const comun = mcd(Math.abs(n), Math.abs(d)) * Math.sign(d);
	// Sumar 0 quita el signo a un posible −0.
	return { n: n / comun + 0, d: d / comun };
}

/** La fracción tal y como se lee, con dos decimales, más si es muy pequeña y menos si es muy grande. */
export function escribir({ n, d }) {
	const valor = n / d;
	const tamano = Math.abs(valor);
	const redondo = Number(valor.toFixed(tamano < 0.01 ? 4 : tamano < 1000 ? 2 : 1));
	if (redondo === 0 && n !== 0) {
		return { texto: '≈ 0', exacto: false };
	}
	return { texto: String(redondo).replace('-', '−').replace('.', ','), exacto: Math.abs(redondo - valor) < 1e-9 };
}

/** Una cuenta escrita en una línea: 5 − (−3). */
export const enLinea = (izq, signo, der) => `${izq.v} ${signo.v} ${trasUnSigno(der).texto}`;

/** Un número escrito detrás de un signo: si es negativo, va entre paréntesis. */
export const trasUnSigno = numero => ({ id: numero.id, texto: numero.v.startsWith('−') ? `(${numero.v})` : numero.v });
