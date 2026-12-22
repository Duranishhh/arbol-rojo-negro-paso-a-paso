import test from 'node:test';
import assert from 'node:assert/strict';
import rojoNegro from '../../sitio/app/estructuras/equilibrados/rojo-negro/index.js';
import { alAzar } from '../kit/bateria.js';

test('guarda lo que debe y nunca se alarga más de la cuenta', () => {
	const casos = new Set();
	for (let semilla = 1; semilla <= 25; semilla++) {
		let esperado = [];
		alAzar(rojoNegro, 'clasico', {
			semilla, operaciones: 90, revisar({ modelo, traza }, contexto, nombre, { valor }) {
				traza.forEach(p => casos.add(p.clave));
				if (nombre === 'insertar' && !traza.some(p => p.clave === 'lleno')) { esperado.push(valor); }
				if (nombre === 'eliminar' && esperado.includes(valor)) { esperado.splice(esperado.indexOf(valor), 1); }
				if (nombre === 'vaciar') { esperado = []; }
				esperado.sort((a, b) => a - b);
				assert.deepEqual(modelo.valores(), esperado, contexto);
				assert.ok(modelo.altura() <= 2 * Math.log2(esperado.length + 1) + 1e-9, `${contexto}: altura ${modelo.altura()} con ${esperado.length}`);
				const { rotaciones = 0 } = traza.at(-1).cuenta;
				assert.ok(rotaciones <= (nombre === 'insertar' ? 2 : 3), `${contexto}: ${rotaciones} giros`);
			}
		});
	}
	for (const caso of ['ins1.pinta', 'ins2.gira', 'ins3.gira', 'del1.gira', 'del2.sube', 'del2.padreRojo', 'del3.gira', 'del4.gira']) {
		assert.ok(casos.has(caso), `el azar no llegó a ${caso}`);
	}
});
