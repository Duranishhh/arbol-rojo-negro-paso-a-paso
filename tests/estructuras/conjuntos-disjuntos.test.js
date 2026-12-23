import test from 'node:test';
import assert from 'node:assert/strict';
import disjuntos from '../../sitio/app/estructuras/conjuntos/conjuntos-disjuntos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = ['busquedaRapida', 'unionRapida', 'porTamano', 'comprimida'];
const SEMILLAS = 25;

// ---- Referencias ------------------------------------------------------------------

/** La más sencilla posible: una lista de grupos y, para unir, juntar dos listas. */
class Listas {
	constructor(n) {
		this.grupos = Array.from({ length: n }, (_, i) => [i]);
	}

	de(x) {
		return this.grupos.find(g => g.includes(x));
	}

	unir(x, y) {
		const [gx, gy] = [this.de(x), this.de(y)];
		if (gx !== gy) {
			this.grupos = this.grupos.filter(g => g !== gx && g !== gy).concat([[...gx, ...gy].sort((a, b) => a - b)]);
		}
	}

	ordenados() {
		return [...this.grupos].sort((g, h) => g[0] - h[0]);
	}
}

/** Los cuatro algoritmos tal como vienen en los libros, sobre arreglos de números. */
class Libro {
	constructor(variante, n) {
		this.variante = variante;
		this.id = Array.from({ length: n }, (_, i) => i);
		this.tamano = Array(n).fill(1);
	}

	raiz(x) {
		let r = x;
		while (this.id[r] !== r) {
			r = this.id[r];
		}
		if (this.variante === 'comprimida') {
			for (let e = x; e !== r;) {
				const siguiente = this.id[e];
				this.id[e] = r;
				e = siguiente;
			}
		}
		return r;
	}

	unir(x, y) {
		if (this.variante === 'busquedaRapida') {
			const [viejo, nuevo] = [this.id[x], this.id[y]];
			this.id = this.id.map(g => (g === viejo ? nuevo : g));
			return;
		}
		let [hija, madre] = [this.raiz(x), this.raiz(y)];
		if (hija === madre) {
			return;
		}
		if (this.variante !== 'unionRapida' && this.tamano[hija] >= this.tamano[madre]) {
			[hija, madre] = [madre, hija];
		}
		this.id[hija] = madre;
		this.tamano[madre] += this.tamano[hija];
	}
}

const escritas = modelo => modelo.casillas.map(c => c.v);
const particion = modelo => modelo.conjuntos().map(c => c.miembros.map(e => e.v)).sort((g, h) => g[0] - h[0]);
const args = (a, b) => ({ a: String(a), b: String(b) });

// ---- Pruebas ----------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: mismos grupos que juntando listas y mismas casillas que en los libros`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let listas = null;
			let libro = null;
			alAzar(disjuntos, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { a, b, x } = {}) {
				const { modelo } = sesion;
				const n = modelo.elementos.length;
				if (!listas) {
					// Al empezar hay tantos solos como diga el parámetro.
					listas = new Listas(sesion.parametros.elementos);
					libro = new Libro(variante, sesion.parametros.elementos);
				}
				const [p, q] = [Number(a), Number(b)];
				if (nombre === 'unir' && p !== q) {
					listas.unir(p, q);
					libro.unir(p, q);
				}
				if (nombre === 'agregar' && libro.id.length < n) {
					listas.grupos.push([n - 1]);
					libro.id.push(n - 1);
					libro.tamano.push(1);
				}
				if (nombre === 'reiniciar') {
					listas = new Listas(n);
					libro = new Libro(variante, n);
				}
				if (nombre === 'juntos' && p !== q) {
					const juntos = listas.de(p) === listas.de(q);
					assert.match(sesion.traza.at(-1).clave, juntos ? /\.juntos$/ : /\.separados$/, contexto);
					libro.raiz(p);
					libro.raiz(q);
				}
				if (nombre === 'buscar') {
					libro.raiz(Number(x));
				}
				assert.deepEqual(particion(modelo), listas.ordenados(), contexto);
				assert.equal(modelo.grupos, listas.grupos.length, contexto);
				assert.deepEqual(escritas(modelo), libro.id, contexto);
				modelo.conjuntos().forEach(({ jefe, miembros }) => modelo.tamanos && assert.equal(modelo.tamanos[jefe.v].v, miembros.length, contexto));
			} });
		}
	});
}

