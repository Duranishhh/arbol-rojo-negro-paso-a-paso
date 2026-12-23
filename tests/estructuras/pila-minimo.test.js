// La referencia es una lista normal: el mínimo se busca cada vez mirándolos todos.
// De los apuntes se comprueba que están los que tienen que estar, ni uno más.

import test from 'node:test';
import assert from 'node:assert/strict';
import pilaMinimo from '../../sitio/app/estructuras/pilas/pila-minimo/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/pilas/pila-minimo/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar, mostrar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const CORRECTAS = ['pares', 'auxiliar'];

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const apuntesDe = modelo => modelo.apuntes.map(a => a.v);

/** Hace una secuencia (un número entra, '-' saca uno, 'm' pide el mínimo) y devuelve la sesión. */
function hacer(variante, secuencia) {
	const sesion = new Sesion(pilaMinimo, { variante });
	for (const orden of secuencia.split(' ')) {
		const [nombre, args] = { '-': ['desapilar'], m: ['minimo'] }[orden] || ['apilar', { valor: Number(orden) }];
		sesion.ejecutar(nombre, args);
	}
	return sesion;
}

/** La lista de referencia después de una operación. */
function aplicar(lista, nombre, args) {
	if (nombre === 'apilar' && lista.length < MAXIMO) {
		return [...lista, args.valor];
	}
	return nombre === 'desapilar' ? lista.slice(0, -1) : lista;
}

/** Los apuntes que tiene que haber: los valores que, al llegar, no tenían a nadie menor debajo. */
const apuntesEsperados = {
	pares: lista => lista.map((_, i) => Math.min(...lista.slice(0, i + 1))),
	auxiliar: lista => lista.filter((v, i) => v <= Math.min(...lista.slice(0, i + 1)))
};

for (const variante of CORRECTAS) {
	test(`${variante}: siempre sabe el mínimo y nunca lo busca`, () => {
		const vistos = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let lista = [];
			alAzar(pilaMinimo, variante, { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
				const antes = lista;
				lista = aplicar(lista, nombre, args);
				const { modelo, traza } = sesion;
				clavesDe(sesion).forEach(c => vistos.add(c));
				assert.deepEqual(modelo.valores, lista, contexto);
				assert.deepEqual(apuntesDe(modelo), apuntesEsperados[variante](lista), `${contexto}: apuntes`);
				if (nombre === 'minimo' && lista.length > 0) {
					assert.equal(traza[0].datos.menor.texto, mostrar(Math.min(...lista)), contexto);
					assert.equal(modelo.cuenta.leidos, 1, `${contexto}: se lee un solo apunte`);
				}
				if (nombre === 'aMano' && lista.length > 0) {
					assert.equal(modelo.cuenta.leidos, lista.length, `${contexto}: sin apuntes se miran todos`);
					assert.equal(traza.at(-1).datos.menor.texto, mostrar(Math.min(...lista)), contexto);
				}
				if (nombre === 'mirar' && lista.length > 0) {
					assert.equal(clavesDe(sesion)[0], lista.at(-1) === Math.min(...lista) ? 'mirar.esElMenor' : 'mirar.noEsElMenor', contexto);
				}
				if (nombre === 'apilar' || nombre === 'desapilar') {
					assert.ok((modelo.cuenta.comparaciones || 0) <= 1, `${contexto}: trabajo constante`);
				}
				if (nombre === 'desapilar' && antes.length === 1) {
					assert.equal(clavesDe(sesion).at(-1), 'queda.vacia', contexto);
				}
			} });
		}
		const deLaVariante = variante === 'pares' ? /^pares\./ : /^aux\./;
		for (const clave of Object.keys(pilaMinimo.textos).filter(c => deLaVariante.test(c) || /^(tope|vacia|queda|mirar|aMano)/.test(c))) {
			assert.ok(vistos.has(clave), `las pruebas al azar no han pasado por ${clave}`);
		}
	});
}

