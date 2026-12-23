import test from 'node:test';
import assert from 'node:assert/strict';
import ordenada from '../../sitio/app/estructuras/listas/lista-ordenada/index.js';
import { leerPolinomio, escribirPolinomio, PATRON_POLINOMIO } from '../../sitio/app/estructuras/listas/lista-ordenada/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const MAXIMO = 10;

const valores = m => m.nodos.map(n => n.v);
const terminos = m => m.nodos.map(n => [n.exponente, n.coeficiente]);

function hacer(variante, acciones) {
	const sesion = new Sesion(ordenada, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave), cuenta: sesion.traza.at(-1).cuenta };
}

const insertar = (...lista) => lista.map(valor => ['insertar', { valor }]);

// ---- Lista de valores ---------------------------------------------------------------

function aplicar(a, nombre, args) {
	switch (nombre) {
		case 'insertar': return a.length < MAXIMO ? [...a, args.valor].sort((x, y) => x - y) : a;
		case 'eliminar': return a.includes(args.valor) ? a.toSpliced(a.indexOf(args.valor), 1) : a;
		case 'mezclar': return a.length + args.otra.length <= MAXIMO ? [...a, ...args.otra].sort((x, y) => x - y) : a;
		case 'quitarRepetidos': return [...new Set(a)];
		case 'vaciar': return [];
		default: return a;
	}
}

test('la lista de valores hace lo mismo que un arreglo que se reordena cada vez', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let esperado = [];
		alAzar(ordenada, 'simple', { semilla, operaciones: 60, revisar({ modelo: m }, contexto, nombre, args) {
			esperado = aplicar(esperado, nombre, args);
			assert.deepEqual(valores(m), esperado, contexto);
			assert.equal(m.tamano, esperado.length, contexto);
			assert.deepEqual([m.suelto, m.mezcla, m.actual, m.anterior], [null, null, null, null], contexto);
		} });
	}
});

test('buscar para en cuanto se pasa', () => {
	const lista = [3, 8, 8, 14, 21, 30];
	for (let valor = 0; valor <= 32; valor++) {
		const { claves, cuenta } = hacer('simple', [...insertar(...lista), ['buscar', { valor }]]);
		const parada = lista.findIndex(x => x >= valor);
		assert.equal(cuenta.comparaciones, parada < 0 ? lista.length : parada + 1, `buscando ${valor}`);
		assert.equal(claves.includes('buscar.si'), lista.includes(valor));
		assert.equal(claves.at(-1), lista.includes(valor) ? 'buscar.si' : parada < 0 ? 'buscar.fin' : 'buscar.mayor');
	}
});

test('los cuatro sitios posibles, cada uno con su caso', () => {
	const donde = (previos, valor) => hacer('simple', insertar(...previos, valor)).claves.at(-1);
	assert.equal(donde([], 5), 'insertar.unico');
	assert.equal(donde([5], 1), 'insertar.alInicio');
	assert.equal(donde([1, 5], 9), 'insertar.alFinal');
	assert.equal(donde([1, 5, 9], 3), 'insertar.enMedio');
	assert.equal(donde([5, 5], 5), 'insertar.alFinal');
});

test('los repetidos quedan por orden de llegada, también al mezclar', () => {
	const { sesion, m } = hacer('simple', insertar(8, 3, 8, 20, 8));
	const llegada = m.nodos.filter(n => n.v === 8).map(n => Number(n.id.slice(1)));
	assert.deepEqual(llegada, [...llegada].sort((x, y) => x - y));
	sesion.ejecutar('mezclar', { otra: [8, 1, 8] });
	const todos = m.nodos.filter(n => n.v === 8).map(n => Number(n.id.slice(1)));
	assert.equal(todos.length, 5);
	assert.deepEqual(todos, [...todos].sort((x, y) => x - y), 'los de la lista A van antes que los de la B');
});

test('mezclar aprovecha los nodos, no pierde a nadie y compara lo justo', () => {
	const azar = crearAzar(5);
	for (let vez = 0; vez < 60; vez++) {
		const a = Array.from({ length: azar.entre(0, 5) }, () => azar.entre(1, 20));
		const b = Array.from({ length: azar.entre(1, 5) }, () => azar.entre(1, 20));
		const sesion = new Sesion(ordenada, { variante: 'simple' });
		insertar(...a).forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
		const antes = sesion.modelo.nodos.map(n => n.id);
		sesion.ejecutar('mezclar', { otra: b });
		const despues = sesion.modelo.nodos;
		assert.deepEqual(despues.map(n => n.v), [...a, ...b].sort((x, y) => x - y));
		assert.ok(antes.every(id => despues.some(n => n.id === id)), 'los nodos de la lista A son los mismos');
		const { comparaciones = 0 } = sesion.traza.at(-1).cuenta;
		assert.ok(a.length === 0 ? comparaciones === 0 : comparaciones >= Math.min(a.length, b.length) && comparaciones < a.length + b.length);
		sesion.traza.forEach(c => {
			const nodos = [...c.figura.piezas.values()].filter(p => p.tipo === 'ficha');
			assert.equal(nodos.length, a.length + b.length, 'todos los nodos se ven en todos los pasos');
		});
	}
});

