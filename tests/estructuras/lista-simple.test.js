import test from 'node:test';
import assert from 'node:assert/strict';
import simple from '../../sitio/app/estructuras/listas/lista-simple/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar, enumerar } from '../../sitio/app/nucleo/textos.js';
import { Lapiz } from '../../sitio/app/vista/figura.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(simple.variantes);
const MAXIMO = 10;

// ---- Referencia: un arreglo corriente ----------------------------------------------

function aplicar(a, nombre, args) {
	const cabe = a.length < MAXIMO;
	switch (nombre) {
		case 'insertarInicio': return cabe ? [args.valor, ...a] : a;
		case 'insertarFinal': return cabe ? [...a, args.valor] : a;
		case 'insertarEn': return cabe && args.posicion <= a.length ? a.toSpliced(args.posicion, 0, args.valor) : a;
		case 'eliminar': return a.includes(args.valor) ? a.toSpliced(a.indexOf(args.valor), 1) : a;
		case 'eliminarInicio': return a.slice(1);
		case 'eliminarFinal': return a.slice(0, -1);
		case 'invertir': return a.toReversed();
		case 'vaciar': return [];
		default: return a; // buscar no cambia nada, e insertarMal se deshace
	}
}

// ---- Ayudas ------------------------------------------------------------------------

/** Lee la lista siguiendo los enlaces a mano, sin fiarse de lo que diga el modelo. */
function leer(m) {
	const nodos = [];
	for (let n = m.centinela ? m.cabeza.sig : m.cabeza; n; n = n.sig) {
		assert.ok(!nodos.includes(n), 'los enlaces dan vueltas');
		nodos.push(n);
	}
	return nodos;
}

const valores = m => leer(m).map(n => n.v);
const llenar = (...lista) => lista.map(valor => ['insertarFinal', { valor }]);

function hacer(variante, acciones) {
	const sesion = new Sesion(simple, { variante });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return { sesion, m: sesion.modelo, claves: sesion.traza.map(c => c.clave), fin: sesion.traza.at(-1), cuenta: sesion.traza.at(-1).cuenta };
}

/** Repite una operación mirando el modelo por dentro en cada paso. */
function mirarPasos(variante, preparar, [nombre, args], mirar) {
	const { m } = hacer(variante, preparar);
	m.cuenta = {};
	m.grabador = { pasos: 0, alPaso: (clave, datos, marcas, extra) => mirar(m, clave, extra) };
	m[nombre](args || {});
	m.grabador = null;
	return m;
}

const alcanzables = (...desde) => {
	const vistos = new Set();
	for (let n of desde) {
		for (; n && !vistos.has(n); n = n.sig) {
			vistos.add(n);
		}
	}
	return vistos;
};

