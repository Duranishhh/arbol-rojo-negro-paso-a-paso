import test from 'node:test';
import assert from 'node:assert/strict';
import indice from '../../sitio/app/estructuras/conjuntos/indice-invertido/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;
const claves = sesion => sesion.traza.map(c => c.clave);
const numeros = lista => lista.map(d => Number(d.texto ?? d.v ?? d));

/** Referencia: los textos tal cual. Buscar es leerlos todos, sin ningún índice. */
const leyendo = (textos, vale) => textos.flatMap((t, i) => (vale(t.split(' ')) ? [i + 1] : []));

/** El resultado que se ha contado en el último paso, o vacío si dice que no hay. */
function respuesta(sesion) {
	const { clave, datos } = sesion.traza.at(-1);
	return ['buscar.no', 'ambas.falta', 'ambas.vacio', 'mezcla.ningunaFila'].includes(clave) ? [] : textoANumeros(datos.lista);
}

const textoANumeros = lista => (Array.isArray(lista) ? numeros(lista) : (lista.texto.match(/\d+/g) || []).map(Number));

/** Repite al azar llevando aparte los documentos que se han aceptado. */
function comparar(revisar) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let textos = [];
		alAzar(indice, 'listas', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'vaciar') { textos = []; }
			if (nombre === 'indexar' && claves(sesion).at(-1) === 'indexar.fin') { textos.push(args.valor); }
			revisar(sesion, contexto, nombre, args, textos);
		} });
	}
}

test('el índice contiene justo los pares de palabra y documento que hay en los textos', () => {
	comparar(({ modelo }, contexto, nombre, args, textos) => {
		const palabras = new Set(textos.flatMap(t => t.split(' ')));
		assert.deepEqual(new Set(modelo.palabras()), palabras, contexto);
		assert.equal(modelo.filas.length, palabras.size, contexto);
		modelo.filas.forEach(f => assert.deepEqual(f.lista.map(d => d.v), leyendo(textos, t => t.includes(f.v)), contexto));
		assert.equal(modelo.actual, null, contexto);
		assert.equal(modelo.consulta, null, contexto);
	});
});

test('las tres búsquedas responden lo mismo que leer todos los textos', () => {
	const vale = {
		buscar: ({ palabra }) => t => t.includes(palabra),
		buscarAmbas: ({ palabra, otra }) => t => t.includes(palabra) && t.includes(otra),
		buscarAlguna: ({ palabra, otra }) => t => t.includes(palabra) || t.includes(otra)
	};
	const vistas = new Set();
	comparar((sesion, contexto, nombre, args, textos) => {
		if (vale[nombre]) {
			vistas.add(nombre);
			assert.deepEqual(respuesta(sesion), leyendo(textos, vale[nombre](args)), contexto);
		}
	});
	assert.equal(vistas.size, 3);
});

test('cada comparación avanza un cursor, así que nunca hay más que números en las dos listas', () => {
	comparar((sesion, contexto, nombre, { palabra, otra }) => {
		if (!nombre.startsWith('buscarA') || palabra === otra) {
			return;
		}
		const [a, b] = [palabra, otra].map(p => sesion.modelo.filaDe(p)?.lista.length ?? 0);
		const { comparaciones = 0 } = sesion.traza.at(-1).cuenta;
		assert.ok(a && b ? comparaciones >= Math.min(a, b) && comparaciones < a + b : comparaciones === 0, `${contexto}: ${comparaciones} con ${a} y ${b}`);
	});
});

test('las preguntas de la mezcla aciertan con el número menor y con lo que sobra', () => {
	comparar((sesion, contexto) => {
		for (const { clave, datos, respuesta: r } of sesion.traza) {
			if (clave === 'ambas.menor' || clave === 'ambas.igual') {
				const [x, y] = numeros([datos.x, datos.y]);
				assert.equal(r.correcta, x < y ? 0 : x > y ? 1 : 2, contexto);
			}
			if (clave === 'alguna.menor') {
				const [x, y, menor] = numeros([datos.x, datos.y, datos.menor]);
				assert.equal(menor, Math.min(x, y), contexto);
				assert.equal(r.correcta, x < y ? 0 : 1, contexto);
			}
			if (clave.endsWith('.resto')) {
				assert.equal(r.correcta ?? r, clave === 'ambas.resto' ? 0 : 1, contexto);
			}
		}
	});
});

const sesionCon = (...textos) => {
	const sesion = new Sesion(indice, { variante: 'listas' });
	textos.forEach(valor => sesion.ejecutar('indexar', { valor }));
	return sesion;
};

test('una palabra repetida en un documento se apunta una sola vez', () => {
	const sesion = sesionCon('pan pan pan');
	assert.deepEqual(sesion.modelo.filaDe('pan').lista.map(d => d.v), [1]);
	assert.equal(claves(sesion).filter(c => c === 'palabra.repetida').length, 2);
});

test('las mayúsculas no cuentan, ni al indexar ni al buscar', () => {
	const sesion = sesionCon('Gato NEGRO');
	assert.deepEqual(sesion.modelo.palabras(), ['gato', 'negro']);
	sesion.ejecutar('buscar', { palabra: 'GATO' });
	assert.deepEqual(respuesta(sesion), [1]);
});

test('vaciar deja el índice como al principio, y vacío lo dice', () => {
	const sesion = sesionCon('gato negro', 'gato');
	sesion.ejecutar('vaciar', {});
	assert.deepEqual(claves(sesion), ['vaciar']);
	sesion.ejecutar('vaciar', {});
	assert.deepEqual(claves(sesion), ['vaciar.nada']);
	sesion.ejecutar('indexar', { valor: 'pan' });
	assert.deepEqual(sesion.modelo.filas.map(f => [f.v, f.lista.map(d => d.v)]), [['pan', [1]]]);
});

test('un documento que no cabe no deja rastro', () => {
	const sesion = sesionCon('a b c d', 'e f g h');
	sesion.ejecutar('indexar', { valor: 'i j k' });
	assert.deepEqual(claves(sesion), ['indexar.sinFilas']);
	assert.equal(sesion.modelo.documentos.length, 2);
	assert.equal(sesion.modelo.filas.length, 8);
	sesion.ejecutar('indexar', { valor: 'i j j i' });
	assert.equal(sesion.modelo.filas.length, 10);
	for (let k = 0; k < 5; k++) { sesion.ejecutar('indexar', { valor: 'a' }); }
	assert.deepEqual(claves(sesion), ['indexar.lleno']);
	assert.equal(sesion.modelo.documentos.length, 7);
});
