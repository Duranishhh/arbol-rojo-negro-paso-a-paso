import test from 'node:test';
import assert from 'node:assert/strict';
import estructura from '../../sitio/app/estructuras/sistemas/recoleccion-basura/index.js';
import { SITIOS, MAX_FLECHAS } from '../../sitio/app/estructuras/sistemas/recoleccion-basura/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const esVariable = nombre => 'pqr'.includes(nombre);

/** El mismo programa con dos conjuntos sueltos: los objetos y las flechas «de>a». */
class Referencia {
	constructor() {
		this.objetos = new Set();
		this.flechas = new Set();
		this.creados = 0;
	}

	salen(nombre) {
		return [...this.flechas].map(f => f.split('>')).filter(([de]) => de === nombre).map(([, a]) => a);
	}

	/** Se agranda el conjunto hasta que no entra nadie más. */
	alcanzables() {
		const vistos = new Set(['p', 'q', 'r']);
		for (let antes = 0; antes !== vistos.size;) {
			antes = vistos.size;
			[...vistos].forEach(v => this.salen(v).forEach(a => vistos.add(a)));
		}
		return vistos;
	}

	borrar(sobra) {
		sobra.forEach(o => this.objetos.delete(o));
		this.flechas = new Set([...this.flechas].filter(f => !f.split('>').some(x => sobra.includes(x))));
	}

	recoger() {
		const vivos = this.alcanzables();
		this.borrar([...this.objetos].filter(o => !vivos.has(o)));
	}

	/** Lo que hace contar flechas: quitar a quien no le llega ninguna, tantas veces como haga falta. */
	quitarSinFlechas() {
		const llegan = new Set([...this.flechas].map(f => f.split('>')[1]));
		const sobra = [...this.objetos].filter(o => !llegan.has(o));
		if (sobra.length > 0) {
			this.borrar(sobra);
			this.quitarSinFlechas();
		}
	}

	puedeEnlazar(de) {
		return this.alcanzables().has(de) && (esVariable(de) || this.salen(de).length < MAX_FLECHAS);
	}

	enlazar(de, a) {
		if (esVariable(de)) {
			this.salen(de).forEach(viejo => this.flechas.delete(`${de}>${viejo}`));
		}
		this.flechas.add(`${de}>${a}`);
	}
}

function aplicar(ref, nombre, { de, a }, recogeSola) {
	if (nombre === 'nuevo' && ref.puedeEnlazar(de)) {
		if (ref.objetos.size === SITIOS && recogeSola) {
			ref.recoger();
		}
		if (ref.objetos.size < SITIOS) {
			const k = ref.creados++;
			const objeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[k % 26] + (k < 26 ? '' : Math.floor(k / 26) + 1);
			ref.objetos.add(objeto);
			ref.enlazar(de, objeto);
		}
	}
	if (nombre === 'enlazar' && ref.objetos.has(a) && ref.alcanzables().has(a) && ref.puedeEnlazar(de)) {
		ref.enlazar(de, a);
	}
	if (nombre === 'cortar' && ref.alcanzables().has(de)) {
		ref.flechas.delete(`${de}>${a}`);
	}
	if (nombre === 'recoger') {
		ref.recoger();
	}
	if (nombre === 'vaciar') {
		Object.assign(ref, new Referencia());
	}
}

function comparar(variante, despues) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const ref = new Referencia();
		alAzar(estructura, variante, { semilla, operaciones: 80, revisar({ modelo }, contexto, nombre, args) {
			aplicar(ref, nombre, args, variante === 'marcar');
			despues(ref);
			assert.deepEqual(modelo.objetos.map(o => o.v).sort(), [...ref.objetos].sort(), `${contexto}: objetos`);
			assert.deepEqual(modelo.flechas.map(f => f.id).sort(), [...ref.flechas].sort(), `${contexto}: flechas`);
			assert.equal(new Set(modelo.objetos.map(o => o.sitio)).size, modelo.objetos.length, `${contexto}: cada uno en su sitio`);
			assert.ok(modelo.objetos.length <= SITIOS, contexto);
			const vivos = ref.alcanzables();
			assert.ok([...vivos].every(o => esVariable(o) || ref.objetos.has(o)), `${contexto}: se borró algo en uso`);
			if (variante === 'contar') {
				modelo.objetos.forEach(o => assert.equal(o.contador, [...ref.flechas].filter(f => f.endsWith(`>${o.v}`)).length, `${contexto}: contador de ${o.v}`));
				assert.deepEqual([...modelo.perdidos].sort(), [...ref.objetos].filter(o => !vivos.has(o)).sort(), `${contexto}: perdidos`);
			}
			else {
				assert.ok(modelo.objetos.every(o => !o.marca), `${contexto}: quedan marcas`);
			}
		} });
	}
}