test('en la búsqueda rápida unir mira siempre todas las casillas; preguntar, solo dos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(disjuntos, 'busquedaRapida', { semilla, revisar({ traza, modelo }, contexto, nombre) {
			const ultimo = traza.at(-1);
			const cambiadas = traza.filter(c => c.clave === 'grupo.cambia').length;
			if (ultimo.clave === 'grupo.fin') {
				assert.equal(ultimo.cuenta.accesos, 2 + modelo.elementos.length + cambiadas, contexto);
			}
			if (nombre === 'juntos' && traza.length > 1) {
				assert.equal(ultimo.cuenta.accesos, 2, contexto);
			}
		} });
	}
});

test('en los árboles, unir cambia un solo enlace y siempre es el de una raíz', () => {
	for (const variante of ['unionRapida', 'porTamano']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let antes = null;
			alAzar(disjuntos, variante, { semilla, revisar({ modelo }, contexto, nombre) {
				const ahora = escritas(modelo);
				if (nombre === 'unir' && antes) {
					const cambiadas = ahora.flatMap((v, i) => (v !== antes[i] ? [i] : []));
					assert.ok(cambiadas.length <= 1, contexto);
					cambiadas.forEach(i => assert.equal(antes[i], i, `${contexto}: ${i} no era raíz`));
				}
				antes = ahora;
			} });
		}
	}
});

test('por tamaño, nadie está a más saltos que el logaritmo de su grupo', () => {
	for (const variante of ['porTamano', 'comprimida']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(disjuntos, variante, { semilla, operaciones: 60, revisar({ modelo }, contexto) {
				modelo.conjuntos().forEach(({ miembros }) => miembros.forEach(e => {
					assert.ok(modelo.saltos(e) <= Math.floor(Math.log2(miembros.length)), `${contexto}: ${e.v} está demasiado lejos`);
				}));
			} });
		}
	}
});

test('al comprimir, todo el camino recorrido queda a un salto y los demás no se alejan', () => {
	let masLargo = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		// La unión rápida deja árboles mucho más altos: con ellos hay caminos largos que comprimir.
		const alto = alAzar(disjuntos, 'unionRapida', { semilla, operaciones: 12, parametros: { elementos: 12 } }).modelo;
		const cuantos = Object.fromEntries(alto.conjuntos().map(({ jefe, miembros }) => [jefe.v, miembros.length]));
		const tamanos = alto.elementos.map(({ v }) => (v in cuantos ? { id: `t${v}`, v: cuantos[v] } : null));
		for (const e of alto.elementos) {
			const sesion = new Sesion(disjuntos, { variante: 'comprimida' });
			sesion.modelo.restaurar({ ...alto.fotografiar(), tamanos });
			const { modelo } = sesion;
			const antes = modelo.elementos.map(x => modelo.saltos(x));
			const camino = [e.id];
			while (modelo.casillas[camino.at(-1)].v !== Number(camino.at(-1))) {
				camino.push(String(modelo.casillas[camino.at(-1)].v));
			}
			sesion.ejecutar('buscar', { x: e.id });
			masLargo = Math.max(masLargo, camino.length - 1);
			camino.forEach(id => assert.ok(modelo.saltos(modelo.elementos[id]) <= 1, `semilla ${semilla}, buscar ${e.id}: ${id}`));
			modelo.elementos.forEach((x, i) => assert.ok(modelo.saltos(x) <= antes[i], `semilla ${semilla}, buscar ${e.id}: ${i} se aleja`));
			assert.deepEqual(modelo.tamanos, tamanos, 'comprimir no toca los tamaños');
			assert.equal(sesion.traza.filter(c => c.clave === 'comprimir.engancha').length, Math.max(0, camino.length - 2));
		}
	}
	assert.ok(masLargo >= 4, `el camino más largo que se ha probado es de ${masLargo} saltos`);
});

