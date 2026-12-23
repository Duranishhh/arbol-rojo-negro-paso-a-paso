import test from 'node:test';
import assert from 'node:assert/strict';
import editor from '../../sitio/app/estructuras/arreglos/editor-texto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const conEspacios = escrito => escrito.replaceAll('_', ' ');
const leer = letras => letras.map(l => l.v).join('');
const ultimo = sesion => sesion.traza.at(-1);
const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Lo que haría una cadena corriente con las mismas órdenes. */
class Referencia {
	constructor(texto = '') {
		this.texto = texto;
		this.cursor = 0;
		this.antes = [];
	}

	escribir(escrito) {
		this.cambiar(this.cursor, 0, escrito);
	}

	borrarAntes(cuantas) {
		const quita = Math.min(cuantas, this.cursor);
		if (quita > 0) {
			this.cambiar(this.cursor - quita, quita, '');
		}
	}

	cambiar(desde, quita, pone) {
		this.antes.push([this.texto, this.cursor]);
		this.texto = this.texto.slice(0, desde) + pone + this.texto.slice(desde + quita);
		this.cursor = desde + pone.length;
	}

	deshacer() {
		if (this.antes.length > 0) {
			[this.texto, this.cursor] = this.antes.pop();
		}
	}
}

/** El texto que se lee en la hoja del dibujo, por orden de renglón y de columna. */
function leerHoja({ piezas }) {
	const letras = [...piezas.values()].filter(p => p.tipo === 'valor' && p.clave.endsWith('.hoja'));
	return letras.sort((a, b) => a.y - b.y || a.x - b.x).map(p => (p.texto === '·' ? ' ' : p.texto)).join('');
}

/** Lo que dice el último paso al leer una posición. */
function letraLeida(sesion) {
	const { texto } = ultimo(sesion).datos.letra;
	return texto === 'un espacio' ? ' ' : texto.slice(1, -1).replace('\u00a0', ' ');
}

function hacer(variante, ...acciones) {
	const sesion = new Sesion(editor, { variante });
	acciones.forEach(([nombre, args = {}]) => sesion.ejecutar(nombre, args));
	return sesion;
}

// ---- Búfer de hueco -------------------------------------------------------------------

test('el búfer de hueco escribe, borra y lee lo mismo que una cadena', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Referencia();
		alAzar(editor, 'hueco', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor, posicion }) {
			const claves = clavesDe(sesion);
			const copias = ultimo(sesion).cuenta.copias || 0;
			const [cursorAntes, largoAntes] = [esperado.cursor, esperado.texto.length];
			claves.forEach(c => vistas.add(c));
			if (nombre === 'escribir' && !claves.includes('hueco.escribir.tope')) {
				esperado.escribir(conEspacios(valor));
				assert.equal(copias > 0, claves.includes('hueco.crecer.lleno') && largoAntes > 0, `${contexto}: escribir solo copia si el hueco se acaba`);
			}
			if (nombre === 'borrar') {
				esperado.borrarAntes(1);
				assert.equal(copias, 0, contexto);
			}
			if (nombre === 'suprimir' && esperado.cursor < esperado.texto.length) {
				esperado.cambiar(esperado.cursor, 1, '');
				assert.equal(copias, 0, contexto);
			}
			if (nombre === 'mover') {
				esperado.cursor = posicion;
				const distancia = Math.abs(posicion - cursorAntes);
				assert.equal(copias, claves.includes('hueco.mover.agotado') ? 0 : distancia, `${contexto}: una copia por letra saltada`);
			}
			if (nombre === 'leer') {
				assert.equal(letraLeida(sesion), esperado.texto[posicion], contexto);
			}
			if (nombre === 'vaciar') {
				Object.assign(esperado, new Referencia());
			}
			comprobarHueco(sesion.modelo, esperado, contexto);
			assert.equal(leerHoja(ultimo(sesion).figura), esperado.texto, `${contexto}: la hoja dibujada`);
		} });
	}
	['hueco.crecer.despues', 'hueco.mover.alFinal', 'hueco.mover.alPrincipio', 'hueco.mover.agotado', 'hueco.leer.despues'].forEach(c => assert.ok(vistas.has(c), `el azar no ha llegado a ${c}`));
});

