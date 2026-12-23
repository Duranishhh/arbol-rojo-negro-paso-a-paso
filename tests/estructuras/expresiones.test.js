import test from 'node:test';
import assert from 'node:assert/strict';
import expresiones from '../../sitio/app/estructuras/pilas/expresiones/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import textos from '../../sitio/app/estructuras/pilas/expresiones/textos.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const TOPE = 9999;

// ---- Referencias, sin ninguna pila --------------------------------------------

/** Fracciones exactas con enteros grandes. */
const fraccion = (n, d = 1n) => ({ n, d });
const CUENTAS = {
	'+': (a, b) => fraccion(a.n * b.d + b.n * a.d, a.d * b.d),
	'−': (a, b) => fraccion(a.n * b.d - b.n * a.d, a.d * b.d),
	'×': (a, b) => fraccion(a.n * b.n, a.d * b.d),
	'÷': (a, b) => fraccion(a.n * b.d, a.d * b.n)
};
const valorDe = f => Number(f.n) / Number(f.d);

class NoSePuede extends Error {}

function cuenta(a, signo, b) {
	const r = CUENTAS[signo](a, b);
	if (r.d === 0n || Math.abs(valorDe(r)) > TOPE) {
		throw new NoSePuede('cero o demasiado grande');
	}
	return r;
}

/** Infija por descenso recursivo: expresión, término y factor, como en la gramática. */
function leerInfija(simbolos, calcular = true) {
	let i = 0;
	const operar = (a, signo, b) => ({ postfija: [...a.postfija, ...b.postfija, signo], valor: calcular ? cuenta(a.valor, signo, b.valor) : null });
	const factor = () => {
		const s = simbolos[i++];
		if (/^\d+$/.test(s || '')) {
			return { postfija: [s], valor: fraccion(BigInt(s)) };
		}
		if (s !== '(') {
			throw new NoSePuede('se esperaba un número');
		}
		const dentro = suma();
		if (simbolos[i++] !== ')') {
			throw new NoSePuede('falta cerrar');
		}
		return dentro;
	};
	const cadena = (parte, signos) => () => {
		let total = parte();
		while (signos.includes(simbolos[i])) {
			total = operar(total, simbolos[i++], parte());
		}
		return total;
	};
	const suma = cadena(cadena(factor, ['×', '÷']), ['+', '−']);
	const todo = suma();
	if (i < simbolos.length) {
		throw new NoSePuede('sobra algo');
	}
	return todo;
}

/** Postfija por sustitución: se busca «número número signo» y se cambia por su resultado. */
function leerPostfija(simbolos) {
	let lista = simbolos.map(s => (/^\d+$/.test(s) ? fraccion(BigInt(s)) : s));
	for (;;) {
		const i = lista.findIndex(x => typeof x === 'string');
		if (i < 0) {
			break;
		}
		if (i < 2) {
			throw new NoSePuede('faltan números');
		}
		lista = [...lista.slice(0, i - 2), cuenta(lista[i - 2], lista[i], lista[i - 1]), ...lista.slice(i + 1)];
	}
	if (lista.length !== 1) {
		throw new NoSePuede('faltan signos');
	}
	return lista[0];
}

const intentar = f => {
	try {
		return f();
	}
	catch (error) {
		assert.ok(error instanceof NoSePuede, error);
		return null;
	}
};

// ---- Comprobaciones -----------------------------------------------------------

const hacer = (variante, expresion) => {
	const sesion = new Sesion(expresiones, { variante });
	sesion.ejecutar(variante === 'evaluar' ? 'evaluar' : 'resolver', { expresion });
	return sesion;
};
const claves = sesion => sesion.traza.map(c => c.clave);
const simbolosDe = expresion => expresion.match(/\d+|[^\d\s]/g);
const escrita = m => m.salida.map(d => d.v).join(' ');

function mismoValor(modelo, esperado, contexto) {
	assert.equal(modelo.detenida, esperado === null, contexto);
	if (esperado) {
		assert.equal(modelo.numeros.length, 1, contexto);
		assert.ok(modelo.numeros[0].d > 0, contexto);
		assert.ok(Math.abs(modelo.numeros[0].n / modelo.numeros[0].d - valorDe(esperado)) < 1e-6, contexto);
	}
}

const revisarVariante = {
	evaluar: (m, simbolos, contexto) => mismoValor(m, intentar(() => leerPostfija(simbolos)), contexto),
	convertir: (m, simbolos, contexto) => {
		const esperado = intentar(() => leerInfija(simbolos, false));
		assert.equal(m.detenida, esperado === null, contexto);
		if (esperado) {
			assert.equal(escrita(m), esperado.postfija.join(' '), contexto);
			assert.equal(m.signos.length, 0, contexto);
		}
	},
	infija: (m, simbolos, contexto) => mismoValor(m, intentar(() => leerInfija(simbolos).valor), contexto)
};

