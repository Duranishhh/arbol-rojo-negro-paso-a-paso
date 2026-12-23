import test from 'node:test';
import assert from 'node:assert/strict';
import fibonacci from '../../sitio/app/estructuras/monticulos/monticulo-fibonacci/index.js';
import { gradoMaximo, nodosMinimos } from '../../sitio/app/estructuras/monticulos/monticulo-fibonacci/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el algoritmo de CLRS, con sus punteros -------------------------------
//
// Listas circulares dobles de verdad, y la marca tal como la lleva el libro: un hijo que
// sube a raíz al extraer la conserva hasta que lo cuelgan de otro. «primera» no está en
// el libro: solo fija por dónde se empieza a leer la lista, para comparar con la página.

class CLRS {
	constructor() {
		this.min = null;
		this.primera = null;
		this.n = 0;
	}

	insertar(key) {
		const x = { key, p: null, child: null, degree: 0, mark: false };
		x.left = x.right = x;
		this.alFinal(x);
		if (!this.min || x.key < this.min.key) { this.min = x; }
		this.n++;
	}

	/** Añade una raíz justo antes de la primera, que en un círculo es el final. */
	alFinal(x) {
		x.p = null;
		if (!this.primera) {
			this.primera = x.left = x.right = x;
			return;
		}
		ponerAntes(x, this.primera);
	}

	quitarRaiz(x) {
		if (this.primera === x) { this.primera = x.right === x ? null : x.right; }
		sacar(x);
	}

	extraer() {
		const z = this.min;
		const primeraEraZ = this.primera === z;
		let primerHijo = null;
		for (const x of vuelta(z.child)) {
			sacar(x);
			ponerAntes(x, z);
			x.p = null;
			primerHijo ||= x;
		}
		this.quitarRaiz(z);
		if (primeraEraZ && primerHijo) { this.primera = primerHijo; }
		this.min = null;
		this.n--;
		if (this.primera) { this.consolidar(); }
		return z.key;
	}

	consolidar() {
		const A = [];
		for (const w of vuelta(this.primera)) {
			let x = w;
			let d = x.degree;
			while (A[d]) {
				let y = A[d];
				if (x.key > y.key) { [x, y] = [y, x]; }
				this.quitarRaiz(y);
				y.p = x;
				y.mark = false;
				if (x.child) { ponerAntes(y, x.child); } else { y.left = y.right = y; }
				x.child = y;
				x.degree++;
				A[d] = null;
				d++;
			}
			A[d] = x;
		}
		for (const x of A.filter(Boolean)) {
			if (!this.min || x.key < this.min.key) { this.min = x; }
		}
	}

	buscar(key) {
		const mirar = primero => vuelta(primero).reduce((hallado, n) => hallado || (n.key === key ? n : mirar(n.child)), null);
		return mirar(this.primera);
	}

	disminuir(x, key) {
		x.key = key;
		const y = x.p;
		if (y && x.key < y.key) {
			this.cortar(x, y);
			this.cascada(y);
		}
		if (x.key < this.min.key) { this.min = x; }
	}

	cortar(x, y) {
		if (y.child === x) { y.child = x.right === x ? null : x.right; }
		sacar(x);
		y.degree--;
		this.alFinal(x);
		x.mark = false;
	}

	cascada(y) {
		const z = y.p;
		if (z) {
			if (!y.mark) { y.mark = true; }
			else {
				this.cortar(y, z);
				this.cascada(z);
			}
		}
	}

	/** [valor, marcado, hijos]; la marca de una raíz no se mira. */
	bosque() {
		const leer = n => [n.key, Boolean(n.p && n.mark), vuelta(n.child).map(leer)];
		return vuelta(this.primera).map(leer);
	}
}

function vuelta(primero) {
	const lista = [];
	for (let n = primero; n && (n !== primero || lista.length === 0); n = n.right) { lista.push(n); }
	return lista;
}

function ponerAntes(x, y) {
	x.left = y.left;
	x.right = y;
	y.left.right = x;
	y.left = x;
}

function sacar(x) {
	x.left.right = x.right;
	x.right.left = x.left;
	x.left = x.right = x;
}

// ---- Lo que se mira en la página ------------------------------------------------------

const leer = n => [n.v, n.marcado, n.hijos.map(leer)];
const bosque = modelo => modelo.raices.map(leer);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const disminuir = (valor, nuevo) => ['disminuir', { valor, nuevo }];
const extraer = ['extraer', {}];
const claves = sesion => sesion.traza.map(c => c.clave);
const veces = (sesion, clave) => claves(sesion).filter(c => c === clave).length;

