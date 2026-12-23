import test from 'node:test';
import assert from 'node:assert/strict';
import binomial from '../../sitio/app/estructuras/monticulos/monticulo-binomial/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el algoritmo de CLRS ---------------------------------------------
//
// Un árbol es [valor, ...hijos] y el montículo, la lista de raíces de menor a mayor
// orden. La unión mezcla las dos listas y enlaza con los cuatro casos del libro; la
// página, en cambio, suma columna a columna. Tienen que dar el mismo bosque.

const orden = arbol => arbol.length - 1;

function unirCLRS(h1, h2) {
	const lista = [...h1, ...h2].sort((a, b) => orden(a) - orden(b));
	let i = 0;
	while (i < lista.length - 1) {
		const [x, siguiente, otro] = lista.slice(i, i + 3);
		if (orden(x) !== orden(siguiente) || (otro && orden(otro) === orden(x))) {
			i++;
		}
		else if (x[0] <= siguiente[0]) {
			x.splice(1, 0, siguiente);
			lista.splice(i + 1, 1);
		}
		else {
			siguiente.splice(1, 0, x);
			lista.splice(i, 1);
		}
	}
	return lista;
}

function extraerCLRS(lista) {
	const menor = lista.reduce((a, b) => (b[0] < a[0] ? b : a));
	return unirCLRS(lista.filter(a => a !== menor), menor.slice(1).reverse());
}

/** Cambia el valor y lo sube intercambiando con cada padre mayor. */
function disminuirCLRS(lista, valor, nuevo) {
	const bajar = arbol => {
		if (arbol[0] === valor) {
			arbol[0] = nuevo;
			return true;
		}
		const hijo = arbol.slice(1).find(bajar);
		if (hijo && hijo[0] < arbol[0]) {
			[hijo[0], arbol[0]] = [arbol[0], hijo[0]];
		}
		return Boolean(hijo);
	};
	lista.find(bajar);
}

// ---- Lo que se mira en la página ----------------------------------------------------

const comoLista = nodo => [nodo.dato.v, ...nodo.hijos.map(comoLista)];
const bosque = modelo => modelo.arboles.filter(Boolean).map(comoLista);
const nodos = arbol => 1 + arbol.slice(1).reduce((suma, h) => suma + nodos(h), 0);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);

function hacer(...acciones) {
	const sesion = new Sesion(binomial);
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const claves = sesion => sesion.traza.map(c => c.clave);

/** Un árbol de orden k tiene hijos de órdenes k − 1 … 0, todos mayores o iguales. */
function esBinomial(arbol, contexto) {
	arbol.slice(1).forEach((hijo, i) => {
		assert.equal(orden(hijo), orden(arbol) - 1 - i, `${contexto}: hijos en mal orden`);
		assert.ok(hijo[0] >= arbol[0], `${contexto}: ${hijo[0]} cuelga de ${arbol[0]}`);
		esBinomial(hijo, contexto);
	});
}

// ---- Pruebas --------------------------------------------------------------------------

test('guarda los mismos valores que una lista ordenada, con repetidos', () => {
	for (let semilla = 1; semilla <= 25; semilla++) {
		let esperado = [];
		alAzar(binomial, 'clasico', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const { modelo, traza } = sesion;
			const quitar = v => {
				const i = esperado.indexOf(v);
				return i < 0 ? false : esperado.splice(i, 1).length > 0;
			};
			if (nombre === 'insertar' && esperado.length < 31) { esperado.push(args.valor); }
			if (nombre === 'unir' && esperado.length + args.valores.length <= 31) { esperado.push(...args.valores); }
			if (nombre === 'extraer' && esperado.length > 0) {
				const sale = traza.find(c => c.clave === 'extraer.sale');
				assert.equal(sale.datos.raiz.texto, String(esperado[0]).replace('-', '−'), `${contexto}: no sale el mínimo`);
				esperado.shift();
			}
			if (nombre === 'eliminar') { quitar(args.valor); }
			if (nombre === 'disminuir' && args.nuevo < args.valor && quitar(args.valor)) { esperado.push(args.nuevo); }
			if (nombre === 'vaciar') { esperado = []; }
			esperado = ordenados(esperado);

			assert.deepEqual(ordenados(modelo.valores()), esperado, contexto);
			assert.equal(modelo.tamano, esperado.length, contexto);
			modelo.arboles.forEach((raiz, k) => {
				assert.equal(Boolean(raiz), Boolean((modelo.tamano >> k) & 1), `${contexto}: los árboles no son las cifras de ${modelo.tamano}`);
				if (raiz) {
					const arbol = comoLista(raiz);
					assert.equal(orden(arbol), k, contexto);
					assert.equal(nodos(arbol), 2 ** k, contexto);
					esBinomial(arbol, contexto);
				}
			});
			assert.ok(!modelo.otro && !modelo.acarreo && !modelo.suma, `${contexto}: queda una suma a medias`);
		} });
	}
});