test('auxiliar: solo guarda los que hacen falta, y cada apunte es de su valor', () => {
	assert.deepEqual(apuntesDe(hacer('auxiliar', '2 4 6 8 10').modelo), [2], 'de menor a mayor, uno');
	assert.deepEqual(apuntesDe(hacer('auxiliar', '10 8 6 4 2').modelo), [10, 8, 6, 4, 2], 'de mayor a menor, todos');
	assert.deepEqual(apuntesDe(hacer('auxiliar', '3 3 3').modelo), [3, 3, 3], 'los iguales también');
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(pilaMinimo, 'auxiliar', { semilla, revisar({ modelo }, contexto) {
			const duenos = modelo.apuntes.map(a => modelo.pila.findIndex(d => d.id === a.dueno && d.v === a.v));
			assert.ok(duenos.every((d, i) => d >= 0 && (i === 0 || d > duenos[i - 1])), `${contexto}: dueños ${duenos}`);
		} });
	}
});

test('con fallo: acierta sin repetidos y avisa justo cuando se equivoca', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let lista = [];
		let apuntes = [];
		let huboEmpate = false;
		alAzar(pilaMinimo, 'fallo', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
			// La versión equivocada, escrita aparte y solo con números.
			const antes = lista;
			lista = aplicar(lista, nombre, args);
			if (nombre === 'apilar' && lista !== antes && (apuntes.length === 0 || args.valor < apuntes.at(-1))) {
				apuntes = [...apuntes, args.valor];
			}
			if (nombre === 'desapilar' && antes.length > 0 && antes.at(-1) === apuntes.at(-1)) {
				apuntes = apuntes.slice(0, -1);
			}
			const claves = clavesDe(sesion);
			claves.forEach(c => vistos.add(c));
			assert.deepEqual(sesion.modelo.valores, lista, contexto);
			assert.deepEqual(apuntesDe(sesion.modelo), apuntes, `${contexto}: apuntes`);
			const acierta = lista.length === 0 || apuntes.at(-1) === Math.min(...lista);
			assert.equal(sesion.modelo.acierta, acierta, contexto);
			if (nombre === 'desapilar' && antes.length > 0 || nombre === 'apilar' && lista !== antes) {
				assert.equal(claves.some(c => c.startsWith('estricta.falla')), !acierta, `${contexto}: avisa si y solo si se equivoca`);
			}
			if (nombre === 'minimo' && lista.length > 0) {
				assert.equal(claves[0], acierta ? 'estricta.minimo.bien' : apuntes.length ? 'estricta.minimo.mal' : 'estricta.minimo.nadie', contexto);
			}
			huboEmpate ||= claves.includes('estricta.noApunta.igual');
			assert.ok(acierta || huboEmpate, `${contexto}: sin repetidos no puede fallar`);
		} });
	}
	for (const clave of Object.keys(pilaMinimo.textos).filter(c => c.startsWith('estricta.'))) {
		assert.ok(vistos.has(clave), `las pruebas al azar no han pasado por ${clave}`);
	}
});

test('el mismo 3 repetido separa la versión buena de la mala', () => {
	assert.equal(hacer('auxiliar', '5 3 3 -').modelo.apuntes.at(-1).v, 3);
	assert.equal(hacer('fallo', '5 3 3 -').modelo.apuntes.at(-1).v, 5);
	assert.deepEqual(clavesDe(hacer('fallo', '5 3 3 - m')), ['estricta.minimo.mal']);
	// Con todos distintos, las tres contestan lo mismo.
	for (const variante of Object.keys(pilaMinimo.variantes)) {
		assert.equal(hacer(variante, '9 4 7 2 - -').modelo.apuntes.at(-1).v, 4, variante);
	}
});

test('cada caso tiene su frase, también con repetidos y con la auxiliar equivocada', () => {
	const casos = [
		['auxiliar', '5 3 3 -', 'aux.queda.igual'],
		['auxiliar', '5 3 -', 'aux.queda'],
		['fallo', '5 3', 'aux.apunta.menor'],
		// Hay un 3 sin apunte: el 4 se apunta sobre el 5, pero no es el nuevo mínimo.
		['fallo', '5 3 3 - 4', 'estricta.apunta.menor'],
		['fallo', '5 3 3 - 3', 'estricta.apunta.menor']
	];
	for (const [variante, secuencia, clave] of casos) {
		assert.ok(clavesDe(hacer(variante, secuencia)).includes(clave), `${variante}: ${secuencia}`);
	}
	for (const [secuencia, clave] of [['5 3 3', 'aMano.fin'], ['5 3 3 -', 'estricta.aMano.fin'], ['3 3 -', 'estricta.aMano.fin']]) {
		const sesion = hacer('fallo', secuencia);
		sesion.ejecutar('aMano', {});
		assert.equal(clavesDe(sesion).at(-1), clave, secuencia);
	}
});

