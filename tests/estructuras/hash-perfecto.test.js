import test from 'node:test';
import assert from 'node:assert/strict';
import hash from '../../sitio/app/estructuras/hash/hash-perfecto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 25;
const vistas = sesion => sesion.traza.map(c => c.clave);
const numeros = (a, b) => a - b;
/** La cuenta escrita aparte, sin usar la del modelo. */
const cuenta = ({ a, b }, clave, casillas) => ((a * clave + b) % 101) % casillas;

const nueva = (claves, parametros) => {
	const sesion = new Sesion(hash, { variante: 'niveles', parametros });
	sesion.ejecutar('construir', { claves });
	return sesion;
};

/** Lo que promete el hash perfecto, comprobado casilla a casilla. */
function comprobarTabla(modelo, conjunto, contexto) {
	const n = conjunto.size;
	assert.equal(modelo.cubetas.length, n, contexto);
	assert.deepEqual(modelo.claves().sort(numeros), [...conjunto].sort(numeros), contexto);
	let total = 0;
	modelo.cubetas.forEach((cubeta, j) => {
		const suyas = [...conjunto].filter(k => cuenta(modelo.reparto, k, n) === j);
		assert.equal(cubeta.casillas.length, suyas.length ** 2, contexto);
		assert.equal(cubeta.claves.length, 0, contexto);
		assert.equal(cubeta.funcion !== null, suyas.length > 1, contexto);
		suyas.forEach(k => {
			const s = cubeta.funcion ? cuenta(cubeta.funcion, k, cubeta.casillas.length) : 0;
			assert.equal(cubeta.casillas[s].v, k, contexto);
		});
		total += cubeta.casillas.length;
	});
	assert.ok(n === 0 || total < 4 * n, contexto);
	assert.equal(modelo.total(), total, contexto);
	assert.equal(modelo.calculo, null, contexto);
	assert.equal(modelo.choque, null, contexto);
}

test('guarda lo mismo que un conjunto y encuentra lo mismo que él', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let conjunto = new Set();
		alAzar(hash, 'niveles', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'construir') {
				conjunto = new Set(args.claves);
				assert.equal(vistas(sesion).includes('construir.repetidas'), conjunto.size < args.claves.length, contexto);
			}
			if (nombre === 'buscar') {
				assert.equal(vistas(sesion).at(-1) === 'buscar.si', conjunto.has(args.clave), contexto);
			}
			comprobarTabla(sesion.modelo, conjunto, contexto);
		} });
	}
});

test('ninguna búsqueda pasa de dos accesos y una comparación, esté o no la clave', () => {
	const azar = crearAzar(77);
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const conjunto = new Set(Array.from({ length: azar.entre(1, 10) }, () => azar.entre(0, 100)));
		const sesion = nueva([...conjunto], { multiplicar: azar.entre(1, 100), sumar: azar.entre(0, 100) });
		comprobarTabla(sesion.modelo, conjunto, `semilla ${semilla}`);
		for (let clave = 0; clave <= 100; clave++) {
			sesion.ejecutar('buscar', { clave });
			const { clave: final, cuenta: trabajo } = sesion.traza.at(-1);
			assert.equal(final === 'buscar.si', conjunto.has(clave));
			assert.ok(trabajo.accesos <= 2 && (trabajo.comparaciones || 0) <= 1);
			assert.ok(!conjunto.has(clave) || (trabajo.accesos === 2 && trabajo.comparaciones === 1));
		}
	}
});

test('el primer reparto se rechaza justo cuando pide cuatro casillas por clave o más', () => {
	const azar = crearAzar(5);
	let rechazados = 0;
	for (let i = 0; i < 200; i++) {
		// Pocos restos distintos, para que haya repartos malos.
		const n = azar.entre(3, 9);
		const claves = [...new Set(Array.from({ length: n }, () => n * azar.entre(0, 10) + (azar.real() < 0.15 ? 1 : 0)))];
		const sesion = nueva(claves, { multiplicar: 1, sumar: 0 });
		const porCubeta = Array(claves.length).fill(0);
		claves.forEach(k => { porCubeta[k % claves.length]++; });
		const malo = porCubeta.reduce((suma, k) => suma + k * k, 0) >= 4 * claves.length;
		assert.equal(vistas(sesion).includes('espacio.excede'), malo, claves.join());
		rechazados += malo ? 1 : 0;
	}
	assert.ok(rechazados > 10, `solo ${rechazados} rechazados`);
});

test('cada choque que se cuenta es de verdad, y solo entonces se cambia de función', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(hash, 'niveles', { semilla, operaciones: 20, revisar(sesion, contexto) {
			const pasos = vistas(sesion);
			pasos.forEach((clave, i) => {
				assert.equal(clave === 'segundo.choca', pasos[i + 1] === 'segundo.otra', contexto);
				assert.equal(clave === 'espacio.excede', pasos[i + 1] === 'reparto.otra', contexto);
			});
		} });
	}
});

test('sirven al menos la mitad de las funciones, en los dos niveles', () => {
	const cubetas = (claves, funcion, m) => {
		const cuantas = Array(m).fill(0);
		claves.forEach(k => { cuantas[cuenta(funcion, k, m)]++; });
		return cuantas;
	};
	for (const claves of [[0, 1], [6, 12, 18, 24, 30, 37], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 10, 20, 30, 40, 50, 60, 70, 80, 90]]) {
		const n = claves.length;
		let caben = 0;
		let separan = 0;
		for (let a = 1; a <= 100; a++) {
			for (let b = 0; b <= 100; b++) {
				caben += cubetas(claves, { a, b }, n).reduce((suma, k) => suma + k * k, 0) < 4 * n ? 1 : 0;
				separan += cubetas(claves, { a, b }, n * n).every(k => k <= 1) ? 1 : 0;
			}
		}
		assert.ok(caben >= 5050 && separan >= 5050, `${claves}: ${caben} y ${separan} de 10100`);
	}
});

test('con claves repetidas, la tabla anterior sigue en pie hasta que se dice que se tira', () => {
	const sesion = nueva([14, 35, 52, 81]);
	sesion.ejecutar('construir', { claves: [7, 7, 9] });
	assert.deepEqual(vistas(sesion).slice(0, 2), ['construir.repetidas', 'construir.deNuevo']);
	comprobarTabla(sesion.modelo, new Set([7, 9]), 'repetidas');
});

test('el ejemplo del libro reparte las claves como en el libro', () => {
	const { modelo } = nueva([10, 22, 37, 40, 52, 60, 70, 72, 75]);
	assert.deepEqual(modelo.cubetas.map(c => c.casillas.length), [1, 0, 9, 0, 0, 1, 0, 16, 0]);
});
