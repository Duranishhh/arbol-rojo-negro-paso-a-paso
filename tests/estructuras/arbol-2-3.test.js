import test from 'node:test';
import assert from 'node:assert/strict';
import arbol23 from '../../sitio/app/estructuras/multicamino/arbol-2-3/index.js';
import { MAXIMO_CLAVES } from '../../sitio/app/estructuras/multicamino/arbol-2-3/modelo.js';
import { alturaDe, caminoHasta, corrienteCon } from '../../sitio/app/estructuras/multicamino/arbol-2-3/corriente.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = Array.from({ length: 30 }, (_, i) => i + 1);

const sesionCon = (valores = []) => {
	const sesion = new Sesion(arbol23, { variante: 'clasico' });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
};
const pasosDe = sesion => sesion.traza.map(c => c.clave);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const barajar = (azar, lista) => lista.map(v => [azar.real(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** El árbol como listas anidadas: [claves, hijos]. */
const forma = nodo => nodo && [nodo.claves.map(c => c.v), nodo.hijos.map(forma)];
const hoja = (...claves) => [claves, []];

/** Comprueba un árbol 2-3 mirándolo desde cero. Devuelve su altura. */
function revisarArbol([claves, hijos], contexto, desde = -Infinity, hasta = Infinity) {
	assert.ok(claves.length === 1 || claves.length === 2, `${contexto}: un nodo tiene ${claves.length} claves`);
	const cotas = [desde, ...claves, hasta];
	cotas.slice(1).forEach((c, i) => assert.ok(cotas[i] < c, `${contexto}: ${c} está fuera de sitio`));
	if (hijos.length === 0) {
		return 1;
	}
	assert.equal(hijos.length, claves.length + 1, contexto);
	const alturas = new Set(hijos.map((h, i) => revisarArbol(h, contexto, cotas[i], cotas[i + 1])));
	assert.equal(alturas.size, 1, `${contexto}: hay hojas a distinto nivel`);
	return 1 + [...alturas][0];
}

// ---- Una versión recursiva, sobre listas, para comparar la forma --------------

/** Devuelve [nodo] o, si se ha partido, [izquierda, mediana, derecha]. */
function meter([claves, hijos], valor) {
	const i = claves.filter(c => c < valor).length;
	let nuevo = [claves.toSpliced(i, 0, valor), hijos];
	if (hijos.length) {
		const [izq, mediana, der] = meter(hijos[i], valor);
		nuevo = mediana === undefined ? [claves, hijos.with(i, izq)] : [claves.toSpliced(i, 0, mediana), hijos.toSpliced(i, 1, izq, der)];
	}
	const [c, h] = nuevo;
	return c.length < 3 ? [nuevo] : [[[c[0]], h.slice(0, 2)], c[1], [[c[2]], h.slice(2)]];
}

const conValor = (arbol, valor) => {
	const [izq, mediana, der] = meter(arbol, valor);
	return mediana === undefined ? izq : [[mediana], [izq, der]];
};

/** Quita un valor. El árbol que devuelve puede tener la raíz sin claves. */
function sacar([claves, hijos], valor) {
	if (hijos.length === 0) {
		return hoja(...claves.filter(c => c !== valor));
	}
	const k = claves.indexOf(valor);
	if (k < 0) {
		const i = claves.filter(c => c < valor).length;
		return reponer(claves, hijos.with(i, sacar(hijos[i], valor)), i);
	}
	const relevo = menorDe(hijos[k + 1]);
	return reponer(claves.with(k, relevo), hijos.with(k + 1, sacar(hijos[k + 1], relevo)), k + 1);
}

const menorDe = ([claves, hijos]) => (hijos.length ? menorDe(hijos[0]) : claves[0]);

/** Si el hijo i se ha quedado sin claves, pide prestado a la izquierda, a la derecha o se une. */
function reponer(claves, hijos, i) {
	if (hijos[i][0].length > 0) {
		return [claves, hijos];
	}
	const suyos = hijos[i][1];
	if (hijos[i - 1]?.[0].length === 2) {
		const [[a, b], nietos] = hijos[i - 1];
		return [claves.with(i - 1, b), hijos.toSpliced(i - 1, 2, [[a], nietos.slice(0, 2)], [[claves[i - 1]], [...nietos.slice(2), ...suyos]])];
	}
	if (hijos[i + 1]?.[0].length === 2) {
		const [[a, b], nietos] = hijos[i + 1];
		return [claves.with(i, a), hijos.toSpliced(i, 2, [[claves[i]], [...suyos, ...nietos.slice(0, 1)]], [[b], nietos.slice(1)])];
	}
	const s = Math.max(0, i - 1);
	const [izq, der] = [hijos[s], hijos[s + 1]];
	return [claves.toSpliced(s, 1), hijos.toSpliced(s, 2, [[...izq[0], claves[s], ...der[0]], [...izq[1], ...der[1]]])];
}

const sinValor = (arbol, valor) => {
	const [claves, hijos] = sacar(arbol, valor);
	return claves.length ? [claves, hijos] : hijos[0] ?? null;
};

// ---- Pruebas --------------------------------------------------------------------

test('se comporta como un conjunto, tiene la forma de los libros y nunca se tuerce', () => {
	const vistos = new Set();
	for (const semilla of SEMILLAS) {
		const esperado = new Set();
		let arbol = null;
		let altura = 0;
		alAzar(arbol23, 'clasico', { semilla, operaciones: 90, revisar(sesion, contexto, nombre, { valor }) {
			const { modelo, traza } = sesion;
			const pasos = pasosDe(sesion);
			pasos.forEach(p => vistos.add(p));
			const estaba = esperado.has(valor);
			if (nombre === 'insertar') {
				const cabia = esperado.size < MAXIMO_CLAVES;
				assert.equal(pasos.at(-1) === 'lleno', !cabia, contexto);
				assert.equal(pasos.at(-1) === 'insertar.repetida', estaba && cabia, contexto);
				if (cabia && !estaba) {
					esperado.add(valor);
					arbol = arbol ? conValor(arbol, valor) : hoja(valor);
				}
			}
			if (nombre === 'eliminar' && esperado.delete(valor)) {
				arbol = sinValor(arbol, valor);
			}
			if (nombre === 'vaciar') {
				esperado.clear();
				arbol = null;
			}
			if (nombre === 'buscar') {
				assert.equal(pasos.at(-1), estaba ? 'buscar.si' : esperado.size ? 'buscar.no' : 'vacio', contexto);
			}
			if (nombre === 'recorrer' && esperado.size) {
				const salida = [...traza.at(-1).figura.piezas.values()].filter(p => p.clave.startsWith('salida/sd')).map(p => Number(p.texto));
				assert.deepEqual(salida, ordenados(esperado), contexto);
			}
			assert.deepEqual(modelo.valores(), ordenados(esperado), contexto);
			assert.deepEqual(forma(modelo.raiz), arbol, contexto);

			const ahora = arbol ? revisarArbol(forma(modelo.raiz), contexto) : 0;
			assert.equal(ahora, modelo.altura(), contexto);
			assert.ok(2 ** ahora - 1 <= esperado.size && esperado.size <= 3 ** ahora - 1, `${contexto}: ${ahora} niveles para ${esperado.size} claves`);
			modelo.nodos().forEach(n => n.hijos.forEach(h => assert.equal(h.padre, n, `${contexto}: un hijo no conoce a su padre`)));
			assert.equal(modelo.raiz?.padre ?? null, null, contexto);

			// Los niveles solo aparecen y desaparecen por la raíz.
			if (nombre === 'insertar') {
				assert.equal(ahora - altura, pasos.includes('dividir.raiz') || pasos.includes('insertar.primera') ? 1 : 0, contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(altura - ahora, pasos.includes('raiz.fuera') || pasos.includes('eliminar.vacio') ? 1 : 0, contexto);
				assert.ok((traza.at(-1).cuenta.prestamos || 0) <= 1, `${contexto}: un préstamo tiene que cerrar el arreglo`);
			}
			altura = ahora;
		} });
	}
	const faltan = Object.keys(arbol23.textos).filter(c => c !== 'lleno' && !vistos.has(c));
	assert.deepEqual(faltan, [], 'el azar no ha llegado a todos los casos');
});

test('un árbol lleno se vacía clave a clave, en cualquier orden', () => {
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 53);
		const valores = barajar(azar, Array.from({ length: MAXIMO_CLAVES }, (_, i) => i * 3 - 20));
		const sesion = sesionCon(valores);
		sesion.ejecutar('insertar', { valor: 500 });
		assert.deepEqual(pasosDe(sesion), ['lleno']);
		const quedan = new Set(valores);
		for (const valor of barajar(azar, valores)) {
			sesion.ejecutar('eliminar', { valor });
			quedan.delete(valor);
			assert.deepEqual(sesion.modelo.valores(), ordenados(quedan), `semilla ${semilla}, al eliminar ${valor}`);
			if (quedan.size) {
				revisarArbol(forma(sesion.modelo.raiz), `semilla ${semilla}, al eliminar ${valor}`);
			}
		}
		assert.equal(sesion.modelo.raiz, null);
	}
});

test('cada caso deja el árbol que toca', () => {
	const casos = [
		{ inicial: [20], accion: ['insertar', 10], pasos: ['insertar.cabe'], queda: hoja(10, 20) },
		{ inicial: [10, 20], accion: ['insertar', 30], pasos: ['insertar.desborda', 'dividir.raiz'], queda: [[20], [hoja(10), hoja(30)]] },
		{ inicial: [10, 30, 60, 40, 80, 20, 50, 70], accion: ['insertar', 45], pasos: ['dividir.sigue', 'dividir.raiz'], queda: [[45], [[[30], [hoja(10, 20), hoja(40)]], [[60], [hoja(50), hoja(70, 80)]]]] },
		{ inicial: [10, 30, 60, 40, 80, 20], accion: ['eliminar', 40], pasos: ['prestar.izquierda', 'prestar.gira'], queda: [[20, 60], [hoja(10), hoja(30), hoja(80)]] },
		// Si pueden prestar los dos hermanos, lo hace el izquierdo.
		{ inicial: [10, 30, 60, 40, 80, 20, 70], accion: ['eliminar', 40], pasos: ['prestar.izquierda'], queda: [[20, 60], [hoja(10), hoja(30), hoja(70, 80)]] },
		{ inicial: [10, 30, 60, 40, 80, 70], accion: ['eliminar', 40], pasos: ['prestar.derecha', 'prestar.gira'], queda: [[30, 70], [hoja(10), hoja(60), hoja(80)]] },
		{ inicial: [10, 30, 60, 40, 80], accion: ['eliminar', 40], pasos: ['fusion.une', 'padre.basta'], queda: [[60], [hoja(10, 30), hoja(80)]] },
		{ inicial: [10, 20, 30], accion: ['eliminar', 10], pasos: ['fusion.une', 'padre.raiz', 'raiz.fuera'], queda: hoja(20, 30) },
		{ inicial: [10, 20, 30, 40, 50, 60, 70], accion: ['eliminar', 40], pasos: ['eliminar.interna', 'relevo.baja', 'relevo.sube', 'padre.hueco', 'fusion.uneConHijos', 'raiz.fuera'], queda: [[20, 50], [hoja(10), hoja(30), hoja(60, 70)]] },
		{ inicial: [10, 20, 30, 40, 50, 60, 70, 80, 90], accion: ['eliminar', 10], pasos: ['padre.hueco', 'prestar.derecha', 'prestar.giraConHijo'], queda: [[60], [[[40], [hoja(20, 30), hoja(50)]], [[80], [hoja(70), hoja(90)]]]] }
	];
	for (const { inicial, accion: [nombre, valor], pasos, queda } of casos) {
		const sesion = sesionCon(inicial);
		sesion.ejecutar(nombre, { valor });
		const contexto = `${inicial.join(' ')}, ${nombre} ${valor}`;
		assert.deepEqual(pasos.filter(p => !pasosDe(sesion).includes(p)), [], contexto);
		assert.deepEqual(forma(sesion.modelo.raiz), queda, contexto);
	}
});

test('el árbol corriente con el que se compara es el que daría insertar sin arreglar nada', () => {
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 17);
		const valores = barajar(azar, Array.from({ length: 18 }, (_, i) => i * 2));
		const { modelo } = sesionCon(valores);
		// Referencia: un valor es antepasado de otro si llegó antes que todos los que hay entre los dos.
		const llegada = new Map(valores.map((v, i) => [v, i]));
		const antepasados = v => valores.filter(a => a !== v && valores.filter(x => x >= Math.min(a, v) && x <= Math.max(a, v)).every(x => llegada.get(a) <= llegada.get(x)));
		const raiz = corrienteCon(modelo.enOrden());
		valores.forEach(v => assert.deepEqual(ordenados(caminoHasta(raiz, v).map(n => n.v)), ordenados([...antepasados(v), v]), `semilla ${semilla}, ${v}`));
	}
	const enFila = sesionCon([1, 2, 3, 4, 5, 6, 7]);
	assert.equal(alturaDe(corrienteCon(enFila.modelo.enOrden())), 7);
	assert.equal(enFila.modelo.altura(), 3);
});

