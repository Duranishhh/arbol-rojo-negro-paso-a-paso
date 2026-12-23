import test from 'node:test';
import assert from 'node:assert/strict';
import desenrollada from '../../sitio/app/estructuras/listas/lista-desenrollada/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTE = 'mitades';
const MAXIMO = 16;
const CAPACIDADES = [3, 4, 5];

/** Referencia: un arreglo corriente. */
function aplicar(a, nombre, { valor, posicion, valores }) {
	const cabe = a.length < MAXIMO;
	switch (nombre) {
		case 'insertarFinal': return cabe ? [...a, valor] : a;
		case 'insertarEn': return cabe && posicion <= a.length ? a.toSpliced(posicion, 0, valor) : a;
		case 'eliminar': return a.toSpliced(posicion, 1);
		case 'cargar': return [...valores];
		case 'vaciar': return [];
		default: return a;
	}
}

/** Los valores de cada nodo, siguiendo los enlaces a mano. */
function leerNodos(m) {
	const nodos = [];
	const vistos = new Set();
	for (let n = m.cabeza; n; n = n.sig) {
		assert.ok(!vistos.has(n), 'los enlaces dan vueltas');
		vistos.add(n);
		const ocupadas = n.casillas.map(d => d !== null);
		assert.equal(n.casillas.length, m.capacidad);
		assert.ok(ocupadas.every((si, i) => si === i < n.cuantos), 'hay huecos o la cuenta está mal');
		nodos.push(n.casillas.slice(0, n.cuantos).map(d => d.v));
	}
	return nodos;
}