// ---- Pruebas -----------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: hace lo mismo que un arreglo`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let esperado = [];
			alAzar(simple, variante, { semilla, operaciones: 70, revisar({ modelo: m, traza }, contexto, nombre, args) {
				if (nombre === 'buscar') {
					assert.equal(traza.at(-1).clave === 'buscar.si', esperado.includes(args.valor), contexto);
				}
				esperado = aplicar(esperado, nombre, args);
				const nodos = leer(m);
				assert.deepEqual(nodos.map(n => n.v), esperado, contexto);
				assert.equal(m.tamano, esperado.length, contexto);
				if (variante === 'cola') {
					assert.equal(m.cola, nodos.at(-1) ?? null, contexto);
				}
				if (variante === 'centinela') {
					assert.equal(m.cabeza, m.centinela, contexto);
				}
				for (const deLaOperacion of ['anterior', 'actual', 'siguiente', 'suelto', 'fila']) {
					assert.equal(m[deLaOperacion], null, `${contexto}: «${deLaOperacion}» se ha quedado puesto`);
				}
			} });
		}
	});

	test(`${variante}: el dibujo tiene los enlaces que existen en cada paso, y ninguno más`, () => {
		const casos = [
			['insertarInicio', { valor: 9 }], ['insertarFinal', { valor: 9 }], ['insertarEn', { valor: 9, posicion: 2 }], ['eliminar', { valor: 1 }], ['eliminar', { valor: 3 }],
			['eliminarInicio'], ['eliminarFinal'], ['invertir'], ['vaciar'], ...(variante === 'cabeza' ? [['insertarMal', { valor: 9, posicion: 0 }], ['insertarMal', { valor: 9, posicion: 2 }]] : [])
		];
		for (const lista of [[1], [1, 2, 3, 4]]) {
			for (const caso of casos.filter(([, args]) => !args?.posicion || args.posicion < lista.length)) {
				mirarPasos(variante, llenar(...lista), caso, (m, clave) => {
					const l = new Lapiz();
					simple.variantes[variante].dibujar(l, m);
					const { piezas } = l.terminar();
					const nodos = [...new Set([m.centinela, ...(m.fila || m.nodos), m.suelto?.nodo].filter(Boolean))];
					const esperados = nodos.filter(n => n.sig).map(n => `${n.id} → ${n.sig.id}`);
					const dibujados = [...piezas.values()].filter(p => p.tipo === 'arista').map(p => `${p.de} → ${p.a}`);
					assert.deepEqual(dibujados.sort(), esperados.sort(), `${caso[0]} con ${lista}, ${clave}`);
					nodos.forEach(n => assert.equal(piezas.get(n.id).campos.at(-1).nulo, n.sig === null, `${caso[0]} con ${lista}, ${clave}: nulo de ${n.v}`));
				});
			}
		}
	});

	test(`${variante}: al insertar y al quitar no se pierde nadie en ningún paso`, () => {
		const casos = [
			['insertarInicio', { valor: 9 }], ['insertarFinal', { valor: 9 }], ...[0, 1, 2, 3, 4].map(posicion => ['insertarEn', { valor: 9, posicion }]),
			...[1, 2, 4].map(valor => ['eliminar', { valor }]), ['eliminarInicio'], ['eliminarFinal']
		];
		for (const caso of casos) {
			const quita = { eliminar: caso[1]?.valor, eliminarInicio: 1, eliminarFinal: 4 }[caso[0]];
			mirarPasos(variante, llenar(1, 2, 3, 4), caso, (m, clave) => {
				const quedan = [...alcanzables(m.cabeza)].map(n => n.v);
				[1, 2, 3, 4].filter(v => v !== quita).forEach(v => assert.ok(quedan.includes(v), `${JSON.stringify(caso)}, ${clave}: se ha perdido ${v}`));
			});
		}
	});

	test(`${variante}: invertir usa los mismos nodos, un solo recorrido y nunca pierde a nadie`, () => {
		for (let n = 2; n <= MAXIMO; n++) {
			const lista = Array.from({ length: n }, (_, i) => i + 1);
			const antes = leer(hacer(variante, llenar(...lista)).m).map(x => x.id);
			const { m, cuenta } = hacer(variante, [...llenar(...lista), ['invertir']]);
			assert.deepEqual(leer(m).map(x => x.id), antes.toReversed());
			assert.equal(cuenta.enlaces, n + (variante === 'cola' ? 2 : 1), 'un enlace por nodo y los punteros de los extremos');
			mirarPasos(variante, llenar(...lista), ['invertir'], (medio, clave) => {
				const aMano = alcanzables(medio.cabeza, medio.anterior, medio.actual, medio.siguiente);
				lista.forEach(v => assert.ok([...aMano].some(x => x.v === v), `${n} nodos, ${clave}: ya no se llega a ${v}`));
			});
		}
	});
}

test('añadir al final recorre toda la lista, salvo si hay cola', () => {
	for (let n = 1; n < MAXIMO; n++) {
		const acciones = [...llenar(...Array(n).fill(5)), ...llenar(6)];
		assert.equal(hacer('cabeza', acciones).cuenta.visitas, n);
		assert.equal(hacer('cola', acciones).cuenta.visitas, undefined);
		assert.equal(hacer('centinela', acciones).cuenta.visitas, n + 1, 'también se pasa por el centinela');
	}
});

test('quitar el último recorre toda la lista también con cola, y el primero nunca', () => {
	for (const variante of VARIANTES) {
		for (let n = 2; n <= MAXIMO; n++) {
			const lista = llenar(...Array.from({ length: n }, (_, i) => i));
			assert.equal(hacer(variante, [...lista, ['eliminarFinal']]).cuenta.visitas, n);
			assert.equal(hacer(variante, [...lista, ['eliminarInicio']]).cuenta.visitas, undefined);
		}
	}
});

test('insertar en una posición visita justo a los de antes, y con cola el final sale gratis', () => {
	const visitas = (variante, posicion) => hacer(variante, [...llenar(1, 2, 3, 4), ['insertarEn', { valor: 9, posicion }]]).cuenta.visitas || 0;
	assert.deepEqual([0, 1, 2, 3, 4].map(p => visitas('cabeza', p)), [0, 1, 2, 3, 4]);
	assert.deepEqual([0, 1, 2, 3, 4].map(p => visitas('cola', p)), [0, 1, 2, 3, 0]);
	assert.deepEqual([0, 1, 2, 3, 4].map(p => visitas('centinela', p)), [1, 2, 3, 4, 5]);
});

