import test from 'node:test';
import assert from 'node:assert/strict';
import cuadrantes from '../../sitio/app/estructuras/espaciales/arbol-cuadrantes/index.js';
import { DIBUJOS, escribirPixel } from '../../sitio/app/estructuras/espaciales/arbol-cuadrantes/modelo-imagen.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La forma de estos árboles no depende del orden en que se hizo cada cosa, solo de
// los puntos o píxeles que haya. Así que la referencia es construirlo desde cero,
// de arriba abajo, y comparar cuadro a cuadro.

const SEMILLAS = 15;
const leer = texto => texto.match(/\d+/g).map(Number);
const letras = texto => (texto.match(/[A-N]/g) || []).join('');
const nombres = puntos => puntos.map(p => p.v).sort().join('');

// ---- Puntos ---------------------------------------------------------------------

/** El árbol que debe salir: una lista de letras, o los cuatro cuadrantes NO, NE, SO, SE. */
function construir(puntos, capacidad, x = 0, y = 0, lado = 64) {
	if (puntos.length <= capacidad || lado === 2) {
		return nombres(puntos);
	}
	const m = lado / 2;
	const [cx, cy] = [x + m, y + m];
	return [
		construir(puntos.filter(p => p.x < cx && p.y >= cy), capacidad, x, cy, m),
		construir(puntos.filter(p => p.x >= cx && p.y >= cy), capacidad, cx, cy, m),
		construir(puntos.filter(p => p.x < cx && p.y < cy), capacidad, x, y, m),
		construir(puntos.filter(p => p.x >= cx && p.y < cy), capacidad, cx, y, m)
	];
}

const forma = n => (n.hijos ? n.hijos.map(forma) : nombres(n.puntos));

const conPuntos = (puntos, capacidad = 1) => {
	const sesion = new Sesion(cuadrantes, { variante: 'puntos', parametros: { capacidad } });
	puntos.forEach(([x, y]) => sesion.ejecutar('insertar', { valor: `${x}, ${y}` }));
	return sesion;
};

test('con puntos: siempre queda el árbol que saldría al construirlo desde cero', () => {
	for (let capacidad = 1; capacidad <= 4; capacidad++) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let lista = [];
			alAzar(cuadrantes, 'puntos', { semilla: semilla + 100 * capacidad, operaciones: 50, parametros: { capacidad }, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre === 'insertar') {
					const [x, y] = leer(args.valor);
					if (lista.length < 14 && !lista.some(p => p.x === x && p.y === y)) {
						lista.push({ v: m.puntos().find(p => p.x === x && p.y === y)?.v, x, y });
					}
				}
				if (nombre === 'eliminar') {
					lista = lista.filter(p => p.v !== args.punto);
				}
				if (nombre === 'vaciar') {
					lista = [];
				}
				if (nombre === 'rectangulo' && lista.length > 0) {
					const [x1, x2] = [Math.min(args.x1, args.x2), Math.max(args.x1, args.x2)];
					const [y1, y2] = [Math.min(args.y1, args.y2), Math.max(args.y1, args.y2)];
					const esperados = lista.filter(p => x1 <= p.x && p.x <= x2 && y1 <= p.y && p.y <= y2);
					const fin = sesion.traza.at(-1);
					assert.equal(fin.clave, esperados.length ? 'rango.fin' : 'rango.nadie', contexto);
					assert.equal(letras(fin.datos.lista.texto), nombres(esperados), contexto);
				}
				assert.deepEqual(m.puntos().map(p => [p.v, p.x, p.y]).sort(), lista.map(p => [p.v, p.x, p.y]).sort(), contexto);
				assert.deepEqual(forma(m.raiz), construir(lista, capacidad), contexto);
			} });
		}
	}
});

test('con todos los puntos amontonados, el tope de tamaño evita partir sin fin', () => {
	const montones = [[[10, 10], [11, 11], [10, 11], [11, 10]], [[62, 62], [63, 63], [60, 60]], [[0, 0], [1, 1], [2, 2], [3, 3]], [[31, 31], [32, 32], [31, 32], [32, 31]]];
	for (const monton of montones) {
		const sesion = conPuntos(monton);
		const puntos = [...sesion.modelo.puntos()];
		assert.deepEqual(forma(sesion.modelo.raiz), construir(puntos, 1));
		assert.ok(Math.min(...sesion.modelo.hojas().map(h => h.lado)) >= 2);
		while (puntos.length > 0) {
			sesion.ejecutar('eliminar', { punto: puntos.pop().id });
			assert.deepEqual(forma(sesion.modelo.raiz), construir(puntos, 1));
		}
	}
	assert.equal(conPuntos([[10, 10], [11, 11]]).traza.at(-1).clave, 'tope');
});

test('dos puntos bastan para llegar muy hondo, y sin uno de ellos se deshace todo', () => {
	const sesion = conPuntos([[40, 40], [42, 43]]);
	const divisiones = sesion.traza.at(-1).cuenta.divisiones;
	assert.ok(divisiones >= 4, `solo ${divisiones} divisiones`);
	sesion.ejecutar('eliminar', { punto: 'B' });
	assert.equal(sesion.traza.at(-1).cuenta.fusiones, divisiones);
	assert.equal(sesion.modelo.raiz.hijos, null);
});

