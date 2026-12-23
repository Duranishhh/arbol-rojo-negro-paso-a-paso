import test from 'node:test';
import assert from 'node:assert/strict';
import emparejamiento from '../../sitio/app/estructuras/monticulos/monticulo-emparejamiento/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: la definición recursiva -------------------------------------------
//
// Un árbol es [valor, ...hijos] y el vacío, null. Las dos pasadas se escriben con una
// sola función recursiva: se unen los dos primeros y el resultado, con lo que dé el
// resto. La página las hace de verdad una detrás de otra; tiene que salir el mismo árbol.

function mezclar(a, b) {
	if (!a || !b) {
		return a || b;
	}
	return a[0] <= b[0] ? [a[0], b, ...a.slice(1)] : [b[0], a, ...b.slice(1)];
}

function juntar([a, b, ...resto]) {
	return b ? mezclar(mezclar(a, b), juntar(resto)) : a || null;
}

/** Separa el subárbol de un valor. Devuelve [lo que queda, lo cortado]. */
function separar(arbol, valor) {
	if (arbol[0] === valor) {
		return [null, arbol];
	}
	let cortado = null;
	const hijos = arbol.slice(1).map(hijo => {
		const [queda, corte] = separar(hijo, valor);
		cortado ||= corte;
		return queda;
	});
	return [[arbol[0], ...hijos.filter(Boolean)], cortado];
}

function disminuirReferencia(arbol, valor, nuevo) {
	const [queda, [, ...hijos]] = separar(arbol, valor);
	return mezclar(queda, [nuevo, ...hijos]);
}

function eliminarReferencia(arbol, valor) {
	const [queda, [, ...hijos]] = separar(arbol, valor);
	return mezclar(queda, juntar(hijos));
}

// ---- Lo que se mira en la página ----------------------------------------------------

const comoLista = nodo => (nodo ? [nodo.v, ...nodo.hijos.map(comoLista)] : null);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const claves = sesion => sesion.traza.map(c => c.clave);

function hacer(...acciones) {
	const sesion = new Sesion(emparejamiento);
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

function enOrden([valor, ...hijos], contexto) {
	for (const hijo of hijos) {
		assert.ok(hijo[0] >= valor, `${contexto}: ${hijo[0]} cuelga de ${valor}`);
		enOrden(hijo, contexto);
	}
}

// ---- Pruebas --------------------------------------------------------------------------

test('guarda los mismos valores que una lista ordenada, con repetidos', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let esperado = [];
		alAzar(emparejamiento, 'clasico', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo, traza } = sesion;
			const quitar = v => {
				const i = esperado.indexOf(v);
				return i >= 0 && esperado.splice(i, 1).length > 0;
			};
			if (nombre === 'insertar' && esperado.length < 15) { esperado.push(args.valor); }
			if (nombre === 'unir' && esperado.length + args.valores.length <= 15) { esperado.push(...args.valores); }
			if (nombre === 'extraer' && esperado.length > 0) {
				assert.equal(traza[0].datos.raiz.texto, String(esperado[0]).replace('-', '−'), `${contexto}: no sale el mínimo`);
				esperado.shift();
			}
			if (nombre === 'eliminar') { quitar(args.valor); }
			if (nombre === 'disminuir' && args.nuevo < args.valor && quitar(args.valor)) { esperado.push(args.nuevo); }
			if (nombre === 'vaciar') { esperado = []; }
			esperado = ordenados(esperado);

			assert.deepEqual(ordenados(modelo.valores()), esperado, contexto);
			assert.deepEqual([modelo.sueltos, modelo.pasada], [[], null], `${contexto}: queda algo a medias`);
			if (modelo.raiz) {
				assert.equal(modelo.raiz.v, esperado[0], contexto);
				enOrden(comoLista(modelo.raiz), contexto);
			}
		} });
	}
});

test('da el mismo árbol que la definición recursiva', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		const azar = crearAzar(semilla * 7919);
		const sesion = new Sesion(emparejamiento);
		let referencia = null;
		// Sin repetidos: así está claro qué nodo se corta.
		const usados = new Set();
		const nuevo = (desde = 1, hasta = 900) => {
			let v = azar.entre(desde, hasta);
			while (usados.has(v)) { v = azar.entre(desde, hasta); }
			usados.add(v);
			return v;
		};
		for (let paso = 1; paso <= 50; paso++) {
			const dentro = sesion.modelo.valores();
			const cual = azar.elegir(['insertar', 'insertar', 'insertar', 'insertar', 'unir', 'extraer', 'disminuir', 'eliminar']);
			if (cual === 'insertar' && dentro.length < 15) {
				const valor = nuevo();
				sesion.ejecutar('insertar', { valor });
				referencia = mezclar(referencia, [valor]);
			}
			else if (cual === 'unir' && dentro.length <= 10) {
				const valores = Array.from({ length: azar.entre(1, 5) }, () => nuevo());
				sesion.ejecutar('unir', { valores });
				referencia = mezclar(referencia, valores.reduce((a, v) => mezclar(a, [v]), null));
			}
			else if (cual === 'extraer' && dentro.length > 0) {
				sesion.ejecutar('extraer');
				referencia = juntar(referencia.slice(1));
			}
			else if (cual === 'disminuir' && dentro.length > 0) {
				const valor = azar.elegir(dentro);
				const menor = nuevo(valor - 300, valor - 1);
				sesion.ejecutar('disminuir', { valor, nuevo: menor });
				referencia = disminuirReferencia(referencia, valor, menor);
			}
			else if (cual === 'eliminar' && dentro.length > 0) {
				const valor = azar.elegir(dentro);
				sesion.ejecutar('eliminar', { valor });
				referencia = eliminarReferencia(referencia, valor);
			}
			assert.deepEqual(comoLista(sesion.modelo.raiz), referencia, `semilla ${semilla}, paso ${paso}: ${cual}`);
		}
	}
});