test('da el mismo bosque que la unión de CLRS', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		const azar = crearAzar(semilla * 104729);
		const sesion = new Sesion(binomial);
		let referencia = [];
		// Sin repetidos: con empates los dos bosques son correctos, pero pueden diferir.
		const usados = new Set();
		const nuevo = (desde = 1, hasta = 900) => {
			let v = azar.entre(desde, hasta);
			while (usados.has(v)) { v = azar.entre(desde, hasta); }
			usados.add(v);
			return v;
		};
		for (let paso = 1; paso <= 45; paso++) {
			const dentro = sesion.modelo.valores();
			const positivos = dentro.filter(v => v > 0);
			const cual = azar.elegir(['insertar', 'insertar', 'insertar', 'unir', 'extraer', 'disminuir', 'eliminar']);
			if (cual === 'insertar' && dentro.length < 31) {
				const valor = nuevo();
				sesion.ejecutar('insertar', { valor });
				referencia = unirCLRS(referencia, [[valor]]);
			}
			else if (cual === 'unir' && dentro.length <= 24) {
				const valores = Array.from({ length: azar.entre(1, 7) }, () => nuevo());
				sesion.ejecutar('unir', { valores });
				referencia = unirCLRS(referencia, valores.reduce((h, v) => unirCLRS(h, [[v]]), []));
			}
			else if (cual === 'extraer' && dentro.length > 0) {
				sesion.ejecutar('extraer');
				referencia = extraerCLRS(referencia);
			}
			else if (cual === 'disminuir' && positivos.length > 0) {
				const valor = azar.elegir(positivos);
				const menor = nuevo(-400, valor - 1);
				sesion.ejecutar('disminuir', { valor, nuevo: menor });
				disminuirCLRS(referencia, valor, menor);
			}
			else if (cual === 'eliminar' && dentro.length > 0) {
				const valor = azar.elegir(dentro);
				sesion.ejecutar('eliminar', { valor });
				disminuirCLRS(referencia, valor, -Infinity);
				referencia = extraerCLRS(referencia);
			}
			assert.deepEqual(bosque(sesion.modelo), referencia, `semilla ${semilla}, paso ${paso}: ${cual}`);
		}
	}
});

test('una inserción hace tantas uniones como unos seguidos hay al final del tamaño', () => {
	const sesion = new Sesion(binomial);
	let total = 0;
	for (let n = 0; n < 16; n++) {
		sesion.ejecutar('insertar', { valor: (n * 37) % 50 });
		const uniones = claves(sesion).filter(c => c === 'choque.une').length;
		assert.equal(uniones, /1*$/.exec(n.toString(2))[0].length, `al pasar de ${n} a ${n + 1}`);
		assert.equal(sesion.traza.at(-1).cuenta.uniones || 0, uniones, 'el contador de uniones');
		total += uniones;
	}
	assert.equal(total, 15, 'dieciséis inserciones cuestan quince uniones: menos de una por cada una');
});

test('la suma escrita cuadra: cifras, llevadas y resultado', () => {
	for (let a = 0; a <= 15; a++) {
		for (let b = 1; b <= 15; b++) {
			const sesion = new Sesion(binomial);
			if (a > 0) { sesion.ejecutar('unir', { valores: Array.from({ length: a }, (_, i) => i * 3) }); }
			sesion.ejecutar('unir', { valores: Array.from({ length: b }, (_, i) => i * 5 + 1) });
			// El penúltimo cuadro enseña la suma completa.
			const { piezas } = sesion.traza.at(-2).figura;
			const columnas = (a + b).toString(2).length;
			const fila = nombre => Array.from({ length: columnas }, (_, i) => piezas.get(`${nombre}[${columnas - 1 - i}]`).texto ?? '').join('');
			assert.equal(parseInt(fila('uno'), 2), a);
			assert.equal(parseInt(fila('otro'), 2), b);
			assert.equal(fila('total'), (a + b).toString(2), `${a} + ${b}`);
			const llevadas = [...(((a + b) ^ a ^ b).toString(2).padStart(columnas, '0'))].map(c => (c === '1' ? '1' : '')).join('');
			assert.equal(fila('llevadas'), llevadas, `${a} + ${b}: llevadas`);
		}
	}
});

