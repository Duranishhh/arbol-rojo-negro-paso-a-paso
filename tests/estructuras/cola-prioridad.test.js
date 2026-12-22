// Las tres versiones se comparan con una lista normal de la que se quita siempre
// el de menor número y, en los empates, el que llegó antes. También se comprueba el
// trabajo que promete cada una y que las preguntas y los punteros digan la verdad.

import test from 'node:test';
import assert from 'node:assert/strict';
import cola from '../../sitio/app/estructuras/colas/cola-prioridad/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/colas/cola-prioridad/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const VARIANTES = Object.keys(cola.variantes);

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const nombres = personas => personas.map(p => p.v);
const porUrgencia = personas => [...personas].sort((a, b) => a.prioridad - b.prioridad || a.orden - b.orden);

/** Hace una secuencia (un número entra, '-' saca uno, '?' mira, '*' saca a todos) y devuelve la sesión. */
function hacer(variante, secuencia, parametros) {
	const sesion = new Sesion(cola, { variante, parametros });
	for (const orden of secuencia.split(' ')) {
		const [nombre, args] = { '-': ['sacar'], '?': ['ver'], '*': ['sacarTodos'] }[orden] || ['insertar', { valor: Number(orden) }];
		sesion.ejecutar(nombre, args);
	}
	return sesion;
}

/** Cómo tienen que estar guardados, según la versión. */
const GUARDADOS = {
	sinOrden: m => [m.casillas.filter(Boolean), lista => lista],
	ordenada: m => [m.casillas.filter(Boolean), lista => porUrgencia(lista).reverse()],
	niveles: m => [m.colas.flat(), porUrgencia]
};

for (const variante of VARIANTES) {
	test(`${variante}: sale siempre el más urgente y, si hay empate, el que llegó antes`, () => {
		const vistos = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let lista = [];
			let orden = 0;
			alAzar(cola, variante, { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
				const { modelo, traza } = sesion;
				const ultimo = traza.at(-1);
				const toca = porUrgencia(lista)[0];
				if (nombre === 'insertar') {
					const cabe = lista.length < (sesion.parametros.capacidad ?? MAXIMO);
					if (cabe) {
						lista.push({ v: ultimo.datos.valor.texto, prioridad: args.valor, orden: ++orden });
					}
					else {
						assert.match(ultimo.clave, /llena|tope/, `${contexto}: no cabía`);
					}
				}
				else if (!toca) {
					assert.deepEqual(clavesDe(sesion), ['vacia'], contexto);
				}
				else if (nombre === 'sacar') {
					assert.equal(ultimo.datos.valor.texto, toca.v, `${contexto}: tenía que salir ${toca.v}`);
					lista = lista.filter(p => p !== toca);
				}
				else if (nombre === 'ver') {
					assert.equal(ultimo.datos.valor.texto, toca.v, contexto);
				}
				else if (nombre === 'sacarTodos') {
					assert.deepEqual(nombres(modelo.salidos), nombres(porUrgencia(lista)), contexto);
					lista = [];
				}
				const [personas, colocar] = GUARDADOS[variante](modelo);
				assert.deepEqual(personas.map(p => [p.v, p.prioridad]), colocar(lista).map(p => [p.v, p.prioridad]), `${contexto}: colocación`);
				clavesDe(sesion).forEach(c => vistos.add(c));
			} });
		}
		const casos = { sinOrden: ['sinOrden.buscar.empate', 'sinOrden.sacar.final', 'llena'], ordenada: ['ordenada.insertar.empate', 'ordenada.insertar.tope', 'llena'], niveles: ['niveles.buscar.vacia', 'niveles.insertar.tope'] };
		for (const caso of casos[variante]) {
			assert.ok(vistos.has(caso), `las pruebas al azar no han pasado por ${caso}`);
		}
	});
}

// ---- El trabajo de cada una ---------------------------------------------------

const trabajo = (sesion, que) => sesion.modelo.cuenta[que] || 0;

