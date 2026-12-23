import test from 'node:test';
import assert from 'node:assert/strict';
import cierre from '../../sitio/app/estructuras/grafos/cierre-transitivo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const VARIANTES = ['warshall', 'reflexivo', 'recorridos'];
const SEMILLAS = 20;

/**
 * Referencia: caminos de una flecha, de dos, de tres... hasta tantas como
 * vértices. No se parece ni a Warshall ni a un recorrido.
 */
function referencia(m, reflexivo) {
	const ids = m.vertices.map(v => v.id);
	const uno = new Set(m.aristas.map(e => `${e.de}${e.a}`));
	const todas = new Set([...uno, ...(reflexivo ? ids.map(v => v + v) : [])]);
	let ultimas = uno;
	for (let largo = 2; largo <= ids.length; largo++) {
		ultimas = new Set([...ultimas].flatMap(p => ids.filter(v => uno.has(p[1] + v)).map(v => p[0] + v)));
		ultimas.forEach(p => todas.add(p));
	}
	return [...todas].sort();
}

const tabla = m => m.vertices.flatMap(v => m.destinos(v.id).map(w => v.id + w.id)).sort();
const claves = sesion => sesion.traza.map(c => c.clave);

function sesionCon(variante, ejemplo, ...acciones) {
	const sesion = new Sesion(cierre, { variante, parametros: { ejemplo } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return sesion;
}

for (const variante of VARIANTES) {
	test(`${variante}: la tabla dice sí justo donde hay camino, y cada camino existe`, () => {
		const vistos = { calcular: 0, si: 0, no: 0 };
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(cierre, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (!m.completo || sinEfecto(sesion)) {
					return;
				}
				const real = referencia(m, variante === 'reflexivo');
				assert.deepEqual(tabla(m), real, contexto);
				if (nombre === 'calcular') {
					vistos.calcular++;
					return;
				}
				const hay = real.includes(args.de + args.a);
				vistos[hay ? 'si' : 'no']++;
				assert.equal(claves(sesion)[0], hay ? 'consulta.si' : 'consulta.no', contexto);
				if (hay) {
					assert.deepEqual([m.camino[0], m.camino.at(-1)], [args.de, args.a], contexto);
					m.camino.slice(1).forEach((v, i) => assert.ok(m.hayFlecha(m.camino[i], v), `${contexto}: no hay flecha de ${m.camino[i]} a ${v}`));
					assert.equal(new Set(m.camino.slice(1)).size, m.camino.length - 1 || 0, `${contexto}: el camino da vueltas de más`);
				}
				else {
					assert.deepEqual(m.camino, [], contexto);
				}
			} });
		}
		assert.ok(vistos.calcular > 100 && vistos.si > 5 && vistos.no > 5, `se han probado pocos casos: ${JSON.stringify(vistos)}`);
	});
}

test('tras cada escala están todos los caminos que solo pasan por las probadas', () => {
	for (const ejemplo of ['mixto', 'cadena', 'circulo', 'rombo', 'dosPartes', 'cerrado']) {
		const sesion = sesionCon('warshall', ejemplo, ['calcular']);
		const mal = sesion.traza.flatMap((c, i) => c.reglas.map((r, k) => [i, k, r.cumple])).filter(r => !r[2]);
		assert.deepEqual(mal, [], ejemplo);
	}
});

test('un sí nunca vuelve a ser no, y cada paso nuevo añade exactamente uno', () => {
	for (const ejemplo of ['mixto', 'circulo', 'rombo', 'dosPartes']) {
		const sesion = sesionCon('warshall', ejemplo, ['calcular']);
		const cuantos = sesion.traza.map(c => [...c.figura.piezas.values()].filter(p => p.tipo === 'casilla' && p.texto === 'sí').length);
		sesion.traza.forEach((c, i) => {
			if (i > 0) {
				assert.equal(cuantos[i] - cuantos[i - 1], c.clave.startsWith('atajo') ? 1 : 0, `${ejemplo}, paso ${i + 1}`);
			}
		});
	}
});

