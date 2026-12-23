// La referencia son dos listas normales, una por pila, y una cuenta de casillas. Si
// las listas dicen que cabe, tiene que caber; y dentro del arreglo cada valor tiene
// que estar justo donde toca: A desde el principio, B desde el final.

import test from 'node:test';
import assert from 'node:assert/strict';
import dosPilas from '../../sitio/app/estructuras/pilas/dos-pilas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar, mostrar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const OPERACION = /^(apilar|desapilar)([AB])$/;

const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** Hace una secuencia (A5 apila 5 en A, B- saca de B, ? mira las cimas) y devuelve la sesión. */
function hacer(variante, secuencia, capacidad = 8) {
	const sesion = new Sesion(dosPilas, { variante, parametros: { capacidad } });
	for (const orden of secuencia.split(' ').filter(Boolean)) {
		const [pila, resto] = [orden[0], orden.slice(1)];
		if (pila === '?') {
			sesion.ejecutar('mirar');
		}
		else if (resto === '-') {
			sesion.ejecutar(`desapilar${pila}`);
		}
		else {
			sesion.ejecutar(`apilar${pila}`, { valor: Number(resto) });
		}
	}
	return sesion;
}

/** ¿Cabe uno más? Cada variante tiene su propia condición, y aquí se cuenta sin mirar las cimas. */
const CABE = {
	enfrentadas: (listas, pila, n) => listas.A.length + listas.B.length < n,
	mitad: (listas, pila, n) => listas[pila].length < n / 2
};

/** Cómo tiene que estar el arreglo con esas dos listas. */
function arregloEsperado({ A, B }, n) {
	return [...A, ...Array(n - A.length - B.length).fill(null), ...[...B].reverse()];
}

for (const variante of Object.keys(dosPilas.variantes)) {
	test(`${variante}: son dos pilas de verdad y cada una respeta a la otra`, () => {
		const vistos = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let listas = { A: [], B: [] };
			alAzar(dosPilas, variante, { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
				const n = sesion.parametros.capacidad;
				const claves = clavesDe(sesion);
				claves.forEach(c => vistos.add(c));
				const [, accion, pila] = nombre.match(OPERACION) || [];
				if (accion === 'apilar') {
					const cabe = CABE[variante](listas, pila, n);
					assert.equal(claves.some(c => c.startsWith('lleno')), !cabe, `${contexto}: desbordamiento`);
					assert.equal(claves.some(c => c.startsWith('guarda')), cabe, contexto);
					if (cabe) {
						listas = { ...listas, [pila]: [...listas[pila], args.valor] };
					}
				}
				if (accion === 'desapilar') {
					const cima = listas[pila].at(-1);
					assert.equal(claves[0].startsWith('vacia'), cima === undefined, `${contexto}: pila vacía`);
					if (cima !== undefined) {
						assert.equal(sesion.traza[0].datos.valor.texto, mostrar(cima), `${contexto}: sale el último de su pila`);
						listas = { ...listas, [pila]: listas[pila].slice(0, -1) };
					}
				}
				if (nombre === 'vaciar') {
					listas = { A: [], B: [] };
				}
				const { modelo } = sesion;
				assert.deepEqual(modelo.valores('A'), listas.A, `${contexto}: pila A`);
				assert.deepEqual(modelo.valores('B'), listas.B, `${contexto}: pila B`);
				assert.deepEqual(modelo.casillas.map(d => d && d.v), arregloEsperado(listas, n), `${contexto}: arreglo`);
				assert.deepEqual(modelo.cima, { A: listas.A.length - 1, B: n - listas.B.length }, `${contexto}: cimas`);
				assert.equal(modelo.libres, n - listas.A.length - listas.B.length, `${contexto}: libres`);
				assert.ok((modelo.cuenta.movimientos || 0) <= 1, `${contexto}: los demás no se mueven`);
			} });
		}
		const propias = { enfrentadas: /^lleno\.mitad|\.propia$|llenaSuMitad/, mitad: /juntas|unaSola|seTocan|pasaDeLaMitad|\.comun$/ };
		for (const clave of Object.keys(dosPilas.textos).filter(c => !propias[variante].test(c))) {
			assert.ok(vistos.has(clave), `las pruebas al azar no han pasado por ${clave}`);
		}
	});
}

test('seis en una y dos en la otra: enfrentadas caben, por mitades no', () => {
	const secuencia = 'A1 A2 A3 A4 A5 A6 B7 B8';
	const juntas = hacer('enfrentadas', secuencia).modelo;
	assert.deepEqual([juntas.valores('A'), juntas.valores('B')], [[1, 2, 3, 4, 5, 6], [7, 8]]);
	const partidas = hacer('mitad', secuencia).modelo;
	assert.deepEqual([partidas.valores('A'), partidas.valores('B')], [[1, 2, 3, 4], [7, 8]]);
	assert.equal(partidas.libres, 2, 'dos valores fuera y dos casillas sin usar');
});