test('en mal orden se pierde justo lo que iba detrás, y el nodo nuevo se señala a sí mismo', () => {
	const lista = [10, 20, 30, 40];
	lista.forEach((_, posicion) => {
		let visto = false;
		const m = mirarPasos('cabeza', llenar(...lista), ['insertarMal', { valor: 25, posicion }], (medio, clave) => {
			if (clave !== 'mal.perdidos') {
				return;
			}
			visto = true;
			const nuevo = medio.suelto.nodo;
			assert.equal(nuevo.sig, nuevo);
			assert.deepEqual([...alcanzables(medio.cabeza)].map(n => n.v), [...lista.slice(0, posicion), 25]);
		});
		assert.ok(visto);
		assert.deepEqual(valores(m), lista, 'al terminar queda como estaba');
		const { sesion } = hacer('cabeza', [...llenar(...lista), ['insertarMal', { valor: 25, posicion }]]);
		const cuadro = sesion.traza.find(c => c.clave === 'mal.perdidos');
		assert.equal(cuadro.datos.perdidos.texto, enumerar(lista.slice(posicion)));
		assert.ok(cuadro.reglas.every(r => !r.cumple), 'se ven rotas las dos reglas');
	});
});

test('cada caso especial tiene su paso, y con centinela no hay casos', () => {
	const claves = (variante, ...acciones) => hacer(variante, acciones).claves;
	const casos = {
		'insertar.unico': llenar(1), 'insertar.alInicio': [...llenar(1), ['insertarInicio', { valor: 0 }]], 'insertar.alFinal': llenar(1, 2),
		'insertar.enMedio': [...llenar(1, 3), ['insertarEn', { valor: 2, posicion: 1 }]],
		'eliminar.primero': [...llenar(1, 2), ['eliminar', { valor: 1 }]], 'eliminar.ultimo': [...llenar(1, 2), ['eliminar', { valor: 2 }]],
		'eliminar.unico': [...llenar(1), ['eliminar', { valor: 1 }]], 'eliminar.salta': [...llenar(1, 2, 3), ['eliminar', { valor: 2 }]],
		'buscar.no': [...llenar(1, 2), ['eliminar', { valor: 9 }]], 'vacia': [['eliminar', { valor: 9 }]]
	};
	for (const [clave, acciones] of Object.entries(casos)) {
		assert.ok(claves('cabeza', ...acciones).includes(clave), clave);
		assert.ok(claves('cola', ...acciones).includes(clave), clave);
	}
	assert.ok(claves('cola', ...llenar(1, 2)).includes('cola.avanza'));
	assert.ok(claves('cola', ...casos['eliminar.ultimo']).includes('cola.retrocede'));
	assert.ok(claves('cola', ...casos['eliminar.unico']).includes('cola.nula'));

	const sinCaso = Object.values(casos).slice(0, 8).flatMap(acciones => claves('centinela', ...acciones));
	assert.deepEqual(sinCaso.filter(clave => simple.textos[clave].caso), []);
	const alInicio = antes => hacer('centinela', [...llenar(...antes), ['insertarInicio', { valor: 7 }]]).cuenta;
	assert.deepEqual(alInicio([]), alInicio([1, 2, 3]), 'el mismo trabajo en una lista vacía que en una llena');
	const quitar = (antes, valor) => hacer('centinela', [...llenar(...antes), ['eliminar', { valor }]]).cuenta.enlaces;
	assert.deepEqual([quitar([1], 1), quitar([1, 2, 3], 1), quitar([1, 2, 3], 2), quitar([1, 2, 3], 3)], [1, 1, 1, 1]);
});

test('eliminar quita solo el primero de los repetidos', () => {
	for (const variante of VARIANTES) {
		assert.deepEqual(valores(hacer(variante, [...llenar(4, 7, 4, 7), ['eliminar', { valor: 7 }]]).m), [4, 4, 7]);
	}
});

