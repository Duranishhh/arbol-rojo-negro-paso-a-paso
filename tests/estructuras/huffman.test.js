import test from 'node:test';
import assert from 'node:assert/strict';
import huffman from '../../sitio/app/estructuras/arboles/huffman/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// La referencia no construye ningún árbol: busca el menor gasto probando todas
// las maneras de partir las letras en dos grupos. Los códigos se comprueban con
// la tabla que ve el alumno, cambiando letras por bits a mano.

const SEMILLAS = 30;
const NORMAS = ['detras', 'delante'];

const limpiar = texto => texto.toUpperCase().replaceAll(' ', '_');
const claves = sesion => sesion.traza.map(c => c.clave);
const cuadro = (sesion, clave) => sesion.traza.find(c => c.clave === clave);
const codigosDe = sesion => Object.fromEntries(sesion.modelo.tabla.map(f => [f.letra, f.codigo]));
const traducir = (texto, codigos) => [...texto].map(letra => codigos[letra]).join('');

function contar(texto) {
	const veces = {};
	for (const letra of texto) {
		veces[letra] = (veces[letra] || 0) + 1;
	}
	return veces;
}

/** El menor gasto posible: cada reparto en dos grupos añade un bit a todas las letras. */
function gastoMinimo(pesos) {
	if (pesos.length === 1) {
		return pesos[0];
	}
	const hechos = new Map();
	const gasto = grupo => {
		if ((grupo & (grupo - 1)) === 0) {
			return 0;
		}
		if (!hechos.has(grupo)) {
			let menor = Infinity;
			for (let parte = (grupo - 1) & grupo; parte > 0; parte = (parte - 1) & grupo) {
				menor = Math.min(menor, gasto(parte) + gasto(grupo ^ parte));
			}
			hechos.set(grupo, menor + pesos.reduce((suma, p, i) => suma + (grupo >> i & 1 ? p : 0), 0));
		}
		return hechos.get(grupo);
	};
	return gasto(2 ** pesos.length - 1);
}

/** Lee los bits con la tabla, sin árbol: añade bits hasta que coinciden con un código. */
function leerConTabla(bits, codigos) {
	const letraDe = Object.fromEntries(Object.entries(codigos).map(([letra, codigo]) => [codigo, letra]));
	let mensaje = '';
	let trozo = '';
	for (const bit of bits) {
		trozo += bit;
		if (letraDe[trozo]) {
			mensaje += letraDe[trozo];
			trozo = '';
		}
	}
	return { mensaje, sobra: trozo };
}

function revisarTabla(sesion, texto, contexto) {
	const { modelo } = sesion;
	const veces = contar(texto);
	const codigos = codigosDe(sesion);
	assert.deepEqual(Object.fromEntries(modelo.tabla.map(f => [f.letra, f.veces])), veces, `${contexto}: veces`);
	for (const [letra, codigo] of Object.entries(codigos)) {
		assert.match(codigo, /^[01]+$/, contexto);
		const comienzan = Object.values(codigos).filter(otro => otro.startsWith(codigo));
		assert.equal(comienzan.length, 1, `${contexto}: el código de ${letra} es el comienzo de otro`);
	}
	const bits = traducir(texto, codigos).length;
	assert.equal(bits, gastoMinimo(Object.values(veces)), `${contexto}: no es el menor gasto`);
	assert.equal(modelo.tabla.reduce((suma, f) => suma + f.bits, 0), bits, `${contexto}: total de la tabla`);
	assert.equal(modelo.raiz.v, texto.length, `${contexto}: peso de la raíz`);
}

const construir = (texto, empates = 'detras') => {
	const sesion = new Sesion(huffman, { parametros: { empates } });
	sesion.ejecutar('construir', { texto });
	return sesion;
};

/** Un texto con pocas letras distintas y muy desiguales. */
function inventarTexto(semilla, distintas) {
	let azar = semilla;
	const siguiente = n => {
		azar = (azar * 1103515245 + 12345) % 2147483648;
		return Math.floor(azar / 65536) % n;
	};
	const letras = [...'ABCDEFGH'].slice(0, distintas);
	return letras.join('') + Array.from({ length: 20 - distintas }, () => letras[Math.min(siguiente(distintas), siguiente(distintas))]).join('');
}

test('la referencia acierta en casos hechos a mano', () => {
	assert.equal(gastoMinimo([5, 2, 2, 1, 1]), 23);
	assert.equal(gastoMinimo([45, 13, 12, 16, 9, 5]), 224);
	assert.equal(gastoMinimo([2, 2, 2, 2]), 16);
	assert.equal(gastoMinimo([4]), 4);
});

