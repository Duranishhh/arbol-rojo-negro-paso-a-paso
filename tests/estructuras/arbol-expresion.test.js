import test from 'node:test';
import assert from 'node:assert/strict';
import expresion from '../../sitio/app/estructuras/arboles/arbol-expresion/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/arboles/arbol-expresion/lectura.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 18;
const VARIANTES = ['postfija', 'infija'];

// ---- Referencia: gramática por niveles, sin pilas ---------------------------------------
// suma: producto { +|− producto }   producto: cambio { ×|÷ cambio }
// cambio: − cambio | potencia        potencia: átomo [ ^ cambio ]
// Un árbol es un texto o una lista [signo, hijo, hijo?]. Si está mal escrita, null.

const simbolosDe = texto => texto.toLowerCase().replaceAll('*', '×').replaceAll('/', '÷').replaceAll('-', '−').match(/\d+|\S/g) ?? [];

function analizar(texto) {
	const s = simbolosDe(texto);
	let i = 0;
	const exigir = ok => { if (!ok) { throw new SyntaxError(); } };
	const cadena = (signos, siguiente) => () => {
		let arbol = siguiente();
		while (signos.includes(s[i])) {
			arbol = [s[i++], arbol, siguiente()];
		}
		return arbol;
	};
	const atomo = () => {
		if (s[i] === '(') {
			i++;
			const dentro = suma();
			exigir(s[i++] === ')');
			return dentro;
		}
		exigir(/^[\da-z]+$/.test(s[i] ?? ''));
		return s[i++];
	};
	const potencia = () => {
		const base = atomo();
		return s[i] === '^' ? [s[i++], base, cambio()] : base;
	};
	const cambio = () => (s[i] === '−' ? (i++, ['~', cambio()]) : potencia());
	const suma = cadena(['+', '−'], cadena(['×', '÷'], cambio));
	try {
		const arbol = suma();
		exigir(i === s.length);
		return arbol;
	}
	catch (error) {
		if (error instanceof SyntaxError) { return null; }
		throw error;
	}
}

/** La postfija se lee desde el final: ahí está la raíz, y delante su hijo derecho. */
function analizarPostfija(texto) {
	const s = simbolosDe(texto);
	const leer = () => {
		const v = s.pop();
		if (v === undefined) { throw new SyntaxError(); }
		if (/^[\da-z]+$/.test(v)) { return v; }
		const der = leer();
		return v === '~' ? [v, der] : [v, leer(), der];
	};
	try {
		const arbol = leer();
		return s.length === 0 ? arbol : null;
	}
	catch { return null; }
}

const analizadorDe = { postfija: analizarPostfija, infija: analizar };
const comoLista = n => (n.der ? [n.v, ...(n.izq ? [comoLista(n.izq)] : []), comoLista(n.der)] : n.v);
const enPostfija = a => (Array.isArray(a) ? [...a.slice(1).map(enPostfija), a[0]].join(' ') : a);
const enPrefija = a => (Array.isArray(a) ? [a[0], ...a.slice(1).map(enPrefija)].join(' ') : a);

/** Con decimales corrientes: basta para comparar con tolerancia. */
function valorDe(a, variables) {
	if (!Array.isArray(a)) { return /\d/.test(a) ? Number(a) : variables[a]; }
	const [x, y] = a.slice(1).map(h => valorDe(h, variables));
	return { '+': x + y, '−': x - y, '×': x * y, '÷': x / y, '^': x ** y, '~': -x }[a[0]];
}

/** ¿Hay que dividir entre cero en alguna parte? Un cero elevado a un número negativo también cuenta. */
function divideEntreCero(a, variables) {
	if (!Array.isArray(a)) { return false; }
	const hijos = a.slice(1);
	if (hijos.some(h => divideEntreCero(h, variables))) { return true; }
	const [x, y] = hijos.map(h => valorDe(h, variables));
	const esCero = v => Math.abs(v) < 1e-9;
	return (a[0] === '÷' && esCero(y)) || (a[0] === '^' && esCero(x) && y < 0);
}

/** La infija sin cada una de sus parejas de paréntesis, salvo las que separan dos signos seguidos. */
function sinUnaPareja(infija) {
	const s = infija.split(' ');
	return s.flatMap((v, abre) => {
		if (v !== '(' || s[abre + 1] === '−') { return []; }
		let dentro = 0;
		const cierra = s.findIndex((t, i) => i >= abre && (dentro += t === '(' ? 1 : t === ')' ? -1 : 0) === 0);
		return [s.filter((_, i) => i !== abre && i !== cierra).join(' ')];
	});
}

