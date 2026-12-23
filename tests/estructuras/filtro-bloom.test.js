import test from 'node:test';
import assert from 'node:assert/strict';
import filtro from '../../sitio/app/estructuras/conjuntos/filtro-bloom/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
const SEMILLAS = 20;

// ---- Referencia: las cuentas con números enteros completos ----------------------

function cuenta(palabra, base) {
	const total = [...palabra].reduce((s, letra, i) => s + BigInt(ALFABETO.indexOf(letra) + 1) * BigInt(base) ** BigInt(palabra.length - 1 - i), 0n);
	return Number(total % 1009n);
}

/** ¿Pasando de salto en salto se visitan todas las posiciones? Entonces ninguna se repite. */
function recorreTodo(salto, tamano) {
	return new Set(Array.from({ length: tamano }, (_, i) => i * salto % tamano)).size === tamano;
}

function posicionesDe(palabra, { tamano, funciones }) {
	const inicio = cuenta(palabra, 31) % tamano;
	const candidatos = Array.from({ length: tamano - 1 }, (_, i) => 1 + (cuenta(palabra, 17) + i) % (tamano - 1));
	const salto = candidatos.find(s => recorreTodo(s, tamano));
	const salida = [inicio];
	while (salida.length < funciones) {
		salida.push((salida.at(-1) + salto) % tamano);
	}
	return salida;
}

/** Los contadores que tocarían, sumando desde cero todas las palabras de una lista. */
function contadoresDe(palabras, parametros) {
	const total = Array(parametros.tamano).fill(0);
	palabras.forEach(p => posicionesDe(p, parametros).forEach(i => total[i]++));
	return total;
}

function hacer(variante, acciones, parametros = {}) {
	const sesion = new Sesion(filtro, { variante, parametros });
	const pasos = [];
	for (const [nombre, valor] of acciones) {
		sesion.ejecutar(nombre, { valor });
		pasos.push(...sesion.traza);
	}
	return { sesion, modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}
const con = (operacion, palabras) => palabras.split(' ').map(p => [operacion, p]);

/** La respuesta de una consulta, leída de sus pasos: ¿ha dicho «puede que sí»? */
const dijoQuiza = traza => !/\.cero$|falsoNegativo$/.test(traza.at(-1).clave);

// ---- Clásico -------------------------------------------------------------------

test('clásico: nunca niega una palabra añadida y los bits son los de la referencia', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let anadidas = new Set();
		alAzar(filtro, 'clasico', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			const { parametros, modelo, traza } = sesion;
			if (nombre === 'vaciar') { anadidas = new Set(); }
			const nuevas = nombre === 'anadir' ? [args.valor] : nombre === 'cargar' ? args.palabras.split(' ') : [];
			nuevas.forEach(p => anadidas.size < 12 && anadidas.add(p));

			const bits = contadoresDe(anadidas, parametros).map(n => (n > 0 ? 1 : 0));
			assert.deepEqual(modelo.casillas, bits, contexto);
			assert.deepEqual(modelo.palabras.map(d => d.v), [...anadidas], contexto);
			if (nombre === 'consultar') {
				const esperado = posicionesDe(args.valor, parametros).every(i => bits[i] === 1);
				assert.equal(dijoQuiza(traza), esperado, contexto);
				assert.ok(esperado || !anadidas.has(args.valor), `${contexto}: falso negativo`);
				const final = traza.at(-1).clave;
				assert.equal(final === 'consultar.acierto', anadidas.has(args.valor), contexto);
				assert.equal(final === 'consultar.falso', esperado && !anadidas.has(args.valor), contexto);
			}
		} });
	}
});

test('clásico: quitar nunca cambia nada', () => {
	const palabras = 'gato perro luna llave';
	for (const palabra of ['gato', 'voz', 'coco']) {
		const antes = hacer('clasico', con('anadir', palabras)).modelo;
		const { modelo, claves } = hacer('clasico', [...con('anadir', palabras), ['quitar', palabra]]);
		assert.deepEqual(modelo.casillas, antes.casillas);
		assert.match(claves.at(-1), /^quitar\.(noEsta|compartida|sinSaber)$/);
	}
});