test('el árbol más alto con ocho elementos se aplana buscando la hoja más lejana', () => {
	const sesion = new Sesion(disjuntos, { variante: 'comprimida' });
	[[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [4, 6], [0, 4]].forEach(([a, b]) => sesion.ejecutar('unir', args(a, b)));
	assert.deepEqual(escritas(sesion.modelo), [0, 0, 0, 2, 0, 4, 4, 6]);
	assert.equal(sesion.modelo.saltos(sesion.modelo.elementos[7]), 3);
	sesion.ejecutar('buscar', { x: '7' });
	assert.deepEqual(escritas(sesion.modelo), [0, 0, 0, 2, 0, 4, 0, 0]);
	assert.equal(sesion.modelo.tamanos[0].v, 8);
});

test('en cada paso, lo dibujado es lo que hay escrito en las casillas', () => {
	const flecha = pieza => [pieza.de, pieza.a];
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= 8; semilla++) {
			alAzar(disjuntos, variante, { semilla, operaciones: 40, revisar({ traza }, contexto) {
				traza.forEach(({ figura: { piezas } }, k) => {
					const donde = `${contexto}, paso ${k + 1}`;
					const valores = [...piezas.values()].filter(p => p.tipo === 'valor');
					const escrito = i => {
						const casilla = piezas.get(`casilla[${i}]`);
						return valores.find(v => v.x === casilla.x && v.y === casilla.y).texto;
					};
					const elementos = [...piezas.values()].filter(p => p.tipo === 'nodo');
					elementos.forEach(nodo => {
						if (variante === 'busquedaRapida') {
							const caja = piezas.get(`caja[${escrito(nodo.clave)}]`);
							assert.ok(Math.abs(nodo.x - caja.x) < caja.w / 2 && Math.abs(nodo.y - caja.y) < caja.h / 2, `${donde}: ${nodo.clave} está fuera de su caja`);
						}
						else {
							assert.deepEqual(flecha(piezas.get(`${nodo.clave}.padre`)), [nodo.clave, escrito(nodo.clave)], donde);
						}
					});
				});
			} });
		}
	}
});

test('unir no cambia ningún número si ya estaban juntos, y en la búsqueda rápida manda el segundo', () => {
	const sesion = new Sesion(disjuntos, { variante: 'busquedaRapida', parametros: { elementos: 5 } });
	sesion.ejecutar('unir', args(0, 3));
	sesion.ejecutar('unir', args(3, 4));
	assert.deepEqual(escritas(sesion.modelo), [4, 1, 2, 4, 4]);
	sesion.ejecutar('unir', args(4, 0));
	assert.deepEqual(escritas(sesion.modelo), [4, 1, 2, 4, 4]);
	assert.equal(sesion.traza.at(-1).clave, 'grupo.yaJuntos');
	sesion.ejecutar('unir', args(1, 1));
	assert.equal(sesion.traza.at(-1).clave, 'elMismo');
	sesion.ejecutar('buscar', { x: '9' });
	assert.equal(sesion.traza.at(-1).clave, 'noExiste');
});

test('la secuencia de diez elementos de Sedgewick deja dos grupos y tres uniones de sobra', () => {
	const pares = [[4, 3], [3, 8], [6, 5], [9, 4], [2, 1], [8, 9], [5, 0], [7, 2], [6, 1], [1, 0], [6, 7]];
	for (const variante of VARIANTES) {
		const sesion = new Sesion(disjuntos, { variante, parametros: { elementos: 10 } });
		const deSobra = pares.filter(([a, b]) => {
			sesion.ejecutar('unir', args(a, b));
			return sesion.traza.at(-1).clave.endsWith('.yaJuntos');
		});
		assert.deepEqual(deSobra, [[8, 9], [1, 0], [6, 7]], variante);
		assert.deepEqual(particion(sesion.modelo), [[0, 1, 2, 5, 6, 7], [3, 4, 8, 9]], variante);
	}
});

test('la misma secuencia da una cadena sin tamaños y una estrella con ellos', () => {
	const masLejos = variante => {
		const sesion = new Sesion(disjuntos, { variante });
		for (let i = 1; i < 8; i++) {
			sesion.ejecutar('unir', args(0, i));
		}
		return Math.max(...sesion.modelo.elementos.map(e => sesion.modelo.saltos(e)));
	};
	assert.equal(masLejos('unionRapida'), 7);
	assert.equal(masLejos('porTamano'), 1);
});
