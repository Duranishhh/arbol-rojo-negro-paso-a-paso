import test from 'node:test';
import assert from 'node:assert/strict';
import parecido from '../../sitio/app/estructuras/conjuntos/parecido-conjuntos/index.js';
import { barajar, MAZO } from '../../sitio/app/estructuras/conjuntos/parecido-conjuntos/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;

// ---- Referencia: dos Set y mínimos por fuerza bruta -------------------------------

class Referencia {
	a = new Set();
	b = new Set();

	aplicar(nombre, args) {
		const cuales = args.donde === 'ambos' ? ['a', 'b'] : [args.donde];
		if (nombre === 'escribir') {
			const [a, b] = [new Set(args.a.split(' ')), new Set(args.b.split(' '))];
			if (new Set([...a, ...b]).size <= 12) { Object.assign(this, { a, b }); }
		}
		if (nombre === 'anadir' && (this.union.has(args.valor) || this.union.size < 12)) {
			cuales.forEach(c => this[c].add(args.valor));
		}
		if (nombre === 'quitar') {
			cuales.forEach(c => this[c].delete(args.valor));
		}
	}

	get union() { return new Set([...this.a, ...this.b]); }
	get comunes() { return [...this.a].filter(v => this.b.has(v)).length; }
}

const palabrasDe = (m, cual) => m.conjunto(cual).map(d => d.v).sort();

function minimos(m, palabras) {
	const cartas = new Map(m.palabras.map(d => [d.v, d.carta]));
	return Array.from({ length: m.k }, (_, i) => Math.min(...[...palabras].map(v => barajar(m.serie, i)[cartas.get(v)])));
}

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(parecido, { variante: 'minhash', parametros });
	const pasos = [];
	for (const [nombre, args = {}] of acciones) {
		sesion.ejecutar(nombre, args);
		pasos.push(...sesion.traza);
	}
	return { modelo: sesion.modelo, pasos, claves: pasos.map(p => p.clave) };
}

// ---- Las barajas ---------------------------------------------------------------

test('cada baraja es una permutación del mazo y no se repite', () => {
	const vistas = new Set();
	for (let serie = 0; serie < 5; serie++) {
		for (let i = 0; i < 60; i++) {
			const puestos = barajar(serie, i);
			assert.deepEqual([...puestos].sort((x, y) => x - y), Array.from({ length: MAZO }, (_, p) => p + 1));
			vistas.add(puestos.join());
		}
	}
	assert.equal(vistas.size, 300);
});

test('ninguna carta sale la primera mucho más que otra', () => {
	const veces = Array(4).fill(0);
	for (let i = 0; i < 4000; i++) {
		const cuatro = barajar(7, i % 1000 + 1000 * Math.floor(i / 1000)).slice(10, 14);
		veces[cuatro.indexOf(Math.min(...cuatro))]++;
	}
	assert.ok(veces.every(n => Math.abs(n - 1000) < 130), veces.join());
});

// ---- Frente a la referencia ------------------------------------------------------

test('los conjuntos, las firmas y lo que se anuncia son los de la referencia', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const ref = new Referencia();
		alAzar(parecido, 'minhash', { semilla, operaciones: 60, revisar({ modelo: m, traza }, contexto, nombre, args) {
			ref.aplicar(nombre, args);
			assert.deepEqual(palabrasDe(m, 'a'), [...ref.a].sort(), contexto);
			assert.deepEqual(palabrasDe(m, 'b'), [...ref.b].sort(), contexto);
			assert.equal(new Set(m.palabras.map(d => d.carta)).size, ref.union.size, `${contexto}: dos palabras con la misma carta`);
			const hayPalabras = ref.a.size > 0 && ref.b.size > 0;
			if (['firmar', 'comparar'].includes(nombre)) {
				assert.equal(m.firmado, hayPalabras, contexto);
			}
			if (m.firmado) {
				revisarFirmas(m, ref, contexto);
			}
			if (nombre === 'comparar' && hayPalabras) {
				revisarComparacion(m, ref, traza, contexto);
			}
		} });
	}
});

function revisarFirmas(m, ref, contexto) {
	const [a, b, union] = [ref.a, ref.b, ref.union].map(palabras => minimos(m, palabras));
	assert.deepEqual(m.firmas, { a, b }, contexto);
	assert.deepEqual(m.firmas.a.map((n, i) => Math.min(n, m.firmas.b[i])), union, `${contexto}: la firma de la unión es el mínimo de las dos`);
}

function revisarComparacion(m, ref, traza, contexto) {
	const iguales = m.firmas.a.filter((n, i) => n === m.firmas.b[i]).length;
	assert.equal(traza.filter(p => p.clave === 'comparar.igual').length, iguales, contexto);
	assert.equal(traza.filter(p => p.clave === 'comparar.distinta').length, m.k - iguales, contexto);
	assert.equal(m.resultado.iguales, iguales, contexto);
	assert.equal(m.resultado.estimado, Math.round(100 * iguales / m.k), contexto);
	const { comunes, total } = traza.at(-1).datos;
	const final = traza.at(-1).clave;
	if (ref.comunes === 0) {
		assert.equal(final, 'comparar.real.disjuntos', contexto);
		assert.equal(iguales, 0, contexto);
	}
	else if (ref.comunes === ref.union.size) {
		assert.equal(final, 'comparar.real.identicos', contexto);
		assert.equal(iguales, m.k, contexto);
	}
	else {
		assert.match(final, /exacta$|desvia$/, contexto);
		assert.equal(Number(comunes.texto ?? comunes), ref.comunes, contexto);
		assert.equal(Number(total.texto ?? total), ref.union.size, contexto);
	}
}

