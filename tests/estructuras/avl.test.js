import test from 'node:test';
import assert from 'node:assert/strict';
import avl from '../../sitio/app/estructuras/equilibrados/avl/index.js';
import { conSigno } from '../../sitio/app/estructuras/equilibrados/avl/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el AVL recursivo de los libros, sin enlace al padre ni paradas ----

const alto = n => (n ? n.alto : 0);

function crear(v, izq = null, der = null) {
	return { v, izq, der, alto: 1 + Math.max(alto(izq), alto(der)) };
}

const girarDerecha = n => crear(n.izq.v, n.izq.izq, crear(n.v, n.izq.der, n.der));
const girarIzquierda = n => crear(n.der.v, crear(n.v, n.izq, n.der.izq), n.der.der);

function equilibrar(n) {
	const diferencia = alto(n.der) - alto(n.izq);
	if (diferencia < -1) {
		const izq = alto(n.izq.der) > alto(n.izq.izq) ? girarIzquierda(n.izq) : n.izq;
		return girarDerecha(crear(n.v, izq, n.der));
	}
	if (diferencia > 1) {
		const der = alto(n.der.izq) > alto(n.der.der) ? girarDerecha(n.der) : n.der;
		return girarIzquierda(crear(n.v, n.izq, der));
	}
	return n;
}

function meter(n, v) {
	if (!n) {
		return crear(v);
	}
	return equilibrar(v < n.v ? crear(n.v, meter(n.izq, v), n.der) : crear(n.v, n.izq, meter(n.der, v)));
}

function sacarMayor(n) {
	if (!n.der) {
		return [n.v, n.izq];
	}
	const [mayor, resto] = sacarMayor(n.der);
	return [mayor, equilibrar(crear(n.v, n.izq, resto))];
}

function sacar(n, v) {
	if (!n) {
		return null;
	}
	if (v !== n.v) {
		return equilibrar(v < n.v ? crear(n.v, sacar(n.izq, v), n.der) : crear(n.v, n.izq, sacar(n.der, v)));
	}
	if (!n.izq || !n.der) {
		return n.izq || n.der;
	}
	const [mayor, resto] = sacarMayor(n.izq);
	return equilibrar(crear(mayor, resto, n.der));
}

// ---- Ayudas ----------------------------------------------------------------------

const forma = n => (n ? [n.v, forma(n.izq), forma(n.der)] : null);
const altura = n => (n ? 1 + Math.max(altura(n.izq), altura(n.der)) : 0);
const contar = (traza, prefijo) => traza.filter(c => c.clave.startsWith(prefijo)).length;

/** Lo anotado en cada nodo, contra lo que se mide de verdad. */
function revisarAnotado(n, padre, contexto) {
	if (!n) {
		return;
	}
	const factor = altura(n.der) - altura(n.izq);
	assert.equal(n.factor, factor, `${contexto}: factor de ${n.v}`);
	assert.equal(n.alto, altura(n), `${contexto}: alto de ${n.v}`);
	assert.ok(Math.abs(factor) <= 1, `${contexto}: ${n.v} se inclina ${factor}`);
	assert.equal(n.padre, padre, `${contexto}: padre de ${n.v}`);
	revisarAnotado(n.izq, n, contexto);
	revisarAnotado(n.der, n, contexto);
}

function sesionCon(valores) {
	const sesion = new Sesion(avl);
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);

// ---- Pruebas ---------------------------------------------------------------------

