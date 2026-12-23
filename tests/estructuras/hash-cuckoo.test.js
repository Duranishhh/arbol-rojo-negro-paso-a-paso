import test from 'node:test';
import assert from 'node:assert/strict';
import cuckoo from '../../sitio/app/estructuras/hash/hash-cuckoo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const VARIANTE = 'dosTablas';
const TOPE_DE_CLAVES = 13;

const valores = tabla => tabla.map(d => d?.v ?? null);
const guardadas = modelo => [...valores(modelo.tablas.A), ...valores(modelo.tablas.B)].filter(v => v !== null);
const ordenar = lista => [...lista].sort((a, b) => a - b);

/** Las dos casas, contadas a mano: restando de m en m y sumando de una en una. */
function casas(clave, { m, cuentas }) {
	let veces = 0;
	let sobra = clave;
	while (sobra >= m) {
		sobra -= m;
		veces++;
	}
	const dar = (desde, saltos) => {
		let i = 0;
		for (let k = 0; k < desde + saltos; k++) {
			i = i + 1 === m ? 0 : i + 1;
		}
		return i;
	};
	return [dar(sobra, cuentas.a * veces), dar(veces, cuentas.b * sobra)];
}

/** ¿Se pueden colocar todas en alguna de sus dos casas? Probando las dos opciones de cada una. */
function caben(claves, modelo, ocupadas = new Set()) {
	if (claves.length === 0) {
		return true;
	}
	const [primera, ...resto] = claves;
	return casas(primera, modelo).some((i, t) => {
		const casilla = `${t} ${i}`;
		return !ocupadas.has(casilla) && caben(resto, modelo, new Set([...ocupadas, casilla]));
	});
}

function hacer(acciones, parametros = {}) {
	const sesion = new Sesion(cuckoo, { variante: VARIANTE, parametros });
	const traza = [];
	for (const [nombre, clave] of acciones) {
		sesion.ejecutar(nombre, { clave });
		traza.push(...sesion.traza);
	}
	return { sesion, traza, vistos: traza.map(c => c.clave) };
}
const insertar = (...claves) => claves.map(k => ['insertar', k]);

test('guarda lo mismo que un conjunto, y cada clave en una de sus dos casas', () => {
	const visto = { encontradas: 0, perdidas: 0, rehechas: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Set();
		alAzar(cuckoo, VARIANTE, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { clave }) {
			const { modelo, traza } = sesion;
			const claves = traza.map(c => c.clave);
			if (nombre === 'insertar') {
				assert.equal(claves.includes('insertar.repetida'), esperado.has(clave), contexto);
				if (claves.at(-1) === 'insertar.llena') {
					assert.equal(esperado.size, TOPE_DE_CLAVES, contexto);
				}
				else {
					esperado.add(clave);
				}
			}
			if (nombre === 'buscar') {
				const esta = esperado.has(clave);
				assert.equal(/buscar\.en[AB]/.test(claves.at(-1)), esta, contexto);
				assert.ok(traza.at(-1).cuenta.sondeos <= 2, contexto);
				visto[esta ? 'encontradas' : 'perdidas']++;
			}
			if (nombre === 'eliminar') { esperado.delete(clave); }
			if (nombre === 'vaciar') { esperado.clear(); }
			visto.rehechas += claves.includes('rehacer.fin');

			assert.deepEqual(ordenar(guardadas(modelo)), ordenar(esperado), contexto);
			modelo.tablas.A.forEach((d, i) => d && assert.equal(casas(d.v, modelo)[0], i, contexto));
			modelo.tablas.B.forEach((d, i) => d && assert.equal(casas(d.v, modelo)[1], i, contexto));
		} });
	}
	assert.ok(Object.values(visto).every(n => n > 10), JSON.stringify(visto));
});

test('dice que hay un ciclo solo cuando de verdad no caben, y nunca pasa del tope', () => {
	const visto = { ciclo: 0, largo: 0 };
	const azar = (() => {
		let x = 2463534242;
		return n => {
			x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
			return (x >>> 0) % n;
		};
	})();
	// Al azar casi nunca sale una cadena larga que acabe bien: se añaden unas cuantas.
	const largas = [[43, 22, 16, 92, 75, 19], [88, 25, 40, 86, 74, 68], [87, 39, 67, 64, 17, 92], [81, 88, 32, 36, 9, 22]];
	const sorteadas = Array.from({ length: 500 }, () => [...new Set(Array.from({ length: 7 }, () => azar(100)))]);
	for (const claves of [...largas, ...sorteadas]) {
		const sesion = new Sesion(cuckoo, { variante: VARIANTE, parametros: { casillas: 7 } });
		for (const [k, clave] of claves.entries()) {
			const antes = { m: sesion.modelo.m, cuentas: { ...sesion.modelo.cuentas } };
			sesion.ejecutar('insertar', { clave });
			const tope = sesion.traza.find(c => c.clave.startsWith('tope.'));
			if (!tope) {
				continue;
			}
			assert.equal(tope.datos.n.texto, String(antes.m));
			assert.equal(caben(claves.slice(0, k + 1), antes), tope.clave === 'tope.largo', claves.join());
			visto[tope.clave === 'tope.largo' ? 'largo' : 'ciclo']++;
			assert.notDeepEqual({ m: sesion.modelo.m, cuentas: sesion.modelo.cuentas }, antes, 'se rehace con las mismas cuentas');
		}
	}
	assert.ok(visto.ciclo > 5 && visto.largo > 3, JSON.stringify(visto));
});

