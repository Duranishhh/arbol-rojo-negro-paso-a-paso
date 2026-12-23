import test from 'node:test';
import assert from 'node:assert/strict';
import bellmanFord from '../../sitio/app/estructuras/grafos/bellman-ford/index.js';
import { BellmanFord } from '../../sitio/app/estructuras/grafos/bellman-ford/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 30;

/**
 * Referencia: Floyd-Warshall. Da la distancia desde el origen, Infinity si no
 * hay camino y -Infinity si por medio hay un ciclo que resta.
 */
function distanciasDesde(m, origen) {
	const ids = m.vertices.map(v => v.id);
	const d = Object.fromEntries(ids.map(a => [a, Object.fromEntries(ids.map(b => [b, a === b ? 0 : Infinity]))]));
	m.aristas.forEach(({ de, a, peso }) => { d[de][a] = Math.min(d[de][a], peso); });
	for (const k of ids) {
		for (const a of ids) {
			for (const b of ids) {
				d[a][b] = Math.min(d[a][b], d[a][k] + d[k][b]);
			}
		}
	}
	const malos = ids.filter(v => d[v][v] < 0 && d[origen][v] < Infinity);
	return Object.fromEntries(ids.map(b => [b, malos.some(k => d[k][b] < Infinity) ? -Infinity : d[origen][b]]));
}

const claves = sesion => sesion.traza.map(c => c.clave);
const resultado = (m, v) => (m.sinFin.includes(v) ? -Infinity : m.distancia[v]?.v ?? Infinity);

function sumar(m, camino, contexto) {
	return camino.slice(1).reduce((suma, v, i) => {
		const arista = m.aristas.find(e => e.de === camino[i] && e.a === v);
		assert.ok(arista, `${contexto}: no hay arista de ${camino[i]} a ${v}`);
		return suma + arista.peso;
	}, 0);
}

function comprobarCiclo(m, contexto) {
	assert.ok(m.ciclo.length >= 3, contexto);
	assert.equal(m.ciclo[0], m.ciclo.at(-1), `${contexto}: el ciclo se cierra`);
	assert.equal(new Set(m.ciclo).size, m.ciclo.length - 1, `${contexto}: no repite vértices`);
	assert.ok(sumar(m, m.ciclo, contexto) < 0, `${contexto}: el ciclo resta`);
}

test('las distancias son las mínimas y los ciclos que restan se detectan', () => {
	const vistas = { bien: 0, ciclo: 0, camino: 0 };
	for (const ejemplo of ['rebajas', 'ciclo', 'aparte']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(bellmanFord, 'clasico', { semilla, parametros: { ejemplo }, operaciones: 50, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre === 'recorrer' && m.origen) {
					const real = distanciasDesde(m, args.origen);
					m.vertices.forEach(({ id }) => assert.equal(resultado(m, id), real[id], `${contexto}: distancia de ${id}`));
					const hayCiclo = Object.values(real).includes(-Infinity);
					assert.equal(m.ciclo.length > 0, hayCiclo, contexto);
					assert.equal(claves(sesion).includes('ciclo.sinFin'), hayCiclo, contexto);
					if (hayCiclo) {
						comprobarCiclo(m, contexto);
					}
					assert.ok(m.pasada <= m.vertices.length, contexto);
					vistas[hayCiclo ? 'ciclo' : 'bien']++;
				}
				if (nombre === 'leerCamino' && m.camino.length > 0) {
					const real = distanciasDesde(m, m.origen);
					assert.deepEqual([m.camino[0], m.camino.at(-1)], [m.origen, args.destino], contexto);
					assert.equal(sumar(m, m.camino, contexto), real[args.destino], contexto);
					vistas.camino++;
				}
			} });
		}
	}
	Object.entries(vistas).forEach(([caso, n]) => assert.ok(n > 10, `${caso} apenas se ha probado: ${n}`));
});

function calcular(parametros, origen = 'A') {
	const sesion = new Sesion(bellmanFord, { variante: 'clasico', parametros });
	sesion.ejecutar('recorrer', { origen });
	return sesion;
}

test('el orden de la lista decide cuántas pasadas hacen falta', () => {
	assert.equal(calcular({ ejemplo: 'cadena' }).modelo.pasada, 2);
	const peor = calcular({ ejemplo: 'cadena', orden: 'reves' });
	assert.equal(peor.modelo.pasada, 5);
	assert.equal(claves(peor).filter(c => c === 'comprobar.bien').length, 1);
});

test('un ciclo que resta solo se detecta si se llega a él', () => {
	assert.deepEqual(calcular({ ejemplo: 'aparte' }).modelo.sinFin, []);
	assert.deepEqual(calcular({ ejemplo: 'aparte' }, 'D').modelo.sinFin, ['C', 'D', 'E', 'F']);
	const { modelo } = calcular({ ejemplo: 'ciclo' });
	assert.deepEqual(modelo.sinFin, ['B', 'C', 'D', 'E']);
	assert.equal(modelo.distancia.F.v, 2);
});

/** El mismo algoritmo, que además apunta las distancias al acabar cada pasada. */
class ConHistorial extends BellmanFord {
	darPasada() {
		super.darPasada();
		this.historial = [...(this.historial ?? []), structuredClone(this.distancia)];
	}
}

/** El mejor coste desde A con una arista más que antes, como mucho. */
function unaAristaMas(costes, aristas) {
	const nuevos = { ...costes };
	aristas.filter(e => e.de in costes).forEach(e => { nuevos[e.a] = Math.min(nuevos[e.a] ?? Infinity, costes[e.de] + e.peso); });
	return nuevos;
}

test('cada pasada deja bien, al menos, los caminos con tantas aristas como pasadas', () => {
	for (const ejemplo of ['rebajas', 'cadena', 'ciclo', 'aparte']) {
		for (const orden of ['normal', 'reves']) {
			const modelo = new ConHistorial();
			modelo.crear({ ejemplo, orden });
			modelo.recorrer({ origen: 'A' });
			assert.ok(modelo.historial.length >= 2);
			let costes = { A: 0 };
			modelo.historial.forEach((distancia, i) => {
				costes = unaAristaMas(costes, modelo.aristas);
				Object.entries(costes).forEach(([v, coste]) => assert.ok(distancia[v].v <= coste, `${ejemplo}, ${orden}, pasada ${i + 1}: ${v}`));
			});
		}
	}
});

test('un vértice solo no tiene nada que calcular', () => {
	const sesion = new Sesion(bellmanFord, { variante: 'clasico' });
	['B', 'C', 'D', 'E'].forEach(vertice => sesion.ejecutar('quitarVertice', { vertice }));
	sesion.ejecutar('recorrer', { origen: 'A' });
	assert.deepEqual(claves(sesion), ['fin.solo']);
	assert.equal(sesion.modelo.distancia.A.v, 0);
});
