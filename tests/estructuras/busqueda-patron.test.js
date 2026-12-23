import test from 'node:test';
import assert from 'node:assert/strict';
import busqueda from '../../sitio/app/estructuras/textos/busqueda-patron/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const VARIANTES = Object.keys(busqueda.variantes);

/** Todas las posiciones, con la búsqueda que ya trae el lenguaje. */
function posiciones(texto, palabra) {
	const donde = [];
	for (let i = texto.indexOf(palabra); i >= 0; i = texto.indexOf(palabra, i + 1)) {
		donde.push(i);
	}
	return donde;
}

const unir = datos => datos.map(d => d.v).join('');

/** Llama a mirar(datos de la búsqueda) tras cada búsqueda al azar de una variante. */
function enCadaBusqueda(variante, mirar, parametros) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(busqueda, variante, { semilla, operaciones: 60, parametros, revisar({ modelo, traza }, contexto, nombre, args) {
			if (nombre === 'buscar') {
				mirar({ modelo, traza, contexto, palabra: args.valor, texto: unir(modelo.texto), cuenta: traza.at(-1).cuenta });
			}
		} });
	}
}

for (const variante of VARIANTES) {
	test(`${variante}: encuentra todas las apariciones, y lo cuenta bien`, () => {
		enCadaBusqueda(variante, ({ modelo, traza, contexto, palabra, texto, cuenta }) => {
			const esperadas = posiciones(texto, palabra);
			const { clave, datos } = traza.at(-1);
			assert.deepEqual(modelo.apariciones, esperadas, contexto);
			assert.equal(clave, palabra.length > texto.length ? 'noCabe' : esperadas.length ? 'fin.si' : 'fin.no', contexto);
			if (clave === 'fin.si') {
				assert.equal(datos.veces.texto, String(esperadas.length), contexto);
			}
			assert.equal(modelo.miradas.reduce((a, b) => a + b, 0), cuenta.comparaciones ?? 0, `${contexto}: miradas`);
		});
	});
}

test('probar todas hace exactamente las comparaciones de la fuerza bruta', () => {
	enCadaBusqueda('ingenua', ({ contexto, palabra, texto, cuenta }) => {
		let esperadas = 0;
		for (let s = 0; s + palabra.length <= texto.length; s++) {
			let j = 0;
			while (j < palabra.length && texto[s + j] === palabra[j]) { j++; }
			esperadas += Math.min(j + 1, palabra.length);
		}
		assert.equal(cuenta.comparaciones ?? 0, esperadas, contexto);
	});
});

/** El borde más largo, por fuerza bruta. */
function borde(trozo) {
	for (let largo = trozo.length - 1; largo > 0; largo--) {
		if (trozo.slice(0, largo) === trozo.slice(-largo)) { return largo; }
	}
	return 0;
}

test('la tabla de bordes es correcta y la búsqueda es lineal', () => {
	enCadaBusqueda('kmp', ({ modelo, contexto, palabra, texto, cuenta }) => {
		if (palabra.length > texto.length) { return; }
		assert.deepEqual(modelo.bordes, [...palabra].map((_, i) => borde(palabra.slice(0, i + 1))), contexto);
		assert.ok(cuenta.comparaciones <= 2 * texto.length, `${contexto}: demasiadas comparaciones`);
		assert.ok((cuenta.preparacion ?? 0) <= 2 * palabra.length, `${contexto}: demasiada preparación`);
	});
});

test('en Knuth-Morris-Pratt nunca se vuelve a una letra anterior del texto', () => {
	enCadaBusqueda('kmp', ({ traza, contexto }) => {
		let mayor = -1;
		traza.filter(c => c.clave === 'falla' || c.clave === 'avanza.falla').forEach(({ datos }) => {
			assert.ok(Number(datos.lugar.texto) >= mayor, contexto);
			mayor = Number(datos.lugar.texto);
		});
	});
});