function hacer(capacidad, acciones) {
	const sesion = new Sesion(desenrollada, { variante: VARIANTE, parametros: { capacidad } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { m: sesion.modelo, claves: sesion.traza.map(c => c.clave), fin: sesion.traza.at(-1), traza: sesion.traza };
}

const cargar = n => ['cargar', { valores: Array.from({ length: n }, (_, i) => i) }];

for (const capacidad of CAPACIDADES) {
	test(`con capacidad ${capacidad} se comporta como un arreglo y ningún nodo, salvo el último, baja de la mitad`, () => {
		for (let semilla = 1; semilla <= 25; semilla++) {
			let esperado = [];
			alAzar(desenrollada, VARIANTE, { semilla, operaciones: 80, parametros: { capacidad }, revisar({ modelo, traza }, contexto, nombre, args) {
				esperado = aplicar(esperado, nombre, args);
				const nodos = leerNodos(modelo);
				assert.deepEqual(nodos.flat(), esperado, contexto);
				assert.equal(modelo.tamano, esperado.length, contexto);
				assert.ok(nodos.every(n => n.length > 0), `${contexto}: queda un nodo vacío`);
				assert.ok(nodos.slice(0, -1).every(n => n.length >= capacidad / 2), `${contexto}: un nodo a menos de la mitad`);
				if (nombre === 'leer') {
					assert.equal(traza.find(c => c.clave === 'leer.llega').datos.valor.texto, String(esperado[args.posicion]).replace('-', '−'), contexto);
				}
			} });
		}
	});

	test(`con capacidad ${capacidad} no se pierde ningún valor a mitad de una operación`, () => {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(desenrollada, VARIANTE, { semilla, parametros: { capacidad }, revisar(sesion, contexto) {
				for (const cuadro of sesion.traza) {
					const valores = [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'valor').length;
					const enNodos = [...cuadro.figura.piezas.values()].filter(p => p.clave.endsWith('.cuenta')).reduce((s, p) => s + parseInt(p.texto, 10), 0);
					assert.ok(valores - enNodos === 0 || valores - enNodos === 1, `${contexto}: ${cuadro.clave} dibuja ${valores} valores y las cuentas suman ${enNodos}`);
				}
			} });
		}
	});

	test(`partir con capacidad ${capacidad} deja los dos nodos equilibrados, entre donde entre el valor`, () => {
		for (let posicion = 0; posicion < capacidad; posicion++) {
			const { m, claves } = hacer(capacidad, [cargar(2 * capacidad), ['insertarEn', { valor: 99, posicion }]]);
			const [a, b, c] = leerNodos(m);
			assert.ok(claves.includes('partir.reparte'));
			assert.equal(a.length + b.length, capacidad + 1);
			assert.ok(Math.abs(a.length - b.length) <= 1);
			assert.equal(c.length, capacidad, 'el nodo de detrás no se toca');
		}
	});
}

test('para ir a una posición se sigue un enlace por nodo saltado', () => {
	for (const capacidad of CAPACIDADES) {
		for (let posicion = 0; posicion < 16; posicion++) {
			const { fin } = hacer(capacidad, [cargar(16), ['leer', { posicion }]]);
			assert.equal(fin.cuenta.saltos || 0, Math.floor(posicion / capacidad));
		}
	}
});

test('un nodo corto toma prestado si el de detrás puede, y si no se une con él', () => {
	const quitar = posicion => ['eliminar', { posicion }];
	const presta = hacer(4, [cargar(7), quitar(0), quitar(0), quitar(0)]);
	assert.ok(presta.claves.includes('prestar.toma'));
	assert.deepEqual(leerNodos(presta.m), [[3, 4], [5, 6]]);
	const une = hacer(4, [cargar(6), quitar(0), quitar(0), quitar(0)]);
	assert.ok(une.claves.includes('unir.pasan'));
	assert.deepEqual(leerNodos(une.m), [[3, 4, 5]]);
});

test('el último nodo puede quedarse corto, y desaparece al vaciarse', () => {
	const corto = hacer(4, [cargar(6), ['eliminar', { posicion: 5 }]]);
	assert.deepEqual(leerNodos(corto.m), [[0, 1, 2, 3], [4]]);
	const sin = hacer(4, [cargar(5), ['eliminar', { posicion: 4 }]]);
	assert.deepEqual(leerNodos(sin.m), [[0, 1, 2, 3]]);
	const vacia = hacer(4, [cargar(1), ['eliminar', { posicion: 0 }]]);
	assert.equal(vacia.m.cabeza, null);
});

test('añadir siempre al final deja a la mitad todos los nodos menos el último', () => {
	const { m } = hacer(4, Array.from({ length: 11 }, (_, valor) => ['insertarFinal', { valor }]));
	assert.deepEqual(leerNodos(m).map(n => n.length), [2, 2, 2, 2, 3]);
});

test('en ningún paso hay dos valores con la misma posición', () => {
	for (const capacidad of CAPACIDADES) {
		alAzar(desenrollada, VARIANTE, { semilla: 7, operaciones: 80, parametros: { capacidad }, revisar(sesion, contexto) {
			for (const cuadro of sesion.traza) {
				const posiciones = [...cuadro.figura.piezas.values()].filter(p => /\.p\d+$/.test(p.clave)).map(p => String(p.texto));
				assert.deepEqual(posiciones, posiciones.map((_, i) => String(i)), `${contexto}: ${cuadro.clave}`);
			}
		} });
	}
});

test('insertar detrás de todo lo explica como el último nodo, y no pregunta si hay que partirlo', () => {
	const { claves, traza, m } = hacer(4, [cargar(8), ['insertarEn', { valor: 99, posicion: 8 }]]);
	assert.ok(claves.includes('insertar.llegaAlUltimo'));
	assert.equal(traza.find(c => c.clave === 'partir.reserva').respuesta, undefined);
	assert.deepEqual(leerNodos(m), [[0, 1, 2, 3], [4, 5], [6, 7, 99]]);
	const enMedio = hacer(4, [cargar(8), ['insertarEn', { valor: 99, posicion: 5 }]]);
	assert.equal(enMedio.traza.find(c => c.clave === 'partir.reserva').respuesta, 2);
});