test('queda exactamente el mismo árbol que con el algoritmo de los libros', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		let esperado = null;
		let valores = [];
		alAzar(avl, 'clasico', { semilla, operaciones: 80, revisar(sesion, contexto, nombre, { valor } = {}) {
			const lleno = sesion.traza[0].clave === 'lleno';
			if (nombre === 'insertar' && !lleno) {
				esperado = meter(esperado, valor);
				valores.push(valor);
			}
			if (nombre === 'eliminar' && valores.includes(valor)) {
				esperado = sacar(esperado, valor);
				valores.splice(valores.indexOf(valor), 1);
			}
			if (nombre === 'vaciar') {
				esperado = null;
				valores = [];
			}
			if (nombre === 'buscar' && valores.length > 0) {
				assert.equal(sesion.traza.at(-1).clave, valores.includes(valor) ? 'buscar.si' : 'buscar.no', contexto);
			}
			const { modelo } = sesion;
			valores.sort((a, b) => a - b);
			assert.deepEqual(modelo.valores(), valores, contexto);
			assert.equal(modelo.tamano, valores.length, contexto);
			assert.deepEqual(forma(modelo.raiz), forma(esperado), contexto);
			revisarAnotado(modelo.raiz, null, contexto);
			assert.ok(altura(modelo.raiz) <= 1.4405 * Math.log2(valores.length + 2), `${contexto}: demasiado alto`);
		} });
	}
});

test('al insertar hay como mucho un arreglo; al eliminar, solo se sigue si la rama baja', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		alAzar(avl, 'clasico', { semilla: semilla + 100, operaciones: 80, revisar(sesion, contexto, nombre) {
			const { traza } = sesion;
			const claves = traza.map(c => c.clave);
			const giros = contar(traza, 'giro.');
			assert.equal(traza.at(-1).cuenta.rotaciones || 0, giros, `${contexto}: cada giro se cuenta una vez`);
			assert.equal(giros, contar(traza, 'caso.II') + contar(traza, 'caso.DD') + 2 * (contar(traza, 'caso.ID') + contar(traza, 'caso.DI')), contexto);
			if (nombre === 'insertar') {
				assert.ok(contar(traza, 'caso.') <= 1, `${contexto}: ${contar(traza, 'caso.')} arreglos`);
				assert.ok(!claves.some(c => c.endsWith('.empate')), `${contexto}: al insertar el hijo nunca tiene factor 0`);
			}
			claves.forEach((clave, i) => {
				if (clave.endsWith('.empate')) {
					// Un giro, los factores y se termina: la altura no ha cambiado.
					assert.ok(claves[i + 1].startsWith('giro.unico'), contexto);
					assert.deepEqual(claves.slice(i + 2), ['factores.dos', 'mengua.arreglado.para'], contexto);
				}
			});
		} });
	}
});

test('el orden no se rompe en ningún paso, tampoco a mitad de un giro', () => {
	const regla = avl.variantes.clasico.reglas.findIndex(r => r.texto.startsWith('Leídos'));
	for (let semilla = 1; semilla <= 15; semilla++) {
		alAzar(avl, 'clasico', { semilla: semilla + 200, revisar(sesion, contexto) {
			sesion.traza.forEach(c => assert.ok(c.reglas[regla].cumple, `${contexto}, ${c.clave}`));
		} });
	}
});

test('lo que se dice de cada nodo al volver hacia la raíz es cierto en ese momento', () => {
	const sesion = new Sesion(avl);
	const { fotograma } = sesion;
	const azar = crearAzar(5);
	let antes;
	let revisados = 0;
	const medidas = n => ({ izquierda: altura(n.izq), derecha: altura(n.der), total: altura(n) });

	sesion.fotograma = (clave, datos, ...resto) => {
		const revision = /^(crece|mengua)\.(para|sigue|raiz|rompe)$/.exec(clave);
		if (revision) {
			const [, que, final] = revision;
			const { nodo, lado } = datos;
			const [vieja, nueva] = [antes.get(nodo.id), medidas(nodo)];
			assert.deepEqual([datos.izq, datos.der], [nueva.izquierda, nueva.derecha], clave);
			assert.equal(datos.antes, conSigno(vieja.derecha - vieja.izquierda), clave);
			assert.equal(datos.factor, conSigno(nueva.derecha - nueva.izquierda), clave);
			assert.equal(nueva[lado] - vieja[lado], que === 'crece' ? 1 : -1, `${clave}: la rama ${lado} de ${nodo.v}`);
			if (final !== 'rompe') {
				assert.equal(final === 'para', nueva.total === vieja.total, clave);
			}
			revisados++;
		}
		if (/^\w+\.arreglado/.test(clave)) {
			assert.equal(datos.niveles, altura(datos.nodo), clave);
			assert.equal(datos.donde, datos.nodo.padre ? 'esta rama' : 'el árbol', clave);
		}
		return fotograma.call(sesion, clave, datos, ...resto);
	};
	for (let i = 0; i < 600; i++) {
		const { modelo } = sesion;
		antes = new Map(modelo.nodos().map(n => [n.id, medidas(n)]));
		const quitar = modelo.tamano > 20 || (modelo.tamano > 0 && azar.entero(2) === 0);
		sesion.ejecutar(quitar ? 'eliminar' : 'insertar', { valor: quitar ? azar.elegir(modelo.valores()) : azar.entre(-99, 99) });
	}
	assert.ok(revisados > 600, 'la prueba tiene que haber mirado algo');
});