test('con tres árboles del mismo orden, el que se llevaba se queda y se unen los otros dos', () => {
	const sesion = hacer(...insertar(1, 2, 3), ['unir', { valores: [4, 5, 6] }]);
	const tres = sesion.traza.find(c => c.clave === 'choque.tres');
	assert.equal(tres.datos.queda.texto, '3');
	assert.deepEqual(bosque(sesion.modelo), [[3, [6]], [1, [4, [5]], [2]]]);
});

test('consultar no cambia nada y hace una comparación menos que árboles', () => {
	for (let n = 1; n <= 31; n++) {
		const sesion = hacer(...insertar(...Array.from({ length: n }, (_, i) => (i * 17) % 64)));
		const antes = bosque(sesion.modelo);
		sesion.ejecutar('consultar');
		assert.deepEqual(bosque(sesion.modelo), antes);
		assert.equal(sesion.traza.at(-1).cuenta.comparaciones || 0, antes.length - 1);
	}
});

test('disminuir no cambia la forma y no acepta un valor mayor', () => {
	const sesion = hacer(...insertar(10, 20, 30, 40, 50, 60, 70, 80));
	const forma = arbol => arbol.slice(1).map(forma);
	const antes = bosque(sesion.modelo).map(forma);
	sesion.ejecutar('disminuir', { valor: 80, nuevo: 5 });
	assert.deepEqual(bosque(sesion.modelo).map(forma), antes);
	assert.equal(sesion.modelo.arboles[3].dato.v, 5);
	sesion.ejecutar('disminuir', { valor: 20, nuevo: 20 });
	assert.deepEqual(claves(sesion), ['disminuir.noMenor']);
	sesion.ejecutar('disminuir', { valor: 20, nuevo: 21 });
	assert.deepEqual(claves(sesion), ['disminuir.noMenor']);
});

test('una raíz que baja o se elimina no tiene que subir', () => {
	const baja = hacer(...insertar(1, 2, 3, 4, 5), ['disminuir', { valor: 5, nuevo: 0 }]);
	assert.deepEqual(claves(baja), ['disminuir.enRaiz']);
	assert.deepEqual(bosque(baja.modelo), [[0], [1, [3, [4]], [2]]]);
	const sale = hacer(...insertar(1, 2, 3, 4, 5), ['eliminar', { valor: 1 }]);
	assert.deepEqual(claves(sale).slice(0, 2), ['eliminar.raiz', 'quitar.hijos']);
	assert.deepEqual(ordenados(sale.modelo.valores()), [2, 3, 4, 5]);
});

test('con dos raíces iguales no se pregunta cuál queda arriba', () => {
	const choque = hacer(...insertar(3, 3)).traza.find(c => c.clave.startsWith('choque.'));
	assert.equal(choque.clave, 'choque.empate');
	assert.equal(choque.respuesta, undefined);
});

test('si el otro montículo no cabe entero, no se une nada', () => {
	const sesion = hacer(['unir', { valores: Array(15).fill(4) }], ...insertar(1, 2), ['unir', { valores: Array(15).fill(2) }]);
	assert.deepEqual(claves(sesion), ['lleno.unir']);
	assert.equal(sesion.modelo.tamano, 17);
});

test('casos pequeños: vacío, uno solo y lleno', () => {
	assert.deepEqual(claves(hacer(['extraer'])), ['vacio']);
	assert.deepEqual(claves(hacer(['consultar'])), ['vacio']);
	assert.deepEqual(claves(hacer(['eliminar', { valor: 3 }])), ['noEsta']);
	const uno = hacer(...insertar(3), ['extraer']);
	assert.equal(claves(uno).at(-1), 'quitar.ultimo');
	assert.equal(uno.modelo.tamano, 0);
	const lleno = hacer(['unir', { valores: Array(15).fill(4) }], ['unir', { valores: Array(16).fill(2) }], ...insertar(1));
	assert.deepEqual(claves(lleno), ['lleno']);
	assert.equal(lleno.modelo.tamano, 31);
});
