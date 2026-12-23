import test from 'node:test';
import assert from 'node:assert/strict';
import euleriano from '../../sitio/app/estructuras/grafos/euleriano/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const SEMILLAS = 24;
/** Con más aristas, probar todos los recorridos posibles tarda demasiado. */
const TOPE = 16;

const claves = sesion => sesion.traza.map(c => c.clave);

// ---- Referencia: fuerza bruta -----------------------------------------------------

/** Vértices desde los que hay recorrido y en cuáles acaba: { A: Set(['A']), ... } */
function porFuerza({ vertices, aristas, dirigido }) {
	const todas = 2 ** aristas.length - 1;
	const sinSalida = new Set();
	const finales = Object.fromEntries(vertices.map(v => [v.id, new Set()]));
	const probar = (inicio, v, usadas) => {
		if (usadas === todas) {
			finales[inicio].add(v);
			return true;
		}
		const estado = `${v} ${usadas}`;
		if (sinSalida.has(estado)) {
			return false;
		}
		const sirve = aristas.some((e, i) => {
			if (usadas & (1 << i)) {
				return false;
			}
			const otro = e.de === v ? e.a : !dirigido && e.a === v ? e.de : null;
			return otro !== null && probar(inicio, otro, usadas | (1 << i));
		});
		if (!sirve) {
			sinSalida.add(estado);
		}
		return sirve;
	};
	vertices.forEach(v => probar(v.id, v.id, 0));
	return finales;
}

/** Un recorrido vale si gasta cada arista una vez. Aquí se cuenta sin mirar los identificadores. */
function esRecorrido({ aristas, dirigido }, letras) {
	const nombre = (de, a) => (dirigido || de < a ? `${de}-${a}` : `${a}-${de}`);
	const gastadas = letras.slice(1).map((v, i) => nombre(letras[i], v)).sort();
	assert.deepEqual(gastadas, aristas.map(e => nombre(e.de, e.a)).sort());
}

function revisarResultado(sesion, contexto, origen) {
	const { modelo } = sesion;
	const letras = modelo.recorrido.map(p => p.v);
	const hecho = claves(sesion).at(-1).startsWith('fin.');
	assert.equal(hecho, letras.length > 0, contexto);
	if (hecho) {
		esRecorrido(modelo, letras);
		// Los números del dibujo son el orden del recorrido.
		assert.deepEqual(modelo.recorrido.slice(1).map(p => modelo.numero[p.arista]), modelo.aristas.map((_, i) => i + 1), contexto);
		assert.equal(claves(sesion).at(-1) === 'fin.circuito', letras[0] === letras.at(-1), contexto);
	}
	if (modelo.aristas.length === 0 || modelo.aristas.length > TOPE) {
		return hecho;
	}
	const finales = porFuerza(modelo);
	assert.equal(hecho, Object.values(finales).some(f => f.size > 0), `${contexto}: hay recorrido o no lo hay`);
	if (hecho) {
		assert.equal(letras[0] === origen, finales[origen].size > 0, `${contexto}: se respeta la salida pedida siempre que se pueda`);
	}
	return hecho;
}

for (const variante of ['hierholzer', 'fleury']) {
	test(`${variante}: hay recorrido cuando la fuerza bruta lo encuentra, y es correcto`, () => {
		let [hechos, imposibles] = [0, 0];
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(euleriano, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'recorrer') {
					revisarResultado(sesion, contexto, args.origen) ? hechos++ : imposibles++;
				}
				else if (!sinEfecto(sesion)) {
					assert.equal(sesion.modelo.recorrido.length, 0, contexto);
				}
			} });
		}
		assert.ok(hechos > 40 && imposibles > 40, `pocos casos: ${hechos} y ${imposibles}`);
	});

	test(`${variante}: todos los grafos de ejemplo, desde todas las salidas`, () => {
		const { ejemplo, dirigido } = euleriano.variantes[variante].parametros;
		for (const [id] of ejemplo.opciones) {
			for (const [sentido] of dirigido?.opciones || [[false]]) {
				const sesion = new Sesion(euleriano, { variante, parametros: { ejemplo: id, dirigido: sentido } });
				for (const v of sesion.modelo.vertices.map(x => x.id)) {
					sesion.ejecutar('recorrer', { origen: v });
					revisarResultado(sesion, `${id}, ${sentido}, desde ${v}`, v);
				}
			}
		}
	});
}