// ---- Polinomio ----------------------------------------------------------------------

/** Referencia: un diccionario de exponente a coeficiente, sin ceros. */
function sumarTermino(p, exponente, coeficiente) {
	const total = (p.get(exponente) || 0) + coeficiente;
	return total === 0 ? p.delete(exponente) : p.set(exponente, total);
}
const enOrden = p => [...p].sort(([x], [y]) => y - x);

/** Lectura independiente de lo que se escribe a mano: trozo a trozo, por los signos. */
function leerALoSimple(escrito) {
	const cifras = '⁰¹²³⁴⁵⁶⁷⁸⁹';
	const p = new Map();
	for (const trozo of escrito.replaceAll(' ', '').replaceAll('−', '-').replaceAll('-', '+-').split('+').filter(Boolean)) {
		const [antes, despues] = trozo.split('x');
		const coeficiente = antes === '' ? 1 : antes === '-' ? -1 : Number(antes);
		const exponente = despues === undefined ? 0 : despues === '' ? 1 : cifras.includes(despues) ? cifras.indexOf(despues) : Number(despues.replace('^', ''));
		sumarTermino(p, exponente, coeficiente);
	}
	return p;
}

test('el polinomio hace lo mismo que un diccionario sin ceros', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		const p = new Map();
		alAzar(ordenada, 'polinomio', { semilla, operaciones: 60, revisar({ modelo: m, traza }, contexto, nombre, args) {
			if (nombre === 'agregar') {
				sumarTermino(p, args.exponente, args.coeficiente);
			}
			if (nombre === 'sumar') {
				leerALoSimple(args.otro).forEach((c, e) => sumarTermino(p, e, c));
			}
			if (nombre === 'vaciar') {
				p.clear();
			}
			if (nombre === 'consultar') {
				const dicho = traza.at(-1);
				assert.equal(dicho.clave === 'consultar.esta' ? dicho.datos.coeficiente.texto : '0', String(p.get(args.exponente) || 0).replace('-', '−'), contexto);
			}
			assert.deepEqual(terminos(m), enOrden(p), contexto);
			assert.equal(m.tamano, p.size, contexto);
		} });
	}
});

test('sumar: el ejemplo de la equis que desaparece, paso a paso', () => {
	const { m, claves } = hacer('polinomio', [
		['agregar', { coeficiente: 3, exponente: 4 }], ['agregar', { coeficiente: 2, exponente: 2 }], ['agregar', { coeficiente: 1, exponente: 0 }],
		['sumar', { otro: '5x^3 - 2x^2 + 4' }]
	]);
	assert.deepEqual(terminos(m), [[4, 3], [3, 5], [0, 5]]);
	assert.deepEqual(claves, ['sumar.dos', 'sumar.mayor', 'sumar.mayor', 'sumar.iguales', 'sumar.anula', 'sumar.iguales', 'sumar.junta', 'sumar.fin']);
});

test('con la lista vacía, cada operación lo dice y no compara nada', () => {
	const casos = [
		['simple', ['buscar', { valor: 3 }], ['vacia']], ['simple', ['eliminar', { valor: 3 }], ['vacia']], ['simple', ['vaciar'], ['vacia']],
		['simple', ['mezclar', { otra: [2, 5] }], ['mezclar.vacia', 'mezclar.resto', 'mezclar.fin']],
		['polinomio', ['consultar', { exponente: 2 }], ['consultar.vacio']], ['polinomio', ['sumar', { otro: '2x + 1' }], ['sumar.vacia', 'sumar.resto', 'sumar.fin']]
	];
	for (const [variante, accion, esperadas] of casos) {
		const { claves, cuenta } = hacer(variante, [accion]);
		assert.deepEqual(claves, esperadas);
		assert.equal(cuenta.comparaciones || 0, 0);
	}
});

test('mezclar no reserva memoria: solo cambia enlaces', () => {
	assert.equal(hacer('simple', [...insertar(1, 4, 7), ['mezclar', { otra: [2, 3, 9] }]]).cuenta.reservas || 0, 0);
});

