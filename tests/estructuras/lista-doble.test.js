import test from 'node:test';
import assert from 'node:assert/strict';
import lista from '../../sitio/app/estructuras/listas/lista-doble/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/listas/lista-doble/modelo.js';
import { alAzar } from '../kit/bateria.js';

test('se comporta como un arreglo, leída en los dos sentidos', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let esperado = [];
		alAzar(lista, 'extremos', {
			semilla, operaciones: 60, revisar({ modelo }, contexto, nombre, { valor, posicion }) {
				const cabe = esperado.length < MAXIMO;
				const operaciones = {
					insertarInicio: () => cabe && esperado.unshift(valor), insertarFinal: () => cabe && esperado.push(valor), insertarEn: () => cabe && esperado.splice(posicion, 0, valor),
					eliminar: () => esperado.includes(valor) && esperado.splice(esperado.indexOf(valor), 1), eliminarInicio: () => esperado.shift(), eliminarFinal: () => esperado.pop(),
					invertir: () => esperado.reverse(), vaciar: () => { esperado = []; }
				};
				operaciones[nombre]?.();
				assert.deepEqual(modelo.nodos.map(n => n.v), esperado, contexto);
				const alReves = [];
				for (let n = modelo.cola; n; n = n.ant) { alReves.unshift(n.v); }
				assert.deepEqual(alReves, esperado, `${contexto}, hacia atrás`);
				assert.equal(modelo.tamano, esperado.length, contexto);
			}
		});
	}
});

test('llegar a una posición nunca recorre más de la mitad', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(lista, 'extremos', {
			semilla, revisar(sesion, contexto, nombre) {
				if (nombre === 'insertarEn') {
					const { cuenta } = sesion.traza.at(-1);
					assert.ok((cuenta.visitas || 0) <= Math.ceil(sesion.modelo.tamano / 2) + 1, contexto);
				}
			}
		});
	}
});