/** El menor avance compatible con lo visto: coincide el final y falla la posición j. */
function avanceSeguro(palabra, j) {
	const m = palabra.length;
	for (let s = 1; s < m; s++) {
		const compatible = [...palabra].every((letra, k) => {
			if (k < j || k < s) { return true; }
			return k === j ? palabra[k - s] !== letra : palabra[k - s] === letra;
		});
		if (compatible) { return s; }
	}
	return m;
}

test('las tablas de Boyer-Moore son correctas', () => {
	enCadaBusqueda('boyerMoore', ({ modelo, contexto, palabra, texto }) => {
		if (palabra.length > texto.length) { return; }
		assert.deepEqual(Object.fromEntries(modelo.ultimas.map(u => [u.letra, u.posicion])), Object.fromEntries([...palabra].map((l, i) => [l, i])), contexto);
		assert.deepEqual(modelo.finales, [...palabra].map((_, j) => avanceSeguro(palabra, j)), contexto);
	}, { reglas: 'dos' });
});

test('con una regla o con dos, Boyer-Moore encuentra lo mismo', () => {
	for (const reglas of ['una', 'dos']) {
		enCadaBusqueda('boyerMoore', ({ modelo, contexto, palabra, texto }) => {
			assert.deepEqual(modelo.apariciones, posiciones(texto, palabra), contexto);
		}, { reglas });
	}
});

/** La huella con enteros enormes: el número entero primero y un solo resto al final. */
const huella = (trozo, modulo) => Number([...trozo].reduce((h, l) => h * 10n + BigInt('abcdefghijklmnopqrstuvwxyz'.indexOf(l) + 1), 0n) % BigInt(modulo));

test('Rabin-Karp solo compara letras cuando las huellas coinciden', () => {
	for (const modulo of [11, 31, 101]) {
		enCadaBusqueda('rabinKarp', ({ modelo, traza, contexto, palabra, texto }) => {
			if (palabra.length > texto.length) { return; }
			const m = palabra.length;
			const trozos = Array.from({ length: texto.length - m + 1 }, (_, s) => texto.slice(s, s + m));
			const iguales = trozos.filter(t => huella(t, modulo) === huella(palabra, modulo));
			assert.equal(modelo.huella.palabra, huella(palabra, modulo), contexto);
			assert.equal(modelo.huella.trozo, huella(trozos.at(-1), modulo), contexto);
			assert.equal(traza.filter(c => c.clave === 'rk.sospecha').length, iguales.length, contexto);
			assert.equal(traza.filter(c => c.clave === 'rk.falsa').length, iguales.filter(t => t !== palabra).length, contexto);
		}, { modulo });
	}
});

/** El último paso de un ejemplo, y todas las claves por las que pasa. */
function verEjemplo(variante, titulo) {
	const { parametros, preparar, mostrar } = busqueda.variantes[variante].escenarios.find(e => e.titulo === titulo);
	const sesion = new Sesion(busqueda, { variante, parametros });
	[...preparar, ...mostrar].forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return { modelo: sesion.modelo, final: sesion.traza.at(-1), claves: sesion.traza.map(c => c.clave) };
}

test('los ejemplos cumplen lo que dice su descripción', () => {
	const sinMirar = verEjemplo('rabinKarp', 'Decir que no sin mirar letras');
	assert.equal(sinMirar.final.cuenta.comparaciones ?? 0, 0);
	assert.ok(!sinMirar.claves.includes('rk.sospecha'));
	assert.ok(Math.max(...verEjemplo('kmp', 'El peor caso ya no lo es').modelo.miradas) <= 2);
});

test('en Knuth-Morris-Pratt no se cuentan como nuevas las letras conservadas', () => {
	const { claves } = verEjemplo('kmp', 'Conservar lo que ya coincide');
	claves.forEach((clave, i) => {
		if (claves[i - 1] === 'kmp.conserva') {
			assert.notEqual(clave, 'coinciden');
		}
	});
	assert.ok(claves.includes('coinciden.mas'));
});
