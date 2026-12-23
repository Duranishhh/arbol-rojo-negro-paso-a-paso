import test from 'node:test';
import assert from 'node:assert/strict';
import filtro from '../../sitio/app/estructuras/conjuntos/filtro-cuckoo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';

// ---- Referencia: las mismas cuentas con números enteros completos ---------------

function cuenta(palabra, base) {
	const total = [...palabra].reduce((s, letra, i) => s + BigInt(ALFABETO.indexOf(letra) + 1) * BigInt(base) ** BigInt(palabra.length - 1 - i), 0n);
	return Number(total % 10007n);
}

/** XOR hecho a mano: se cambia cada cifra en la que el segundo número tiene un 1. */
function cambiarCifras(numero, cambio) {
	let salida = 0;
	for (const peso of [1, 2, 4]) {
		const tiene = Math.floor(numero / peso) % 2;
		const cambia = Math.floor(cambio / peso) % 2;
		salida += peso * ((tiene + cambia) % 2);
	}
	return salida;
}

function situar(palabra, { cubetas, bits }) {
	const huella = 1 + cuenta(palabra, 37) % (2 ** bits - 1);
	const primera = cuenta(palabra, 31) % cubetas;
	return { huella, primera, segunda: cambiarCifras(primera, 1 + (5 * huella + 2) % (cubetas - 1)) };
}

/** Todo lo que el filtro sabe de una palabra: dos con el mismo texto son la misma para él. */
function rastro(palabra, parametros) {
	const { huella, primera, segunda } = situar(palabra, parametros);
	return `${huella}: ${Math.min(primera, segunda)} y ${Math.max(primera, segunda)}`;
}

const contar = lista => lista.reduce((mapa, x) => mapa.set(x, (mapa.get(x) || 0) + 1), new Map());

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(filtro, { variante: 'cuckoo', parametros });
	const pasos = [];
	for (const [nombre, valor] of acciones) {
		sesion.ejecutar(nombre, nombre === 'cargar' ? { palabras: valor } : { valor });
		pasos.push(...sesion.traza);
	}
	return { modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}
const con = (operacion, palabras) => palabras.split(' ').map(p => [operacion, p]);
const tabla = m => m.cubetas.map(c => c.map(d => d?.v ?? 0));

/** Qué responde el filtro, sin mirar la lista. */
const dijoQuiza = traza => traza.some(p => p.clave === 'mirar.esta');

// ---- Al azar -------------------------------------------------------------------

test('se comporta como una lista de huellas repetibles y nunca niega lo que está', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= 40; semilla++) {
		let lista = [];
		let huellas = new Map();
		let fiable = true;
		alAzar(filtro, 'cuckoo', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo, parametros, traza } = sesion;
			const final = traza.at(-1).clave;
			traza.forEach(p => vistas.add(p.clave));
			const sumar = (palabra, n) => huellas.set(rastro(palabra, parametros), (huellas.get(rastro(palabra, parametros)) || 0) + n);
			const guardadas = palabra => huellas.get(rastro(palabra, parametros)) || 0;

			if (nombre === 'vaciar') { lista = []; huellas = new Map(); fiable = true; }
			if (nombre === 'consultar') {
				assert.equal(dijoQuiza(traza), guardadas(args.valor) > 0, contexto);
				assert.ok(!fiable || !lista.includes(args.valor) || dijoQuiza(traza), `${contexto}: falso negativo`);
				assert.equal(final === 'consultar.falso', guardadas(args.valor) > 0 && !lista.includes(args.valor), contexto);
				assert.equal(final === 'mirar.falsoNegativo', guardadas(args.valor) === 0 && lista.includes(args.valor), contexto);
			}
			if (nombre === 'anadir') {
				if (final === 'anadir.fin') { lista.push(args.valor); sumar(args.valor, 1); }
				else { assert.ok(final === 'lleno' ? lista.length === 20 : final === 'anadir.noCabe', contexto); }
			}
			if (nombre === 'cargar') {
				const entran = traza.filter(p => /^cargar\.(palabra|echando)$/.test(p.clave)).length;
				const pedidas = args.palabras.split(' ');
				assert.equal(entran === pedidas.length, final === 'cargar.fin', contexto);
				pedidas.slice(0, entran).forEach(p => { lista.push(p); sumar(p, 1); });
			}
			if (nombre === 'quitar') {
				assert.equal(/noEsta|perdida/.test(final), guardadas(args.valor) === 0, contexto);
				if (guardadas(args.valor) > 0) {
					sumar(args.valor, -1);
					const donde = lista.indexOf(args.valor);
					if (donde >= 0) { lista.splice(donde, 1); }
					else { fiable = false; }
				}
			}

			assert.deepEqual(modelo.palabras.map(d => d.v), lista, contexto);
			assert.equal(modelo.cubetas.length, parametros.cubetas, contexto);
			assert.ok(modelo.cubetas.every(c => c.length === parametros.ranuras), contexto);
			// Cada huella, con la cubeta donde está y la otra, tiene que dar los mismos rastros.
			const enTabla = modelo.cubetas.flatMap((c, i) => c.filter(Boolean).map(({ v }) => {
				const otra = cambiarCifras(i, 1 + (5 * v + 2) % (parametros.cubetas - 1));
				return `${v}: ${Math.min(i, otra)} y ${Math.max(i, otra)}`;
			}));
			const esperadas = [...huellas].filter(([, n]) => n > 0).sort();
			assert.deepEqual([...contar(enTabla)].sort(), esperadas, contexto);
		} });
	}
	for (const clave of ['mudar.cabe', 'echar.otra', 'anadir.noCabe', 'quitar.dano', 'mirar.falsoNegativo']) {
		assert.ok(vistas.has(clave), `el azar no ha llegado a ${clave}`);
	}
});

