import test from 'node:test';
import assert from 'node:assert/strict';
import conteo from '../../sitio/app/estructuras/conjuntos/conteo-minimo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
const SEMILLAS = 20;
const MULTIPLICADORES = [31n, 17n, 7n, 43n];

// ---- Referencia: llegadas en un Map y tablas rehechas desde cero ------------------

/** La casilla de una palabra en una fila, con las cuentas en números enteros completos. */
function casillaDe(palabra, fila, columnas) {
	const total = [...palabra].reduce((s, letra, i) => s + BigInt(ALFABETO.indexOf(letra) + 1) * MULTIPLICADORES[fila] ** BigInt(palabra.length - 1 - i), 0n);
	return Number(total % 1009n) % columnas;
}

/** Repite una a una todas las llegadas, en su orden. */
function tablaDe(orden, { filas, columnas }, conservador) {
	const tabla = Array.from({ length: filas }, () => Array(columnas).fill(0));
	for (const palabra of orden) {
		const casillas = tabla.map((_, f) => casillaDe(palabra, f, columnas));
		const menor = Math.min(...casillas.map((c, f) => tabla[f][c]));
		casillas.forEach((c, f) => {
			if (!conservador || tabla[f][c] === menor) {
				tabla[f][c]++;
			}
		});
	}
	return tabla;
}

const responde = (tabla, palabra) => Math.min(...tabla.map((fila, f) => fila[casillaDe(palabra, f, fila.length)]));

function contar(orden) {
	const veces = new Map();
	orden.forEach(p => veces.set(p, (veces.get(p) || 0) + 1));
	return veces;
}

/** 'gato 2 sol' son las llegadas gato, gato, sol. */
function desplegar(escrito) {
	return [...escrito.matchAll(/([a-zñ]+)(?:[ ,]+(\d+))?/g)].flatMap(([, palabra, veces]) => Array(Number(veces || 1)).fill(palabra));
}

const caben = orden => contar(orden).size <= 8 && orden.length <= 99;

/** Lo que tiene que aceptar una operación: en «cargar», palabra a palabra hasta que una no quepa. */
function aceptadas(orden, nombre, args) {
	if (nombre === 'anadir') {
		return caben([...orden, args.valor]) ? [args.valor] : [];
	}
	if (nombre === 'juntar') {
		const nuevas = desplegar(args.palabras);
		return caben([...orden, ...nuevas]) ? nuevas : [];
	}
	const entran = [];
	for (const [trozo] of nombre === 'cargar' ? args.palabras.matchAll(/[a-zñ]+(?:[ ,]+\d+)?/g) : []) {
		const nuevas = desplegar(trozo);
		if (!caben([...orden, ...entran, ...nuevas])) {
			break;
		}
		entran.push(...nuevas);
	}
	return entran;
}

