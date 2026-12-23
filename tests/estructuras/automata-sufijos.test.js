import test from 'node:test';
import assert from 'node:assert/strict';
import automata from '../../sitio/app/estructuras/textos/automata-sufijos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

// ---- Referencia por fuerza bruta: cortar el texto de todas las maneras ------------

const cortes = texto => [...texto].flatMap((_, i) => [...texto].slice(i).map((__, k) => texto.slice(i, i + k + 1)));
const trozos = texto => new Set(cortes(texto));
const dondeTermina = (texto, trozo) => [...texto].map((_, i) => i + 1).filter(fin => fin >= trozo.length && texto.slice(fin - trozo.length, fin) === trozo);

/** Los trozos agrupados por los sitios donde terminan. De cada grupo, del más largo al más corto. */
function grupos(texto) {
	const porSitios = new Map();
	for (const trozo of trozos(texto)) {
		const sitios = dondeTermina(texto, trozo).join();
		porSitios.set(sitios, [...(porSitios.get(sitios) || []), trozo]);
	}
	return [...porSitios.values()].map(g => g.sort((a, b) => b.length - a.length));
}

/** Todo lo que se puede leer siguiendo flechas desde un estado. */
const leerTodo = (estado, leido = '') => Object.entries(estado.salidas).flatMap(([letra, destino]) => [leido + letra, ...leerTodo(destino, leido + letra)]);

/** Lo mismo, pero mirando solo el dibujo: las flechas con letra. */
function leerDibujo({ piezas }) {
	const flechas = [...piezas.values()].filter(p => p.tipo === 'arista' && p.peso !== undefined);
	const leer = (nodo, leido) => flechas.filter(f => f.de === nodo).flatMap(f => [leido + f.peso, ...leer(f.a, leido + f.peso)]);
	return leer(piezas.get('puntero:inicio').a, '');
}

const ordenados = lista => [...lista].sort();
const clavesDe = sesion => sesion.traza.map(c => c.clave);

function sesionCon(...tandas) {
	const sesion = new Sesion(automata, {});
	tandas.forEach(letras => sesion.ejecutar('agregar', { letras }));
	return sesion;
}

function comprobar(m, texto, contexto) {
	assert.equal(m.texto, texto, contexto);
	// Se lee cada trozo del texto por un solo camino, y ninguna otra cosa.
	assert.deepEqual(ordenados(leerTodo(m.inicio)), ordenados(trozos(texto)), contexto);
	const esperados = grupos(texto);
	const estados = m.estados.filter(e => e !== m.inicio);
	assert.deepEqual(ordenados(estados.map(e => m.trozosDe(e).join())), ordenados(esperados.map(g => g.join())), `${contexto}: los trozos de cada estado`);
	for (const e of estados) {
		const masCorto = m.trozosDe(e).at(-1);
		assert.equal(e.enlace.texto, masCorto.slice(1), `${contexto}: el enlace de «${e.texto}»`);
	}
	const finales = estados.filter(e => texto.endsWith(e.texto));
	assert.deepEqual(new Set(m.finales()), new Set([...finales, m.inicio]), `${contexto}: los finales`);
}

// ---- Pruebas ----------------------------------------------------------------------

test('con operaciones al azar guarda justo los trozos del texto, agrupados como deben', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let texto = '';
		alAzar(automata, 'clasico', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, { letras }) {
			if (nombre === 'agregar') {
				texto = (texto + letras).slice(0, 8);
			}
			if (nombre === 'vaciar') {
				texto = '';
			}
			comprobar(sesion.modelo, texto, contexto);
		} });
	}
});

test('acierta con todos los textos de hasta seis letras con tres letras distintas', () => {
	let tandas = [''];
	for (let largo = 1; largo <= 6; largo++) {
		tandas = tandas.flatMap(t => ['a', 'b', 'c'].map(letra => t + letra));
		for (const texto of tandas) {
			const m = new automata.variantes.clasico.modelo();
			m.crear();
			m.agregar({ letras: texto });
			comprobar(m, texto, texto);
			// El tope de los libros.
			const flechas = m.estados.reduce((suma, e) => suma + Object.keys(e.salidas).length, 0);
			assert.ok(largo < 3 || (m.estados.length <= 2 * largo - 1 && flechas <= 3 * largo - 4), texto);
		}
	}
});

test('letra a letra o de un tirón, el resultado es el mismo', () => {
	const forma = m => m.estados.map(e => [e.texto, e.enlace?.texto, e.separado, Object.entries(e.salidas).map(([l, d]) => l + d.texto).sort()]);
	for (const texto of ['abcbc', 'aaaa', 'abbbbbbb', 'banana', 'mississi']) {
		assert.deepEqual(forma(sesionCon(...texto).modelo), forma(sesionCon(texto).modelo), texto);
	}
});