const nuevaSesion = variante => new Sesion(expresion, { variante });
const claves = sesion => sesion.traza.map(c => c.clave);

/** Símbolos al azar: casi siempre mal escritos, y a veces bien. */
function revolver(azar, signos) {
	return Array.from({ length: azar.entre(1, 8) }, () => azar.elegir([...signos, 'a', '4', '7', 'b'])).join(' ');
}

for (const variante of VARIANTES) {
	const analizar = analizadorDe[variante];

	test(`${variante}: el árbol es el que dice la gramática`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let vistos = 0;
			alAzar(expresion, variante, { semilla, revisar({ modelo }, contexto, nombre, args) {
				if (nombre === 'construir') {
					vistos++;
					assert.ok(modelo.raiz, contexto);
					assert.deepEqual(comoLista(modelo.raiz), analizar(args.expresion), contexto);
					assert.deepEqual([modelo.pila.length, modelo.signos.length, modelo.montaje], [1, 0, null], contexto);
				}
			} });
			assert.ok(vistos > 5);
		}
	});

	test(`${variante}: evaluar da el valor de la expresión`, () => {
		let hechas = 0;
		for (let semilla = 100; semilla < 100 + SEMILLAS; semilla++) {
			let arbol = null;
			let variables = {};
			alAzar(expresion, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'construir') { arbol = analizar(args.expresion); variables = {}; }
				if (nombre === 'asignar' && arbol) { variables[args.variable] = args.valor; }
				if (nombre !== 'evaluar' || !arbol) { return; }
				const { modelo } = sesion;
				const ultima = claves(sesion).at(-1);
				const bueno = valorDe(arbol, variables);
				if (ultima.startsWith('evaluar.fin')) {
					assert.ok(!divideEntreCero(arbol, variables), contexto);
					const { n, d } = modelo.valores[modelo.raiz.id];
					assert.ok(Math.abs(n / d - bueno) <= 1e-7 * Math.max(1, Math.abs(bueno)), `${contexto}: ${n / d}, y no ${bueno}`);
					hechas++;
				}
				else if (ultima === 'evaluar.sinValor') {
					assert.ok(enPostfija(arbol).match(/[a-z]/g).some(l => !(l in variables)), contexto);
				}
				else if (ultima === 'evaluar.cero') {
					assert.ok(divideEntreCero(arbol, variables), contexto);
				}
				else {
					assert.ok(['evaluar.potencia', 'evaluar.enorme', 'evaluar.hoja'].includes(ultima), `${contexto}: ${ultima}`);
				}
			} });
		}
		assert.ok(hechas > 40, `solo ${hechas}`);
	});

	test(`${variante}: las tres notaciones vuelven a dar el mismo árbol`, () => {
		for (let semilla = 200; semilla < 200 + SEMILLAS; semilla++) {
			alAzar(expresion, variante, { semilla, revisar(sesion, contexto, nombre) {
				if (nombre !== 'notaciones' || !sesion.modelo.raiz) { return; }
				const arbol = comoLista(sesion.modelo.raiz);
				const fila = notacion => [...sesion.traza.at(-1).figura.piezas.values()]
					.filter(p => p.clave.startsWith(`notas/${notacion}-`)).sort((p, q) => p.x - q.x).map(p => p.texto).join(' ');
				assert.equal(fila('prefija'), enPrefija(arbol), contexto);
				assert.equal(fila('postfija'), enPostfija(arbol), contexto);
				assert.deepEqual(analizadorDe.infija(fila('infija')), arbol, `${contexto}: ${fila('infija')}`);
				sinUnaPareja(fila('infija')).forEach(otra => assert.notDeepEqual(analizadorDe.infija(otra), arbol, `${contexto}: sobran paréntesis en ${fila('infija')}`));
			} });
		}
	});

	test(`${variante}: se rechaza lo mal escrito y nada más`, () => {
		const signos = variante === 'infija' ? ['(', ')', '+', '−', '×', '^'] : ['+', '−', '~', '×'];
		let malas = 0;
		let buenas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const azar = crearAzar(semilla * 31);
			const sesion = nuevaSesion(variante);
			for (let k = 0; k < 60; k++) {
				const escrita = revolver(azar, signos);
				sesion.ejecutar('construir', { expresion: escrita });
				const arbol = analizar(escrita);
				assert.equal(sesion.modelo.detenida, arbol === null, escrita);
				assert.deepEqual(sesion.modelo.raiz && comoLista(sesion.modelo.raiz), arbol, escrita);
				if (arbol) { buenas++; } else { malas++; }
			}
		}
		assert.ok(malas > 200 && buenas > 20, `${malas} malas y ${buenas} buenas`);
	});

	test(`${variante}: ningún hijo se calcula después que su padre`, () => {
		for (let semilla = 300; semilla < 300 + SEMILLAS; semilla++) {
			alAzar(expresion, variante, { semilla, revisar({ traza }, contexto, nombre) {
				if (nombre !== 'evaluar') { return; }
				const orden = traza.filter(c => /evaluar\.(cuenta|unico|justo|redondeado)$/.test(c.clave)).map(c => c.datos.signo.id);
				assert.equal(new Set(orden).size, orden.length, contexto);
				const enlaces = [...traza[0].figura.piezas.values()].filter(p => p.tipo === 'arista');
				enlaces.filter(e => orden.includes(e.de) && orden.includes(e.a)).forEach(e => assert.ok(orden.indexOf(e.a) < orden.indexOf(e.de), contexto));
			} });
		}
	});
}

