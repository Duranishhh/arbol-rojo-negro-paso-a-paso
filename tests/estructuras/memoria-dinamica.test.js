import test from 'node:test';
import assert from 'node:assert/strict';
import estructura from '../../sitio/app/estructuras/sistemas/memoria-dinamica/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

/** La memoria casilla a casilla: de quién es cada una, o '.' si está libre. */
function mapaDe(modelo) {
	const mapa = Array(modelo.total).fill('.');
	modelo.bloques.forEach(b => mapa.fill(b.v, b.inicio, b.inicio + b.tam));
	return mapa;
}

/** Los tramos libres de un mapa, lo más largos posible: [inicio, tamaño]. */
function tramosLibres(mapa) {
	const tramos = [];
	mapa.forEach((de, i) => {
		if (de !== '.') {
			return;
		}
		if (i > 0 && mapa[i - 1] === '.') {
			tramos.at(-1)[1]++;
		}
		else {
			tramos.push([i, 1]);
		}
	});
	return tramos;
}

/** Repite cada operación sobre un mapa de casillas y compara. elegir(tramos, tam) decide el sitio. */
function compararConMapa(variante, elegir) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let mapa = null;
		alAzar(estructura, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			mapa ||= Array(modelo.total).fill('.');
			if (nombre === 'reservar') {
				const sitio = elegir(tramosLibres(mapa), args.valor);
				const claves = sesion.traza.map(c => c.clave);
				assert.equal(claves.some(c => c.startsWith('falla.')), !sitio, `${contexto}: cabe o no cabe`);
				if (sitio) {
					const nuevo = modelo.bloques.find(b => !mapa.includes(b.v)).v;
					mapa.fill(nuevo, sitio[0], sitio[0] + args.valor);
				}
			}
			if (nombre === 'liberar') {
				mapa = mapa.map(de => (de === args.bloque ? '.' : de));
			}
			if (nombre === 'vaciar') {
				mapa.fill('.');
			}
			assert.deepEqual(mapaDe(modelo), mapa, contexto);
			assert.deepEqual(modelo.huecos.map(h => [h.inicio, h.tam]), tramosLibres(mapa), `${contexto}: los huecos están juntos y completos`);
		} });
	}
}

test('el primer ajuste usa siempre el primer tramo donde cabe', () => {
	compararConMapa('primero', (tramos, tam) => tramos.find(([, n]) => n >= tam));
});

test('el mejor ajuste usa siempre el tramo donde menos sobra', () => {
	compararConMapa('mejor', (tramos, tam) => {
		const valen = tramos.filter(([, n]) => n >= tam);
		const menor = Math.min(...valen.map(([, n]) => n));
		return valen.find(([, n]) => n === menor);
	});
});

/**
 * Qué trozos tiene que haber, sabiendo solo qué bloques están en uso: un trozo
 * sin nada dentro es un hueco entero; si no es justo un bloque, está partido.
 */
function trozosEsperados(enUso, inicio, tam) {
	const dentro = enUso.filter(b => b.inicio < inicio + tam && b.inicio + b.tam > inicio);
	if (dentro.length === 0) {
		return [`${inicio}+${tam} libre`];
	}
	if (dentro[0].inicio === inicio && dentro[0].tam === tam) {
		return [`${inicio}+${tam} ${dentro[0].v}`];
	}
	return [...trozosEsperados(enUso, inicio, tam / 2), ...trozosEsperados(enUso, inicio + tam / 2, tam / 2)];
}

test('los compañeros parten y juntan lo justo', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let enUso = [];
		alAzar(estructura, 'companeros', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			if (nombre === 'reservar') {
				const tam = 2 ** Math.ceil(Math.log2(args.valor));
				const libres = trozosEsperados(enUso, 0, modelo.total).filter(t => t.endsWith('libre')).map(t => t.split(/[+ ]/).map(Number)).filter(([, n]) => n >= tam);
				libres.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
				const nuevo = modelo.bloques.find(b => !enUso.some(e => e.v === b.v));
				assert.equal(Boolean(nuevo), libres.length > 0, `${contexto}: cabe o no cabe`);
				if (nuevo) {
					assert.deepEqual([nuevo.inicio, nuevo.tam, nuevo.usa], [libres[0][0], tam, args.valor], contexto);
					enUso.push({ v: nuevo.v, inicio: nuevo.inicio, tam });
				}
			}
			if (nombre === 'liberar') {
				enUso = enUso.filter(b => b.v !== args.bloque);
			}
			if (nombre === 'vaciar') {
				enUso = [];
			}
			assert.deepEqual(modelo.trozos.map(t => `${t.inicio}+${t.tam} ${t.libre ? 'libre' : t.v}`), trozosEsperados(enUso, 0, modelo.total), contexto);
		} });
	}
});