test('los puntos que caen en una línea son de la derecha y de arriba', () => {
	const casos = [[[32, 10], 3], [[10, 32], 0], [[32, 32], 1], [[31, 31], 2]];
	for (const [punto, cuadrante] of casos) {
		// Uno en cada esquina, para que el plano ya esté partido.
		const sesion = conPuntos([[1, 1], [62, 62], [1, 62], [62, 1], punto]);
		assert.ok(sesion.modelo.puntos(sesion.modelo.raiz.hijos[cuadrante]).some(p => p.v === 'E'), punto.join(', '));
	}
});

test('un punto repetido no se añade, ni con el plano entero ni ya partido', () => {
	for (const puntos of [[[10, 10]], [[10, 10], [50, 50]]]) {
		const sesion = conPuntos([...puntos, [10, 10]], 1);
		assert.equal(sesion.traza.at(-1).clave, 'insertar.repetido');
		assert.equal(sesion.modelo.puntos().length, puntos.length);
	}
});

test('un cuadro fuera del rectángulo se descarta entero, sin mirar sus puntos', () => {
	const sesion = conPuntos([[5, 5], [20, 20], [40, 40]]);
	sesion.ejecutar('rectangulo', { x1: 33, x2: 60, y1: 33, y2: 60 });
	assert.equal(sesion.traza.filter(p => p.clave === 'rango.fuera').length, 1);
	assert.equal(sesion.traza.at(-1).cuenta.mirados, 1);
});

test('un cuadro que cabe entero en el rectángulo se acepta sin mirar sus puntos', () => {
	const sesion = conPuntos([[40, 40], [50, 50], [10, 10]]);
	sesion.ejecutar('rectangulo', { x1: 32, x2: 64, y1: 32, y2: 64 });
	const fin = sesion.traza.at(-1);
	assert.equal(letras(fin.datos.lista.texto), 'AB');
	assert.equal(fin.cuenta.mirados, undefined);
});

// ---- Imagen -----------------------------------------------------------------------

/** El árbol de una imagen: true o false si es toda de un color, o sus cuatro cuadrantes. */
function comprimir(pixeles) {
	const lisos = pixeles.flat();
	if (lisos.every(p => p === lisos[0])) {
		return lisos[0];
	}
	const m = pixeles.length / 2;
	const trozo = (f, c) => comprimir(pixeles.slice(f, f + m).map(fila => fila.slice(c, c + m)));
	return [trozo(0, 0), trozo(0, m), trozo(m, 0), trozo(m, m)];
}

const formaImagen = n => (n.hijos ? n.hijos.map(formaImagen) : n.tinta);

test('con una imagen: siempre queda el árbol que saldría al comprimirla desde cero', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		let pixeles = Array.from({ length: 8 }, () => Array(8).fill(false));
		alAzar(cuadrantes, 'region', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'comprimir') {
				pixeles = DIBUJOS[args.dibujo].map(fila => [...fila].map(l => l === '#'));
			}
			if (nombre === 'pintar') {
				const [f, c] = leer(args.valor);
				pixeles[f - 1][c - 1] = !pixeles[f - 1][c - 1];
			}
			if (nombre === 'vaciar') {
				pixeles = pixeles.map(fila => fila.map(() => false));
			}
			if (nombre === 'contarTinta') {
				const tinta = pixeles.flat().filter(Boolean).length;
				const fin = sesion.traza.at(-1);
				assert.equal(fin.clave === 'tinta.nada' ? 0 : Number(fin.datos.total.texto), tinta, contexto);
			}
			assert.deepEqual(sesion.modelo.pixeles, pixeles, contexto);
			assert.deepEqual(formaImagen(sesion.modelo.raiz), comprimir(pixeles), contexto);
		} });
	}
});

test('pintar toda la imagen píxel a píxel acaba en un solo cuadro', () => {
	const sesion = new Sesion(cuadrantes, { variante: 'region' });
	for (let f = 0; f < 8; f++) {
		for (let c = 0; c < 8; c++) {
			sesion.ejecutar('pintar', { valor: escribirPixel(f, c) });
		}
	}
	assert.equal(sesion.modelo.raiz.hijos, null);
	assert.equal(sesion.modelo.raiz.tinta, true);
	// El último píxel completa tres cuadros, uno dentro de otro.
	assert.equal(sesion.traza.at(-1).cuenta.fusiones, 3);
});

test('el tablero de ajedrez es el peor caso: ni una fusión y un tercio más de nodos', () => {
	const sesion = new Sesion(cuadrantes, { variante: 'region' });
	sesion.ejecutar('comprimir', { dibujo: 'ajedrez' });
	assert.equal(sesion.traza.at(-1).clave, 'comprimir.peor');
	assert.equal(sesion.modelo.hojas().length, 64);
	assert.equal(sesion.modelo.nodos().length, 85);
	sesion.ejecutar('comprimir', { dibujo: 'barco' });
	assert.equal(sesion.modelo.hojas().length, 16);
});