for (const [variante, revisar] of Object.entries(revisarVariante)) {
	test(`${variante}: expresiones bien escritas`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			alAzar(expresiones, variante, { semilla, operaciones: 12, revisar: (sesion, contexto, _, args) => revisar(sesion.modelo, simbolosDe(args.expresion), contexto) });
		}
	});

	test(`${variante}: símbolos en cualquier orden, casi siempre mal`, () => {
		const signos = variante === 'evaluar' ? ['+', '−', '×', '÷'] : ['+', '−', '×', '÷', '(', ')'];
		for (let semilla = 1; semilla <= 15; semilla++) {
			const azar = crearAzar(semilla * 31);
			for (let k = 0; k < 60; k++) {
				const simbolos = Array.from({ length: azar.entre(1, 7) }, () => (azar.real() < 0.5 ? String(azar.entre(0, 12)) : azar.elegir(signos)));
				revisar(hacer(variante, simbolos.join(' ')).modelo, simbolos, `${variante}, semilla ${semilla}: ${simbolos.join(' ')}`);
			}
		}
	});
}

test('convertir y después evaluar da lo mismo que calcular con dos pilas', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(expresiones, 'infija', { semilla, operaciones: 12, revisar(sesion, contexto, _, { expresion }) {
			const postfija = escrita(hacer('convertir', expresion).modelo);
			const { modelo } = hacer('evaluar', postfija);
			assert.equal(modelo.detenida, sesion.modelo.detenida, contexto);
			if (!modelo.detenida) {
				assert.equal(modelo.numeros[0].v, sesion.modelo.numeros[0].v, contexto);
			}
		} });
	}
});

test('al restar y dividir, el primero que sale va a la derecha', () => {
	assert.equal(hacer('evaluar', '9 4 −').modelo.numeros[0].v, '5');
	assert.equal(hacer('evaluar', '4 9 −').modelo.numeros[0].v, '−5');
	assert.equal(hacer('evaluar', '3 12 ÷').modelo.numeros[0].v, '0,25');
	assert.equal(hacer('evaluar', '5 1 2 + 4 × + 3 −').modelo.numeros[0].v, '14');
});

test('se redondea lo que se ve, pero no lo que se guarda', () => {
	const sesion = hacer('infija', '1 ÷ 3 × 3');
	assert.ok(claves(sesion).includes('cuenta.redondeado'));
	assert.equal(sesion.modelo.numeros[0].v, '1');
	assert.equal(hacer('evaluar', '1 3 ÷ 1 3 ÷ − 5 +').modelo.numeros[0].v, '5');
	assert.equal(claves(hacer('infija', '5 ÷ ( 3 ÷ 10 + 6 ÷ 10 − 9 ÷ 10 )')).at(-1), 'cero');
});

test('el resultado final avisa si está redondeado', () => {
	const final = expresion => {
		const { clave, datos } = hacer('infija', expresion).traza.at(-1);
		return rellenar(textos[clave].t, datos);
	};
	assert.match(final('2 ÷ 3'), /El resultado redondeado es 0,67\.$/);
	assert.match(final('1 ÷ 3 × 3'), /El resultado es 1\.$/);
});

test('cada error se explica con su nombre', () => {
	const casos = [
		['evaluar', '3 4 + ×', 'evaluar.faltan'], ['evaluar', '6 2 3 +', 'evaluar.sobran'], ['evaluar', '8 0 ÷', 'cero'],
		['convertir', '( 6 + 2', 'cierre.falta'], ['convertir', '6 + 2 )', 'cierre.sobra'], ['convertir', '6 + × 2', 'mal.faltaNumero'], ['convertir', '6 ( 2 )', 'mal.faltaSigno'], ['convertir', '6 +', 'mal.acaba'],
		['infija', '( )', 'mal.faltaNumero'], ['infija', '− 3 + 5', 'mal.faltaNumero'], ['infija', '1 + 4 ÷ 0', 'cero'], ['infija', '99 × 99 × 99', 'enorme']
	];
	for (const [variante, expresion, clave] of casos) {
		const sesion = hacer(variante, expresion);
		assert.equal(claves(sesion).at(-1), clave, expresion);
		assert.equal(sesion.modelo.detenida, true, expresion);
	}
});

test('se puede escribir con las teclas del teclado y sin espacios', () => {
	assert.equal(escrita(hacer('convertir', '3+4*(12-5)/7').modelo), '3 4 12 5 − × 7 ÷ +');
	assert.equal(hacer('infija', '2x3').modelo.numeros[0].v, '6');
});

test('al preguntar qué cuenta toca, solo una opción es correcta', () => {
	const pregunta = expresion => hacer('evaluar', expresion).traza.find(c => c.clave === 'evaluar.derecho').respuesta;
	assert.ok(pregunta('3 4 2 × +'));
	assert.ok(pregunta('9 4 −'));
	// 2 × 4 y 4 × 2 son la misma cuenta; 4 − 4 lo es en cualquier orden.
	for (const expresion of ['2 4 2 × +', '4 4 −', '3 4 +']) {
		assert.ok(!pregunta(expresion), expresion);
	}
});

test('un número negativo detrás de un signo va entre paréntesis', () => {
	const cuenta = hacer('evaluar', '5 0 3 − −').traza.findLast(c => c.clave === 'cuenta.resultado');
	assert.equal(rellenar(textos['cuenta.resultado'].t, cuenta.datos).split('.')[0], '5 − (−3) da 8');
});

test('el trabajo crece como el número de símbolos', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(expresiones, 'convertir', { semilla, operaciones: 10, revisar(sesion, contexto, _, { expresion }) {
			const cuantos = simbolosDe(expresion).length;
			const { leidos, comparaciones = 0 } = sesion.traza.at(-1).cuenta;
			assert.equal(leidos, cuantos, contexto);
			assert.ok(comparaciones <= cuantos, contexto);
		} });
	}
});