function hacer(...acciones) {
	const sesion = new Sesion(fibonacci);
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

/** Comprueba la estructura entera y devuelve cuántos nodos tiene. */
function estaBien(modelo, contexto) {
	const contar = (n, padre) => {
		assert.equal(n.padre, padre, `${contexto}: ${n.v} no sabe quién es su padre`);
		assert.ok(!padre || padre.v <= n.v, `${contexto}: ${n.v} cuelga de ${padre?.v}`);
		assert.ok(padre || !n.marcado, `${contexto}: la raíz ${n.v} está marcada`);
		const cuantos = 1 + n.hijos.reduce((suma, h) => suma + contar(h, n), 0);
		assert.ok(cuantos >= nodosMinimos(n.hijos.length), `${contexto}: ${n.v} tiene ${n.hijos.length} hijos y solo ${cuantos} nodos`);
		assert.ok(n.hijos.length <= gradoMaximo(modelo.tamano), `${contexto}: grado ${n.hijos.length} con ${modelo.tamano} valores`);
		return cuantos;
	};
	const total = modelo.raices.reduce((suma, r) => suma + contar(r, null), 0);
	assert.equal(total, modelo.tamano, `${contexto}: tamaño`);
	assert.equal(modelo.minimo?.v, total ? Math.min(...modelo.valores()) : undefined, `${contexto}: puntero al mínimo`);
	assert.ok(total === 0 || modelo.raices.includes(modelo.minimo), `${contexto}: el mínimo no es una raíz`);
	assert.ok(!modelo.grados && !modelo.otro, `${contexto}: queda una operación a medias`);
}

// ---- Pruebas ------------------------------------------------------------------------------

test('guarda los mismos valores que una lista ordenada, con repetidos', () => {
	for (let semilla = 1; semilla <= 30; semilla++) {
		let esperado = [];
		let [cortes, cambios] = [0, 0];
		alAzar(fibonacci, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const { modelo, traza } = sesion;
			const quitar = v => {
				const i = esperado.indexOf(v);
				return i < 0 ? false : esperado.splice(i, 1).length > 0;
			};
			if (nombre === 'insertar' && esperado.length < 20) { esperado.push(args.valor); }
			if (nombre === 'unir' && esperado.length + args.valores.length <= 20) { esperado.push(...args.valores); }
			if (nombre === 'extraer' && esperado.length > 0) {
				assert.equal(traza[0].datos.minimo.texto, String(esperado[0]).replace('-', '−'), `${contexto}: no sale el mínimo`);
				esperado.shift();
				const grados = modelo.raices.map(r => r.hijos.length);
				assert.equal(new Set(grados).size, grados.length, `${contexto}: quedan dos raíces del mismo grado`);
			}
			if (nombre === 'eliminar') { quitar(args.valor); }
			if (nombre === 'disminuir' && args.nuevo < args.valor && quitar(args.valor)) { esperado.push(args.nuevo); }
			if (nombre === 'vaciar') { esperado = []; }
			esperado = ordenados(esperado);
			assert.deepEqual(ordenados(modelo.valores()), esperado, contexto);
			estaBien(modelo, contexto);

			// Cada cambio paga su corte y, como mucho, la marca que deja para otro.
			cambios += nombre === 'disminuir' || nombre === 'eliminar' ? 1 : 0;
			cortes += traza.at(-1).cuenta.cortes || 0;
			assert.ok(cortes <= 2 * cambios, `${contexto}: ${cortes} cortes con ${cambios} cambios`);
		} });
	}
});

