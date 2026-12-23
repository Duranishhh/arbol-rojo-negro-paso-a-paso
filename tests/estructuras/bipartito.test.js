import test from 'node:test';
import assert from 'node:assert/strict';
import bipartito from '../../sitio/app/estructuras/grafos/bipartito/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const EJEMPLOS = ['hexagono', 'pentagono', 'partes', 'rejilla', 'arbol', 'tresConTres'];

/** Prueba todos los repartos posibles en dos grupos: lento, pero sin ninguna idea ingeniosa. */
function bastanDosColores({ vertices, aristas }) {
	const lugar = Object.fromEntries(vertices.map((v, i) => [v.id, i]));
	const grupo = (reparto, v) => (reparto >> lugar[v]) & 1;
	for (let reparto = 0; reparto < 2 ** vertices.length; reparto++) {
		if (aristas.every(e => grupo(reparto, e.de) !== grupo(reparto, e.a))) { return true; }
	}
	return false;
}

function revisarReparto(modelo, contexto) {
	assert.equal(modelo.columnas, true, `${contexto}: tenía que ser bipartito`);
	assert.deepEqual(modelo.ciclo, [], contexto);
	assert.ok(modelo.vertices.every(v => ['a', 'b'].includes(modelo.color[v.id])), `${contexto}: alguien sin pintar`);
	assert.ok(modelo.aristas.every(e => modelo.color[e.de] !== modelo.color[e.a]), `${contexto}: una arista une dos iguales`);
	assert.equal(new Set(modelo.comprobadas).size, modelo.aristas.length, `${contexto}: aristas sin comprobar`);
	assert.equal(modelo.comprobadas.length, modelo.aristas.length, `${contexto}: aristas comprobadas dos veces`);
}

function revisarCiclo(modelo, contexto) {
	const { ciclo, aristas } = modelo;
	assert.equal(modelo.columnas, false, `${contexto}: no es bipartito`);
	assert.equal(ciclo.length % 2, 1, `${contexto}: el ciclo no es impar`);
	assert.equal(new Set(ciclo).size, ciclo.length, `${contexto}: el ciclo repite vértices`);
	ciclo.forEach((v, i) => {
		const w = ciclo[(i + 1) % ciclo.length];
		assert.ok(aristas.some(e => (e.de === v && e.a === w) || (e.de === w && e.a === v)), `${contexto}: falta la arista ${v}-${w}`);
	});
}

test('acierta siempre, y lo demuestra con un reparto o con un ciclo impar', () => {
	const veces = { si: 0, no: 0, bucle: 0 };
	for (let semilla = 1; semilla <= 36; semilla++) {
		alAzar(bipartito, 'anchura', {
			semilla, parametros: { ejemplo: EJEMPLOS[semilla % EJEMPLOS.length] },
			revisar({ modelo }, contexto, nombre) {
				if (nombre !== 'comprobar') { return; }
				if (bastanDosColores(modelo)) {
					veces.si++;
					revisarReparto(modelo, contexto);
				}
				else {
					veces[modelo.ciclo.length === 1 ? 'bucle' : 'no']++;
					revisarCiclo(modelo, contexto);
				}
			}
		});
	}
	assert.ok(Object.values(veces).every(n => n >= 10), `pocas pruebas de algún tipo: ${JSON.stringify(veces)}`);
});

/** Hace las acciones una tras otra y devuelve el grafo y las claves de la última. */
function tras(ejemplo, ...acciones) {
	const sesion = new Sesion(bipartito, { variante: 'anchura', parametros: { ejemplo } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return { modelo: sesion.modelo, claves: sesion.traza.map(c => c.clave) };
}

test('los ejemplos dan el resultado conocido, se empiece por donde se empiece', () => {
	const sonBipartitos = { hexagono: true, pentagono: false, partes: false, rejilla: true, arbol: true, tresConTres: true };
	const largo = { pentagono: 5, partes: 3 };
	for (const [ejemplo, esperado] of Object.entries(sonBipartitos)) {
		for (const { id } of tras(ejemplo).modelo.vertices) {
			const { modelo } = tras(ejemplo, ['comprobar', { origen: id }]);
			assert.equal(modelo.columnas, esperado, `${ejemplo} desde ${id}`);
			assert.equal(modelo.ciclo.length, largo[ejemplo] || 0, `${ejemplo} desde ${id}`);
		}
	}
});

test('un bucle lejos del inicio basta para que no sea bipartito', () => {
	const { modelo, claves } = tras('hexagono', ['conectar', { de: 'D', a: 'D' }], ['comprobar', { origen: 'A' }]);
	assert.deepEqual(modelo.ciclo, ['D']);
	assert.equal(claves.at(-1), 'fin.bucle');
});