// ---- Lo que promete --------------------------------------------------------------

test('con muchas barajas la estimación se acerca al parecido de verdad', () => {
	const palabras = 'sol mar luna pan gato tren flor nube casa mesa'.split(' ');
	for (let comunes = 0; comunes <= 10; comunes++) {
		const a = palabras.slice(0, comunes + Math.ceil((10 - comunes) / 2));
		const b = [...palabras.slice(0, comunes), ...palabras.slice(a.length)];
		if (a.length > 8 || b.length > 8 || b.length === 0) {
			continue;
		}
		const { modelo } = hacer([['escribir', { a: a.join(' '), b: b.join(' ') }]]);
		assert.equal(modelo.parecido, comunes / 10);
		assert.ok(Math.abs(modelo.coincidencias(900) / 900 - comunes / 10) < 0.06, `${comunes} de 10`);
	}
});

test('el error típico anunciado es el que se mide', () => {
	const { modelo } = hacer([['escribir', { a: 'gato luna sol mar pan', b: 'sol mar pan luna tren flor' }]]);
	for (const k of [4, 16, 64]) {
		let cuadrados = 0;
		for (let serie = 1; serie <= 300; serie++) {
			modelo.serie = serie;
			cuadrados += (modelo.coincidencias(k) / k - modelo.parecido) ** 2;
		}
		const medido = 100 * Math.sqrt(cuadrados / 300);
		assert.ok(Math.abs(medido - modelo.desvioTipico(k)) < 3, `con ${k}: se anuncia ${modelo.desvioTipico(k)} y se mide ${medido}`);
	}
});

test('las firmas no dependen del orden en que se escriben las palabras', () => {
	const una = hacer([['escribir', { a: 'gato sol mar', b: 'mar tren' }], ['firmar']]).modelo;
	const otra = hacer([['escribir', { a: 'mar gato sol', b: 'tren mar' }], ['firmar']]).modelo;
	assert.deepEqual(una.firmas, otra.firmas);
});

test('añadir compara una vez por baraja y rehacer desde cero da lo mismo', () => {
	const base = [['escribir', { a: 'gato sol mar', b: 'mar tren' }], ['firmar']];
	const { modelo, pasos } = hacer([...base, ['anadir', { valor: 'nube', donde: 'a' }]]);
	assert.equal(pasos.at(-1).cuenta.comparaciones, modelo.k);
	const desdeCero = hacer([['escribir', { a: 'gato sol mar nube', b: 'mar tren' }], ['firmar']]).modelo;
	assert.deepEqual(modelo.firmas, desdeCero.firmas);
});

test('sin palabras no hay firma, ni comparación, ni pruebas', () => {
	assert.deepEqual(hacer([['firmar'], ['comparar'], ['precision']]).claves, ['vacio', 'vacio', 'vacio']);
	const { modelo, claves } = hacer([['escribir', { a: 'sol', b: 'sol mar' }], ['firmar'], ['quitar', { valor: 'sol', donde: 'a' }]]);
	assert.equal(claves.at(-1), 'quitar.vacio');
	assert.deepEqual(modelo.firmas, { a: [], b: [] });
});

test('al quitar, se rehacen justo las barajas anunciadas y queda como si se empezara de cero', () => {
	const { modelo, pasos } = hacer([['escribir', { a: 'gato luna sol mar pan', b: 'sol mar pan luna tren flor' }], ['firmar'], ['quitar', { valor: 'pan', donde: 'ambos' }]]);
	const desdeCero = hacer([['escribir', { a: 'gato luna sol mar', b: 'sol mar luna tren flor' }], ['firmar']]);
	assert.deepEqual(modelo.firmas, desdeCero.modelo.firmas);
	// pan era la primera de A en las barajas 1, 4, 5 y 6, y la de B en la 1, la 4 y la 6.
	assert.equal(pasos.at(-1).clave, 'quitar.rehace');
	assert.equal(pasos.at(-1).cuenta.comparaciones, 4 * 3 + 3 * 4);
});

test('no se pregunta por la estimación cuando no puede fallar', () => {
	const primeraPrueba = (a, b) => hacer([['escribir', { a, b }], ['precision']]).pasos.find(p => /desvia|clava/.test(p.clave));
	assert.equal(primeraPrueba('sol mar', 'sol mar').respuesta ?? null, null);
	assert.equal(primeraPrueba('sol', 'mar').respuesta ?? null, null);
	assert.notEqual(primeraPrueba('sol mar', 'sol luna').respuesta ?? null, null);
});