test('da los mismos árboles y las mismas marcas que el algoritmo de CLRS', () => {
	let cascadas = 0;
	for (let semilla = 1; semilla <= 30; semilla++) {
		const azar = crearAzar(semilla * 104729);
		const sesion = new Sesion(fibonacci);
		const libro = new CLRS();
		// Sin repetidos: con empates las dos respuestas son correctas, pero pueden diferir.
		const usados = new Set();
		const nuevo = (desde, hasta) => {
			let v = azar.entre(desde, hasta);
			while (usados.has(v)) { v = azar.entre(desde, hasta); }
			usados.add(v);
			return v;
		};
		for (let paso = 1; paso <= 90; paso++) {
			const dentro = sesion.modelo.valores();
			const positivos = dentro.filter(v => v > 0);
			const cual = paso <= 17 ? 'insertar' : azar.elegir(['insertar', 'insertar', 'insertar', 'extraer', 'disminuir', 'disminuir', 'disminuir', 'disminuir', 'eliminar', 'unir']);
			if (cual === 'insertar' && dentro.length < 20) {
				const valor = nuevo(1, 900);
				sesion.ejecutar('insertar', { valor });
				libro.insertar(valor);
			}
			else if (cual === 'unir' && dentro.length <= 16) {
				const valores = Array.from({ length: azar.entre(1, 4) }, () => nuevo(1, 900));
				sesion.ejecutar('unir', { valores });
				valores.forEach(v => libro.insertar(v));
			}
			else if (cual === 'extraer' && dentro.length > 0) {
				sesion.ejecutar('extraer');
				assert.equal(sesion.traza[0].datos.minimo.texto, String(libro.extraer()).replace('-', '−'));
			}
			else if (cual === 'disminuir' && positivos.length > 0) {
				const valor = azar.elegir(positivos);
				const menor = nuevo(-900, valor - 1);
				sesion.ejecutar('disminuir', { valor, nuevo: menor });
				libro.disminuir(libro.buscar(valor), menor);
				cascadas += veces(sesion, 'cascada.corta');
			}
			else if (cual === 'eliminar' && dentro.length > 0) {
				const valor = azar.elegir(dentro);
				sesion.ejecutar('eliminar', { valor });
				libro.disminuir(libro.buscar(valor), -Infinity);
				libro.extraer();
			}
			const contexto = `semilla ${semilla}, paso ${paso}: ${cual}`;
			assert.deepEqual(bosque(sesion.modelo), libro.bosque(), contexto);
			assert.equal(sesion.modelo.minimo?.v, libro.min?.key, contexto);
		}
	}
	assert.ok(cascadas > 50, `solo ha habido ${cascadas} cortes en cascada: la prueba no prueba nada`);
});

test('el ejemplo del capítulo de CLRS: extraer 3, bajar 46 a 15 y 35 a 5', () => {
	const sesion = new Sesion(fibonacci);
	const { modelo } = sesion;
	const arbol = (v, ...hijos) => {
		const n = { ...modelo.nodo(v), hijos };
		hijos.forEach(h => { h.padre = n; });
		return n;
	};
	const marcar = n => ({ ...n, marcado: true });
	const veintiseis = marcar(arbol(26, arbol(35)));
	veintiseis.hijos[0].padre = veintiseis;
	const dieciocho = marcar(arbol(18));
	const treintaynueve = marcar(arbol(39));
	dieciocho.hijos = [treintaynueve];
	treintaynueve.padre = dieciocho;
	// La misma lista circular del libro, escrita desde la que va detrás del mínimo.
	modelo.raices = [arbol(17, arbol(30)), arbol(24, veintiseis, arbol(46)), arbol(23), arbol(7), arbol(21), arbol(3, dieciocho, arbol(52), arbol(38, arbol(41)))];
	modelo.minimo = modelo.raices.at(-1);
	modelo.tamano = 15;

	const forma = n => (n.hijos.length ? { [n.v + (n.marcado ? '*' : '')]: n.hijos.map(forma) } : n.v + (n.marcado ? '*' : ''));
	const bosqueDe = () => modelo.raices.map(forma);
	sesion.ejecutar('extraer');
	assert.deepEqual(bosqueDe(), [{ 7: [{ 24: [{ '26*': ['35'] }, '46'] }, { 17: ['30'] }, '23'] }, { 18: [{ 21: ['52'] }, '39*'] }, { 38: ['41'] }]);
	assert.equal(modelo.minimo.v, 7);
	sesion.ejecutar('disminuir', { valor: 46, nuevo: 15 });
	assert.deepEqual(claves(sesion), ['disminuir.cambia', 'disminuir.rompe', 'corte.hecho', 'cascada.marca', 'minimo.sigue']);
	sesion.ejecutar('disminuir', { valor: 35, nuevo: 5 });
	assert.deepEqual(claves(sesion), ['disminuir.cambia', 'disminuir.rompe', 'corte.hecho', 'cascada.corta', 'cascada.corta', 'cascada.raiz', 'minimo.cambia']);
	assert.deepEqual(bosqueDe(), [{ 7: [{ 17: ['30'] }, '23'] }, { 18: [{ 21: ['52'] }, '39*'] }, { 38: ['41'] }, '15', '5', '26', '24']);
	assert.equal(modelo.minimo.v, 5);
});

