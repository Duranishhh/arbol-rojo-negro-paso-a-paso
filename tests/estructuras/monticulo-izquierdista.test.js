import test from 'node:test';
import assert from 'node:assert/strict';
import izquierdista from '../../sitio/app/estructuras/monticulos/monticulo-izquierdista/index.js';
import { alAzar } from '../kit/bateria.js';

const MAXIMO = 15;

// Referencia: la fusión recursiva de los libros con árboles que no se modifican.
// Un árbol es [valor, izquierdo, derecho] y la distancia se mide cada vez.
const medir = a => (a ? 1 + Math.min(medir(a[1]), medir(a[2])) : 0);

function fundir(a, b) {
	if (!a || !b) {
		return a || b;
	}
	// En los empates va encima el primero.
	const [valor, izq] = b[0] < a[0] ? b : a;
	const unido = b[0] < a[0] ? fundir(a, b[2]) : fundir(a[2], b);
	return medir(izq) >= medir(unido) ? [valor, izq, unido] : [valor, unido, izq];
}

const montar = valores => valores.reduce((arbol, v) => fundir(arbol, [v, null, null]), null);
const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const nodos = n => (n ? [n, ...nodos(n.izq), ...nodos(n.der)] : []);
const caminoDerecho = a => (a ? 1 + caminoDerecho(a[2]) : 0);
const numeros = (a, b) => a - b;

/** Repite cada operación en un arreglo y en el árbol de referencia. */
function comparar(semilla, comprobar) {
	let dentro = [];
	let arbol = null;
	alAzar(izquierdista, 'clasico', {
		semilla, operaciones: 80, revisar(sesion, contexto, nombre, args) {
			const llegan = nombre === 'insertar' ? [args.valor] : nombre === 'unir' ? args.valores : [];
			let partes = null;
			if (llegan.length > 0 && dentro.length + llegan.length <= MAXIMO) {
				partes = [arbol, montar(llegan)];
				dentro = [...dentro, ...llegan].sort(numeros);
			}
			if (nombre === 'extraer' && dentro.length > 0) {
				const sale = dentro.shift();
				assert.equal(sesion.traza[0].datos.raiz.texto.replace('−', '-'), String(sale), contexto);
				partes = [arbol[1], arbol[2]];
			}
			if (nombre === 'vaciar') {
				dentro = [];
				arbol = null;
			}
			if (partes) {
				arbol = fundir(...partes);
			}
			comprobar({ sesion, contexto, dentro, arbol, partes });
		}
	});
}

test('no se pierde ningún valor y siempre sale el menor', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		comparar(semilla, ({ sesion, contexto, dentro }) => {
			const valores = nodos(sesion.modelo.raiz).map(n => n.v);
			assert.deepEqual(valores.sort(numeros), dentro, contexto);
		});
	}
});

test('el árbol es el mismo que da la fusión recursiva', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		comparar(semilla, ({ sesion, contexto, arbol }) => assert.deepEqual(forma(sesion.modelo.raiz), arbol, contexto));
	}
});

test('el lado corto está a la derecha y las distancias son las de verdad', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		comparar(semilla, ({ sesion, contexto, dentro, arbol }) => {
			for (const n of nodos(sesion.modelo.raiz)) {
				assert.equal(n.d, medir(forma(n)), contexto);
				assert.ok(medir(forma(n.izq)) >= medir(forma(n.der)), contexto);
				assert.equal(n.otro, false, contexto);
			}
			assert.ok(caminoDerecho(arbol) <= Math.floor(Math.log2(dentro.length + 1)), contexto);
		});
	}
});

test('fusionar solo compara nodos de los dos caminos derechos', () => {
	for (let semilla = 1; semilla <= 20; semilla++) {
		comparar(semilla, ({ sesion, contexto, partes }) => {
			const comparaciones = sesion.traza.at(-1).cuenta.comparaciones || 0;
			const [uno, otro] = partes || [null, null];
			const tope = uno && otro ? caminoDerecho(uno) + caminoDerecho(otro) - 1 : 0;
			assert.ok(comparaciones <= tope, `${contexto}: ${comparaciones} comparaciones, tope ${tope}`);
		});
	}
});

test('a mitad de una fusión están todos los nodos, cada uno una vez', () => {
	const { modelo: Modelo } = izquierdista.variantes.clasico;
	const m = new Modelo();
	m.crear({});
	m.unir({ valores: [3, 10, 8, 21, 14, 17] });
	let pasos = 0;
	m.grabador = {
		pasos: 0, alPaso() {
			pasos++;
			assert.equal(new Set(m.nodos().map(n => n.id)).size, 11);
			assert.equal(m.nodos().length, 11);
		}
	};
	m.unir({ valores: [6, 12, 7, 18, 24] });
	assert.ok(pasos > 5);
});

test('con valores repetidos también da el árbol de los libros', () => {
	const { modelo: Modelo } = izquierdista.variantes.clasico;
	// Todas las parejas de montículos de 3 y 4 nodos con valores del 1 al 3.
	for (let caso = 0; caso < 3 ** 7; caso++) {
		const valores = Array.from({ length: 7 }, (_, i) => Math.floor(caso / 3 ** i) % 3 + 1);
		const [uno, otro] = [valores.slice(0, 3), valores.slice(3)];
		const m = new Modelo();
		m.crear({});
		uno.forEach(valor => m.insertar({ valor }));
		m.unir({ valores: otro });
		let arbol = fundir(montar(uno), montar(otro));
		assert.deepEqual(forma(m.raiz), arbol, valores.join());
		while (arbol) {
			m.extraer();
			arbol = fundir(arbol[1], arbol[2]);
			assert.deepEqual(forma(m.raiz), arbol, valores.join());
		}
	}
});