function hacer(variante, acciones, parametros) {
	const sesion = new Sesion(estructura, { variante, parametros });
	const claves = acciones.map(([nombre, dato]) => {
		sesion.ejecutar(nombre, nombre === 'reservar' ? { valor: dato } : { bloque: dato });
		return sesion.traza.map(c => c.clave);
	});
	return { modelo: sesion.modelo, claves };
}

test('con huecos de 6 y 5 gana uno u otro según lo que se pida', () => {
	const huecos = [['reservar', 6], ['reservar', 2], ['reservar', 5], ['reservar', 3], ['liberar', 'A'], ['liberar', 'C']];
	const falla = (variante, pedidos) => hacer(variante, [...huecos, ...pedidos.map(n => ['reservar', n])]).claves.flat().includes('falla.separados');
	assert.equal(falla('primero', [4, 5, 2]), false);
	assert.equal(falla('mejor', [4, 5, 2]), true);
	assert.equal(falla('primero', [5, 6]), true);
	assert.equal(falla('mejor', [5, 6]), false);
});

test('el mejor ajuste deja de buscar si encuentra uno exacto', () => {
	const { claves } = hacer('mejor', [['reservar', 3], ['reservar', 1], ['reservar', 5], ['reservar', 1], ['liberar', 'A'], ['liberar', 'C'], ['reservar', 3]]);
	assert.deepEqual(claves.at(-1), ['mejor.pedir', 'mejor.justo', 'colocar.justo']);
});

test('dos huecos iguales y pegados solo se juntan si son compañeros', () => {
	const cuatro = [['reservar', 4], ['reservar', 4], ['reservar', 4], ['reservar', 4]];
	const vecinos = hacer('companeros', [...cuatro, ['liberar', 'B'], ['liberar', 'C'], ['reservar', 8]]);
	assert.equal(vecinos.claves[5].at(-1), 'compa.vecino');
	assert.equal(vecinos.claves[6].at(-1), 'compa.separados');
	const companeros = hacer('companeros', [...cuatro, ['liberar', 'C'], ['liberar', 'D'], ['reservar', 8]]);
	assert.equal(companeros.modelo.bloques.at(-1).inicio, 8);
});

test('si varios huecos valen igual, se dice y no se pregunta cuál', () => {
	const sesion = new Sesion(estructura, { variante: 'companeros' });
	[4, 4, 4, 4].forEach(valor => sesion.ejecutar('reservar', { valor }));
	['A', 'C'].forEach(bloque => sesion.ejecutar('liberar', { bloque }));
	sesion.ejecutar('reservar', { valor: 3 });
	const eleccion = sesion.traza[2];
	assert.equal(eleccion.clave, 'compa.empate');
	assert.equal(eleccion.respuesta ?? null, null);
	assert.equal(sesion.modelo.bloques[0].usa, 3);
});

test('una devolución puede juntar toda la memoria', () => {
	const { modelo, claves } = hacer('companeros', [['reservar', 1], ['liberar', 'A']], { casillas: 32 });
	assert.equal(claves[1].filter(c => c === 'compa.une' || c === 'compa.sigue').length, 5);
	assert.deepEqual(modelo.trozos.map(t => t.tam), [32]);
});

test('dos bloques en uso nunca se llaman igual', () => {
	const { modelo } = hacer('primero', [...Array.from({ length: 30 }, () => ['reservar', 1]), ['liberar', 'C'], ['reservar', 1], ['reservar', 1]], { casillas: 32 });
	const nombres = modelo.bloques.map(b => b.v);
	assert.equal(nombres.length, 31);
	assert.equal(new Set(nombres).size, 31);
});

test('liberar todo distingue si había algo', () => {
	for (const variante of Object.keys(estructura.variantes)) {
		const { claves, modelo } = hacer(variante, [['vaciar'], ['reservar', 3], ['vaciar']]);
		assert.deepEqual([claves[0], claves[2]], [['vaciar.nada'], ['vaciar']]);
		assert.equal(modelo.mayor, 16);
	}
});

test('lo que no existe o no puede caber no cambia nada', () => {
	for (const variante of Object.keys(estructura.variantes)) {
		const { modelo, claves } = hacer(variante, [['reservar', 40], ['liberar', 'Q']]);
		assert.deepEqual(claves, [['falla.imposible'], ['liberar.noEsta']]);
		assert.equal(modelo.libres, 16);
	}
});