test('insertar cuesta siempre lo mismo y la extracción hace las uniones aplazadas', () => {
	const sesion = new Sesion(fibonacci);
	for (let i = 0; i < 17; i++) {
		sesion.ejecutar('insertar', { valor: (i * 29) % 83 });
		assert.equal(sesion.traza.length, 2);
		assert.ok(!sesion.traza.at(-1).cuenta.uniones);
	}
	sesion.ejecutar('extraer');
	assert.equal(sesion.traza.at(-1).cuenta.uniones, 15, 'de 16 raíces a una: 15 uniones');
	sesion.ejecutar('extraer');
	assert.ok(!sesion.traza.at(-1).cuenta.uniones, 'la siguiente ya no tiene nada que unir');
});

test('los árboles pueden acabar siendo una cadena', () => {
	const sesion = hacer(...insertar(500, 510, 1), extraer);
	for (let v = 400, largo = 3; largo <= 9; v -= 20, largo++) {
		for (const accion of [...insertar(v, v + 5, 1), extraer, ['eliminar', { valor: v + 5 }]]) {
			sesion.ejecutar(...accion);
		}
		assert.equal(sesion.modelo.raices.length, 1);
		let n = sesion.modelo.raices[0];
		let cuantos = 1;
		for (; n.hijos.length > 0; n = n.hijos[0]) {
			assert.equal(n.hijos.length, 1);
			cuantos++;
		}
		assert.equal(cuantos, largo);
	}
});

test('unir encadena las listas sin tocar ningún árbol', () => {
	const sesion = hacer(...insertar(9, 4, 7, 2, 8), extraer);
	const antes = bosque(sesion.modelo);
	sesion.ejecutar('unir', { valores: [6, 1, 5] });
	assert.deepEqual(bosque(sesion.modelo), [...antes, [6, false, []], [1, false, []], [5, false, []]]);
	assert.equal(sesion.modelo.minimo.v, 1);
	assert.equal(sesion.traza.at(-1).cuenta.comparaciones, 1);
});

test('un árbol de grado k tiene al menos los nodos del número de Fibonacci k + 2', () => {
	assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(nodosMinimos), [1, 2, 3, 5, 8, 13, 21]);
	assert.deepEqual([1, 2, 3, 4, 5, 8, 12, 13, 20].map(gradoMaximo), [0, 1, 2, 2, 3, 4, 4, 5, 5]);
});

test('la explicación distingue los empates, unir con uno vacío y las marcas de cada padre', () => {
	const vacio = hacer(['unir', { valores: [6] }]);
	assert.deepEqual(claves(vacio), ['unir.llega', 'unir.vacio', 'minimo.primero']);
	const empate = hacer(...insertar(3, 3, 1), extraer);
	assert.equal(veces(empate, 'consolidar.empate'), 1);
	assert.equal(veces(empate, 'consolidar.choca'), 0);

	// 10 pierde un hijo siendo raíz: no cuenta cuando después cuelga de otro y pierde el siguiente.
	const sesion = hacer(...insertar(10, 20, 30, 40, 1), extraer, disminuir(20, 5), ...insertar(6, 2), extraer);
	const diez = () => sesion.modelo.nodos().find(n => n.v === 10);
	assert.equal(diez().padre?.v, 5);
	assert.equal(diez().hijos.length, 1);
	assert.equal(diez().marcado, false);
	sesion.ejecutar('disminuir', { valor: 30, nuevo: 4 });
	assert.equal(veces(sesion, 'cascada.marca'), 1);
	assert.equal(diez().marcado, true);
});

test('casos pequeños: vacío, uno solo, lleno y valores que no bajan', () => {
	assert.deepEqual(claves(hacer(extraer)), ['vacio']);
	assert.deepEqual(claves(hacer(['consultar'])), ['vacio']);
	assert.deepEqual(claves(hacer(disminuir(3, 1))), ['noEsta']);
	const uno = hacer(...insertar(3), extraer);
	assert.deepEqual(claves(uno), ['extraer.sale', 'extraer.ultimo']);
	assert.equal(uno.modelo.minimo, null);
	assert.deepEqual(claves(hacer(...insertar(3), disminuir(3, 3))), ['disminuir.noMenor']);
	assert.deepEqual(claves(hacer(...insertar(3), disminuir(3, 2))), ['disminuir.cambia', 'disminuir.raiz', 'minimo.yaEra']);
	const lleno = hacer(['unir', { valores: Array(10).fill(4) }], ['unir', { valores: Array(10).fill(2) }], ...insertar(1));
	assert.deepEqual(claves(lleno), ['lleno']);
	assert.equal(lleno.modelo.tamano, 20);
});
