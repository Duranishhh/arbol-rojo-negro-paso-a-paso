import test from 'node:test';
import assert from 'node:assert/strict';
import { crearAzar, sortear } from '../sitio/app/nucleo/azar.js';
import { Modelo } from '../sitio/app/nucleo/modelo.js';
import { definir, leerCampo, proponerCampo, numero, posicion, lista, opcion } from '../sitio/app/nucleo/definir.js';
import { trocear, rellenar, mostrar, resumir, enumerar } from '../sitio/app/nucleo/textos.js';
import { escribirAcciones, leerAcciones, cabe } from '../sitio/app/nucleo/enlace.js';
import { Sesion } from '../sitio/app/nucleo/sesion.js';

class Bolsa extends Modelo {
	crear({ tope = 5 } = {}) {
		this.datos = [];
		this.tope = tope;
	}

	meter({ valor }) {
		const d = this.dato(valor);
		this.contar('comparaciones');
		this.paso('mira', { valor: d });
		this.datos.push(d);
		this.paso('mete', { valor: d }, { nuevo: [d] });
	}

	sortear() {
		this.datos.push(this.dato(this.azar(1000)));
		this.paso('mete', { valor: this.datos.at(-1) });
	}

	falla() {
		this.datos.push(this.dato(1));
		throw new Error('a propósito');
	}

	describir() {
		return this.datos.map(d => d.v).join(' ') || 'nada';
	}
}

const bolsa = definir({
	id: 'bolsa', textos: { mira: { t: 'Llega {valor}.' }, mete: { t: 'Entra {valor}.' } }, guia: { idea: 'x' },
	variantes: {
		unica: {
			titulo: 'Única', resumen: 'Una bolsa.', modelo: Bolsa, dibujar: (l, m, a) => l.fila('a', m.datos.length ? m.datos : [null], { vertical: a.vertical }),
			parametros: { tope: { titulo: 'Tope', min: 1, max: 9, inicial: 5 } }, ajustes: { vertical: { titulo: 'Vertical', inicial: false } },
			operaciones: { meter: { titulo: 'Meter', campos: [numero()] }, sortear: { titulo: 'Al azar' }, falla: { titulo: 'Falla' } },
			reglas: [{ texto: 'No pasa del tope.', revisar: m => m.datos.length <= m.tope || m.datos.slice(m.tope) }],
			escenarios: [{ titulo: 'a', texto: 'b', mostrar: [['meter', { valor: 1 }]], muestra: ['mete'] }]
		}
	}
});

test('el azar se repite con la misma semilla y reparte bien', () => {
	const [a, b] = [crearAzar(5), crearAzar(5)];
	const serie = Array.from({ length: 2000 }, () => a.entero(40));
	assert.deepEqual(serie, Array.from({ length: 2000 }, () => b.entero(40)));
	assert.equal(new Set(serie).size, 40);
	const veces = Array(40).fill(0);
	serie.forEach(v => veces[v]++);
	assert.ok(Math.min(...veces) > 20 && Math.max(...veces) < 85, `reparto desigual: ${veces}`);
	assert.notEqual(sortear(1)[1], sortear(2)[1]);
});

test('avanzar, retroceder y saltar recorren la misma línea de tiempo', () => {
	const s = new Sesion(bolsa);
	s.ejecutar('meter', { valor: 3 });
	s.ejecutar('meter', { valor: 8 });
	const vistos = [];
	while (s.retroceder()) {
		vistos.push(s.cuadro.descripcion);
	}
	assert.deepEqual(vistos, ['3', 'nada', 'nada']);
	assert.equal(s.puedeRetroceder, false);
	const ida = [];
	while (s.avanzar()) {
		ida.push(s.cuadro.descripcion);
	}
	assert.deepEqual(ida, ['nada', '3', '3', '3 8']);
	assert.equal(s.puedeAvanzar, false);
	s.irAOperacion(0, 1);
	assert.equal(s.cuadro.descripcion, 'nada');
	assert.equal(s.proximo.descripcion, '3');
});

