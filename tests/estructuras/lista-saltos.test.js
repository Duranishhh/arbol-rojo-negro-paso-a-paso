import test from 'node:test';
import assert from 'node:assert/strict';
import saltos from '../../sitio/app/estructuras/listas/lista-saltos/index.js';
import { alturaPerfecta } from '../../sitio/app/estructuras/listas/lista-saltos/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const MAXIMO = 12;
const VARIANTES = ['azar', 'perfecta'];

const valores = nodos => nodos.map(n => n.v);
const alturas = m => new Map(m.nodos.map(n => [n.id, n.sig.length]));
const conAltura = (...pares) => pares.map(([valor, altura]) => ['insertarCon', { valor, altura: String(altura) }]);
const insertar = (...lista) => lista.map(valor => ['insertar', { valor }]);

function hacer(variante, acciones) {
	const sesion = new Sesion(saltos, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave), cuenta: sesion.traza.at(-1).cuenta };
}

/** La referencia: un arreglo ordenado sin repetidos. */
function aplicar(a, nombre, { valor } = {}) {
	switch (nombre) {
		case 'insertar':
		case 'insertarCon': return a.length < MAXIMO && !a.includes(valor) ? [...a, valor].sort((x, y) => x - y) : a;
		case 'eliminar': return a.filter(x => x !== valor);
		case 'vaciar': return [];
		default: return a;
	}
}

/** Cada nivel tiene exactamente las torres que llegan a él. */
function comprobarNiveles(m, contexto) {
	const { nodos } = m;
	assert.equal(m.niveles, Math.max(1, ...nodos.map(n => n.sig.length)), contexto);
	for (let k = 1; k <= m.niveles; k++) {
		assert.deepEqual(valores(m.enNivel(k)), valores(nodos.filter(n => n.sig.length >= k)), `${contexto}, nivel ${k}`);
	}
}

for (const variante of VARIANTES) {
	test(`${variante}: guarda lo mismo que un arreglo ordenado, en todos los niveles`, () => {
		for (let semilla = 1; semilla <= 25; semilla++) {
			let esperado = [];
			alAzar(saltos, variante, { semilla, operaciones: 60, revisar({ modelo: m, traza }, contexto, nombre, args) {
				if (nombre === 'buscar' && esperado.length) {
					assert.equal(traza.at(-1).clave, esperado.includes(args.valor) ? 'buscar.si' : 'buscar.no', contexto);
				}
				esperado = aplicar(esperado, nombre, args);
				assert.deepEqual(valores(m.nodos), esperado, contexto);
				assert.equal(m.tamano, esperado.length, contexto);
				comprobarNiveles(m, contexto);
				assert.deepEqual([m.actual, m.nivel, m.suelto, m.camino, m.previos, m.monedas], [null, null, null, [], [], []], contexto);
			} });
		}
	});
}

test('con moneda, un cambio no toca la altura de los demás', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		let antes = new Map();
		alAzar(saltos, 'azar', { semilla, operaciones: 50, revisar({ modelo: m }, contexto) {
			const ahora = alturas(m);
			antes.forEach((altura, id) => assert.ok(!ahora.has(id) || ahora.get(id) === altura, contexto));
			antes = ahora;
		} });
	}
});

test('la perfecta tiene siempre la altura que toca por el puesto', () => {
	assert.deepEqual(Array.from({ length: 12 }, (_, i) => alturaPerfecta(i + 1)), [1, 2, 1, 3, 1, 2, 1, 4, 1, 2, 1, 3]);
	for (let semilla = 1; semilla <= 20; semilla++) {
		alAzar(saltos, 'perfecta', { semilla, operaciones: 50, revisar({ modelo: m }, contexto) {
			assert.deepEqual(m.nodos.map(n => n.sig.length), m.nodos.map((_, i) => alturaPerfecta(i + 1)), contexto);
		} });
	}
});

test('la altura sale de la moneda: más o menos la mitad de cada nivel sube al siguiente', () => {
	const cuantos = [0, 0, 0, 0];
	const sesion = new Sesion(saltos, { variante: 'azar' });
	for (let vez = 0; vez < 1500; vez++) {
		sesion.modelo.insertar({ valor: vez });
		const { sig } = sesion.modelo.nodos[0];
		sig.forEach((_, i) => cuantos[i]++);
		sesion.modelo.vaciar();
	}
	[0.5, 0.25, 0.125].forEach((parte, i) => assert.ok(Math.abs(cuantos[i + 1] / cuantos[0] - parte) < 0.05, `nivel ${i + 2}: ${cuantos}`));
});

/** Cuenta independiente: niveles como arreglos, avanzando por ellos. */
function comparacionesEsperadas(pares, valor) {
	let cuenta = 0;
	let ultimo = -Infinity;
	for (let nivel = Math.max(...pares.map(p => p[1])); nivel >= 1; nivel--) {
		for (const [v] of pares.filter(p => p[1] >= nivel && p[0] > ultimo)) {
			cuenta++;
			if (v >= valor) {
				break;
			}
			ultimo = v;
		}
	}
	return cuenta;
}

