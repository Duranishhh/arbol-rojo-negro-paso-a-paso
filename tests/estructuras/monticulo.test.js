import test from 'node:test';
import assert from 'node:assert/strict';
import monticulo from '../../sitio/app/estructuras/monticulos/monticulo/index.js';
import { alAzar } from '../kit/bateria.js';

for (const [variante, comparar] of [['minimo', (a, b) => a - b], ['maximo', (a, b) => b - a]]) {
	test(`${variante}: siempre sale el que toca y no se pierde ninguno`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let dentro = [];
			alAzar(monticulo, variante, {
				semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
					const { modelo, traza } = sesion;
					if (nombre === 'insertar' && !traza.some(p => p.clave === 'insertar.lleno')) { dentro.push(args.valor); }
					if (nombre === 'construir') { dentro = [...args.valores]; }
					if (nombre === 'vaciar') { dentro = []; }
					dentro.sort(comparar);
					if (nombre === 'extraer' && dentro.length > 0) {
						assert.equal(traza[0].datos.raiz.texto.replace('−', '-'), String(dentro.shift()), contexto);
					}
					if (nombre === 'ordenar' && dentro.length > 1) {
						assert.deepEqual(modelo.ordenados.map(d => d.v), [...dentro].reverse(), contexto);
						dentro = [];
					}
					assert.deepEqual(modelo.datos.map(d => d.v).sort(comparar), dentro, contexto);
				}
			});
		}
	});
}

test('construir de una vez cuesta un número lineal de comparaciones', () => {
	for (let semilla = 1; semilla <= 10; semilla++) {
		alAzar(monticulo, 'minimo', {
			semilla, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'construir') {
					assert.ok((sesion.traza.at(-1).cuenta.comparaciones || 0) <= 2 * args.valores.length, contexto);
				}
			}
		});
	}
});
