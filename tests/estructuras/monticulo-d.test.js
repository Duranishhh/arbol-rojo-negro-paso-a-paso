import test from 'node:test';
import assert from 'node:assert/strict';
import monticuloD from '../../sitio/app/estructuras/monticulos/monticulo-d/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const ascendente = (a, b) => a - b;
const CAPACIDAD = 21;

/** Lo mismo con una lista ordenada. Devuelve el valor que tiene que salir, si sale alguno. */
function aplicar(lista, nombre, { valor, nuevo, valores }) {
	if (nombre === 'insertar' && lista.length < CAPACIDAD) { lista.push(valor); }
	if (nombre === 'construir') { lista.splice(0, Infinity, ...valores); }
	if (nombre === 'vaciar') { lista.length = 0; }
	if (nombre === 'rebajar' && lista.includes(valor) && nuevo < valor) { lista[lista.indexOf(valor)] = nuevo; }
	const sale = nombre === 'extraer' ? lista.shift() : undefined;
	lista.sort(ascendente);
	return sale;
}

/** Niveles de un árbol completo, contando cuántos nodos caben en cada uno. */
function nivelesNecesarios(n, d) {
	let k = 0;
	for (let caben = 0, enNivel = 1; caben < n; caben += enNivel, enNivel *= d) { k++; }
	return k;
}

for (const d of [2, 3, 4]) {
	test(`con ${d} hijos: sale siempre el menor, no se pierde ninguno y cada padre cumple`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			const lista = [];
			alAzar(monticuloD, 'minimo', {
				semilla, operaciones: 60, parametros: { d }, revisar({ modelo, traza }, contexto, nombre, args) {
					const sale = aplicar(lista, nombre, args);
					if (sale !== undefined) {
						assert.equal(traza[0].datos.raiz.texto.replace('−', '-'), String(sale), contexto);
					}
					const datos = modelo.datos.map(x => x.v);
					assert.deepEqual([...datos].sort(ascendente), lista, contexto);
					datos.forEach((padre, i) => {
						for (let k = 1; k <= d; k++) {
							assert.ok(d * i + k >= datos.length || padre <= datos[d * i + k], `${contexto}: posición ${i}, hijo ${k}`);
						}
					});
					assert.equal(modelo.niveles(), nivelesNecesarios(datos.length, d), contexto);
				}
			});
		}
	});

	test(`con ${d} hijos: las comparaciones no pasan de lo prometido`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			alAzar(monticuloD, 'minimo', {
				semilla, operaciones: 60, parametros: { d }, revisar({ modelo, traza }, contexto, nombre) {
					const hechas = traza.at(-1).cuenta.comparaciones || 0;
					const saltos = Math.max(0, nivelesNecesarios(modelo.datos.length, d) - 1);
					const tope = { insertar: saltos, rebajar: saltos, extraer: d * saltos, construir: 2 * d * modelo.datos.length, vaciar: 0 }[nombre];
					assert.ok(hechas <= tope, `${contexto}: ${hechas} comparaciones, tope ${tope}`);
				}
			});
		}
	});
}

test('los dos ejemplos enfrentados: más hijos abaratan insertar y encarecen sacar', () => {
	const costes = d => {
		const { preparar, mostrar } = monticuloD.variantes.minimo.escenarios.find(e => e.parametros.d === d && e.mostrar.length === 2);
		const sesion = new Sesion(monticuloD, { variante: 'minimo', parametros: { d } });
		preparar.forEach(accion => sesion.ejecutar(...accion));
		return mostrar.map(accion => {
			sesion.ejecutar(...accion);
			return sesion.traza.at(-1).cuenta.comparaciones;
		});
	};
	const [sacarCon2, insertarCon2] = costes(2);
	const [sacarCon4, insertarCon4] = costes(4);
	assert.ok(insertarCon4 < insertarCon2, `insertar: ${insertarCon4} y ${insertarCon2}`);
	assert.ok(sacarCon4 > sacarCon2, `sacar: ${sacarCon4} y ${sacarCon2}`);
});

test('un caso hecho a mano: por dónde baja el último y cuánto cuesta', () => {
	const sesion = new Sesion(monticuloD, { variante: 'minimo', parametros: { d: 3 } });
	sesion.ejecutar('construir', { valores: [2, 7, 4, 9, 15, 11, 20, 6, 13, 18] });
	sesion.ejecutar('extraer', {});
	assert.deepEqual(sesion.modelo.datos.map(x => x.v), [4, 7, 6, 9, 15, 11, 20, 18, 13]);
	// Tres con los hijos de la raíz y dos con los de la posición 2, que solo tiene dos.
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 5);
});