test('la diagonal dice quién está en un ciclo', () => {
	const enDiagonal = ejemplo => sesionCon('warshall', ejemplo, ['calcular']).modelo;
	const ciclos = m => m.vertices.filter(v => m.llega(v.id, v.id)).map(v => v.id).join('');
	assert.equal(ciclos(enDiagonal('mixto')), 'BCD');
	assert.equal(ciclos(enDiagonal('dosPartes')), 'ABC');
	assert.equal(ciclos(enDiagonal('rombo')), '');
	assert.equal(ciclos(sesionCon('reflexivo', 'rombo', ['calcular']).modelo), 'ABCDE');
});

test('contarse a sí mismo solo cambia la diagonal', () => {
	for (const ejemplo of ['mixto', 'cadena', 'circulo', 'rombo', 'dosPartes', 'cerrado']) {
		const [sin, con] = ['warshall', 'reflexivo'].map(v => tabla(sesionCon(v, ejemplo, ['calcular']).modelo).filter(([a, b]) => a !== b));
		assert.deepEqual(con, sin, ejemplo);
	}
});

test('con pocas flechas, los recorridos miran menos que Warshall', () => {
	const cuenta = variante => sesionCon(variante, 'cadena', ['calcular']).traza.at(-1).cuenta;
	assert.equal(cuenta('recorridos').aristas, 6);
	assert.equal(cuenta('warshall').casillas, 32);
});

test('cambiar el grafo tira la tabla, y sin tabla no se contesta', () => {
	const sesion = sesionCon('warshall', 'cadena', ['calcular'], ['conectar', { de: 'D', a: 'A' }], ['consultar', { de: 'A', a: 'D' }]);
	assert.deepEqual(claves(sesion), ['consulta.sinTabla']);
	assert.equal(sesion.modelo.filas, null);
	sesion.ejecutar('calcular');
	assert.equal(claves(sesion).at(-1), 'fin.todos');
});

test('sin flechas no se deduce nada, y un vértice aislado no se pregunta', () => {
	const quitar = ['B', 'C', 'D'].map(vertice => ['quitarVertice', { vertice }]);
	for (const variante of VARIANTES) {
		assert.equal(claves(sesionCon(variante, 'cadena', ...quitar, ['calcular'])).at(-1), 'fin.sinFlechas', variante);
	}
	const sesion = sesionCon('warshall', 'cadena', ['agregarVertice'], ['calcular']);
	const aislada = sesion.traza.filter(c => c.clave.startsWith('escala')).at(-1);
	assert.equal(aislada.respuesta, undefined);
});

test('la pregunta por la escala se contesta con las flechas que entran y salen de ella', () => {
	for (const ejemplo of ['mixto', 'cadena', 'circulo', 'rombo', 'dosPartes', 'cerrado']) {
		const sesion = sesionCon('warshall', ejemplo, ['calcular']);
		const escalas = sesion.traza.filter(c => c.clave.startsWith('escala'));
		sesion.modelo.vertices.forEach(({ id }, i) => {
			const entra = sesion.modelo.aristas.some(e => e.a === id);
			const sale = sesion.modelo.aristas.some(e => e.de === id);
			assert.equal(escalas[i].respuesta, !entra ? 1 : !sale ? 2 : 0, `${ejemplo}, ${id}`);
		});
	}
});

test('la respuesta de cada pregunta es lo que pasa después', () => {
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(cierre, variante, { semilla, operaciones: 30, revisar(sesion, contexto) {
				sesion.traza.forEach((c, i) => {
					if (c.respuesta === undefined || c.clave.startsWith('escala')) {
						return;
					}
					const casillas = cuadro => [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'casilla' && p.texto === 'sí').length;
					assert.equal(casillas(c) > casillas(sesion.traza[i - 1]), c.respuesta === 0, `${contexto}, paso ${i + 1}`);
				});
			} });
		}
	}
});
