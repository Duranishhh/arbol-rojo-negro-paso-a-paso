import test from 'node:test';
import assert from 'node:assert/strict';
import distintos from '../../sitio/app/estructuras/conjuntos/contar-distintos/index.js';
import { HyperLogLog } from '../../sitio/app/estructuras/conjuntos/contar-distintos/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

// ---- Referencia: todo con cadenas de bits, sin trucos de máquina -------------------

const por = (a, b) => (a * b) % 2n ** 32n;
const mezclar = (h, corrido) => h ^ (h >> corrido);

/** Los 16 primeros bits de la mezcla, con enteros sin límite. */
function bitsDe(valor) {
	let h = por(BigInt(valor + 1), 0x9E3779B1n);
	h = por(mezclar(h, 15n), 0x85EBCA77n);
	h = por(mezclar(h, 13n), 0xC2B2AE3Dn);
	return h.toString(2).padStart(32, '0').slice(0, 16);
}

/** Cada registro, mirando la tira de bits como quien la lee en un papel. */
function registrosDe(valores, m) {
	const prefijo = [1, 2, 4, 8, 16, 32].indexOf(m);
	const registros = Array(m).fill(0);
	for (const valor of valores) {
		const bits = bitsDe(valor);
		const j = prefijo === 0 ? 0 : Number.parseInt(bits.slice(0, prefijo), 2);
		const resto = `${bits.slice(prefijo)}1`;
		registros[j] = Math.max(registros[j], resto.indexOf('1') + 1);
	}
	return registros;
}

const ALFA = { 8: 0.626, 16: 0.673, 32: 0.697 };

/** La fórmula tal y como está en los libros. */
function estimar(registros) {
	const m = registros.length;
	const bruta = ALFA[m] * m * m / registros.reduce((s, r) => s + 2 ** -r, 0);
	const vacios = registros.filter(r => r === 0).length;
	return Math.round(bruta <= 2.5 * m && vacios > 0 ? m * Math.log(m / vacios) : bruta);
}