test('«Nuevo mínimo» solo se dice cuando lo es', () => {
	for (const variante of Object.keys(pilaMinimo.variantes)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(pilaMinimo, variante, { semilla, operaciones: 70, revisar(sesion, contexto) {
				if (clavesDe(sesion).some(c => pilaMinimo.textos[c].caso === 'Nuevo mínimo')) {
					const valores = sesion.modelo.valores;
					assert.ok(valores.at(-1) < Math.min(...valores.slice(0, -1)), contexto);
				}
			} });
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
	const opciones = pilaMinimo.textos[clave].pregunta.opciones || respuesta.opciones;
	return rellenar(opciones[respuesta.correcta ?? respuesta], datos);
}

test('cada pregunta da por buena la respuesta cierta', () => {
	const casos = [
		['pares', '5 7', 'pares.apunta.mayor', '5'],
		['pares', '5 3', 'pares.apunta.menor', '3'],
		['pares', '5 3 1 -', 'pares.queda.vuelve', '3'],
		['pares', '5 3 7 -', 'pares.queda.sigue', '3'],
		['pares', '4 4 -', 'pares.queda.sigue', null],
		['auxiliar', '5 7', 'aux.noApunta', 'No'],
		['auxiliar', '5 3', 'aux.apunta.menor', 'Sí'],
		['auxiliar', '5 5', 'aux.apunta.igual', 'Sí'],
		['auxiliar', '5 3 -', 'aux.sale.suyo', 'Sí'],
		['auxiliar', '5 7 -', 'aux.sale.deOtro', 'No'],
		['fallo', '5 5', 'estricta.noApunta.igual', 'No'],
		['fallo', '5 5 -', 'estricta.sale.ajeno', 'Sí'],
		['fallo', '5 3 m', 'estricta.minimo.bien', 'Sí'],
		['fallo', '5 3 3 - m', 'estricta.minimo.mal', 'No']
	];
	for (const [variante, secuencia, clave, esperada] of casos) {
		assert.equal(respuestaDe(hacer(variante, secuencia), clave), esperada, `${variante}: ${secuencia}`);
	}
});

test('pares: al sacar, la opción correcta es el menor de verdad', () => {
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(pilaMinimo, 'pares', { semilla, revisar(sesion, contexto, nombre) {
			const cuadro = nombre === 'desapilar' && sesion.traza.find(c => c.clave.startsWith('pares.queda'));
			if (cuadro?.respuesta) {
				const opciones = cuadro.respuesta.opciones.map(o => rellenar(o, cuadro.datos));
				assert.equal(opciones[cuadro.respuesta.correcta], mostrar(Math.min(...sesion.modelo.valores)), contexto);
				assert.equal(new Set(opciones).size, opciones.length, `${contexto}: opciones repetidas`);
			}
		} });
	}
});

test('el dibujo señala la cima y el mínimo, y no salta de un paso a otro', () => {
	for (const variante of Object.keys(pilaMinimo.variantes)) {
		const { caja } = new Sesion(pilaMinimo, { variante }).cuadroInicial.figura;
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(pilaMinimo, variante, { semilla, revisar(sesion, contexto) {
				const { modelo } = sesion;
				sesion.traza.forEach(c => assert.deepEqual(c.figura.caja, caja, `${contexto}, ${c.clave}: cambia el encuadre`));
				const { piezas } = sesion.traza.at(-1).figura;
				const [izquierda, derecha] = variante === 'pares' ? ['valor', 'apunte'] : ['pila', 'auxiliar'];
				assert.equal(piezas.get('puntero:cima')?.a, modelo.pila.length ? `${izquierda}[${modelo.pila.length - 1}]` : undefined, contexto);
				if (!clavesDe(sesion).includes('aMano.mira')) {
					assert.equal(piezas.get('puntero:mínimo')?.a, modelo.apuntes.length ? `${derecha}[${modelo.apuntes.length - 1}]` : undefined, contexto);
				}
			} });
		}
	}
});
