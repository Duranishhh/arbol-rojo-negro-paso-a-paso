import test from 'node:test';
import assert from 'node:assert/strict';
import anchuraPesos from '../../sitio/app/estructuras/grafos/anchura-pesos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const SEMILLAS = 24;

/** Referencia: repasar todas las aristas hasta que ninguna mejore nada. */
function distanciasDesde(m, origen) {
	const d = Object.fromEntries(m.vertices.map(v => [v.id, Infinity]));
	d[origen] = 0;
	const sentidos = m.aristas.flatMap(({ de, a, peso }) => (m.dirigido ? [[de, a, peso]] : [[de, a, peso], [a, de, peso]]));
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const [de, a, peso] of sentidos) {
			if (d[de] + peso < d[a]) {
				d[a] = d[de] + peso;
				cambia = true;
			}
		}
	}
	return d;
}

const claves = sesion => sesion.traza.map(c => c.clave);
const conocida = (m, v) => m.distancia[v] ?? Infinity;
const nombre = dato => String(dato?.texto ?? dato);

function sumarCamino(m, contexto) {
	return m.camino.slice(1).reduce((suma, v, i) => {
		const u = m.camino[i];
		const arista = m.aristas.find(e => (e.de === u && e.a === v) || (!m.dirigido && e.a === u && e.de === v));
		assert.ok(arista, `${contexto}: entre ${u} y ${v} no hay arista`);
		return suma + arista.peso;
	}, 0);
}

function sesionCon(variante, parametros, ...acciones) {
	const sesion = new Sesion(anchuraPesos, { variante, parametros });
	acciones.forEach(([operacion, args]) => sesion.ejecutar(operacion, args));
	return sesion;
}

for (const variante of ['ceroUno', 'dial']) {
	for (const dirigido of [false, true]) {
		test(`${variante}${dirigido ? ', dirigido' : ''}: distancias mínimas, caminos reales y salidas en orden`, () => {
			const vistas = { recorrer: 0, irA: 0, sinCamino: 0 };
			for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
				alAzar(anchuraPesos, variante, { semilla, operaciones: 50, parametros: { dirigido }, revisar(sesion, contexto, operacion, args) {
					const m = sesion.modelo;
					if (m.origen === null || sinEfecto(sesion)) {
						return;
					}
					const real = distanciasDesde(m, args.origen);
					const salen = m.definitivos.map(v => real[v]);
					assert.deepEqual(m.definitivos.map(v => conocida(m, v)), salen, `${contexto}: al salir, la distancia ya es la buena`);
					assert.deepEqual(salen, [...salen].sort((a, b) => a - b), contexto);
					assert.equal(new Set(m.definitivos).size, m.definitivos.length, contexto);
					if (operacion === 'recorrer') {
						m.vertices.forEach(({ id }) => assert.equal(conocida(m, id), real[id], `${contexto}: distancia de ${id}`));
						assert.equal(m.fichas().length, 0, contexto);
						vistas.recorrer++;
					}
					else if (real[args.destino] === Infinity) {
						assert.equal(claves(sesion).at(-1), 'sinCamino', contexto);
						vistas.sinCamino++;
					}
					else {
						assert.deepEqual([m.camino[0], m.camino.at(-1)], [args.origen, args.destino], contexto);
						assert.equal(sumarCamino(m, contexto), real[args.destino], contexto);
						vistas.irA++;
					}
				} });
			}
			assert.ok(vistas.recorrer > 100 && vistas.irA > 50 && vistas.sinCamino > 5, `se han probado pocos casos: ${JSON.stringify(vistas)}`);
		});
	}
}

test('cada mejora deja una ficha vieja, y todas se tiran', () => {
	for (const variante of ['ceroUno', 'dial']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(anchuraPesos, variante, { semilla, revisar(sesion, contexto, operacion) {
				if (operacion === 'recorrer') {
					const paso = claves(sesion);
					assert.equal(paso.filter(c => c === 'vieja').length, paso.filter(c => c.endsWith('mejora')).length, contexto);
				}
			} });
		}
	}
});

test('con pesos 0 y 1, solo una arista gratis puede mejorar a quien ya espera', () => {
	let mejoras = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(anchuraPesos, 'ceroUno', { semilla, operaciones: 60, revisar(sesion, contexto) {
			for (const { datos } of sesion.traza.filter(c => c.clave === 'mejora')) {
				assert.equal(nombre(datos.peso), '0', contexto);
				mejoras++;
			}
		} });
	}
	assert.ok(mejoras > 30, `solo ${mejoras} mejoras`);
});

test('las dos variantes dan lo mismo en el mismo grafo', () => {
	for (const origen of 'ABCDEFG') {
		const [bicola, cubetas] = ['ceroUno', 'dial'].map(v => sesionCon(v, { ejemplo: 'peajes' }, ['recorrer', { origen }]).modelo);
		assert.deepEqual(bicola.distancia, cubetas.distancia, `desde ${origen}`);
	}
});

test('hay una cubeta más que el peso máximo', () => {
	const { modelo } = sesionCon('dial', {}, ['recorrer', { origen: 'A' }]);
	assert.equal(modelo.cubetas.length, 5);
	assert.deepEqual(modelo.distancia, { A: 0, B: 2, C: 1, D: 5, E: 5, F: 7, G: 10 });
	assert.equal(sesionCon('dial', {}, ['conectar', { de: 'A', a: 'G', peso: 2 }], ['recorrer', { origen: 'A' }]).modelo.cubetas.length, 5);
});

test('un destino no se da por bueno al entrar, sino al salir', () => {
	const sesion = sesionCon('dial', { ejemplo: 'desvio' }, ['irA', { origen: 'A', destino: 'E' }]);
	const paso = claves(sesion);
	assert.ok(paso.indexOf('aunNo') < paso.indexOf('dial.mejora') && paso.lastIndexOf('dial.mejora') < paso.indexOf('llega'));
	assert.deepEqual([sesion.modelo.distancia.E, sesion.modelo.camino.join('')], [3, 'ABCE']);
});

test('la respuesta correcta de cada pregunta es lo que ocurre después', () => {
	const vistas = {};
	for (const variante of ['ceroUno', 'dial']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(anchuraPesos, variante, { semilla, revisar(sesion, contexto) {
				for (const { clave, datos, respuesta } of sesion.traza) {
					if (respuesta?.opciones) {
						const opciones = respuesta.opciones.map((_, i) => nombre(datos[`opcion${i}`]));
						assert.equal(opciones[respuesta.correcta], nombre(datos.cubeta), contexto);
						assert.ok(opciones.length > 1 && new Set(opciones).size === opciones.length, `${contexto}: ${opciones}`);
						vistas[clave] = (vistas[clave] ?? 0) + 1;
					}
					if (clave.startsWith('descubrir.') && respuesta) {
						assert.equal(respuesta.correcta ?? respuesta, clave === 'descubrir.frente' ? 0 : 1, contexto);
					}
				}
			} });
		}
	}
	for (const clave of ['dial.avanza', 'dial.vuelta', 'dial.descubrir.vuelta']) {
		assert.ok(vistas[clave] > 20, `pocas preguntas de ${clave}: ${vistas[clave]}`);
	}
});