test('clásico: quien aparece como dueño de un 1 pasó de verdad por ahí', () => {
	const { modelo, pasos } = hacer('clasico', [...con('anadir', 'gato perro luna'), ['consultar', 'voz']]);
	assert.equal(pasos.at(-1).clave, 'consultar.falso');
	assert.equal(modelo.origen.length, 3);
	for (const { palabra, posicion } of modelo.origen) {
		assert.ok(posicionesDe(palabra.v, { tamano: 16, funciones: 3 }).includes(posicion));
	}
});

test('una consulta se para en el primer 0', () => {
	const { pasos } = hacer('clasico', [...con('anadir', 'gato perro luna'), ['consultar', 'coco']]);
	const consulta = pasos.slice(-4);
	assert.deepEqual(consulta.map(p => p.clave), ['calcular', 'mirar.bit.primera', 'mirar.bit.otra', 'mirar.bit.cero']);
	const vacio = hacer('clasico', [['consultar', 'coco']]);
	assert.equal(vacio.pasos.at(-1).cuenta.accesos, 1);
});

// ---- Las funciones -------------------------------------------------------------

test('las funciones no repiten posición con ningún tamaño', () => {
	for (let tamano = 8; tamano <= 24; tamano++) {
		for (const palabra of ['a', 'ñ', 'gato', 'zzzzzzzz', 'piedra']) {
			const { modelo } = hacer('clasico', [['anadir', palabra]], { tamano, funciones: 6 });
			assert.equal(modelo.casillas.filter(Boolean).length, 6, `${palabra} con ${tamano}`);
			assert.deepEqual(modelo.posicionesDe(palabra), posicionesDe(palabra, { tamano, funciones: 6 }), `${palabra} con ${tamano}`);
		}
	}
});

test('los falsos positivos que se anuncian se parecen a los que hay', () => {
	// Palabras inventadas: todas las de tres letras con una vocal en medio.
	const consonantes = [...'bcdfglmnprstvz'];
	const muchas = consonantes.flatMap(a => [...'aeiou'].flatMap(v => consonantes.map(b => a + v + b)));
	for (const funciones of [1, 2, 3, 4]) {
		const { modelo } = hacer('clasico', con('anadir', 'gato perro luna casa'), { tamano: 23, funciones });
		const falsos = muchas.filter(p => modelo.posicionesDe(p).every(i => modelo.casillas[i] === 1)).length;
		const real = 100 * falsos / muchas.length;
		assert.ok(Math.abs(real - Number(String(modelo.falsos).replace(/\D/g, ''))) < 7, `con ${funciones} funciones se anuncian ${modelo.falsos} y hay ${real}`);
	}
});

// ---- Con contadores ------------------------------------------------------------

test('contadores: cada uno cuenta las palabras que pasan por él', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let lista = [];
		let enTope = new Set();
		let fiable = true;
		alAzar(filtro, 'contadores', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { parametros, modelo, traza } = sesion;
			const aceptada = !['lleno', 'quitar.noEsta'].includes(traza.at(-1).clave);
			if (nombre === 'vaciar') { lista = []; enTope = new Set(); fiable = true; }
			if (nombre === 'anadir' && aceptada) { lista.push(args.valor); }
			if (nombre === 'quitar' && aceptada) {
				const donde = lista.indexOf(args.valor);
				if (donde >= 0) { lista.splice(donde, 1); }
				else { fiable = false; }
			}
			assert.deepEqual(modelo.palabras.map(d => d.v), lista, contexto);
			assert.ok(modelo.casillas.every(c => c >= 0 && c <= parametros.tope), `${contexto}: contador fuera de sus límites`);
			modelo.casillas.forEach((c, i) => c === parametros.tope && enTope.add(i));
			enTope.forEach(i => assert.equal(modelo.casillas[i], parametros.tope, `${contexto}: el ${i} ha bajado del tope`));
			if (!fiable) {
				return;
			}
			contadoresDe(lista, parametros).forEach((n, i) => assert.equal(modelo.casillas[i], enTope.has(i) ? parametros.tope : n, `${contexto}: posición ${i}`));
			if (nombre === 'consultar') {
				assert.ok(dijoQuiza(traza) || !lista.includes(args.valor), `${contexto}: falso negativo`);
			}
			if (nombre === 'quitar') {
				assert.ok(aceptada || !lista.includes(args.valor), `${contexto}: no ha dejado quitar una que está`);
			}
		} });
	}
});