/** Grafos con recorrido asegurado: un paseo al azar que no repite aristas. */
function paseo(azar, dirigido) {
	const [letras, usadas] = [['A'], new Set()];
	for (let i = 0; i < 40 && usadas.size < 13; i++) {
		const [v, w] = [letras.at(-1), 'ABCDEF'[azar(6)]];
		const [ida, vuelta] = [`${v}>${w}`, `${w}>${v}`];
		// Sin flechas caben dos aristas por pareja; se apunta una en cada sentido.
		const libre = [ida, ...(dirigido ? [] : [vuelta])].find(id => !usadas.has(id));
		if (v !== w && libre) {
			usadas.add(libre);
			letras.push(w);
		}
	}
	return letras;
}

test('en un grafo hecho de un solo trazo siempre se encuentra el recorrido', () => {
	for (const [variante, dirigido] of [['hierholzer', false], ['hierholzer', true], ['fleury', false]]) {
		for (let semilla = 1; semilla <= 30; semilla++) {
			let x = semilla * 7919;
			const azar = n => {
				x = (x * 1103515245 + 12345) % 2147483648;
				return Math.floor(x / 65536) % n;
			};
			const letras = paseo(azar, dirigido);
			const sesion = new Sesion(euleriano, { variante, parametros: { ejemplo: 'aparte', dirigido } });
			// Se parte de seis vértices sin aristas.
			sesion.modelo.aristas.map(e => [e.de, e.a]).forEach(([de, a]) => sesion.ejecutar('desconectar', { de, a }));
			letras.slice(1).forEach((a, i) => sesion.ejecutar('conectar', { de: letras[i], a }));
			assert.equal(sesion.modelo.aristas.length, letras.length - 1);
			sesion.ejecutar('recorrer', { origen: 'A' });
			assert.ok(revisarResultado(sesion, `${variante}, ${dirigido}, semilla ${semilla}: ${letras}`, 'A'));
		}
	}
});

test('Fleury solo cruza un puente cuando no queda otra salida', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(euleriano, 'fleury', { semilla, revisar({ modelo }, contexto) {
			modelo.recorrido.slice(1).forEach((parada, i) => {
				const v = modelo.recorrido[i].v;
				// Lo que quedaba después de cruzarla, unido a fuerza de repetir.
				const resto = modelo.recorrido.slice(i + 2).map(p => modelo.aristas.find(e => e.id === p.arista));
				const quedaban = resto.some(e => e.de === v || e.a === v);
				const llega = new Set([parada.v]);
				resto.forEach(() => resto.forEach(e => {
					if (llega.has(e.de) || llega.has(e.a)) {
						llega.add(e.de).add(e.a);
					}
				}));
				assert.ok(!quedaban || llega.has(v), `${contexto}: arista ${i + 1}`);
			});
		} });
	}
});

test('Hierholzer cruza cada arista una sola vez', () => {
	const sesion = new Sesion(euleriano, { variante: 'hierholzer', parametros: { ejemplo: 'completo' } });
	sesion.ejecutar('recorrer', { origen: 'A' });
	assert.equal(sesion.traza.at(-1).cuenta.aristas, 10);
	assert.equal(claves(sesion).filter(c => c === 'pila.avanza' || c === 'pila.rodeo').length, 10);
});

test('la cadena de ADN se reconstruye con los mismos trozos', () => {
	const sesion = new Sesion(euleriano, { variante: 'hierholzer', parametros: { ejemplo: 'adn', dirigido: true } });
	sesion.ejecutar('recorrer', { origen: 'AT' });
	const cadena = sesion.modelo.recorrido.map((p, i) => (i === 0 ? p.v : p.v[1])).join('');
	const trozos = texto => Array.from({ length: texto.length - 2 }, (_, i) => texto.slice(i, i + 3)).sort();
	assert.deepEqual(trozos(cadena), trozos('ATGGCGTGCA'));
});

test('sin flechas caben dos aristas por pareja, y con ellas una en cada sentido', () => {
	for (const dirigido of [false, true]) {
		const sesion = new Sesion(euleriano, { variante: 'hierholzer', parametros: { ejemplo: 'aparte', dirigido } });
		const cuantas = () => sesion.modelo.aristas.length;
		sesion.ejecutar('conectar', { de: 'B', a: 'A' });
		assert.equal(cuantas(), 7);
		sesion.ejecutar('conectar', { de: 'B', a: 'A' });
		assert.equal(cuantas(), 7);
		assert.equal(claves(sesion).at(-1), 'grafo.yaUnidos');
	}
});