test('operar después de retroceder descarta lo que quedaba por delante', () => {
	const s = new Sesion(bolsa);
	[1, 2, 3].forEach(valor => s.ejecutar('meter', { valor }));
	s.irAOperacion(0, Infinity);
	s.ejecutar('meter', { valor: 9 });
	assert.equal(s.modelo.describir(), '1 9');
	assert.equal(s.historial.length, 2);
	s.deshacerOperacion();
	assert.equal(s.cuadro.descripcion, '1');
});

test('una operación que falla no deja nada a medias', () => {
	const s = new Sesion(bolsa);
	s.ejecutar('meter', { valor: 4 });
	assert.throws(() => s.ejecutar('falla'), /a propósito/);
	assert.equal(s.modelo.describir(), '4');
	assert.equal(s.historial.length, 1);
	assert.throws(() => s.ejecutar('noExiste'), /desconocida/);
});

test('las figuras olvidadas se vuelven a calcular iguales', () => {
	const s = new Sesion(bolsa, { parametros: { tope: 99 } });
	for (let i = 0; i < 40; i++) {
		s.ejecutar(i % 3 ? 'meter' : 'sortear', { valor: i });
	}
	assert.ok(s.historial.filter(e => e.traza).length <= 13, 'guarda demasiadas');
	const final = s.modelo.describir();
	assert.equal(s.trazaDe(3).at(-1).descripcion, final.split(' ').slice(0, 4).join(' '));
	assert.equal(s.modelo.describir(), final);
});

test('cambiar la vista conserva el punto y no toca el estado', () => {
	const s = new Sesion(bolsa);
	s.ejecutar('meter', { valor: 1 });
	s.ejecutar('meter', { valor: 2 });
	s.irA(1);
	const clave = s.cuadro.clave;
	s.ajustar({ vertical: true });
	assert.equal(s.cuadro.clave, clave);
	assert.equal(s.modelo.describir(), '1 2');
});

test('las reglas se revisan en cada paso y señalan a los culpables', () => {
	const s = new Sesion(bolsa, { parametros: { tope: 1 } });
	s.ejecutar('meter', { valor: 1 });
	assert.ok(s.traza.at(-1).reglas[0].cumple);
	s.ejecutar('meter', { valor: 2 });
	const [regla] = s.traza.at(-1).reglas;
	assert.equal(regla.cumple, false);
	assert.deepEqual(regla.culpables, [s.modelo.datos[1].id]);
	assert.deepEqual(s.cuadro.cuenta, { comparaciones: 1 }, 'los contadores empiezan de cero en cada operación');
});

test('los huecos de un texto se rellenan o avisan', () => {
	assert.equal(rellenar('Va {a} tras {b}.', { a: resumir({ id: 'd1', v: -3 }), b: resumir(2.5) }), 'Va −3 tras 2,5.');
	assert.deepEqual(trocear('{a}', { a: { texto: '7', id: 'n1' } }), [{ texto: '7', id: 'n1' }]);
	assert.throws(() => rellenar('Falta {esto}', {}), /Falta el dato/);
	assert.throws(() => resumir({ raro: 1 }), /Dato sin texto/);
	assert.equal(mostrar(Infinity), '∞');
	assert.equal(resumir(null).texto, 'nulo');
});

test('los campos aceptan lo razonable y explican lo demás', () => {
	const campo = numero();
	assert.deepEqual(leerCampo(campo, ' 42 '), { valor: 42 });
	assert.deepEqual(leerCampo(campo, '−7'), { valor: -7 });
	for (const malo of ['', 'hola', '3,5', '5000']) {
		assert.match(leerCampo(campo, malo).error, /^Valor:/, malo);
	}
	assert.deepEqual(leerCampo(numero('x', 'X', { decimales: true }), '3,5'), { valor: 3.5 });
	const p = posicion(m => m.n - 1);
	assert.match(leerCampo(p, '0', { n: 0 }).error, /no hay ninguna/);
	assert.deepEqual(leerCampo(p, '2', { n: 3 }), { valor: 2 });
	assert.deepEqual(leerCampo(lista('v', 'Valores'), '3, 1;2  5').valor, [3, 1, 2, 5]);
	assert.match(leerCampo(lista('v', 'Valores'), '3, x').error, /separados por comas/);
	assert.deepEqual(leerCampo(opcion('o', 'Orden', [['a', 'A'], 'b']), 'b'), { valor: 'b' });
	const azar = crearAzar(3);
	for (let i = 0; i < 50; i++) {
		assert.ok(!leerCampo(campo, String(proponerCampo(campo, null, azar))).error);
	}
});