function comprobarHueco(m, esperado, contexto) {
	const { casillas } = m.arreglo;
	assert.ok(m.inicio >= 0 && m.inicio <= m.fin && m.fin <= casillas.length, contexto);
	assert.equal(m.inicio, m.cursor, contexto);
	assert.equal(m.cursor, esperado.cursor, contexto);
	assert.equal(leer(casillas.slice(0, m.inicio)), esperado.texto.slice(0, esperado.cursor), `${contexto}: antes del hueco`);
	assert.equal(leer(casillas.slice(m.fin)), esperado.texto.slice(esperado.cursor), `${contexto}: después del hueco`);
	assert.equal(m.nuevo, null, contexto);
	assert.equal(m.pendientes.length, 0, contexto);
}

test('en todos los pasos se lee el texto entero, también durante la mudanza', () => {
	const sesion = hacer('hueco', ['escribir', { valor: 'hola_mundo' }], ['mover', { posicion: 4 }], ['escribir', { valor: ',_lindo' }]);
	const hojas = sesion.traza.map(c => leerHoja(c.figura));
	assert.deepEqual([...new Set(hojas)], ['hola, mundo', 'hola,  mundo', 'hola, lindo mundo']);
});

test('al agrandar, lo de después del cursor acaba pegado al final', () => {
	const sesion = hacer('hueco', ['escribir', { valor: 'abcdefghijkl' }], ['mover', { posicion: 5 }], ['escribir', { valor: 'x' }]);
	const { arreglo, inicio, fin } = sesion.modelo;
	assert.equal(arreglo.casillas.length, 24);
	assert.deepEqual([inicio, fin], [6, 17]);
	assert.equal(leer(arreglo.casillas.slice(17)), 'fghijkl');
	assert.equal(ultimo(sesion).cuenta.copias, 12, 'se copia todo una vez');
});

test('mover el hueco en los dos sentidos deja lo borrado como resto, sin mezclarlo con el texto', () => {
	const sesion = hacer('hueco', ['escribir', { valor: 'abcdef' }], ['mover', { posicion: 3 }], ['borrar'], ['suprimir'], ['mover', { posicion: 0 }], ['mover', { posicion: 4 }]);
	assert.equal(leer(sesion.modelo.letras), 'abef');
	assert.equal(sesion.modelo.libres, 8);
});

// ---- Tabla de piezas --------------------------------------------------------------------

test('la tabla de piezas escribe, borra, deshace y lee lo mismo que una cadena', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const esperado = new Referencia('el gato duerme');
		let abierto = 'el gato duerme';
		let anadidas = '';
		alAzar(editor, 'piezas', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const claves = clavesDe(sesion);
			const rechazada = claves.some(c => ['piezas.tope', 'piezas.escribir.lleno'].includes(c));
			claves.forEach(c => vistas.add(c));
			if (nombre === 'escribir' && !rechazada) {
				esperado.escribir(conEspacios(args.valor));
				anadidas += conEspacios(args.valor);
			}
			if (nombre === 'borrar' && !rechazada) {
				esperado.borrarAntes(args.cuantas);
			}
			if (nombre === 'deshacer') {
				esperado.deshacer();
			}
			if (nombre === 'mover') {
				esperado.cursor = args.posicion;
			}
			if (nombre === 'leer') {
				assert.equal(letraLeida(sesion), esperado.texto[args.posicion], contexto);
			}
			if (nombre === 'abrir') {
				abierto = conEspacios(args.documento);
				anadidas = '';
				Object.assign(esperado, new Referencia(abierto));
			}
			const m = sesion.modelo;
			assert.equal(leer(m.letras), esperado.texto, contexto);
			assert.equal(m.cursor, esperado.cursor, contexto);
			assert.equal(leer(m.buferes.original), abierto, `${contexto}: el original no se toca`);
			assert.equal(leer(m.buferes.añadido), anadidas, `${contexto}: el de añadidos solo crece por el final`);
			assert.ok(m.piezas.every(p => p.largo > 0), contexto);
			assert.equal(leerHoja(ultimo(sesion).figura), esperado.texto, `${contexto}: la hoja dibujada`);
			coloresDistintos(m.piezas, contexto);
		} });
	}
	['escribir.parte', 'escribir.alarga', 'escribir.entre', 'escribir.primera', 'borrar.entera', 'borrar.final', 'borrar.principio', 'borrar.medio'].forEach(c => assert.ok(vistas.has(`piezas.${c}`), `el azar no ha llegado a ${c}`));
});