// ---- Casos concretos -----------------------------------------------------------

test('de una cubeta se llega a la otra y se vuelve, y nunca son la misma', () => {
	for (const cubetas of [4, 8]) {
		for (const bits of [4, 6, 8]) {
			const { modelo } = hacer([['consultar', 'a']], { cubetas, bits });
			for (const palabra of ['a', 'ñ', 'gato', 'zzzzzzzz', 'piedra', 'sol', 'voz']) {
				const esperado = situar(palabra, { cubetas, bits });
				assert.deepEqual(modelo.situar(palabra), esperado);
				assert.notEqual(esperado.primera, esperado.segunda);
				assert.ok(esperado.segunda < cubetas);
				assert.ok(esperado.huella >= 1 && esperado.huella < 2 ** bits);
			}
		}
	}
});

test('una cadena de tres expulsiones no pierde ninguna huella', () => {
	const palabras = 'casa foca luna pan nido mesa mango queso';
	const { modelo, claves } = hacer([['cargar', palabras.slice(0, -6)], ['anadir', 'queso']]);
	assert.equal(claves.filter(c => c.startsWith('echar.')).length, 3);
	const esperadas = palabras.split(' ').map(p => situar(p, { cubetas: 8, bits: 6 }).huella).sort((a, b) => a - b);
	assert.deepEqual(modelo.guardadas.map(d => d.v).sort((a, b) => a - b), esperadas);
});

test('si no cabe, la tabla se queda exactamente como estaba', () => {
	for (const ranuras of [2, 3, 4]) {
		for (const tope of [2, 6, 10]) {
			const parametros = { ranuras, tope };
			const llenar = con('anadir', Array(2 * ranuras).fill('sol').join(' '));
			const antes = hacer([['anadir', 'gato'], ...llenar], parametros).modelo;
			assert.equal(antes.palabras.length, 2 * ranuras + 1);
			const { modelo, claves } = hacer([['anadir', 'gato'], ...llenar, ['anadir', 'sol']], parametros);
			assert.equal(claves.at(-1), 'anadir.noCabe');
			assert.equal(claves.filter(c => c.startsWith('echar.')).length, tope);
			assert.deepEqual(tabla(modelo), tabla(antes));
			assert.equal(modelo.palabras.length, antes.palabras.length);
		}
	}
});

test('quitar borra una sola copia', () => {
	const { claves, modelo } = hacer([...con('anadir', 'sol rana'), ['quitar', 'sol'], ['consultar', 'rana'], ['consultar', 'sol']]);
	assert.ok(claves.includes('quitar.gemela'));
	assert.ok(claves.includes('consultar.acierto'));
	assert.equal(claves.at(-1), 'consultar.falso');
	assert.equal(modelo.guardadas.length, 1);
});

test('quitar lo que nunca se añadió hace olvidar a otra', () => {
	const { claves } = hacer([['anadir', 'mesa'], ['quitar', 'voz'], ['consultar', 'mesa'], ['quitar', 'mesa']]);
	assert.deepEqual(claves.filter(c => /dano|falsoNegativo|perdida/.test(c)), ['quitar.dano', 'mirar.falsoNegativo', 'quitar.perdida']);
});

test('los falsos positivos que se anuncian se parecen a los que hay', () => {
	const consonantes = [...'bcdfglmnprstvz'];
	const muchas = consonantes.flatMap(a => [...'aeiou'].flatMap(v => consonantes.map(b => a + v + b)));
	for (const bits of [4, 6, 8]) {
		const { modelo } = hacer(con('anadir', 'gato perro luna casa queso lobo reloj uva'), { bits });
		const real = 100 * muchas.filter(p => modelo.copias(p).length > 0).length / muchas.length;
		const anunciado = Number(String(modelo.falsos).replace(/\D/g, ''));
		assert.ok(Math.abs(real - anunciado) < 6, `con ${bits} bits se anuncian ${modelo.falsos} y hay ${real}`);
	}
});