test('en cada paso están todas las claves, una sola vez y con la misma identidad', () => {
	for (const semilla of SEMILLAS) {
		const ids = new Map();
		alAzar(arbol23, 'clasico', { semilla: semilla + 100, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, { valor }) {
			const antes = new Map(ids);
			ids.clear();
			modelo.enOrden().forEach(c => ids.set(c.v, c.id));
			for (const [v, id] of ids) {
				assert.equal(id, antes.get(v) ?? id, `${contexto}: ${v} ha cambiado de identidad`);
			}
			if (nombre !== 'insertar' && nombre !== 'eliminar') {
				return;
			}
			// A mitad de la operación solo puede faltar la clave que entra o la que sale.
			const fijas = [...ids.values()].filter(id => id !== ids.get(valor));
			const deLaOperacion = [antes.get(valor), ids.get(valor)];
			for (const { clave, figura } of traza) {
				const dibujadas = [...figura.piezas.keys()].filter(k => /^d\d+$/.test(k) && !deLaOperacion.includes(k));
				assert.deepEqual(dibujadas.sort(), [...fijas].sort(), `${contexto}, ${clave}`);
			}
		} });
	}
});

test('buscar visita un nodo por nivel y compara solo lo necesario', () => {
	/** [visitas, comparaciones] contadas aparte, clave a clave. */
	const contar = ([claves, hijos], valor) => {
		const hasta = claves.findIndex(c => c >= valor);
		const comparaciones = hasta < 0 ? claves.length : hasta + 1;
		if (claves[hasta] === valor || hijos.length === 0) {
			return [1, comparaciones];
		}
		const [v, c] = contar(hijos[hasta < 0 ? claves.length : hasta], valor);
		return [v + 1, c + comparaciones];
	};
	for (const semilla of SEMILLAS) {
		const sesion = sesionCon(barajar(crearAzar(semilla * 7), Array.from({ length: 20 }, (_, i) => i * 2)));
		for (let valor = -1; valor <= 40; valor++) {
			sesion.ejecutar('buscar', { valor });
			const { cuenta, datos } = sesion.traza.at(-1);
			assert.deepEqual([cuenta.visitas, cuenta.comparaciones], contar(forma(sesion.modelo.raiz), valor), `semilla ${semilla}, ${valor}`);
			assert.equal(Number(datos.visitas.texto), cuenta.visitas);
		}
	}
});

test('no se pregunta por la clave de relevo si dos respuestas coinciden', () => {
	const preguntaAlEliminar = (valores, valor) => {
		const sesion = sesionCon(valores);
		sesion.ejecutar('eliminar', { valor });
		return sesion.traza.find(c => c.clave === 'eliminar.interna').respuesta;
	};
	assert.equal(preguntaAlEliminar([10, 20, 30], 20), undefined);
	assert.equal(preguntaAlEliminar([10, 20, 30, 40], 20), 0);
});

test('vaciar un árbol vacío no dice que se quiten claves', () => {
	const sesion = sesionCon([5]);
	sesion.ejecutar('vaciar');
	assert.deepEqual(pasosDe(sesion), ['vaciar']);
	sesion.ejecutar('vaciar');
	assert.deepEqual(pasosDe(sesion), ['vacio']);
});