test('enfrentadas: cualquier reparto llena el arreglo entero', () => {
	for (const n of [6, 8, 10]) {
		for (let enA = 0; enA <= n; enA++) {
			const secuencia = [...Array(enA).fill('A5'), ...Array(n - enA).fill('B6')].join(' ');
			const sesion = hacer('enfrentadas', secuencia, n);
			assert.equal(sesion.modelo.libres, 0, `${enA} y ${n - enA}`);
			assert.equal(clavesDe(sesion).at(-1), 'guarda.seTocan', `${enA} y ${n - enA}: el último avisa de que está lleno`);
			for (const pila of ['A', 'B']) {
				sesion.ejecutar(`apilar${pila}`, { valor: 1 });
				assert.match(clavesDe(sesion).at(-1), /^lleno/, `${enA} y ${n - enA}: ya no cabe en ${pila}`);
			}
		}
	}
});

// ---- Lo que se cuenta y lo que se dibuja ----

/** La opción que se da por buena en el paso con esa clave de la última operación, o null si no pregunta. */
function respuestaDe(sesion, clave) {
	const cuadro = sesion.traza.find(c => c.clave === clave);
	assert.ok(cuadro, `no hay ningún paso ${clave}: ${clavesDe(sesion)}`);
	const { respuesta, datos } = cuadro;
	if (respuesta === undefined) {
		return null;
	}
	const opciones = dosPilas.textos[clave].pregunta.opciones || respuesta.opciones;
	return rellenar(opciones[respuesta.correcta ?? respuesta], datos);
}

test('cada pregunta da por buena la respuesta cierta', () => {
	const casos = [
		['enfrentadas', 'A1', 'avanza.A.primera', 'Hacia la derecha'],
		['enfrentadas', 'A1 A2', 'avanza.A', 'Hacia la derecha'],
		['mitad', 'B1', 'avanza.B.primera', 'Hacia la izquierda'],
		['mitad', 'B1 B2', 'avanza.B', 'Hacia la izquierda'],
		['enfrentadas', 'A1 A2 A3 A4 B5 B6 A7', 'lleno.juntas', 'Se queda fuera'],
		['mitad', 'A1 A2 A3 B4 A5', 'lleno.mitad', 'No, se queda fuera'],
		['enfrentadas', 'A1 A2 A3 A-', 'sale', '3'],
		['enfrentadas', 'B1 B2 B3 B-', 'sale', '3'],
		['enfrentadas', 'B4 B4 B-', 'sale', null],
		['mitad', 'A9 B-', 'vacia.peroLaOtraNo', 'Nada']
	];
	for (const [variante, secuencia, clave, esperada] of casos) {
		assert.equal(respuestaDe(hacer(variante, secuencia, 6), clave), esperada, `${variante}: ${secuencia}`);
	}
});

test('la frase dice lo mismo que el dibujo', () => {
	for (const variante of Object.keys(dosPilas.variantes)) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(dosPilas, variante, { semilla, revisar(sesion, contexto) {
				for (const { clave, datos, figura } of sesion.traza) {
					const pila = datos.pila?.texto;
					const senalada = pila && figura.piezas.get(`puntero:cima ${pila}`).a;
					if (datos.posicion) {
						assert.equal(senalada, `a[${datos.posicion.texto}]`, `${contexto}, ${clave}`);
					}
					if (datos.marca) {
						assert.equal(senalada, `a[${datos.marca.texto.replace('−', '-')}]`, `${contexto}, ${clave}`);
					}
				}
				// El color de cada casilla ocupada es el de su pila.
				const { modelo } = sesion;
				const { piezas } = sesion.traza.at(-1).figura;
				modelo.casillas.forEach((d, i) => assert.equal(piezas.get(`a[${i}]`).tono, !d ? 'vacio' : i <= modelo.cima.A ? 'a' : 'b', `${contexto}: casilla ${i}`));
			} });
		}
	}
});

test('en las dos vistas, nada se pisa y el dibujo no salta', () => {
	const rectangulo = p => ({ x1: p.x - p.w / 2, x2: p.x + p.w / 2 });
	for (const variante of Object.keys(dosPilas.variantes)) {
		for (const vista of ['amplia', 'estrecha']) {
			for (const capacidad of [6, 8, 10]) {
				const sesion = new Sesion(dosPilas, { variante, parametros: { capacidad }, ajustes: { vista } });
				const { caja } = sesion.cuadroInicial.figura;
				const llenar = pila => Array(capacidad / 2 + 1).fill(`apilar${pila}`);
				for (const nombre of [...llenar('A'), ...llenar('B'), 'desapilarB', 'apilarA', 'mirar', 'vaciar']) {
					sesion.ejecutar(nombre, { valor: 88 });
					for (const { figura, clave } of sesion.traza) {
						const contexto = `${variante}, ${vista}, ${capacidad} casillas, ${nombre}, ${clave}`;
						assert.deepEqual(figura.caja, caja, `${contexto}: cambia el encuadre`);
						const [a, b] = ['A', 'B'].map(pila => rectangulo(figura.piezas.get(`puntero:cima ${pila}`)));
						assert.ok(a.x2 < b.x1, `${contexto}: los nombres de las cimas se pisan`);
					}
				}
			}
		}
	}
});