test('casos de libro', () => {
	const valor = (variante, escrita) => {
		const sesion = nuevaSesion(variante);
		sesion.ejecutar('construir', { expresion: escrita });
		sesion.ejecutar('evaluar');
		return sesion.modelo.valores[sesion.modelo.raiz.id]?.v ?? claves(sesion).at(-1);
	};
	assert.equal(valor('infija', '9 - 4 - 2'), '3');
	assert.equal(valor('infija', '2 ^ 3 ^ 2'), '512');
	assert.equal(valor('infija', '-2 ^ 2'), '−4');
	assert.equal(valor('infija', '(-2) ^ 2'), '4');
	assert.equal(valor('infija', '2 ^ -1 * 4'), '2');
	assert.equal(valor('infija', '1 / 3 * 3'), '1');
	assert.equal(valor('postfija', '5 3 -'), '2');
	assert.equal(valor('postfija', '5 3 ~ -'), '8');
	assert.equal(valor('postfija', '8 4 4 - /'), 'evaluar.cero');
	assert.equal(valor('postfija', '0 1 ~ ^'), 'evaluar.cero');
	assert.equal(valor('postfija', '4 1 2 / ^'), 'evaluar.potencia');
	assert.equal(valor('postfija', '99 99 ^'), 'evaluar.enorme');
});

test('una expresión demasiado larga no toca el árbol que había', () => {
	const sesion = nuevaSesion('postfija');
	sesion.ejecutar('construir', { expresion: '1 2 +' });
	sesion.ejecutar('construir', { expresion: Array(MAXIMO + 1).fill('1').join(' ') });
	assert.deepEqual(claves(sesion), ['larga']);
	assert.deepEqual(comoLista(sesion.modelo.raiz), ['+', '1', '2']);
});

test('mientras se construye se dibujan los enlaces que existen', () => {
	for (const variante of VARIANTES) {
		for (let semilla = 400; semilla < 400 + SEMILLAS; semilla++) {
			alAzar(expresion, variante, { semilla, operaciones: 15, revisar({ traza }, contexto, nombre) {
				if (nombre !== 'construir') { return; }
				let antes = 0;
				for (const { clave, figura } of traza) {
					const enlaces = [...figura.piezas.values()].filter(p => p.tipo === 'arista' && !p.clave.startsWith('pila[')).length;
					const suma = { 'toma.dos': 2, 'toma.derecho': 1, 'toma.izquierdo': 1, 'toma.unico': 1 }[clave] ?? 0;
					assert.equal(enlaces, antes + suma, `${contexto}, ${clave}`);
					antes = enlaces;
				}
			} });
		}
	}
});

test('cada pregunta tiene una sola respuesta correcta', () => {
	let hechas = 0;
	for (const variante of VARIANTES) {
		for (let semilla = 500; semilla < 500 + SEMILLAS; semilla++) {
			alAzar(expresion, variante, { semilla, revisar({ traza }, contexto) {
				traza.filter(c => c.clave === 'evaluar.cuenta' && c.respuesta).forEach(({ respuesta: { correcta, opciones }, datos }) => {
					hechas++;
					assert.equal(opciones[correcta], rellenar('{cuenta}', datos), contexto);
				});
			} });
		}
	}
	assert.ok(hechas > 20);
});
