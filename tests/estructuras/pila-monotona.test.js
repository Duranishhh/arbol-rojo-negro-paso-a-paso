// Las dos variantes se comparan con la fuerza bruta: mirar todos los valores de
// detrás, o la ventana entera, cada vez.

import test from 'node:test';
import assert from 'node:assert/strict';
import monotona from '../../sitio/app/estructuras/pilas/pila-monotona/index.js';
import { MAXIMO, NINGUNO } from '../../sitio/app/estructuras/pilas/pila-monotona/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

const valoresDe = datos => datos.map(d => d.v);

/** Lleva la cuenta de lo que debería haber en la fila tras cada operación. */
function crearReferencia({ cierra }) {
	let fila = [];
	let cerrada = false;
	return {
		aplicar(nombre, args) {
			if (nombre === 'vaciar' || nombre === 'recorrer' || (nombre === 'llegar' && cerrada)) {
				fila = [];
				cerrada = false;
			}
			if (nombre === 'llegar' && fila.length < MAXIMO) {
				fila = [...fila, args.valor];
			}
			if (nombre === 'recorrer') {
				fila = args.valores.slice(0, MAXIMO);
				cerrada = cierra;
			}
			if (nombre === 'terminar') {
				cerrada = fila.length > 0;
			}
			return { fila, cerrada };
		}
	};
}

/** Posición del primero que supera al de la posición i, o −1. */
const siguienteMayor = (fila, i) => fila.findIndex((v, j) => j > i && v > fila[i]);

test('siguiente mayor: coincide con mirar uno a uno los de detrás', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const referencia = crearReferencia({ cierra: true });
		alAzar(monotona, 'siguienteMayor', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const { fila, cerrada } = referencia.aplicar(nombre, args);
			assert.deepEqual(valoresDe(modelo.fila), fila, contexto);
			const mayores = fila.map((_, i) => siguienteMayor(fila, i));
			const respuestas = modelo.respuestas.map(r => (r && r !== NINGUNO ? r.pos : r));
			assert.deepEqual(respuestas, mayores.map(j => (j >= 0 ? j : cerrada ? NINGUNO : null)), contexto);
			modelo.respuestas.filter(r => r?.v).forEach(r => assert.equal(r.v, fila[r.pos], contexto));
			const pendientes = cerrada ? [] : fila.map((_, i) => i).filter(i => mayores[i] === -1);
			assert.deepEqual(modelo.pila.map(d => d.pos), pendientes, `${contexto}: esperan los que no tienen respuesta`);
			assert.deepEqual(valoresDe(modelo.pila), pendientes.map(i => fila[i]), contexto);
		} });
	}
});

test('ventana: coincide con buscar el máximo en la ventana entera', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const referencia = crearReferencia({ cierra: false });
		alAzar(monotona, 'ventana', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			const k = sesion.parametros.ancho;
			const { fila } = referencia.aplicar(nombre, args);
			assert.deepEqual(valoresDe(modelo.fila), fila, contexto);
			const maximos = fila.map((_, i) => (i < k - 1 ? null : Math.max(...fila.slice(i - k + 1, i + 1))));
			assert.deepEqual(modelo.maximos.map(d => d && d.v), maximos, contexto);
			// Candidato: está en la ventana y ninguno posterior lo supera.
			const candidatos = fila.map((_, i) => i).filter(i => i >= fila.length - k && siguienteMayor(fila, i) === -1);
			assert.deepEqual(modelo.bicola.map(d => d.pos), candidatos, contexto);
			assert.deepEqual(valoresDe(modelo.bicola), candidatos.map(i => fila[i]), contexto);
		} });
	}
});

test('cada valor entra una vez y sale como mucho una vez', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const variante of Object.keys(monotona.variantes)) {
			alAzar(monotona, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				if (nombre !== 'recorrer') {
					return;
				}
				const n = args.valores.length;
				const { transito, comparaciones = 0 } = sesion.modelo.cuenta;
				const siguenDentro = sesion.modelo.bicola?.length ?? 0;
				assert.equal(transito, 2 * n - siguenDentro, contexto);
				assert.ok(comparaciones < 2 * n, `${contexto}: ${comparaciones} comparaciones`);
			} });
		}
	}
});

const claves = (variante, valores, parametros) => {
	const sesion = new Sesion(monotona, { variante, parametros });
	sesion.ejecutar('recorrer', { valores });
	return sesion.traza.map(c => c.clave);
};
const veces = (todas, clave) => todas.filter(c => c === clave).length;

test('casos conocidos', () => {
	const bajando = claves('siguienteMayor', [9, 7, 5, 3]);
	assert.equal(veces(bajando, 'mayor.anota'), 0);
	const subiendo = claves('siguienteMayor', [1, 2, 3, 4]);
	assert.equal(veces(subiendo, 'mayor.anota'), 3);
	const iguales = claves('siguienteMayor', [5, 5, 5]);
	assert.equal(veces(iguales, 'mayor.igual.solo'), 1);
	assert.equal(veces(iguales, 'mayor.igual'), 1);
	assert.equal(veces(claves('ventana', [5, 5, 3, 5], { ancho: 3 }), 'ventana.caduca'), 1);
	assert.equal(veces(claves('ventana', [1, 2, 3, 4, 5], { ancho: 3 }), 'ventana.caduca'), 0);
});

test('lo dibujado en cada paso es lo que hay en el modelo', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		for (const [variante, dentro, extremo, punta] of [['siguienteMayor', 'pila', 'cima', -1], ['ventana', 'bicola', 'frente', 0]]) {
			alAzar(monotona, variante, { semilla, revisar(sesion, contexto) {
				const { figura } = sesion.traza.at(-1);
				sesion.modelo[dentro].forEach(d => assert.equal(figura.piezas.get(d.id).texto, String(d.v), contexto));
				assert.equal(figura.piezas.get(`puntero:${extremo}`)?.a, sesion.modelo[dentro].at(punta)?.id, contexto);
			} });
		}
	}
});