test('la respuesta de cada pregunta es la que se ve después', () => {
	const correcta = (variante, acciones, clave) => {
		const { sesion } = hacer(variante, acciones);
		const cuadro = sesion.traza.find(c => c.clave === clave && c.respuesta !== undefined);
		assert.ok(cuadro, `${clave} no pregunta nada`);
		return simple.textos[clave].pregunta.opciones[cuadro.respuesta];
	};
	const cuatro = llenar(1, 2, 3, 4);
	const enDos = ['insertarEn', { valor: 9, posicion: 2 }];
	assert.equal(correcta('cabeza', [...cuatro, enDos], 'insertar.suSiguiente'), 'El de {valor}');
	assert.equal(correcta('cabeza', [...cuatro, enDos], 'posicion.busca'), 'Hasta el que va justo antes');
	assert.equal(correcta('cabeza', [...cuatro, ['insertarInicio', { valor: 9 }]], 'insertar.miraAlPrimero'), 'El enlace de {valor}');
	assert.equal(correcta('cabeza', [...cuatro, ['eliminar', { valor: 2 }]], 'eliminar.salta'), 'El de {a}');
	assert.equal(correcta('cabeza', [...cuatro, ['eliminarInicio']], 'eliminar.primero'), 'La cabeza');
	assert.match(correcta('cabeza', [...cuatro, ['invertir']], 'invertir.guarda'), /^No/);
	assert.equal(correcta('cabeza', [...cuatro, ['invertir']], 'invertir.gira'), 'A {anterior}');
	for (const [posicion, clave] of [[0, 'mal.cabeza'], [2, 'mal.enlace']]) {
		assert.equal(correcta('cabeza', [...cuatro, ['insertarMal', { valor: 9, posicion }]], clave), 'Nadie lo señalará');
	}
	const insertarEn = posicion => ['insertarEn', { valor: 9, posicion }];
	assert.match(correcta('cabeza', cuatro, 'final.busca'), /^No/);
	assert.match(correcta('centinela', cuatro, 'centinela.final'), /^No/);
	assert.equal(correcta('cabeza', [...cuatro, insertarEn(1)], 'posicion.yaEsta'), 'Hasta el que va justo antes');
	assert.equal(correcta('centinela', [...cuatro, insertarEn(0)], 'centinela.yaEsta'), 'Hasta el que va justo antes');
	assert.match(correcta('cola', cuatro, 'cola.avanza'), /^Sí/);
	assert.match(correcta('cola', llenar(1), 'cola.tambien'), /^Sí/);
	assert.match(correcta('cola', [...cuatro, ['eliminarFinal']], 'cola.noBasta'), /^No/);
	assert.match(correcta('centinela', llenar(1), 'centinela.engancha'), /^No/);
	assert.match(correcta('centinela', [...cuatro, ['eliminarInicio']], 'centinela.salta'), /^No/);
	assert.match(correcta('centinela', [...llenar(1), ['eliminarInicio']], 'centinela.saltaNulo'), /^No/);
});

test('con valores repetidos ninguna pregunta tiene dos opciones iguales', () => {
	const repetidos = [
		[...llenar(7, 7, 7), ['insertarEn', { valor: 7, posicion: 1 }]], [...llenar(5, 3, 5), ['eliminar', { valor: 3 }]],
		[...llenar(7, 7), ['eliminarInicio']], [...llenar(5, 3, 5), ['invertir']], [...llenar(7, 7), ['insertarInicio', { valor: 7 }]]
	];
	for (const variante of VARIANTES) {
		for (const acciones of repetidos) {
			for (const { clave, datos, respuesta } of hacer(variante, acciones).sesion.traza.filter(c => c.respuesta !== undefined)) {
				const opciones = simple.textos[clave].pregunta.opciones.map(o => rellenar(o, datos));
				assert.equal(new Set(opciones).size, opciones.length, `${variante}, ${clave}, respuesta ${respuesta}: ${opciones.join(' / ')}`);
			}
		}
	}
});

test('el centinela se nombra bien en todas las frases', () => {
	const acciones = [
		['insertarFinal', { valor: 5 }], ['insertarEn', { valor: 4, posicion: 0 }], ['insertarFinal', { valor: 6 }], ['invertir'], ['buscar', { valor: 9 }],
		['eliminar', { valor: 6 }], ['eliminarInicio'], ['eliminarFinal'], ['vaciar']
	];
	const sesion = new Sesion(simple, { variante: 'centinela' });
	for (const [nombre, args] of acciones) {
		sesion.ejecutar(nombre, args || {});
		sesion.traza.forEach(({ clave, datos }) => assert.doesNotMatch(rellenar(simple.textos[clave].t, datos), /\b(de|a) el\b/, clave));
	}
});

test('cuando cambia la cabeza o la cola, se señala justo ese puntero', () => {
	const operaciones = [['insertarInicio', { valor: 9 }], ['insertarFinal', { valor: 9 }], ['eliminarInicio'], ['eliminarFinal'], ['invertir']];
	for (const variante of ['cabeza', 'cola']) {
		for (const lista of [[], [1], [1, 2, 3]]) {
			for (const [nombre, args] of operaciones) {
				const sesion = new Sesion(simple, { variante });
				llenar(...lista).forEach(accion => sesion.ejecutar(...accion));
				sesion.irAlFinal();
				let antes = sesion.cuadro.figura.piezas;
				sesion.ejecutar(nombre, args || {});
				for (const { clave, figura: { piezas } } of sesion.traza) {
					for (const puntero of ['puntero:cabeza', 'puntero:cola'].filter(p => piezas.has(p))) {
						const cambia = antes.get(puntero).a !== piezas.get(puntero).a;
						assert.equal(piezas.get(puntero).estado === 'activo', cambia, `${variante}, ${nombre} con [${lista}], ${clave}: ${puntero}`);
					}
					antes = piezas;
				}
			}
		}
	}
});