// Los valores que elige el azar se leen del propio modelo; se comprueba aparte que crecen lo justo.
for (const variante of ['hyperloglog', 'record']) {
	test(`${variante}: los registros y las respuestas son los de la referencia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let antes = new Set();
			alAzar(distintos, variante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre, args) {
				const { modelo, traza } = sesion;
				const { m, vistos } = modelo;
				const lleno = traza.at(-1).clave === 'lleno';
				if (nombre === 'vaciar') {
					antes = new Set();
				}
				const nuevos = lleno ? 0 : nombre === 'anadir' ? Number(!antes.has(args.valor)) : nombre === 'cargar' ? args.cuantos : nombre === 'juntar' ? args.propios : 0;
				assert.equal(vistos.size, antes.size + nuevos, contexto);
				antes.forEach(v => assert.ok(vistos.has(v), contexto));
				assert.ok([...vistos].every(v => Number.isInteger(v) && v >= 0 && v <= 9999), contexto);
				assert.deepEqual(modelo.registros, registrosDe(vistos, m), contexto);
				if (nombre === 'estimar' && vistos.size > 0) {
					const esperado = m === 1 ? 2 ** (modelo.registros[0] - 1) : estimar(modelo.registros);
					assert.equal(traza.at(-1).datos.dice.texto, String(esperado), contexto);
					assert.equal(traza.at(-1).datos.real.texto, String(vistos.size), contexto);
				}
				antes = new Set(vistos);
			} });
		}
	});
}

// ---- Lo que promete --------------------------------------------------------------

function hacer(variante, acciones, parametros = {}) {
	const sesion = new Sesion(distintos, { variante, parametros });
	const pasos = [];
	for (const [nombre, args] of acciones) {
		sesion.ejecutar(nombre, args || {});
		pasos.push(...sesion.traza);
	}
	return { modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}
const anadir = (...valores) => valores.map(valor => ['anadir', { valor }]);

test('un valor repetido no cambia nada, vuelva una vez o cien', () => {
	const uno = hacer('hyperloglog', anadir(1, 2, 3, 4, 9, 19)).modelo;
	const cien = hacer('hyperloglog', [...anadir(1, 2, 3, 4, 9, 19, 4, 4, 19), ...Array(16).fill(['repetir'])]).modelo;
	assert.deepEqual(cien.registros, uno.registros);
	assert.equal(cien.vistos.size, 6);
	assert.equal(cien.llegadas, 9 * 1 + 16 * 6);
});

test('el orden de llegada no importa', () => {
	const valores = [5, 986, 42, 7777, 19, 357, 1234, 60];
	assert.deepEqual(hacer('hyperloglog', anadir(...valores)).modelo.registros, hacer('hyperloglog', anadir(...valores.reverse())).modelo.registros);
});

test('juntar es como haberlo visto todo, y los comunes no cuentan doble', () => {
	for (const registros of [8, 16, 32]) {
		for (const [propios, comunes] of [[60, 40], [0, 100], [100, 0]]) {
			const { modelo, pasos } = hacer('hyperloglog', [['cargar', { cuantos: 100 }], ['juntar', { propios, comunes }]], { registros });
			assert.equal(modelo.vistos.size, 100 + propios);
			assert.deepEqual(modelo.registros, registrosDe(modelo.vistos, registros));
			assert.equal(pasos.at(-1).clave, 'juntar.fin');
			if (propios === 0) {
				assert.equal(pasos.at(-2).datos.cambian.texto, '0');
			}
		}
	}
});

test('si todos los bits que quedan son 0, se apunta la posición siguiente a la última', () => {
	for (const [valor, registros] of [[9477, 8], [357, 16], [6961, 32]]) {
		const { modelo, claves } = hacer('hyperloglog', anadir(valor), { registros });
		assert.ok(claves.includes('racha.sinUnos'));
		assert.equal(Math.max(...modelo.registros), 16 - Math.log2(registros) + 1);
	}
});

test('con pocos valores la cuenta de los récords falla y la de los vacíos acierta', () => {
	const { pasos, claves } = hacer('hyperloglog', [...anadir(1, 2, 3, 4, 9), ['estimar']]);
	assert.equal(pasos.find(p => p.clave === 'estimar.bruta').datos.bruta.texto, '14');
	assert.ok(claves.includes('estimar.vacios'));
	assert.equal(claves.at(-1), 'estimar.clavada');
});

test('un valor con mucha suerte dispara un solo récord, pero apenas mueve los 16 registros', () => {
	const solo = hacer('record', [['cargar', { cuantos: 100 }], ...anadir(986), ['estimar']]).pasos.at(-1);
	const muchos = hacer('hyperloglog', [['cargar', { cuantos: 100 }], ...anadir(986), ['estimar']]).pasos.at(-1);
	assert.equal(solo.datos.dice.texto, '8192');
	assert.ok(Math.abs(Number(muchos.datos.dice.texto) - 101) < 30);
});

test('el error típico es el que se anuncia: 1,04 entre la raíz de los registros', () => {
	const azar = crearAzar(2024);
	for (const registros of [8, 16, 32]) {
		const modelo = new HyperLogLog();
		modelo.crear({ registros });
		const errores = Array.from({ length: 500 }, () => {
			const valores = new Set();
			while (valores.size < 600) {
				valores.add(azar.entero(10000));
			}
			return (estimar(modelo.registrosDe(valores)) - 600) / 600;
		});
		const tipico = Math.sqrt(errores.reduce((s, e) => s + e * e, 0) / errores.length);
		const anunciado = 1.04 / Math.sqrt(registros);
		assert.ok(tipico > anunciado * 0.8 && tipico < anunciado * 1.3, `con ${registros} registros: ${tipico} frente a ${anunciado}`);
	}
});

test('los bits parecen al azar: la mitad de unos en cada sitio', () => {
	for (let i = 0; i < 16; i++) {
		const unos = Array.from({ length: 10000 }, (_, v) => bitsDe(v)[i]).filter(b => b === '1').length;
		assert.ok(Math.abs(unos - 5000) < 200, `bit ${i}: ${unos}`);
	}
});

test('un solo récord: las columnas suman todos los valores y la más lejana es el récord', () => {
	const { modelo } = hacer('record', [['cargar', { cuantos: 700 }], ...anadir(3, 986)]);
	assert.equal(modelo.reparto.reduce((s, n) => s + n, 0), modelo.vistos.size);
	assert.equal(modelo.reparto.findLastIndex(n => n > 0) + 1, modelo.registros[0]);
});


test('cada pregunta con números ofrece tres opciones distintas, una de ellas la buena', () => {
	for (const registros of [8, 16, 32]) {
		const { pasos } = hacer('hyperloglog', anadir(...Array.from({ length: 300 }, (_, v) => v)), { registros });
		for (const { clave, datos, respuesta } of pasos.filter(p => ['registro', 'racha', 'racha.sinCeros'].includes(p.clave))) {
			const opciones = [datos.a, datos.b, datos.c].map(d => d.texto);
			assert.equal(new Set(opciones).size, 3, `${clave}: ${opciones}`);
			assert.equal(opciones[respuesta.correcta], (clave === 'registro' ? datos.j : datos.posicion).texto);
		}
	}
});

test('la cuenta que se enseña sale: media por registros por corrección', () => {
	for (const registros of [8, 16, 32]) {
		for (let cuantos = 1; cuantos <= 1000; cuantos += 37) {
			const { pasos } = hacer('hyperloglog', [['cargar', { cuantos }], ['estimar']], { registros });
			const leer = dato => Number(dato.texto.replace(',', '.'));
			const { armonica } = pasos.find(p => p.clave.startsWith('estimar.media')).datos;
			const { bruta } = pasos.find(p => p.clave === 'estimar.bruta').datos;
			assert.equal(Math.round(leer(armonica) * registros * ALFA[registros]), leer(bruta), `${registros} registros, ${cuantos} valores`);
		}
	}
});