test('los cuatro casos de tres valores acaban en el mismo árbol', () => {
	for (const [valores, caso] of [[[3, 2, 1], 'caso.II'], [[1, 2, 3], 'caso.DD'], [[3, 1, 2], 'caso.ID'], [[1, 3, 2], 'caso.DI']]) {
		const sesion = sesionCon(valores);
		assert.ok(clavesDe(sesion).includes(caso), `${valores} debería ser ${caso}`);
		assert.deepEqual(forma(sesion.modelo.raiz), [2, [1, null, null], [3, null, null]]);
	}
});

test('insertar de 1 a 31 en orden da un árbol perfecto', () => {
	const { modelo } = sesionCon(Array.from({ length: 31 }, (_, i) => i + 1));
	assert.equal(altura(modelo.raiz), 5);
	assert.ok(modelo.nodos().every(n => n.factor === 0));
});

test('en un árbol de Fibonacci, quitar la hoja menos profunda encadena arreglos hasta la raíz', () => {
	const fibonacci = (k, desde) => {
		if (k <= 0) {
			return null;
		}
		const izq = fibonacci(k - 1, desde);
		const v = desde + contarNodos(izq);
		return { v, izq, der: fibonacci(k - 2, v + 1) };
	};
	const contarNodos = n => (n ? 1 + contarNodos(n.izq) + contarNodos(n.der) : 0);
	const porNiveles = raiz => {
		const cola = [raiz];
		for (const n of cola) {
			cola.push(...[n.izq, n.der].filter(Boolean));
		}
		return cola;
	};
	for (const [niveles, arreglos] of [[3, 1], [4, 1], [5, 2], [6, 2]]) {
		const nodos = porNiveles(fibonacci(niveles, 1));
		const sesion = sesionCon(nodos.map(n => n.v));
		assert.deepEqual(forma(sesion.modelo.raiz), forma(nodos[0]), 'por niveles no hace falta girar');
		sesion.ejecutar('eliminar', { valor: nodos.find(n => !n.izq && !n.der).v });
		assert.equal(contar(sesion.traza, 'caso.'), arreglos, `con ${niveles} niveles`);
		assert.equal(altura(sesion.modelo.raiz), niveles - 1, 'el árbol entero pierde un nivel');
	}
});

test('los repetidos se eliminan de uno en uno hasta vaciar el árbol', () => {
	const sesion = sesionCon([7, 7, 7, 7, 7]);
	for (let quedan = 4; quedan >= 0; quedan--) {
		sesion.ejecutar('eliminar', { valor: 7 });
		assert.deepEqual(sesion.modelo.valores(), Array(quedan).fill(7));
		revisarAnotado(sesion.modelo.raiz, null, `quedan ${quedan}`);
	}
	sesion.ejecutar('eliminar', { valor: 7 });
	assert.deepEqual(clavesDe(sesion), ['vacio']);
});