test('un enlace guarda y recupera cualquier texto', () => {
	const ops = { poner: { titulo: 'P', campos: [{ nombre: 't', titulo: 'T', tipo: 'texto', largo: 40 }, lista('v', 'V'), numero()] } };
	const acciones = [['poner', { t: 'a_b~c. ñ (x)-1', v: [1, -2], valor: -9 }], ['poner', { t: 'hola', v: [3], valor: 0 }]];
	const escrito = escribirAcciones(acciones, ops);
	assert.match(escrito, /^[\w~.%-]+$/);
	assert.deepEqual(leerAcciones(escrito, ops), acciones);
	assert.deepEqual(leerAcciones('nada~1_poner~%E0~1~2_toString', ops), []);
});

test('definir() rechaza una estructura incompleta diciendo qué falta', () => {
	const v = bolsa.variantes.unica;
	const con = cambios => () => definir({ ...bolsa, variantes: { unica: { ...v, ...cambios } } });
	assert.throws(con({ dibujar: undefined }), /bolsa\.unica: falta dibujar/);
	assert.throws(con({ operaciones: { volar: { titulo: 'Volar' } } }), /no tiene el método volar/);
	assert.throws(con({ escenarios: [{ titulo: 'a', texto: 'b', mostrar: [['nada', {}]], muestra: ['mete'] }] }), /usa la operación nada/);
	assert.throws(con({ reglas: [{ texto: 'x' }] }), /cada regla necesita/);
});

test('las frases concuerdan con uno y con varios', () => {
	const frase = n => rellenar('{n|Queda|Quedan} {n} {n|nodo|nodos}.', { n: { texto: mostrar(n) } });
	assert.deepEqual([0, 1, 2, 11].map(frase), ['Quedan 0 nodos.', 'Queda 1 nodo.', 'Quedan 2 nodos.', 'Quedan 11 nodos.']);
	assert.throws(() => rellenar('{falta|uno|varios}', {}), /Falta el dato/);
});

test('«y» y «o» cambian delante de su mismo sonido', () => {
	const con = (plantilla, b) => rellenar(plantilla, { a: { texto: 'Ana' }, b: { texto: b } });
	assert.equal(con('{a} y {b}', 'Inés'), 'Ana e Inés');
	assert.equal(con('{a} y {b}', 'Hielo'), 'Ana y Hielo');
	assert.equal(con('{a} o {b}', 'Óscar'), 'Ana u Óscar');
	assert.deepEqual(['8', '80', '11', '110', '7'].map(b => con('6 o {b}', b)), ['6 u 8', '6 u 80', '6 u 11', '6 o 110', '6 o 7']);
	assert.equal(enumerar([3, 5, 8]), '3, 5 y 8');
	assert.equal(enumerar(['G', 'H', 'I']), 'G, H e I');
});

test('un enlace escrito a mano no puede pedir una posición que no existe', () => {
	const operaciones = { mirar: { campos: [posicion(m => m.datos.length - 1)] } };
	const modelo = { datos: [7, 8, 9] };
	const pedir = n => cabe(operaciones.mirar, leerAcciones(`mirar~${n}`, operaciones, modelo)[0][1], modelo);
	assert.deepEqual([0, 2, 3, 50].map(pedir), [true, true, false, false]);
	assert.equal(cabe({}, {}, modelo), true);
});
