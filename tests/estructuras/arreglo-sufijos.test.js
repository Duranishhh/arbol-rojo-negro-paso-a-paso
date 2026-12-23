import test from 'node:test';
import assert from 'node:assert/strict';
import sufijos from '../../sitio/app/estructuras/textos/arreglo-sufijos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

// ---- Referencias por fuerza bruta -------------------------------------------------

const ALFABETO = 'abcdefghijklmnñopqrstuvwxyz';
const cifrar = texto => [...texto].map(c => String.fromCharCode(65 + ALFABETO.indexOf(c))).join('');

/** Los finales se ordenan como textos normales, tras cambiar cada letra por otra cuyo orden conoce el lenguaje. */
const arreglo = texto => [...texto].map((_, i) => [cifrar(texto.slice(i)), i]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, i]) => i);

const sitios = (texto, trozo) => [...texto].map((_, i) => i).filter(i => texto.startsWith(trozo, i));

const trozos = texto => new Set([...texto].flatMap((_, i) => [...texto.slice(i)].map((_, k) => texto.slice(i, i + k + 1))));

const repetidoMasLargo = texto => Math.max(0, ...[...trozos(texto)].filter(t => sitios(texto, t).length > 1).map(t => t.length));

function comunes(texto) {
	const orden = arreglo(texto).map(i => texto.slice(i));
	return orden.map((final, k) => [...final].filter((_, c) => k > 0 && orden[k - 1].startsWith(final.slice(0, c + 1))).length);
}

/** Textos al azar con pocas letras, para que se repitan mucho. */
function textosAlAzar(cuantos, semilla) {
	const azar = crearAzar(semilla);
	return Array.from({ length: cuantos }, () => {
		const letras = azar.elegir(['ab', 'abc', 'anñz', 'aeiourst']);
		return Array.from({ length: azar.entre(1, 11) }, () => azar.elegir(letras)).join('');
	});
}

function abrir(...acciones) {
	const sesion = new Sesion(sufijos, { variante: 'basico' });
	acciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const ultimo = sesion => sesion.traza.at(-1);
const paso = (sesion, clave) => sesion.traza.find(c => c.clave === clave);
const numeros = dato => dato.texto.split(/, | y | e /).map(Number);
const corchetes = figura => [...figura.piezas.values()].map(p => /vez\.(\d+)$/.exec(p.id)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);

/** Las letras escritas en cada fila de la tabla, leídas del dibujo. */
function filasDibujadas(figura) {
	const filas = new Map();
	[...figura.piezas.values()].filter(p => p.tipo === 'valor' && /^t\d+\.\d+\.\d+$/.test(p.clave)).sort((a, b) => a.x - b.x)
		.forEach(p => filas.set(p.y, (filas.get(p.y) || '') + p.texto));
	return [...filas].sort(([a], [b]) => a - b).map(([, escrito]) => escrito);
}

// ---- Pruebas ------------------------------------------------------------------------

test('casos conocidos', () => {
	const banana = abrir(['construir', { texto: 'banana' }], ['comparar']).modelo;
	assert.deepEqual(banana.filas, [5, 3, 1, 0, 4, 2]);
	assert.deepEqual(banana.comunes, [0, 1, 3, 0, 0, 2]);
	assert.equal(ultimo(abrir(['construir', { texto: 'banana' }])).cuenta.letras, 14);
	const mississippi = abrir(['construir', { texto: 'mississippi' }], ['comparar']).modelo;
	assert.deepEqual(mississippi.filas, [10, 7, 4, 1, 0, 9, 8, 6, 3, 5, 2]);
	assert.deepEqual(mississippi.comunes, [0, 1, 1, 4, 0, 0, 1, 0, 2, 1, 3]);
});

test('operaciones al azar: tabla, comunes, búsquedas y repeticiones como por fuerza bruta', () => {
	const vistas = { ninguna: 0, una: 0, varias: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let texto = '';
		alAzar(sufijos, 'basico', { semilla, operaciones: 40, revisar(sesion, contexto, nombre, args) {
			texto = nombre === 'construir' ? args.texto : texto;
			const m = sesion.modelo;
			assert.deepEqual(m.filas, arreglo(texto), contexto);
			if (m.comunes) {
				assert.deepEqual(m.comunes, comunes(texto), contexto);
			}
			if (!texto) {
				assert.equal(ultimo(sesion).clave, 'sinTexto', contexto);
			}
			else if (nombre === 'buscar') {
				const esperados = sitios(texto, args.valor);
				const fin = paso(sesion, 'buscar.fin');
				assert.equal(Boolean(fin), esperados.length > 0, contexto);
				assert.deepEqual(fin ? numeros(fin.datos.posiciones) : [], esperados, contexto);
				assert.deepEqual(corchetes(ultimo(sesion).figura), esperados, contexto);
				vistas[['ninguna', 'una'][esperados.length] || 'varias']++;
			}
		} });
	}
	assert.ok(Object.values(vistas).every(n => n > SEMILLAS), JSON.stringify(vistas));
});

test('lo dibujado al terminar de ordenar son los finales en orden', () => {
	for (const texto of textosAlAzar(80, 5)) {
		const { figura } = ultimo(abrir(['construir', { texto }]));
		assert.deepEqual(filasDibujadas(figura), arreglo(texto).map(i => texto.slice(i)), texto);
	}
});

test('el repetido más largo y los trozos distintos salen de la tabla de comunes', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const texto of textosAlAzar(12, semilla)) {
			const sesion = abrir(['construir', { texto }], ['comparar'], ['repetido']);
			const largo = repetidoMasLargo(texto);
			const maximo = paso(sesion, 'repetido.maximo') || paso(sesion, 'repetido.empate');
			assert.equal(maximo ? Number(maximo.datos.largo.texto) : 0, largo, texto);
			if (maximo) {
				assert.equal(maximo.clave === 'repetido.empate', comunes(texto).filter(c => c === largo).length > 1, texto);
				const trozo = maximo.datos.trozo.texto.slice(1, -1);
				assert.equal(trozo.length, largo, texto);
				assert.deepEqual(numeros(maximo.datos.posiciones), sitios(texto, trozo), texto);
				assert.deepEqual(corchetes(maximo.figura), sitios(texto, trozo), texto);
			}
			assert.equal(Number(ultimo(sesion).datos.distintos.texto), trozos(texto).size, texto);
		}
	}
});