test('contando flechas se borra justo a quien no le llega ninguna', () => {
	comparar('contar', ref => ref.quitarSinFlechas());
});

test('marcar y barrer deja justo lo que se alcanza', () => {
	comparar('marcar', () => {});
});

function hacer(variante, acciones) {
	const sesion = new Sesion(estructura, { variante });
	acciones.forEach(([nombre, de, a]) => sesion.ejecutar(nombre, { de, a }));
	return { modelo: sesion.modelo, claves: sesion.historial.map((_, i) => sesion.trazaDe(i).map(c => c.clave)) };
}

const CICLO = [['nuevo', 'p'], ['nuevo', 'A'], ['enlazar', 'B', 'A'], ['cortar', 'p', 'A']];

test('un ciclo se queda al contar y se borra al marcar', () => {
	assert.equal(hacer('contar', CICLO).modelo.objetos.length, 2);
	assert.equal(hacer('marcar', CICLO).modelo.objetos.length, 2);
	assert.equal(hacer('marcar', [...CICLO, ['recoger']]).modelo.objetos.length, 0);
});

test('un corte borra la cadena entera, menos lo que otro señala', () => {
	const { modelo } = hacer('contar', [['nuevo', 'p'], ['nuevo', 'A'], ['nuevo', 'B'], ['enlazar', 'q', 'B'], ['cortar', 'p', 'A']]);
	assert.deepEqual(modelo.objetos.map(o => [o.v, o.contador]), [['B', 1], ['C', 1]]);
});

test('un ciclo perdido arrastra a lo que señala', () => {
	const { modelo, claves } = hacer('contar', [['nuevo', 'p'], ['nuevo', 'A'], ['enlazar', 'B', 'A'], ['nuevo', 'B'], ['enlazar', 'q', 'C'], ['cortar', 'p', 'A'], ['cortar', 'q', 'C']]);
	assert.deepEqual(claves.slice(5).map(c => c.at(-1)), ['contar.perdidos', 'contar.perdidosDeOtro']);
	assert.deepEqual(modelo.perdidos, ['A', 'B', 'C']);
});

test('a lo que ya no se alcanza no se le puede tocar', () => {
	for (const variante of ['contar', 'marcar']) {
		const { modelo, claves } = hacer(variante, [...CICLO, ['cortar', 'B', 'A'], ['enlazar', 'q', 'A'], ['nuevo', 'B']]);
		assert.deepEqual(claves.slice(4), [['usar.perdido'], ['usar.perdido'], ['usar.perdido']]);
		assert.deepEqual(modelo.flechas.map(f => f.id), ['A>B', 'B>A']);
	}
});

test('con la memoria llena, marcar recoge y hace sitio; contar se queda sin él', () => {
	const llenar = Array.from({ length: SITIOS / 2 }, (_, i) => {
		const [uno, otro] = [String.fromCharCode(65 + 2 * i), String.fromCharCode(66 + 2 * i)];
		return [['nuevo', 'p'], ['nuevo', uno], ['enlazar', otro, uno]];
	}).flat();
	assert.deepEqual(hacer('contar', [...llenar, ['nuevo', 'q']]).claves.at(-1), ['contar.llenaPerdidos']);
	const { modelo } = hacer('marcar', [...llenar, ['nuevo', 'q']]);
	assert.deepEqual(modelo.objetos.map(o => o.v), ['I', 'G', 'H']);
});

test('al barrer solo se pregunta cuando hay una única respuesta', () => {
	const respuesta = acciones => {
		const sesion = new Sesion(estructura, { variante: 'marcar' });
		[...acciones, ['recoger']].forEach(([nombre, de, a]) => sesion.ejecutar(nombre, { de, a }));
		return sesion.traza.find(c => c.clave === 'barrer.empieza').respuesta;
	};
	assert.equal(respuesta(CICLO) ?? null, 0);
	assert.equal(respuesta([['nuevo', 'p'], ['cortar', 'p', 'A']]) ?? null, null);
});

test('cada flecha en uso se sigue una sola vez', () => {
	const sesion = new Sesion(estructura, { variante: 'marcar' });
	[['nuevo', 'p'], ['nuevo', 'A'], ['nuevo', 'B'], ['enlazar', 'C', 'A'], ['enlazar', 'A', 'C'], ['enlazar', 'q', 'B']].forEach(([nombre, de, a]) => sesion.ejecutar(nombre, { de, a }));
	sesion.ejecutar('recoger');
	assert.equal(sesion.traza.at(-1).cuenta.seguidas, sesion.modelo.flechas.length);
});