test('sacar una raíz con k hijos cuesta k − 1 comparaciones y le da a la nueva, como mucho, la mitad', () => {
	for (let k = 1; k <= 14; k++) {
		const sesion = hacer(...insertar(0, ...Array.from({ length: k }, (_, i) => ((i * 11) % 17) + 1)), ['extraer']);
		assert.equal(sesion.traza.at(-1).cuenta.comparaciones || 0, k - 1, `${k} hijos`);
		// Los hijos eran hojas: todos los que tiene la nueva raíz los ha ganado ahora.
		assert.ok(sesion.modelo.raiz.hijos.length <= Math.ceil(k / 2), `${k} hijos`);
		assert.equal(claves(sesion).includes('primera.impar'), k % 2 === 1 && k > 1, `${k} hijos`);
		assert.equal(claves(sesion).includes('segunda.empieza'), k > 2, `${k} hijos`);
	}
});

test('la primera pasada va hacia la derecha y la segunda hacia la izquierda', () => {
	const sesion = hacer(...insertar(1, 6, 5, 4, 3, 2), ['extraer']);
	const uniones = sesion.traza.filter(c => c.clave.endsWith('.compara')).map(c => [c.datos.uno.texto, c.datos.dos.texto].map(Number));
	assert.deepEqual(uniones, [[2, 3], [4, 5], [4, 6], [2, 4]]);
	assert.deepEqual(comoLista(sesion.modelo.raiz), [2, [4, [6], [5]], [3]]);
});

test('insertar, unir y disminuir hacen como mucho una comparación', () => {
	const sesion = hacer(...insertar(1, 6, 5, 4, 3, 2), ['extraer']);
	for (const accion of [['insertar', { valor: 9 }], ['unir', { valores: [8, 1, 7] }], ['disminuir', { valor: 6, nuevo: 0 }]]) {
		sesion.ejecutar(...accion);
		assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 1, accion[0]);
	}
	sesion.ejecutar('consultar');
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones || 0, 0);
});

test('disminuir corta el nodo con todo lo que tiene debajo', () => {
	const sesion = hacer(...insertar(1, 6, 5, 4, 3, 2), ['extraer'], ['disminuir', { valor: 4, nuevo: 0 }]);
	assert.deepEqual(comoLista(sesion.modelo.raiz), [0, [2, [3]], [6], [5]]);
	sesion.ejecutar('disminuir', { valor: 3, nuevo: 3 });
	assert.deepEqual(claves(sesion), ['disminuir.noMenor']);
	sesion.ejecutar('disminuir', { valor: 0, nuevo: -4 });
	assert.deepEqual(claves(sesion), ['disminuir.enRaiz']);
});

test('con dos raíces iguales no se pregunta cuál queda arriba', () => {
	const empate = hacer(...insertar(3, 3)).traza.find(c => c.clave.startsWith('union.'));
	assert.equal(empate.clave, 'union.empate');
	assert.equal(empate.respuesta, undefined);
});

test('la regla del árbol único solo se rompe mientras hay varios árboles', () => {
	const { revisar } = emparejamiento.variantes.clasico.reglas.find(r => r.texto.includes('un solo árbol'));
	const { modelo } = hacer(...insertar(1, 6, 5, 4, 3, 2));
	assert.equal(revisar(modelo), true);
	modelo.apartar(modelo.raiz.hijos, 'sueltos');
	modelo.raiz = null;
	assert.equal(revisar(modelo).length, 5);
	// La última unión de la segunda pasada: ya solo queda el acumulado.
	modelo.apartar(modelo.sueltos.slice(0, 1), 'sueltos');
	assert.equal(revisar(modelo), true);
});

test('casos pequeños: vacío, uno solo y lleno', () => {
	assert.deepEqual(claves(hacer(['extraer'])), ['vacio']);
	assert.deepEqual(claves(hacer(['consultar'])), ['vacio']);
	assert.deepEqual(claves(hacer(['eliminar', { valor: 3 }])), ['noEsta']);
	const uno = hacer(...insertar(3), ['extraer']);
	assert.equal(claves(uno).at(-1), 'quitar.ultimo');
	assert.equal(uno.modelo.raiz, null);
	const lleno = hacer(...insertar(...Array.from({ length: 16 }, (_, i) => i)));
	assert.deepEqual(claves(lleno), ['lleno']);
	assert.equal(lleno.modelo.valores().length, 15);
	const casi = hacer(...insertar(...Array.from({ length: 14 }, (_, i) => i)), ['unir', { valores: [1, 2] }]);
	assert.deepEqual(claves(casi), ['lleno.unir']);
	assert.equal(casi.modelo.valores().length, 14);
});
