import test from 'node:test';
import assert from 'node:assert/strict';
import ciclos from '../../sitio/app/estructuras/grafos/ciclos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const SEMILLAS = 24;

// ---- Referencias ----------------------------------------------------------------

/** Con flechas: se quitan los vértices a los que no llega ninguna. Si algo resiste, hay un ciclo. */
function hayCicloDirigido({ vertices, aristas }) {
	let quedan = vertices.map(v => v.id);
	for (let antes = Infinity; quedan.length < antes;) {
		antes = quedan.length;
		const vivas = aristas.filter(e => quedan.includes(e.de));
		quedan = quedan.filter(v => vivas.some(e => e.a === v));
	}
	return quedan.length > 0;
}

/** Sin flechas: juntando grupos, una arista con los dos extremos en el mismo cierra un ciclo. */
function hayCicloNoDirigido({ vertices, aristas }) {
	const grupo = Object.fromEntries(vertices.map(v => [v.id, v.id]));
	return aristas.some(({ de, a }) => {
		const [viejo, nuevo] = [grupo[de], grupo[a]];
		Object.keys(grupo).filter(v => grupo[v] === viejo).forEach(v => { grupo[v] = nuevo; });
		return viejo === nuevo;
	});
}

/** Aristas que existen, encadenadas, sin repetir vértice ni arista, y que vuelven al principio. */
function esCiclo({ aristas, ciclo, dirigido }, contexto) {
	assert.ok(ciclo.vertices.length > 0, contexto);
	assert.equal(ciclo.vertices.length, ciclo.aristas.length, contexto);
	assert.equal(new Set(ciclo.vertices).size, ciclo.vertices.length, contexto);
	assert.equal(new Set(ciclo.aristas).size, ciclo.aristas.length, contexto);
	ciclo.aristas.forEach((id, i) => {
		const extremos = [ciclo.vertices[i], ciclo.vertices[(i + 1) % ciclo.vertices.length]];
		const { de, a } = aristas.find(e => e.id === id);
		assert.ok(`${de}${a}` === extremos.join('') || (!dirigido && `${a}${de}` === extremos.join('')), `${contexto}: ${id}`);
	});
}

const claves = sesion => sesion.traza.map(c => c.clave);

/** «Se va por una y se vuelve por la otra» solo es verdad si el ciclo es de dos vértices. */
function comprobarPareja(sesion, contexto) {
	const { ciclo, dirigido } = sesion.modelo;
	assert.equal(claves(sesion).includes('aristas.cierraPareja'), !dirigido && ciclo.vertices.length === 2, contexto);
}

const buscarEn = (variante, ejemplo, previas = []) => {
	const sesion = new Sesion(ciclos, { variante, parametros: { ejemplo } });
	previas.forEach(([nombre, de, a]) => sesion.ejecutar(nombre, { de, a }));
	sesion.ejecutar('buscar');
	return sesion;
};

// ---- Al azar --------------------------------------------------------------------

for (const [variante, hayCiclo] of [['noDirigido', hayCicloNoDirigido], ['dirigido', hayCicloDirigido]]) {
	test(`${variante}: acierta siempre, y el ciclo que enseña lo es`, () => {
		const vistos = { con: 0, sin: 0, bucles: 0, deDos: 0 };
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(ciclos, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
				const m = sesion.modelo;
				if (sinEfecto(sesion)) {
					return;
				}
				if (nombre !== 'buscar') {
					assert.equal(m.ciclo, null, contexto);
					return;
				}
				assert.equal(m.ciclo !== null, hayCiclo(m), contexto);
				if (m.ciclo) {
					vistos.con++;
					vistos.bucles += m.ciclo.vertices.length === 1;
					vistos.deDos += m.ciclo.vertices.length === 2;
					esCiclo(m, contexto);
					comprobarPareja(sesion, contexto);
				}
				else {
					vistos.sin++;
					assert.deepEqual([...m.terminados].sort(), m.vertices.map(v => v.id), contexto);
				}
			} });
		}
		assert.ok(Math.min(...Object.values(vistos)) > 5, `pocos casos de alguna clase: ${JSON.stringify(vistos)}`);
	});

	test(`${variante}: el dibujo marca justo el ciclo encontrado`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(ciclos, variante, { semilla, operaciones: 30, revisar(sesion, contexto, nombre) {
				if (nombre === 'buscar' && sesion.modelo.ciclo) {
					const { piezas } = sesion.traza.at(-1).figura;
					const { vertices, aristas } = sesion.modelo;
					const marcadas = [...vertices, ...aristas].map(p => p.id).filter(id => piezas.get(id).estado === 'solucion');
					assert.deepEqual(marcadas.sort(), [...sesion.modelo.ciclo.vertices, ...sesion.modelo.ciclo.aristas].sort(), contexto);
				}
			} });
		}
	});
}

// ---- Casos señalados ------------------------------------------------------------

test('sin flechas, ir y volver por la misma arista no es un ciclo, pero por dos distintas sí', () => {
	assert.deepEqual(buscarEn('noDirigido', 'pareja').modelo.ciclo.vertices, ['B', 'C']);
	const una = buscarEn('noDirigido', 'pareja', [['desconectar', 'B', 'C']]);
	assert.equal(claves(una).at(-1), 'aristas.fin');
});

test('una arista doble al final de un camino más largo no es el caso de la pareja', () => {
	const sesion = buscarEn('noDirigido', 'dosPartes', [['desconectar', 'A', 'B'], ['conectar', 'E', 'G']]);
	assert.deepEqual(sesion.modelo.ciclo.vertices, ['E', 'F', 'G']);
	assert.ok(claves(sesion).includes('aristas.cierra'));
	comprobarPareja(sesion);
});

test('con flechas, llegar a un vértice terminado no es un ciclo', () => {
	const rombo = buscarEn('dirigido', 'rombo');
	assert.equal(claves(rombo).filter(c => c === 'flechas.terminado').length, 2);
	assert.equal(claves(rombo).at(-1), 'flechas.fin');
	const invertido = buscarEn('dirigido', 'rombo', [['desconectar', 'A', 'D'], ['conectar', 'D', 'A']]);
	assert.deepEqual(invertido.modelo.ciclo.vertices, ['A', 'B', 'D']);
});

test('del ciclo se quita lo que solo sirvió para llegar', () => {
	assert.deepEqual(buscarEn('noDirigido', 'lazo').modelo.ciclo.vertices, ['D', 'E', 'F']);
	assert.deepEqual(buscarEn('dirigido', 'cruce').modelo.ciclo.vertices, ['D', 'E', 'F']);
	assert.deepEqual(buscarEn('noDirigido', 'dosPartes').modelo.ciclo.vertices, ['E', 'F', 'G']);
});

test('la arista de llegada se explica una sola vez por búsqueda', () => {
	assert.equal(claves(buscarEn('noDirigido', 'arbol')).filter(c => c === 'aristas.llegada').length, 1);
});