test('cada versión paga el trabajo donde dice: al salir, al entrar o en ningún sitio', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const variante of VARIANTES) {
			let antes = [];
			alAzar(cola, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				const n = antes.length;
				const comparaciones = trabajo(sesion, 'comparaciones');
				if (variante === 'sinOrden' && n > 0) {
					const esperadas = { insertar: 0, sacar: n - 1, ver: n - 1, sacarTodos: n * (n - 1) / 2 }[nombre];
					assert.equal(comparaciones, esperadas, `${contexto}: con ${n} esperando`);
				}
				else if (variante === 'ordenada') {
					const salenAntes = antes.filter(p => p.prioridad <= args.valor).length;
					const cabe = sesion.modelo.enEspera.length > n;
					const esperadas = nombre === 'insertar' && cabe ? Math.min(n, salenAntes + 1) : 0;
					assert.equal(comparaciones, esperadas, `${contexto}: con ${n} esperando`);
				}
				else if (variante === 'niveles') {
					assert.equal(comparaciones, 0, contexto);
					if (n > 0 && ['sacar', 'ver'].includes(nombre)) {
						assert.equal(trabajo(sesion, 'miradas'), Math.min(...antes.map(p => p.prioridad)), `${contexto}: colas miradas`);
					}
				}
				antes = [...sesion.modelo.enEspera];
			} });
		}
	}
});

test('con los mismos datos, las tres sacan a la misma gente en el mismo orden', () => {
	const historia = '3 1 2 3 1 - 2 1 - - *';
	const salidas = VARIANTES.map(v => nombres(hacer(v, historia).modelo.salidos));
	assert.deepEqual(salidas[0], ['Cora', 'Fran', 'Ana', 'Dani']);
	assert.deepEqual(salidas[1], salidas[0]);
	assert.deepEqual(salidas[2], salidas[0]);
});

test('si todos tienen la misma prioridad, es una cola normal', () => {
	for (const variante of VARIANTES) {
		assert.deepEqual(hacer(variante, '2 2 2 2 2 *').modelo.salidos.map(p => p.turno), [1, 2, 3, 4, 5], variante);
	}
});

test('sacar a todos con una sola persona no habla de orden ni de comparaciones', () => {
	for (const variante of ['sinOrden', 'ordenada']) {
		const sesion = hacer(variante, '4 *');
		assert.deepEqual(clavesDe(sesion), ['sacar.unico'], variante);
		assert.deepEqual(nombres(sesion.modelo.salidos), ['Ana'], variante);
		assert.equal(sesion.modelo.enEspera.length, 0, variante);
	}
});

test('sin orden: sacar a alguien de en medio no estropea los empates de después', () => {
	// Si el hueco lo tapara el último, Eva se colaría delante de Cora.
	assert.deepEqual(nombres(hacer('sinOrden', '9 1 5 5 5 - *').modelo.salidos), ['Cora', 'Dani', 'Eva', 'Ana']);
});

test('por niveles: una prioridad sin cola se rechaza y no cambia nada', () => {
	const sesion = hacer('niveles', '1 3 7', { niveles: 3 });
	assert.deepEqual(clavesDe(sesion), ['niveles.insertar.sinCola']);
	assert.deepEqual(nombres(sesion.modelo.enEspera), ['Ana', 'Blas']);
});

test('los nombres no se repiten entre quienes esperan, por mucha gente que pase', () => {
	const sesion = hacer('sinOrden', ['9', ...Array(40).fill('1 -')].join(' '));
	sesion.ejecutar('insertar', { valor: 4 });
	const dentro = nombres(sesion.modelo.enEspera);
	assert.equal(dentro[0], 'Ana');
	assert.equal(new Set(dentro).size, dentro.length);
	assert.ok(!hacer('sinOrden', ['9', ...Array(25).fill('1 -'), '1'].join(' ')).modelo.enEspera.slice(1).some(p => p.v === 'Ana'));
});

test('mirar no cambia nada', () => {
	for (const variante of VARIANTES) {
		const sesion = hacer(variante, '3 2 1 2');
		const antes = nombres(sesion.modelo.enEspera);
		sesion.ejecutar('ver');
		assert.deepEqual(nombres(sesion.modelo.enEspera), antes, variante);
	}
});

