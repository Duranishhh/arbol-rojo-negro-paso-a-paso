import test from 'node:test';
import assert from 'node:assert/strict';
import octantes from '../../sitio/app/estructuras/espaciales/arbol-octantes/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La forma del árbol depende solo de los puntos que haya, no del orden. La referencia
// lo construye desde cero leyendo cada coordenada en binario: en cada nivel, el bit de
// x vale 1, el de y vale 2 y el de z vale 4.

const SEMILLAS = 20;
const MAXIMO = 10;
const leer = texto => texto.match(/\d/g).join('');
const TODOS = Array.from({ length: 512 }, (_, i) => [i >> 6, (i >> 3) & 7, i & 7].join(''));

const octante = (sitio, bit) => [...sitio].reduce((suma, c, eje) => suma + (((Number(c) >> bit) & 1) << eje), 0);

/** Un cubo es su punto («526»), nada (null) o una lista de ocho. */
function construir(sitios, bit = 2) {
	return sitios.length <= 1
		? sitios[0] ?? null
		: Array.from({ length: 8 }, (_, i) => construir(sitios.filter(s => octante(s, bit) === i), bit - 1));
}

/** Lo que guarda el cubo sin partir en el que cae un sitio: un punto o nada. */
const vecino = (arbol, sitio, bit = 2) => (Array.isArray(arbol) ? vecino(arbol[octante(sitio, bit)], sitio, bit - 1) : arbol);

const sitioDe = p => `${p.x}${p.y}${p.z}`;
const forma = n => (n.hijos ? n.hijos.map(forma) : n.punto ? sitioDe(n.punto) : null);
const separar = sitio => [...sitio].join(', ');

const con = (...sitios) => {
	const sesion = new Sesion(octantes, { variante: 'puntos' });
	sitios.forEach(s => sesion.ejecutar('insertar', { valor: separar(s) }));
	return sesion;
};

const cuantas = (sesion, clave) => sesion.traza.filter(p => p.clave === clave).length;

test('siempre queda el árbol que saldría al construirlo desde cero, y buscar acierta', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let puntos = new Map();
		alAzar(octantes, 'puntos', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
			const m = sesion.modelo;
			const fin = sesion.traza.at(-1);
			if (nombre === 'insertar') {
				const sitio = leer(args.valor);
				const repetido = [...puntos.values()].includes(sitio);
				if (puntos.size === MAXIMO) {
					assert.equal(fin.clave, 'lleno', contexto);
				}
				else if (repetido) {
					assert.equal(fin.clave, 'insertar.repetido', contexto);
				}
				else {
					puntos.set([...'ABCDEFGHIJ'].find(l => !puntos.has(l)), sitio);
				}
			}
			if (nombre === 'eliminar') {
				puntos.delete(args.punto);
			}
			if (nombre === 'vaciar') {
				puntos = new Map();
			}
			if (nombre === 'buscar') {
				assert.equal(fin.clave === 'buscar.esta', [...puntos.values()].includes(leer(args.valor)), contexto);
			}
			assert.deepEqual(m.puntos().map(p => [p.v, sitioDe(p)]).sort(), [...puntos].sort(), contexto);
			assert.deepEqual(forma(m.raiz), construir([...puntos.values()]), contexto);
		} });
	}
});

test('buscar acierta en las 512 casillas y nunca mira más de un punto', () => {
	const sitios = ['116', '611', '261', '666', '526', '437', '000', '777'];
	const sesion = con(...sitios);
	const arbol = construir(sitios);
	for (const sitio of TODOS) {
		sesion.ejecutar('buscar', { valor: separar(sitio) });
		const fin = sesion.traza.at(-1);
		const guardado = vecino(arbol, sitio);
		assert.equal(fin.clave, guardado === null ? 'buscar.vacio' : guardado === sitio ? 'buscar.esta' : 'buscar.otro', sitio);
		assert.ok((fin.cuenta.mirados || 0) <= 1, sitio);
	}
	assert.deepEqual(forma(sesion.modelo.raiz), construir(sitios), 'buscar no cambia nada');
});

test('un segundo punto parte el cubo tantas veces como niveles comparte con el primero', () => {
	for (const primero of ['000', '356', '437']) {
		for (const segundo of TODOS.filter((s, i) => s !== primero && i % 3 === 0)) {
			const compartidos = [2, 1, 0].findIndex(bit => octante(primero, bit) !== octante(segundo, bit));
			const sesion = con(primero, segundo);
			assert.equal(cuantas(sesion, 'partir'), compartidos + 1, `${primero} y ${segundo}`);
			sesion.ejecutar('eliminar', { punto: 'A' });
			assert.equal(sesion.modelo.raiz.hijos, null);
			assert.equal(sesion.traza.at(-1).cuenta.fusiones, compartidos + 1);
			assert.equal(sitioDe(sesion.modelo.raiz.punto), segundo);
		}
	}
});

test('la respuesta de cada pregunta de octante es el octante al que se baja', () => {
	const sesion = con('116', '661', '526', '437');
	const preguntas = sesion.traza.filter(p => p.respuesta && typeof p.respuesta === 'object');
	assert.deepEqual(preguntas.map(p => p.respuesta.opciones[p.respuesta.correcta]), [2, 1, 0].map(bit => `El octante ${octante('437', bit)}`));
});

test('ocho puntos, uno por octante, caben con una sola división', () => {
	const sesion = con('221', '612', '162', '551', '126', '625', '256', '666');
	assert.equal(sesion.modelo.nodos().length, 9);
	assert.deepEqual(sesion.modelo.raiz.hijos.map(h => sitioDe(h.punto)), ['221', '612', '162', '551', '126', '625', '256', '666']);
});