test('contadores: quitar una deja a la que comparte posición con ella', () => {
	const { modelo, claves } = hacer('contadores', [...con('anadir', 'gato llave'), ['quitar', 'gato'], ['consultar', 'llave']]);
	assert.ok(claves.includes('restar.compartida'));
	assert.equal(claves.at(-1), 'consultar.acierto');
	assert.deepEqual(modelo.casillas, contadoresDe(['llave'], { tamano: 16, funciones: 3 }));
});

test('contadores: quitar lo que nunca se añadió crea falsos negativos', () => {
	const { claves, pasos } = hacer('contadores', [...con('anadir', 'gato perro luna'), ['quitar', 'voz'], ...con('consultar', 'gato perro luna')]);
	assert.ok(claves.includes('quitar.indebida'));
	assert.deepEqual(pasos.find(p => p.clave === 'quitar.negadas').datos.negadas.texto, 'gato, perro y luna');
	assert.equal(claves.filter(c => c === 'mirar.falsoNegativo').length, 3);
});

test('contadores: el que llega al tope ni sube ni baja', () => {
	const { modelo } = hacer('contadores', [...con('anadir', 'perro pan vino voz'), ...con('quitar', 'perro pan vino voz')], { tope: 3 });
	assert.deepEqual(modelo.casillas.map((c, i) => [c, i]).filter(([c]) => c > 0), [[3, 14]]);
	const conMas = hacer('contadores', [...con('anadir', 'perro pan vino voz'), ...con('quitar', 'perro pan vino voz')], { tope: 15 });
	assert.ok(conMas.modelo.casillas.every(c => c === 0));
});

test('contadores: añadida dos veces, hay que quitarla dos veces', () => {
	const { claves } = hacer('contadores', [...con('anadir', 'sol sol'), ['quitar', 'sol'], ['consultar', 'sol'], ['quitar', 'sol'], ['consultar', 'sol']]);
	assert.ok(claves.includes('quitar.quedaOtra'), 'tras quitarla una vez, todavía está');
	assert.ok(claves.includes('consultar.acierto'));
	assert.equal(claves.filter(c => c === 'quitar.ultima').length, 1);
	assert.equal(claves.at(-1), 'mirar.contador.cero');
});

test('contadores: quitar algo que cae en un contador en su tope no cambia nada', () => {
	const veces = n => Array(n).fill('sol').join(' ');
	const { modelo, claves } = hacer('contadores', [...con('anadir', veces(3)), ...con('quitar', veces(4))], { funciones: 1, tope: 3 });
	assert.ok(claves.includes('sumar.llega'));
	assert.equal(claves.at(-1), 'quitar.sinEfecto');
	assert.deepEqual(modelo.casillas.filter(Boolean), [3]);
});

test('con una sola función también se llega a responder «puede que sí»', () => {
	for (const variante of ['clasico', 'contadores']) {
		const { claves } = hacer(variante, [['anadir', 'gato'], ['consultar', 'gato']], { funciones: 1 });
		assert.deepEqual(claves.slice(-2), ['consultar.quiza', 'consultar.acierto']);
	}
});
