import test from 'node:test';
import assert from 'node:assert/strict';
import indexado from '../../sitio/app/estructuras/monticulos/monticulo-indexado/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const visto = (sesion, clave) => sesion.traza.some(p => p.clave === clave);

/** La tabla y el arreglo son inversos uno del otro, y las prioridades son las esperadas. */
function comprobarEstado(modelo, dentro, contexto) {
	const real = new Map(modelo.monticulo.map(e => [e.v, modelo.prioridadDe(e)]));
	assert.deepEqual([...real].sort(), [...dentro].sort(), contexto);
	assert.equal(modelo.monticulo.length, dentro.size, contexto);
	modelo.monticulo.forEach((e, i) => {
		assert.equal(modelo.posicionDe(e), i, contexto);
		if (i > 0) {
			const padre = modelo.monticulo[Math.floor((i - 1) / 2)];
			assert.ok(dentro.get(padre.v) <= dentro.get(e.v), contexto);
		}
	});
	const fuera = modelo.elementos.filter(e => !dentro.has(e.v));
	assert.ok(fuera.every(e => modelo.posicionDe(e) === null && modelo.prioridadDe(e) === null), contexto);
}

/** Cada operación, con un Map y mirándolos todos. */
const referencia = {
	insertar(dentro, { nombre, valor }, sesion, contexto) {
		assert.equal(visto(sesion, 'insertar.repetido'), dentro.has(nombre), contexto);
		if (!dentro.has(nombre)) { dentro.set(nombre, valor); }
	},
	cambiar(dentro, { nombre, valor }, sesion, contexto) {
		assert.equal(visto(sesion, 'falta'), !dentro.has(nombre), contexto);
		if (dentro.has(nombre)) { dentro.set(nombre, valor); }
	},
	quitar(dentro, { nombre }, sesion, contexto) {
		assert.equal(visto(sesion, 'falta'), !dentro.has(nombre), contexto);
		dentro.delete(nombre);
	},
	sacar(dentro, _, sesion, contexto) {
		const salen = [...dentro.keys()].filter(n => !sesion.modelo.contiene(sesion.modelo.elemento(n)));
		assert.equal(salen.length, dentro.size > 0 ? 1 : 0, contexto);
		if (salen.length > 0) {
			assert.equal(dentro.get(salen[0]), Math.min(...dentro.values()), contexto);
			dentro.delete(salen[0]);
		}
	},
	buscar(dentro, { nombre }, sesion, contexto) {
		assert.equal(visto(sesion, 'localiza'), dentro.has(nombre), contexto);
	},
	consultar(dentro, _, sesion, contexto) {
		assert.equal(visto(sesion, 'vacio'), dentro.size === 0, contexto);
	},
	vaciar(dentro) { dentro.clear(); }
};

test('se comporta como un Map del que siempre sale la prioridad más baja', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		const dentro = new Map();
		alAzar(indexado, 'minimo', {
			semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
				referencia[nombre](dentro, args, sesion, contexto);
				comprobarEstado(sesion.modelo, dentro, contexto);
			}
		});
	}
});

test('nadie se mueve más niveles de los que tiene el árbol y encontrarlo cuesta una mirada', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(indexado, 'minimo', {
			semilla, operaciones: 80, revisar(sesion, contexto, nombre) {
				const { intercambios = 0, accesos = 0 } = sesion.traza.at(-1).cuenta;
				assert.ok(intercambios <= 3, contexto);
				if (['cambiar', 'quitar', 'buscar'].includes(nombre)) {
					assert.equal(accesos, 1, contexto);
				}
			}
		});
	}
});

const preguntaQuienTapa = letras => {
	const sesion = new Sesion(indexado, { variante: 'minimo' });
	letras.forEach(([nombre, valor]) => sesion.ejecutar('insertar', { nombre, valor }));
	sesion.ejecutar('sacar', {});
	return sesion.traza.find(p => p.clave === 'retirar.tapa').respuesta !== undefined;
};

test('solo se pregunta quién tapa el hueco si el último no es a la vez el mejor hijo', () => {
	assert.equal(preguntaQuienTapa([['A', 1], ['B', 2]]), false);
	assert.equal(preguntaQuienTapa([['A', 1], ['B', 3], ['C', 2]]), false);
	assert.equal(preguntaQuienTapa([['A', 1], ['B', 2], ['C', 2]]), false);
	assert.equal(preguntaQuienTapa([['A', 1], ['B', 2], ['C', 3]]), true);
	assert.equal(preguntaQuienTapa([['A', 1], ['B', 2], ['C', 3], ['D', 4]]), true);
});