test('comparar vecinos mira pocas letras: como mucho dos por letra del texto', () => {
	for (const texto of [...textosAlAzar(150, 9), 'aaaaaaaaaaa']) {
		const sesion = abrir(['construir', { texto }], ['comparar']);
		assert.ok((ultimo(sesion).cuenta.letras || 0) <= 2 * texto.length, texto);
	}
});

test('buscar mira pocas filas y nunca descarta una que sirva', () => {
	for (const [i, texto] of textosAlAzar(150, 11).entries()) {
		const trozo = texto.slice(i % texto.length, i % texto.length + 1 + i % 3);
		const sesion = abrir(['construir', { texto }], ['buscar', { valor: trozo }]);
		assert.ok(ultimo(sesion).cuenta.filas <= 2 * Math.ceil(Math.log2(texto.length + 1)), `${texto}, ${trozo}`);
		const buenas = arreglo(texto).map((inicio, k) => (texto.startsWith(trozo, inicio) ? k : -1)).filter(k => k >= 0);
		assert.equal(Number((paso(sesion, 'primera.hallada') || paso(sesion, 'primera.completa')).datos.fila.texto), buenas[0], `${texto}, ${trozo}`);
		for (const { clave, datos } of sesion.traza.filter(c => /^(primera|ultima)\.(antes|despues|empieza|empiezaYa|dentro|fuera)$/.test(c.clave))) {
			const fila = Number(datos.fila.texto);
			const esperada = fila < buenas[0] ? /^primera\.antes$/ : fila > buenas.at(-1) ? /^(primera\.despues|ultima\.fuera)$/ : /^(primera\.empieza(Ya)?|ultima\.dentro)$/;
			assert.match(clave, esperada, `${texto}, ${trozo}, fila ${fila}`);
		}
	}
});

test('las preguntas ofrecen opciones distintas y la correcta es la que se ve después', () => {
	let hechas = 0;
	for (const texto of textosAlAzar(80, 7)) {
		const orden = abrir(['construir', { texto }]).traza.filter(c => c.clave.startsWith('ordena.') && c.respuesta);
		for (const { datos, respuesta } of orden) {
			assert.equal(respuesta.opciones[respuesta.correcta], datos.primera.texto, texto);
			assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length, texto);
			hechas++;
		}
		const vecinos = abrir(['construir', { texto }], ['comparar']).traza.filter(c => c.respuesta);
		assert.ok(vecinos.length <= 1, texto);
		for (const { datos, respuesta } of vecinos) {
			assert.equal(respuesta.opciones[respuesta.correcta], datos.seguras.texto, texto);
			assert.ok(Number(datos.total.texto) >= Number(datos.seguras.texto), texto);
			hechas++;
		}
	}
	assert.ok(hechas > 80, String(hechas));
});