test('buscar, contar apariciones y contar trozos dicen lo mismo que mirar el texto', () => {
	const vistas = { si: 0, no: 0, varias: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(automata, 'clasico', { semilla: semilla + 100, operaciones: 50, revisar(sesion, contexto, nombre, { letras }) {
			const { texto } = sesion.modelo;
			const claves = clavesDe(sesion);
			if (nombre === 'buscar') {
				const encontrado = claves.some(c => ['buscar.si', 'buscar.siDentro', 'buscar.final'].includes(c));
				assert.equal(encontrado, texto.includes(letras), contexto);
				assert.equal(claves.includes('buscar.final'), texto.endsWith(letras), contexto);
				vistas[encontrado ? 'si' : 'no']++;
			}
			if (nombre === 'contarApariciones') {
				const sitios = dondeTermina(texto, letras);
				const final = sesion.traza.at(-1);
				assert.equal(claves.includes('apariciones.fin'), sitios.length > 0, contexto);
				if (sitios.length > 0) {
					assert.equal(Number(final.datos.cuantas.texto), sitios.length, contexto);
					const corchetes = [...final.figura.piezas.values()].filter(p => p.tipo === 'tramo').map(p => Number(p.id.slice(1)));
					assert.deepEqual(corchetes.sort(), sitios, contexto);
					vistas.varias += sitios.length > 1 ? 1 : 0;
				}
			}
			if (nombre === 'contarTrozos' && texto) {
				assert.equal(Number(sesion.traza.at(-1).datos.total.texto), trozos(texto).size, contexto);
			}
		} });
	}
	assert.ok(Object.values(vistas).every(n => n > SEMILLAS / 2), JSON.stringify(vistas));
});

test('el dibujo enseña las flechas y los enlaces que hay', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(automata, 'clasico', { semilla: semilla + 200, operaciones: 25, revisar(sesion, contexto) {
			const { figura } = sesion.traza.at(-1);
			const { modelo: m } = sesion;
			assert.deepEqual(ordenados(leerDibujo(figura)), ordenados(trozos(m.texto)), contexto);
			const enlaces = [...figura.piezas.values()].filter(p => p.tipo === 'arista' && p.peso === undefined).map(p => `${p.de}>${p.a}`);
			assert.deepEqual(ordenados(enlaces), ordenados(m.estados.filter(e => e.enlace).map(e => `${e.id}>${e.enlace.id}`)), contexto);
			// Junto a cada estado con varios trozos, el más corto.
			const rotulos = [...figura.piezas.values()].filter(p => p.tipo === 'rotulo' && p.id.endsWith('.hasta')).map(p => p.texto);
			assert.deepEqual(ordenados(rotulos), ordenados(grupos(m.texto).filter(g => g.length > 1).map(g => `hasta ${g.at(-1)}`)), contexto);
		} });
	}
});

test('cada letra cae en el caso que le toca', () => {
	const casoDe = (antes, letra) => clavesDe(sesionCon(...(antes ? [antes] : []), letra)).find(c => /^(enlace|separar\.motivo)/.test(c));
	assert.equal(casoDe('ab', 'c'), 'enlace.nueva');
	assert.equal(casoDe('', 'a'), 'enlace.nueva');
	assert.equal(casoDe('aaa', 'a'), 'enlace.sirve');
	assert.equal(casoDe('ab', 'a'), 'enlace.sirve');
	assert.equal(casoDe('abc', 'b'), 'separar.motivo');
	assert.equal(casoDe('ab', 'b'), 'separar.motivo');
	// En «abcbc» cambian dos flechas: la de «b» y la del inicio.
	const claves = clavesDe(sesionCon('abcb', 'c'));
	assert.equal(claves.filter(c => /^separar\.(flecha|otraFlecha)$/.test(c)).length, 2);
});

test('una letra repetida no separa nada y «abbb…» llega al máximo de estados', () => {
	assert.equal(sesionCon('aaaaaaaa').modelo.estados.length, 9);
	for (let n = 3; n <= 8; n++) {
		assert.equal(sesionCon(`a${'b'.repeat(n - 1)}`).modelo.estados.length, 2 * n - 1);
	}
});

test('no caben más de ocho letras', () => {
	const sesion = sesionCon('abcabcabcabc');
	assert.equal(sesion.modelo.texto, 'abcabcab');
	assert.equal(clavesDe(sesion).at(-1), 'lleno');
	sesion.ejecutar('agregar', { letras: 'z' });
	assert.deepEqual(clavesDe(sesion), ['lleno']);
	comprobar(sesion.modelo, 'abcabcab', 'lleno');
});
