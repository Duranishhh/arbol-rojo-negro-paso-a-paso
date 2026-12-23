import test from 'node:test';
import assert from 'node:assert/strict';
import arregloBits from '../../sitio/app/estructuras/arreglos/arreglo-bits/index.js';
import textos from '../../sitio/app/estructuras/arreglos/arreglo-bits/textos.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const TODOS = Array.from({ length: 32 }, (_, n) => n);

// Los otros conjuntos, escritos a mano en vez de calculados.
const OTROS = {
	primos: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31],
	pares: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
	tercios: [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30]
};

/** Lee el conjunto escribiendo cada byte en binario, sin las cuentas del modelo. */
function leer(bytes) {
	const tira = bytes.map(b => b.toString(2).padStart(8, '0').split('').reverse().join('')).join('');
	return TODOS.filter(n => tira[n] === '1');
}

const ordenados = conjunto => [...conjunto].sort((a, b) => a - b);

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(arregloBits, { variante: 'conjunto', parametros });
	const pasos = [];
	for (const [nombre, args = {}] of acciones) {
		sesion.ejecutar(nombre, args);
		pasos.push(...sesion.traza);
	}
	return { sesion, pasos, claves: pasos.map(p => p.clave), dentro: () => leer(sesion.modelo.bytes) };
}
const anadir = (...valores) => valores.map(valor => ['anadir', { valor }]);

test('se comporta como un conjunto de verdad', () => {
	for (const otro of Object.keys(OTROS)) {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let esperado = new Set();
			alAzar(arregloBits, 'conjunto', { semilla, operaciones: 60, parametros: { otro }, revisar(sesion, contexto, nombre, args) {
				const ultimo = sesion.traza.at(-1);
				const antes = new Set(esperado);
				switch (nombre) {
					case 'anadir': esperado.add(args.valor); break;
					case 'quitar': esperado.delete(args.valor); break;
					case 'vaciar': esperado.clear(); break;
					case 'unir': OTROS[otro].forEach(n => esperado.add(n)); break;
					case 'intersecar': esperado = new Set(OTROS[otro].filter(n => esperado.has(n))); break;
					case 'consultar': assert.equal(ultimo.clave, esperado.has(args.valor) ? 'consultar.si' : 'consultar.no', contexto); break;
					case 'cardinal': assert.equal(Number(ultimo.datos.llevamos.texto), esperado.size, contexto); break;
					case 'hueco': {
						const falta = TODOS.find(n => !esperado.has(n));
						assert.equal(ultimo.clave === 'hueco.ninguno' ? undefined : Number(ultimo.datos.valor.texto), falta, contexto);
						break;
					}
				}
				if (nombre === 'anadir' || nombre === 'quitar') {
					const cambia = antes.size !== esperado.size;
					assert.equal(ultimo.clave, `${nombre}.${cambia ? 'guardar' : 'igual'}`, contexto);
				}
				assert.deepEqual(leer(sesion.modelo.bytes), ordenados(esperado), contexto);
			} });
		}
	}
});

test('cada número tiene su bit: el 13 es el bit 5 del byte 1', () => {
	const { sesion, pasos } = hacer(anadir(13));
	assert.deepEqual(sesion.modelo.bytes, [0, 32, 0, 0]);
	assert.equal(pasos[0].datos.byte.texto, '1');
	assert.equal(pasos[0].datos.bit.texto, '5');
	for (const n of TODOS) {
		const { dentro } = hacer(anadir(n));
		assert.deepEqual(dentro(), [n]);
	}
});

test('las preguntas de cuántos unos salen aciertan', () => {
	for (const operacion of ['unir', 'intersecar']) {
		const { pasos, sesion } = hacer([...anadir(2, 4, 8, 9, 11, 16, 25, 29), [operacion]]);
		const preguntas = pasos.filter(p => p.clave.startsWith(`${operacion}.byte`));
		assert.equal(preguntas.length, 4);
		preguntas.forEach(({ respuesta }, i) => {
			const unos = sesion.modelo.bytes[i].toString(2).replaceAll('0', '').length;
			assert.equal(respuesta.opciones[respuesta.correcta], String(unos));
		});
	}
});

test('al añadir y al quitar, solo una de las opciones es cierta', () => {
	const encendido = (byte, bit) => Math.floor(byte / 2 ** bit) % 2 === 1;
	const esCierta = {
		'Se enciende el bit {bit}': (antes, queda) => !encendido(antes, 5) && encendido(queda, 5),
		'Se apaga el bit {bit}': (antes, queda) => encendido(antes, 5) && !encendido(queda, 5),
		'Igual que estaba': (antes, queda) => antes === queda
	};
	// El byte 1 vacío, solo con el 13, con todos menos el 13 y lleno.
	for (const numeros of [[], [13], [8, 9, 10, 11, 12, 14, 15], [8, 9, 10, 11, 12, 13, 14, 15]]) {
		for (const operacion of ['anadir', 'quitar']) {
			const antes = hacer(anadir(...numeros)).sesion.modelo.bytes[1];
			const { sesion } = hacer([...anadir(...numeros), [operacion, { valor: 13 }]]);
			const queda = sesion.modelo.bytes[1];
			const { clave, respuesta } = sesion.traza.at(-2);
			const correcta = respuesta.correcta ?? respuesta;
			textos[clave].pregunta.opciones.forEach((opcion, i) => {
				assert.equal(esCierta[opcion](antes, queda), i === correcta, `${operacion} con ${numeros}: ${opcion}`);
			});
		}
	}
});

test('la máscara no toca a los vecinos del byte', () => {
	const { dentro } = hacer([...anadir(8, 9, 10, 11, 12, 13, 14, 15), ['quitar', { valor: 11 }]]);
	assert.deepEqual(dentro(), [8, 9, 10, 12, 13, 14, 15]);
	const { dentro: otra } = hacer([...anadir(0, 7, 24, 31), ['quitar', { valor: 7 }], ['quitar', { valor: 24 }]]);
	assert.deepEqual(otra(), [0, 31]);
});

test('añadir dos veces o quitar lo que no está deja todo igual', () => {
	const { claves, dentro } = hacer([...anadir(20, 20), ['quitar', { valor: 21 }]]);
	assert.equal(claves.filter(c => c === 'anadir.igual').length, 1);
	assert.equal(claves.at(-1), 'quitar.igual');
	assert.deepEqual(dentro(), [20]);
});

test('unir e intersecar cuestan cuatro operaciones, haya lo que haya', () => {
	for (const numeros of [[], [5], TODOS]) {
		for (const operacion of ['unir', 'intersecar']) {
			const { pasos } = hacer([...anadir(...numeros), [operacion]]);
			assert.equal(pasos.at(-1).cuenta.logicas, 4);
		}
	}
});

test('el primer hueco salta los bytes llenos y avisa si no hay ninguno', () => {
	assert.deepEqual(hacer([...anadir(...TODOS.slice(0, 16)), ['hueco']]).claves.slice(-4), ['hueco.lleno', 'hueco.lleno', 'hueco.hay', 'hueco.bit']);
	assert.equal(hacer([...anadir(...TODOS), ['hueco']]).claves.at(-1), 'hueco.ninguno');
	assert.equal(hacer([['hueco']]).pasos.at(-1).datos.valor.texto, '0');
});