for (const empates of NORMAS) {
	test(`operaciones al azar, con el árbol nuevo ${empates}`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let codigos = null;
			alAzar(huffman, 'letras', { semilla, parametros: { empates }, revisar(sesion, contexto, nombre, args) {
				if (nombre === 'construir') {
					if (new Set(limpiar(args.texto)).size > 8) {
						assert.deepEqual(claves(sesion), ['muchas'], contexto);
					}
					else {
						revisarTabla(sesion, limpiar(args.texto), contexto);
						codigos = codigosDe(sesion);
					}
					return;
				}
				if (!codigos) {
					assert.deepEqual(claves(sesion), ['sin.arbol'], contexto);
					return;
				}
				(nombre === 'codificar' ? revisarCodificar : revisarDecodificar)(sesion, codigos, args, contexto);
				assert.deepEqual(codigosDe(sesion), codigos, `${contexto}: el árbol no debería cambiar`);
			} });
		}
	});

	test(`el gasto es el menor y se recupera el texto, con el árbol nuevo ${empates}`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			for (let distintas = 1; distintas <= 8; distintas++) {
				const texto = inventarTexto(semilla * 97 + distintas, distintas);
				const sesion = construir(texto, empates);
				revisarTabla(sesion, texto, texto);
				revisarFinal(sesion, texto, distintas);
				sesion.ejecutar('codificar', { texto });
				const bits = sesion.modelo.letras.map(l => l.codigo).join('');
				sesion.ejecutar('decodificar', { bits });
				assert.equal(cuadro(sesion, 'dec.fin').datos.mensaje.texto ?? cuadro(sesion, 'dec.fin').datos.mensaje, texto);
			}
		}
	});
}

/** La última frase dice cuánto se ahorra frente a un código igual de largo para todas. */
function revisarFinal(sesion, texto, distintas) {
	if (distintas === 1) {
		assert.equal(claves(sesion).at(-1), 'una.codigo');
		return;
	}
	let fijo = 1;
	while (2 ** fijo < distintas) {
		fijo++;
	}
	const ahorro = fijo * texto.length - gastoMinimo(Object.values(contar(texto)));
	const esperada = ahorro > 0 ? 'coste.menos' : distintas === 2 ? 'coste.dos' : 'coste.igual';
	assert.equal(claves(sesion).at(-1), esperada, texto);
}

function revisarCodificar(sesion, codigos, { texto }, contexto) {
	const mensaje = limpiar(texto);
	if ([...mensaje].some(letra => !codigos[letra])) {
		assert.deepEqual(claves(sesion), ['cod.falta'], contexto);
		return;
	}
	assert.equal(sesion.modelo.letras.map(l => l.codigo).join(''), traducir(mensaje, codigos), contexto);
	assert.ok(sesion.modelo.letras.every(l => l.escrito), contexto);
}

function revisarDecodificar(sesion, codigos, { bits }, contexto) {
	const { mensaje, sobra } = leerConTabla(bits.replaceAll(' ', ''), codigos);
	assert.equal(sesion.modelo.salida.map(s => s.v).join(''), mensaje, contexto);
	assert.equal(claves(sesion).includes('dec.fin'), sobra === '', contexto);
}

test('se unen siempre los dos que menos pesan', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const texto = inventarTexto(semilla, 8);
		const sesion = construir(texto, NORMAS[semilla % 2]);
		const pesos = Object.values(contar(texto));
		const sumas = sesion.traza.filter(c => c.clave === 'une.padre').map(c => Number(c.datos.padre.texto));
		const esperadas = [];
		while (pesos.length > 1) {
			pesos.sort((a, b) => a - b);
			const suma = pesos.shift() + pesos.shift();
			esperadas.push(suma);
			pesos.push(suma);
		}
		assert.deepEqual(sumas, esperadas, texto);
	}
});

test('los empates cambian el árbol, pero no lo que ocupa el texto', () => {
	const [detras, delante] = NORMAS.map(empates => codigosDe(construir('ABRACADABRA', empates)));
	assert.deepEqual(detras, { A: '0', B: '110', R: '111', C: '100', D: '101' });
	assert.deepEqual(Object.values(delante).map(c => c.length), [1, 3, 2, 4, 4]);
});

test('bits que se cortan a medias o que no valen', () => {
	const sesion = construir('ABRACADABRA');
	sesion.ejecutar('decodificar', { bits: '01 1' });
	assert.equal(claves(sesion).at(-1), 'dec.medias');
	assert.equal(sesion.modelo.salida.map(s => s.v).join(''), 'A');
	const una = construir('AAAA');
	una.ejecutar('decodificar', { bits: '0010' });
	assert.equal(claves(una).at(-1), 'dec.noVale');
	assert.equal(una.modelo.salida.length, 2);
});

test('la respuesta correcta de cada pregunta coincide con lo que pasa', () => {
	const sesion = construir('ABRACADABRA');
	const { respuesta, datos } = cuadro(sesion, 'codigo.rara');
	assert.equal(respuesta.opciones[respuesta.correcta], '100');
	assert.equal(new Set(respuesta.opciones).size, respuesta.opciones.length);
	assert.ok(datos);
	sesion.ejecutar('decodificar', { bits: '100' });
	assert.deepEqual(sesion.traza.map(c => c.respuesta), [undefined, undefined, 0, 0, 2, undefined]);
});