// ---- Lo que se pregunta y lo que se dibuja ----

/** La opción que se da por buena en un paso, ya escrita. */
function respuesta({ clave, datos, respuesta: r }) {
	const [opciones, correcta] = typeof r === 'object' ? [r.opciones, r.correcta] : [cola.textos[clave].pregunta.opciones, r];
	return rellenar(opciones[correcta], datos);
}

test('cada pregunta da por buena la respuesta cierta', () => {
	const ciertas = {
		'sinOrden.insertar.entra': () => 'En la primera casilla libre',
		'sinOrden.buscar.inicio': () => 'A todas',
		'sinOrden.buscar.empate': d => d.mejor.texto,
		'ordenada.insertar.corre': d => (Number(d.otra.texto) <= Number(d.suya.texto) ? `${d.vecino.texto} se corre a la derecha` : 'mal'),
		'ordenada.insertar.empate': d => (d.otra.texto === d.suya.texto ? `${d.vecino.texto} se corre a la derecha` : 'mal'),
		'ordenada.insertar.para': d => (Number(d.otra.texto) > Number(d.suya.texto) ? `${d.valor.texto} entra en el hueco` : 'mal'),
		'ordenada.sacar': () => 'Solo a una',
		'niveles.insertar.entra': () => 'Al final',
		'niveles.sacar': d => d.valor.texto
	};
	const hechas = new Set();
	for (let semilla = 1; semilla <= 12; semilla++) {
		for (const variante of VARIANTES) {
			alAzar(cola, variante, { semilla, revisar(sesion, contexto) {
				for (const cuadro of sesion.traza.filter(c => c.respuesta !== undefined)) {
					assert.equal(respuesta(cuadro), ciertas[cuadro.clave](cuadro.datos), `${contexto}, ${cuadro.clave}`);
					hechas.add(cuadro.clave);
				}
			} });
		}
	}
	assert.deepEqual([...hechas].sort(), Object.keys(ciertas).sort());
});

/** Quién está dibujado en una casilla del arreglo. */
function quienEsta(figura, id) {
	const casilla = figura.piezas.get(id);
	const encima = [...figura.piezas.values()].find(p => /^p\d+\.nombre$/.test(p.id) && p.x === casilla.x && Math.abs(p.y - casilla.y) < casilla.h / 2);
	return encima?.texto;
}

test('los punteros señalan a quien dice la frase', () => {
	const ganador = d => d.mejor && (Number(d.otra.texto) < Number(d.suya.texto) ? d.otro.texto : d.mejor.texto);
	for (let semilla = 1; semilla <= 8; semilla++) {
		alAzar(cola, 'sinOrden', { semilla, revisar(sesion, contexto) {
			for (const { clave, datos, figura } of sesion.traza.filter(c => c.clave.startsWith('sinOrden.buscar'))) {
				assert.equal(quienEsta(figura, figura.piezas.get('puntero:ganando').a), ganador(datos) || datos.valor.texto, `${contexto}, ${clave}`);
			}
		} });
		alAzar(cola, 'ordenada', { semilla, revisar(sesion, contexto) {
			const { figura } = sesion.traza.at(-1);
			const puntero = figura.piezas.get('puntero:siguiente');
			assert.equal(puntero && quienEsta(figura, puntero.a), sesion.modelo.enEspera.at(-1)?.v, contexto);
		} });
	}
});

test('el encuadre no salta, pase lo que pase', () => {
	for (const variante of VARIANTES) {
		for (const vista of [undefined, ...Object.keys(cola.variantes[variante].vistas || {})]) {
			const sesion = new Sesion(cola, { variante, ajustes: { vista } });
			const { caja } = sesion.cuadroInicial.figura;
			for (const [nombre, valor] of [...Array(9).fill(['insertar', 2]), ['sacar'], ['ver'], ['sacarTodos']]) {
				sesion.ejecutar(nombre, { valor });
				sesion.traza.forEach(c => assert.deepEqual(c.figura.caja, caja, `${variante}, ${vista}, ${nombre}`));
			}
		}
	}
});