test('buscar compara lo que dice el algoritmo en el ejemplo de Pugh', () => {
	const pares = [[3, 1], [6, 4], [7, 1], [9, 2], [12, 1], [19, 1], [21, 1], [25, 3], [26, 1]];
	for (let valor = 1; valor <= 28; valor++) {
		const { cuenta } = hacer('azar', [...conAltura(...pares), ['buscar', { valor }]]);
		assert.equal(cuenta.comparaciones, comparacionesEsperadas(pares, valor), `buscando ${valor}`);
	}
});

test('insertar el 17 del ejemplo: se engancha detrás de 12 en el nivel 1 y de 9 en el 2', () => {
	const { m } = hacer('azar', conAltura([3, 1], [6, 4], [7, 1], [9, 2], [12, 1], [19, 1], [21, 1], [25, 3], [26, 1], [17, 2]));
	assert.deepEqual(valores(m.enNivel(1)), [3, 6, 7, 9, 12, 17, 19, 21, 25, 26]);
	assert.deepEqual(valores(m.enNivel(2)), [6, 9, 17, 25]);
	assert.deepEqual(valores(m.enNivel(3)), [6, 25]);
	assert.deepEqual(valores(m.enNivel(4)), [6]);
});

test('con todas las torres de un nivel, se compara como en una lista corriente', () => {
	const lista = [5, 10, 15, 20, 25, 30];
	lista.forEach((valor, i) => {
		const { cuenta } = hacer('azar', [...conAltura(...lista.map(v => [v, 1])), ['buscar', { valor }]]);
		assert.equal(cuenta.comparaciones, i + 1);
	});
});

test('en cada paso, ningún enlace pierde a los que quedan detrás', () => {
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(saltos, variante, { semilla, operaciones: 25, revisar({ traza }, contexto, nombre) {
				if (nombre === 'vaciar') {
					return;
				}
				traza.forEach((cuadro, i) => {
					const piezas = [...cuadro.figura.piezas.values()];
					const conFlecha = new Set(piezas.filter(p => p.tipo === 'arista').map(p => p.de));
					// Todo hueco o es nulo o tiene su flecha hacia otro que se ve.
					piezas.filter(p => p.tipo === 'ficha').forEach(p => assert.equal(conFlecha.has(p.clave), !p.campos[0].nulo, `${contexto}, paso ${i + 1}`));
				});
			} });
		}
	}
});

test('insertar al final en la perfecta no rehace nada, y en medio sí', () => {
	assert.ok(!hacer('perfecta', insertar(1, 2, 3, 4)).claves.includes('perfecta.desmonta'));
	assert.ok(hacer('perfecta', insertar(1, 2, 4, 3)).claves.includes('perfecta.desmonta'));
});

test('en la perfecta, los niveles se rehacen solo si alguien cambia de puesto', () => {
	const lista = [10, 20, 30, 40, 50, 60, 70];
	const seCorren = claves => claves.some(c => c.startsWith('perfecta.se'));
	for (const quitado of lista) {
		assert.equal(seCorren(hacer('perfecta', [...insertar(...lista), ['eliminar', { valor: quitado }]]).claves), quitado !== 70, `quitando ${quitado}`);
	}
	for (const nuevo of [5, 15, 25, 35, 45, 55, 65, 75]) {
		const { claves } = hacer('perfecta', insertar(...lista, nuevo));
		assert.equal(seCorren(claves), nuevo !== 75, `insertando ${nuevo}`);
		assert.equal(claves.at(-1), nuevo === 75 ? 'perfecta.dentro' : 'perfecta.fin');
	}
});

test('al correrse los puestos, ninguno de los de detrás conserva la altura que le toca', () => {
	for (let puesto = 1; puesto < MAXIMO; puesto++) {
		assert.notEqual(alturaPerfecta(puesto), alturaPerfecta(puesto + 1));
	}
});

test('en columna se ven las mismas piezas que en fila', () => {
	const claves = c => [...c.figura.piezas.values()].filter(p => ['ficha', 'nodo', 'arista', 'puntero'].includes(p.tipo)).map(p => p.clave).sort();
	for (const [id, variante] of Object.entries(saltos.variantes)) {
		for (const { preparar = [], mostrar } of variante.escenarios) {
			const enFila = new Sesion(saltos, { variante: id });
			const enColumna = new Sesion(saltos, { variante: id, ajustes: { vista: 'columna' } });
			for (const [nombre, args] of [...preparar, ...mostrar]) {
				enFila.ejecutar(nombre, args);
				enColumna.ejecutar(nombre, args);
				enColumna.traza.forEach((c, i) => assert.deepEqual(claves(c), claves(enFila.traza[i])));
			}
		}
	}
});