test('sumar el contrario deja la lista vacía, sin nodos sueltos', () => {
	for (const escrito of ['7', '3x4 + 2x2 + 1', 'x9 - x', '-x5 + 2x5 + 6']) {
		const sesion = new Sesion(ordenada, { variante: 'polinomio' });
		sesion.ejecutar('sumar', { otro: escrito });
		const contrario = sesion.modelo.nodos.map(n => `${n.coeficiente < 0 ? '+' : '-'}${Math.abs(n.coeficiente)}x${n.exponente}`).join('');
		sesion.ejecutar('sumar', { otro: contrario });
		assert.equal(sesion.modelo.cabeza, null, escrito);
		assert.equal(sesion.modelo.tamano, 0, escrito);
		assert.equal(sesion.traza.at(-1).clave, 'sumar.vacio');
	}
});

test('mientras se suma, ningún enlace lleva a un nodo ya liberado', () => {
	const azar = crearAzar(11);
	const cualquiera = () => Array.from({ length: azar.entre(1, 5) }, () => `${azar.real() < 0.5 ? '-' : '+'}${azar.entre(1, 2)}x${azar.entre(0, 4)}`).join('');
	for (let vez = 0; vez < 120; vez++) {
		const sesion = new Sesion(ordenada, { variante: 'polinomio' });
		const [p, q] = [cualquiera(), cualquiera()];
		sesion.ejecutar('sumar', { otro: p });
		sesion.ejecutar('sumar', { otro: q });
		sesion.traza.forEach(c => {
			const piezas = [...c.figura.piezas.values()];
			const conFlecha = new Set(piezas.filter(x => x.tipo === 'arista').map(x => x.de));
			// Todo nodo a la vista o termina en nulo o su flecha llega a otro que también se ve.
			piezas.filter(x => x.tipo === 'ficha').forEach(x => assert.equal(conFlecha.has(x.clave), !x.campos.at(-1).nulo, `${p} y ${q}, ${c.clave}`));
		});
		const suma = leerALoSimple(p);
		leerALoSimple(q).forEach((c, e) => sumarTermino(suma, e, c));
		assert.deepEqual(terminos(sesion.modelo), enOrden(suma), `${p} y ${q}`);
	}
});

test('un polinomio se lee como se escribe a mano', () => {
	const leido = escrito => leerPolinomio(escrito).map(t => [t.exponente, t.coeficiente]);
	assert.deepEqual(leido('5x³ - 2x² + 4'), [[3, 5], [2, -2], [0, 4]]);
	assert.deepEqual(leido(' -x + 10X^7 '), [[7, 10], [1, -1]]);
	assert.deepEqual(leido('3 + 2x2 + x2 - 3'), [[2, 3]]);
	assert.equal(escribirPolinomio(leerPolinomio('-x4 + x1 - 12x0')), '−x⁴ + x − 12');
	assert.equal(escribirPolinomio([]), '0');
	for (const bien of ['x', '4', '-x2+1', '12x9 − 3x + 7', '+2x⁵']) {
		assert.match(bien, PATRON_POLINOMIO);
	}
	for (const mal of ['', 'hola', '3x + ', '2x10', '3y2', '5 x x', '100x2', '2x^', '3x--2']) {
		assert.doesNotMatch(mal, PATRON_POLINOMIO, mal);
	}
});

// ---- Dibujo en columna --------------------------------------------------------------

test('en columna se ven los mismos nodos que en fila y ninguno pisa a otro', () => {
	for (const [id, variante] of Object.entries(ordenada.variantes)) {
		const ejemplos = [...variante.escenarios.map(e => [...(e.preparar || []), ...e.mostrar]), ...variante.casosLimite];
		for (const acciones of ejemplos) {
			const enFila = new Sesion(ordenada, { variante: id });
			const enColumna = new Sesion(ordenada, { variante: id, ajustes: { vista: 'columna' } });
			for (const [nombre, args] of acciones) {
				enFila.ejecutar(nombre, args);
				enColumna.ejecutar(nombre, args);
				enColumna.traza.forEach((cuadro, i) => {
					const claves = c => [...c.figura.piezas.values()].filter(p => ['ficha', 'arista', 'puntero'].includes(p.tipo)).map(p => p.clave).sort();
					assert.deepEqual(claves(cuadro), claves(enFila.traza[i]), `${id}, ${nombre}, paso ${i + 1}`);
					const fichas = [...cuadro.figura.piezas.values()].filter(p => p.tipo === 'ficha');
					fichas.forEach((a, k) => fichas.slice(k + 1).forEach(b => {
						assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, `${a.clave} y ${b.clave} se pisan en ${nombre}`);
					}));
				});
			}
		}
	}
});
