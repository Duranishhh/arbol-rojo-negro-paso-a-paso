import test from 'node:test';
import assert from 'node:assert/strict';
import anchura from '../../sitio/app/estructuras/grafos/anchura/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

/** Distancias por relajación repetida: otro método, para no comparar el código consigo mismo. */
function distancias({ vertices, aristas, dirigido }, origen) {
	const d = Object.fromEntries(vertices.map(v => [v.id, Infinity]));
	d[origen] = 0;
	for (let k = 0; k < vertices.length; k++) {
		for (const { de, a } of aristas) {
			d[a] = Math.min(d[a], d[de] + 1);
			if (!dirigido) { d[de] = Math.min(d[de], d[a] + 1); }
		}
	}
	return Object.fromEntries(Object.entries(d).filter(([, n]) => n < Infinity));
}

test('las distancias son las mínimas y se visita por orden de cercanía', () => {
	let recorridos = 0;
	for (let semilla = 1; semilla <= 25; semilla++) {
		alAzar(anchura, 'cola', {
			semilla, revisar({ modelo }, contexto, nombre, { origen }) {
				if (nombre !== 'recorrer') { return; }
				recorridos++;
				const esperado = distancias(modelo, origen);
				assert.deepEqual({ ...modelo.distancia }, Object.fromEntries(Object.keys(modelo.distancia).map(v => [v, esperado[v]])), contexto);
				assert.equal(Object.keys(modelo.distancia).length, Object.keys(esperado).length, contexto);
				const orden = modelo.orden.map(f => esperado[f.v]);
				assert.deepEqual(orden, [...orden].sort((a, b) => a - b), contexto);
				assert.equal(modelo.arbol.length, modelo.orden.length - 1, `${contexto}: aristas del árbol`);
			}
		});
	}
	assert.ok(recorridos > 100);
});

test('una edición que no cambia nada conserva el resultado, y una de verdad lo borra', () => {
	const sesion = new Sesion(anchura, { variante: 'cola' });
	const { de, a } = sesion.modelo.aristas[0];
	sesion.ejecutar('recorrer', { origen: de });
	const orden = sesion.modelo.orden.map(f => f.v);
	assert.ok(orden.length > 1);
	sesion.ejecutar('conectar', { de, a });
	assert.deepEqual(sesion.modelo.orden.map(f => f.v), orden);
	sesion.ejecutar('desconectar', { de, a });
	assert.equal(sesion.modelo.orden.length, 0);
});