for (const variante of ['clasico', 'conservador']) {
	test(`${variante}: la tabla, las respuestas y la lista de verdad son las de la referencia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let orden = [];
			alAzar(conteo, variante, { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
				const { modelo, parametros, traza } = sesion;
				orden = nombre === 'vaciar' ? [] : [...orden, ...aceptadas(orden, nombre, args)];
				const veces = contar(orden);
				const tabla = tablaDe(orden, parametros, variante === 'conservador');
				assert.deepEqual(modelo.tabla, tabla, contexto);
				assert.deepEqual(modelo.llegadas.map(d => [d.v, d.veces]).sort(), [...veces].sort(), contexto);
				for (const [palabra, real] of veces) {
					assert.ok(responde(tabla, palabra) >= real, `${contexto}: ${palabra} se queda corta`);
				}
				if (nombre === 'estimar') {
					const real = veces.get(args.valor) || 0;
					const dice = responde(tabla, args.valor);
					const { clave, datos } = traza.at(-1);
					assert.equal(datos.dice.texto, String(dice), contexto);
					assert.equal(datos.real.texto, String(real), contexto);
					assert.equal(/exacta|mejor|cero/.test(clave), dice === real, contexto);
					const enClasico = responde(tablaDe(orden, parametros, false), args.valor);
					assert.equal(datos.clasico.texto, String(enClasico), contexto);
				}
			} });
		}
	});
}

// ---- Casos concretos -------------------------------------------------------------

function hacer(variante, acciones, parametros = {}) {
	const sesion = new Sesion(conteo, { variante, parametros });
	const pasos = [];
	for (const [nombre, args] of acciones) {
		sesion.ejecutar(nombre, args);
		pasos.push(...sesion.traza);
	}
	return { modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}
const cargar = palabras => ['cargar', { palabras }];
const estimar = valor => ['estimar', { valor }];

test('clásico: una respuesta es exacta solo si alguna de sus casillas no la comparte nadie', () => {
	const flujo = 'gato 3 perro 2 luna 4 sol mar 5 casa 2 pan queso 6';
	const { modelo } = hacer('clasico', [cargar(flujo)]);
	const palabras = [...contar(desplegar(flujo))];
	for (const [palabra, real] of palabras) {
		const sola = [0, 1, 2].some(f => palabras.every(([otra]) => otra === palabra || casillaDe(otra, f, 8) !== casillaDe(palabra, f, 8)));
		assert.equal(modelo.estimacion(palabra) === real, sola, palabra);
	}
});

test('clásico: el orden de las llegadas no importa', () => {
	const una = hacer('clasico', [cargar('gato 3 perro 2 luna sol 4')]).modelo;
	const otra = hacer('clasico', [cargar('sol 2 luna gato 2 sol 2 perro gato perro')]).modelo;
	assert.deepEqual(una.tabla, otra.tabla);
});

test('clásico: juntar dos tablas es como haber contado todo en una', () => {
	const juntas = hacer('clasico', [cargar('gato 3 perro 2 mar 4'), ['juntar', { palabras: 'gato 2 luna 5 perro' }]]);
	const seguidas = hacer('clasico', [cargar('gato 3 perro 2 mar 4 gato 2 luna 5 perro')]);
	assert.deepEqual(juntas.modelo.tabla, seguidas.modelo.tabla);
	assert.deepEqual(juntas.claves.slice(-3), ['juntar.otra', 'juntar.suma', 'juntar.fin']);
});

test('conservador: nunca marca más que el clásico, y a veces acierta donde aquel falla', () => {
	const flujo = 'gato 2 silla 4 coco 3 piedra 1';
	const clasico = hacer('clasico', [cargar(flujo), estimar('gato')]);
	const conservador = hacer('conservador', [cargar(flujo), estimar('gato')]);
	assert.equal(clasico.modelo.estimacion('gato'), 3);
	assert.equal(clasico.claves.at(-1), 'verdad.exceso');
	assert.equal(conservador.modelo.estimacion('gato'), 2);
	assert.equal(conservador.claves.at(-1), 'verdad.mejor');
	conservador.modelo.tabla.forEach((fila, f) => fila.forEach((n, c) => assert.ok(n <= clasico.modelo.tabla[f][c])));
});

test('conservador: sumar de golpe es lo mismo que sumar de una en una', () => {
	const golpe = hacer('conservador', [cargar('sol 5 barco 4 perro 3 gato 6')]).modelo;
	const poco = hacer('conservador', [cargar('sol 5 barco 4 perro 3'), ...Array(6).fill(['anadir', { valor: 'gato' }])]).modelo;
	assert.deepEqual(golpe.tabla, poco.tabla);
});

test('un contador a 0 es seguro y una palabra que no ha pasado puede parecer que sí', () => {
	const { claves, modelo } = hacer('clasico', [cargar('gato 3 uva 2 perro 4 luna'), estimar('mar'), estimar('silla')]);
	assert.ok(claves.includes('menor.cero'));
	assert.ok(claves.includes('verdad.cero'));
	assert.equal(claves.at(-1), 'verdad.fantasma');
	assert.equal(modelo.estimacion('silla'), 2);
	assert.equal(modelo.vecesDe('silla'), 0);
});

test('preguntar no cambia nada', () => {
	for (const variante of ['clasico', 'conservador']) {
		const flujo = cargar('gato 3 sol 2 perro 4 barco');
		const antes = hacer(variante, [flujo]).modelo;
		const { modelo } = hacer(variante, [flujo, estimar('gato'), estimar('mar'), ['comparar', {}]]);
		assert.deepEqual(modelo.tabla, antes.tabla);
	}
});

test('las palabras que se admiten no caen en la misma casilla de todas las filas más de lo que toca por azar', () => {
	const [campo] = conteo.variantes.clasico.operaciones.anadir.campos;
	const { modelo } = hacer('clasico', []);
	const letras = [...ALFABETO];
	const cortas = [...letras, ...letras.map(l => `a${l}`), ...letras.map(l => `z${l}`)];
	assert.ok(cortas.every(p => !campo.patron.test(p)), 'con una o dos letras, las filas dan casi la misma casilla');
	const palabras = letras.flatMap(a => letras.map(b => `${a}${b}o`));
	assert.ok(palabras.every(p => campo.patron.test(p)));
	const grupos = contar(palabras.map(p => modelo.columnasDe(p).join()));
	const parejas = [...grupos.values()].reduce((s, n) => s + n * (n - 1) / 2, 0);
	assert.ok(parejas / (palabras.length * (palabras.length - 1) / 2) < 2 / 8 ** 3);
});

test('comparar: solo se habla de «la más frecuente» si lo es ella sola y su respuesta se pasa', () => {
	const final = flujo => hacer('clasico', [cargar(flujo), ['comparar', {}]]).claves;
	assert.ok(final('pera 40 vino 20 barco 6 piedra 3 reloj 2 rana pato').includes('comparar.frecuente'));
	assert.ok(!final('pera 30 vino 30 barco 6 piedra 3 reloj 2 rana pato').includes('comparar.frecuente'));
});

test('juntar no cambia nada si las palabras de los dos no caben en el dibujo', () => {
	const flujo = cargar('gato perro luna sol mar casa');
	const { modelo, claves } = hacer('clasico', [flujo, ['juntar', { palabras: 'pan queso mesa' }]]);
	assert.equal(claves.at(-1), 'juntar.noCaben');
	assert.deepEqual(modelo.tabla, hacer('clasico', [flujo]).modelo.tabla);
});