test('el ejemplo clásico: 39 necesita siete desalojos y 6 entra en un ciclo', () => {
	const base = insertar(20, 50, 53, 75, 100, 67, 105, 3, 36, 39);
	const { sesion } = hacer(base, { casillas: 11 });
	assert.equal(sesion.traza.at(-1).cuenta.desalojos, 7);
	assert.deepEqual(valores(sesion.modelo.tablas.A), [null, 100, null, 36, null, null, 50, null, null, 75, null]);
	assert.deepEqual(valores(sesion.modelo.tablas.B), [3, 20, null, 39, 53, null, 67, null, null, 105, null]);
	const { vistos } = hacer([...base, ['insertar', 6]], { casillas: 11 });
	assert.ok(vistos.includes('tope.ciclo'));
});

test('tres claves inseparables: se amplía si se puede y, si no, todo queda como estaba', () => {
	const pequena = hacer(insertar(0, 49, 98), { casillas: 7 });
	assert.ok(pequena.vistos.includes('ampliar.sinCuentas'));
	assert.equal(pequena.sesion.modelo.m, 11);
	assert.deepEqual(ordenar(guardadas(pequena.sesion.modelo)), [0, 49, 98]);

	const antes = hacer(insertar(0, 169), { casillas: 13 }).sesion.modelo;
	const despues = hacer(insertar(0, 169, 338), { casillas: 13 });
	assert.equal(despues.vistos.at(-1), 'rehacer.imposible');
	assert.deepEqual(valores(despues.sesion.modelo.tablas.A), valores(antes.tablas.A));
	assert.deepEqual(valores(despues.sesion.modelo.tablas.B), valores(antes.tablas.B));
});

test('si al ampliar no hay manera de colocarlas, no se pierde ninguna', () => {
	const primeras = insertar(0, 169, 338, 1, 2, 3, 4, 5, 6, 7, 8);
	const antes = hacer(primeras, { casillas: 11 }).sesion.modelo;
	const { sesion, traza, vistos } = hacer([...primeras, ['insertar', 9]], { casillas: 11 });
	assert.equal(vistos.at(-1), 'rehacer.imposible');
	assert.equal(traza.at(-1).datos.m.texto, '13');
	assert.equal(sesion.modelo.m, 11);
	assert.deepEqual(sesion.modelo.tablas, antes.tablas);
	assert.deepEqual(sesion.modelo.pendientes, []);
});

test('con claves grandes tampoco se pierde ninguna', () => {
	for (let salto = 1; salto <= 400; salto++) {
		const claves = Array.from({ length: 14 }, (_, k) => (k * salto * 13 + k * k) % 1000);
		const sesion = new Sesion(cuckoo, { variante: VARIANTE, parametros: { casillas: [7, 11, 13][salto % 3] } });
		const esperado = new Set();
		for (const clave of claves) {
			sesion.ejecutar('insertar', { clave });
			if (!['insertar.llena', 'rehacer.imposible'].includes(sesion.traza.at(-1).clave)) {
				esperado.add(clave);
			}
			assert.deepEqual(ordenar(guardadas(sesion.modelo)), ordenar(esperado), claves.join());
		}
	}
});

test('una casilla vacía en la A no acaba la búsqueda', () => {
	const { vistos } = hacer([...insertar(33, 12), ['eliminar', 12], ['buscar', 33]]);
	assert.deepEqual(vistos.slice(-2), ['buscar.vaciaA', 'buscar.enB']);
});

test('las preguntas sobre casillas aciertan con las casas de verdad', () => {
	let preguntas = 0;
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(cuckoo, VARIANTE, { semilla, revisar(sesion, contexto) {
			for (const { clave, respuesta, datos } of sesion.traza) {
				if (!respuesta?.opciones) {
					continue;
				}
				preguntas++;
				const esperada = clave === 'otraCasa' ? `La ${datos.i.texto} de la ${datos.hacia.texto}` : `La ${datos.a.texto} de la A y la ${datos.b.texto} de la B`;
				assert.equal(respuesta.opciones[respuesta.correcta], esperada, contexto);
			}
		} });
	}
	assert.ok(preguntas > 100);
});