/** Dos piezas seguidas del mismo color parecerían una sola. */
function coloresDistintos(piezas, contexto) {
	assert.ok(piezas.every((p, i) => i === 0 || p.tono !== piezas[i - 1].tono), contexto);
}

const tabla = m => m.piezas.map(p => [p.bufer, p.inicio, p.largo]);

test('el ejemplo de los libros: «Lorem ipsum dolor sit amet»', () => {
	const sesion = hacer('piezas',
		['abrir', { documento: 'ipsum_sit_amet' }], ['escribir', { valor: 'Lorem_' }], ['escribir', { valor: 'deletedtext' }], ['borrar', { cuantas: 11 }],
		['mover', { posicion: 11 }], ['escribir', { valor: '_dolor' }]);
	const { modelo } = sesion;
	assert.equal(leer(modelo.letras), 'Lorem ipsum dolor sit amet');
	assert.equal(leer(modelo.buferes.añadido), 'Lorem deletedtext dolor');
	assert.deepEqual(tabla(modelo), [['añadido', 0, 6], ['original', 0, 5], ['añadido', 17, 6], ['original', 5, 9]]);
});

test('teclear seguido alarga la pieza; si se ha borrado antes, hace falta otra', () => {
	const teclas = [...'hoy'].map(valor => ['escribir', { valor }]);
	const seguido = hacer('piezas', ['abrir', { documento: 'ya' }], ['mover', { posicion: 2 }], ...teclas);
	assert.deepEqual(tabla(seguido.modelo), [['original', 0, 2], ['añadido', 0, 3]]);
	seguido.ejecutar('borrar', { cuantas: 1 });
	seguido.ejecutar('escribir', { valor: 'x' });
	assert.equal(leer(seguido.modelo.letras), 'yahox');
	assert.deepEqual(tabla(seguido.modelo), [['original', 0, 2], ['añadido', 0, 2], ['añadido', 3, 1]]);
});

test('deshacer del todo devuelve la tabla de partida, letra por letra', () => {
	const sesion = hacer('piezas', ['abrir', { documento: 'buenos_días' }]);
	const partida = JSON.stringify([sesion.modelo.piezas, sesion.modelo.cursor]);
	[['escribir', { valor: '¡' }], ['mover', { posicion: 7 }], ['escribir', { valor: 'os' }], ['borrar', { cuantas: 6 }]].forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	assert.equal(leer(sesion.modelo.letras), '¡bu días');
	['deshacer', 'deshacer', 'deshacer', 'deshacer'].forEach(nombre => sesion.ejecutar(nombre));
	assert.equal(JSON.stringify([sesion.modelo.piezas, sesion.modelo.cursor]), partida);
	assert.deepEqual(clavesDe(sesion), ['piezas.deshacer.nada']);
	assert.equal(leer(sesion.modelo.buferes.añadido), '¡os', 'lo escrito sigue en su búfer');
});

test('cada letra se queda para siempre en la casilla en la que se escribió', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let sitios = new Map();
		alAzar(editor, 'piezas', { semilla: semilla + 50, revisar(sesion, contexto, nombre) {
			if (nombre === 'abrir') {
				sitios = new Map();
			}
			for (const [bufer, letras] of Object.entries(sesion.modelo.buferes)) {
				letras.forEach((letra, i) => {
					const sitio = `${bufer}[${i}]`;
					assert.equal(sitios.get(letra.id) ?? sitio, sitio, contexto);
					sitios.set(letra.id, sitio);
				});
			}
		} });
	}
});

test('con la tabla llena todavía se puede seguir tecleando en la última pieza', () => {
	const partir = [1, 3, 5].flatMap(posicion => [['mover', { posicion }], ['escribir', { valor: 'x' }]]);
	const sesion = hacer('piezas', ['abrir', { documento: 'abcdefgh' }], ...partir, ['mover', { posicion: 11 }], ['escribir', { valor: 'y' }]);
	assert.equal(sesion.modelo.piezas.length, 8);
	sesion.ejecutar('escribir', { valor: 'z' });
	assert.ok(clavesDe(sesion).includes('piezas.escribir.alarga'));
	assert.equal(leer(sesion.modelo.letras), 'axbxcxdefghyz');
	sesion.ejecutar('mover', { posicion: 0 });
	sesion.ejecutar('escribir', { valor: 'q' });
	assert.deepEqual(clavesDe(sesion), ['piezas.tope']);
	assert.equal(leer(sesion.modelo.buferes.añadido), 'xxxyz', 'lo rechazado no se apunta');
});
