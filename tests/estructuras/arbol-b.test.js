import test from 'node:test';
import assert from 'node:assert/strict';
import arbolB from '../../sitio/app/estructuras/multicamino/arbol-b/index.js';
import { MAXIMO_CLAVES } from '../../sitio/app/estructuras/multicamino/arbol-b/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const ORDENES = [3, 4, 5, 6];
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);

const sesionCon = (orden, valores = []) => {
	const sesion = new Sesion(arbolB, { variante: 'clasico', parametros: { orden } });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
};
const clavesDe = sesion => sesion.traza.map(c => c.clave);

/** El árbol como listas anidadas: [claves, hijos]. */
const forma = nodo => nodo && [nodo.claves.map(c => c.v), nodo.hijos.map(forma)];
const hoja = (...claves) => [claves, []];

/** Comprueba un árbol B mirándolo desde cero, sin usar nada del modelo. Devuelve su altura. */
function revisarArbol([claves, hijos], orden, contexto, esRaiz = true, desde = -Infinity, hasta = Infinity) {
	assert.ok(claves.length <= orden - 1, `${contexto}: un nodo tiene ${claves.length} claves`);
	assert.ok(claves.length >= (esRaiz ? 1 : Math.ceil(orden / 2) - 1), `${contexto}: un nodo tiene solo ${claves.length} claves`);
	const cotas = [desde, ...claves, hasta];
	cotas.slice(1).forEach((c, i) => assert.ok(cotas[i] < c, `${contexto}: ${c} está fuera de sitio`));
	if (hijos.length === 0) {
		return 1;
	}
	assert.equal(hijos.length, claves.length + 1, contexto);
	const alturas = new Set(hijos.map((h, i) => revisarArbol(h, orden, contexto, false, cotas[i], cotas[i + 1])));
	assert.equal(alturas.size, 1, `${contexto}: hay hojas a distinto nivel`);
	return 1 + [...alturas][0];
}

/** En qué nivel está un valor, buscándolo nodo por nodo. */
function nivelDe([claves, hijos], valor) {
	if (claves.includes(valor)) {
		return 1;
	}
	const niveles = hijos.map(h => nivelDe(h, valor)).filter(Boolean);
	return niveles.length ? 1 + niveles[0] : 0;
}

/** Inserción recursiva sobre listas. Devuelve [nodo] o, si se ha dividido, [izq, mediana, der]. */
function insertarEnListas([claves, hijos], valor, orden) {
	const i = claves.filter(c => c < valor).length;
	let nuevo = [[...claves.slice(0, i), valor, ...claves.slice(i)], hijos];
	if (hijos.length) {
		const [izq, mediana, der] = insertarEnListas(hijos[i], valor, orden);
		nuevo = mediana === undefined
			? [claves, [...hijos.slice(0, i), izq, ...hijos.slice(i + 1)]]
			: [[...claves.slice(0, i), mediana, ...claves.slice(i)], [...hijos.slice(0, i), izq, der, ...hijos.slice(i + 1)]];
	}
	if (nuevo[0].length < orden) {
		return [nuevo];
	}
	const k = Math.ceil(orden / 2) - 1;
	return [[nuevo[0].slice(0, k), nuevo[1].slice(0, k + 1)], nuevo[0][k], [nuevo[0].slice(k + 1), nuevo[1].slice(k + 1)]];
}

/**
 * Eliminación recursiva sobre listas. Devuelve el árbol sin el valor, que puede quedar
 * corto, y anota en leidos cada nodo que ha hecho falta mirar.
 */
function eliminarDeListas([claves, hijos], valor, orden, leidos) {
	leidos.push(claves);
	const i = claves.filter(c => c < valor).length;
	if (hijos.length === 0) {
		return hoja(...claves.filter(c => c !== valor));
	}
	const relevo = claves[i] === valor ? mayorDe(hijos[i]) : valor;
	const rama = eliminarDeListas(hijos[i], relevo, orden, leidos);
	return reponer([claves.map(c => (c === valor ? relevo : c)), hijos.with(i, rama)], i, orden, leidos);
}

const mayorDe = ([claves, hijos]) => (hijos.length ? mayorDe(hijos.at(-1)) : claves.at(-1));

/** Si al hijo i le falta una clave, se la presta un hermano o se une con él. */
function reponer([claves, hijos], i, orden, leidos) {
	const minimo = Math.ceil(orden / 2) - 1;
	if (hijos[i][0].length >= minimo) {
		return [claves, hijos];
	}
	const leLlega = k => {
		if (hijos[k]) { leidos.push(hijos[k][0]); }
		return hijos[k]?.[0].length > minimo;
	};
	if (leLlega(i - 1)) {
		const [[c, h], [d, g]] = [hijos[i - 1], hijos[i]];
		return [claves.with(i - 1, c.at(-1)), hijos.with(i - 1, [c.slice(0, -1), h.slice(0, -1)]).with(i, [[claves[i - 1], ...d], [...h.slice(-1), ...g]])];
	}
	if (leLlega(i + 1)) {
		const [[c, h], [d, g]] = [hijos[i], hijos[i + 1]];
		return [claves.with(i, d[0]), hijos.with(i, [[...c, claves[i]], [...h, ...g.slice(0, 1)]]).with(i + 1, [d.slice(1), g.slice(1)])];
	}
	const k = i > 0 ? i - 1 : 0;
	const [[c, h], [d, g]] = [hijos[k], hijos[k + 1]];
	return [claves.toSpliced(k, 1), hijos.toSpliced(k, 2, [[...c, claves[k], ...d], [...h, ...g]])];
}

test('guarda las mismas claves que un conjunto y nunca deja de ser un árbol B', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const esperado = new Set();
			let altura = 0;
			alAzar(arbolB, 'clasico', { semilla, operaciones: 80, parametros: { orden }, revisar(sesion, contexto, nombre, { valor }) {
				const { modelo, traza } = sesion;
				const claves = clavesDe(sesion);
				const cuenta = traza.at(-1).cuenta;
				const estaba = esperado.has(valor);
				const cabia = esperado.size < MAXIMO_CLAVES;
				if (nombre === 'insertar') {
					assert.equal(claves.includes('insertar.repetida'), estaba && cabia, contexto);
					if (cabia) { esperado.add(valor); }
				}
				if (nombre === 'eliminar') { esperado.delete(valor); }
				if (nombre === 'vaciar') { esperado.clear(); }
				if (nombre === 'buscar') {
					assert.equal(claves.at(-1), estaba ? 'buscar.si' : esperado.size ? 'buscar.no' : 'vacio', contexto);
				}
				if (nombre === 'recorrer' && esperado.size) {
					assert.deepEqual([...traza.at(-1).figura.piezas.values()].filter(p => p.clave.startsWith('salida/sd')).map(p => p.texto.replace('−', '-')).map(Number),
						[...esperado].sort((a, b) => a - b), contexto);
				}
				assert.deepEqual(modelo.valores(), [...esperado].sort((a, b) => a - b), contexto);

				const arbol = forma(modelo.raiz);
				const ahora = arbol ? revisarArbol(arbol, orden, contexto) : 0;
				if (nombre === 'buscar' && arbol) {
					assert.equal(cuenta.lecturas, estaba ? nivelDe(arbol, valor) : ahora, `${contexto}: lecturas`);
				}
				// Solo se gana o se pierde altura por la raíz.
				if (nombre === 'insertar') {
					assert.equal(ahora - altura, claves.includes('dividir.raiz') || claves.includes('insertar.primera') ? 1 : 0, contexto);
				}
				if (nombre === 'eliminar') {
					assert.equal(altura - ahora, claves.includes('padre.raizVacia') || claves.includes('eliminar.vacio') ? 1 : 0, contexto);
					assert.ok((cuenta.prestamos || 0) <= 1, `${contexto}: un préstamo tiene que cerrar el arreglo`);
				}
				altura = ahora;
				const minimo = Math.ceil(orden / 2);
				assert.ok(!arbol || ahora <= 1 + Math.log((esperado.size + 1) / 2) / Math.log(minimo) + 1e-9, `${contexto}: demasiado alto`);

				// Cada nodo tiene su página y no queda ninguna ocupada sin nodo.
				assert.deepEqual(new Set(modelo.paginas.filter(Boolean)), new Set(modelo.nodos()), contexto);
			} });
		}
	}
});

test('un árbol lleno se puede vaciar clave a clave, en cualquier orden', () => {
	const vistas = new Set();
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 53 + orden);
			const barajar = lista => lista.map(v => [azar.real(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
			const valores = barajar(Array.from({ length: MAXIMO_CLAVES }, (_, i) => i * 3));
			const sesion = sesionCon(orden, valores);
			const quedan = new Set(valores);
			sesion.ejecutar('insertar', { valor: 1 });
			assert.deepEqual(clavesDe(sesion), ['lleno']);
			assert.equal(sesion.modelo.valores().length, MAXIMO_CLAVES);
			for (const valor of barajar(valores)) {
				sesion.ejecutar('eliminar', { valor });
				quedan.delete(valor);
				clavesDe(sesion).forEach(c => vistas.add(c));
				const contexto = `orden ${orden}, semilla ${semilla}, al eliminar ${valor}`;
				assert.deepEqual(sesion.modelo.valores(), [...quedan].sort((a, b) => a - b), contexto);
				if (quedan.size) {
					revisarArbol(forma(sesion.modelo.raiz), orden, contexto);
				}
			}
			assert.equal(sesion.modelo.raiz, null);
			assert.ok(sesion.modelo.paginas.every(p => p === null));
		}
	}
	// Por el camino han salido todos los casos del borrado.
	const casos = Object.keys(arbolB.textos).filter(c => /^(quitar|relevo|prestar|fusion|padre)\./.test(c));
	assert.deepEqual(casos.filter(c => !vistas.has(c)), []);
});

test('insertar da la misma forma que la inserción recursiva de los libros', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 31 + orden);
			const sesion = sesionCon(orden);
			let esperado = null;
			const vistos = new Set();
			while (vistos.size < MAXIMO_CLAVES) {
				const valor = azar.entre(-99, 200);
				if (vistos.has(valor)) {
					continue;
				}
				vistos.add(valor);
				sesion.ejecutar('insertar', { valor });
				const partes = esperado ? insertarEnListas(esperado, valor, orden) : [hoja(valor)];
				esperado = partes.length === 1 ? partes[0] : [[partes[1]], [partes[0], partes[2]]];
				assert.deepEqual(forma(sesion.modelo.raiz), esperado, `orden ${orden}, semilla ${semilla}, al insertar ${valor}`);
			}
		}
	}
});

test('eliminar da la misma forma y lee los mismos nodos que la eliminación recursiva', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 97 + orden);
			const quedan = new Set(Array.from({ length: 40 }, () => azar.entre(-60, 60)).slice(0, MAXIMO_CLAVES));
			const sesion = sesionCon(orden, [...quedan]);
			while (quedan.size) {
				const valor = azar.elegir([...quedan]);
				quedan.delete(valor);
				const leidos = [];
				const [claves, hijos] = eliminarDeListas(forma(sesion.modelo.raiz), valor, orden, leidos);
				sesion.ejecutar('eliminar', { valor });
				const contexto = `orden ${orden}, semilla ${semilla}, al eliminar ${valor}`;
				assert.deepEqual(forma(sesion.modelo.raiz), claves.length ? [claves, hijos] : hijos[0] ?? null, contexto);
				assert.equal(sesion.traza.at(-1).cuenta.lecturas, leidos.length, `${contexto}: lecturas`);
			}
		}
	}
});

test('lo que se cuenta es cierto y cada pregunta tiene la respuesta correcta', () => {
	const numeros = dato => (dato.texto === 'vacío' ? [] : dato.texto.split(' · ').map(t => Number(t.replace('−', '-'))));
	const comprobar = {
		bajar({ clave, datos, respuesta }) {
			const claves = numeros(datos.nodo);
			const i = claves.filter(c => c < numeros(datos.valor)[0]).length;
			assert.equal(clave, `bajar.${i === 0 ? 'primero' : i === claves.length ? 'ultimo' : 'medio'}`);
			assert.equal(respuesta.correcta, i);
			assert.equal(respuesta.opciones.length, claves.length + 1);
		},
		dividir({ clave, datos, respuesta }, orden) {
			if (clave === 'dividir.mediana' || clave === 'dividir.dosCentros') {
				const claves = numeros(datos.nodo);
				assert.equal(claves.length, orden);
				assert.equal(clave === 'dividir.mediana', orden % 2 === 1);
				assert.equal(claves[Math.ceil(orden / 2) - 1], numeros(datos.mediana)[0]);
				assert.equal(respuesta.correcta, Math.ceil(orden / 2) - 1);
			}
			else if (clave !== 'dividir.raiz') {
				assert.equal(respuesta, clave === 'dividir.sube' ? 0 : 1);
				assert.equal(numeros(datos.padre).length === orden - 1, clave === 'dividir.sigue');
				assert.ok(Math.max(...numeros(datos.izquierda)) < numeros(datos.mediana)[0] && numeros(datos.mediana)[0] < Math.min(...numeros(datos.derecha)));
			}
		},
		insertar({ clave, datos, respuesta }, orden) {
			if (clave === 'insertar.cabe' || clave === 'insertar.desborda') {
				const caben = numeros(datos.hoja).length + 1 < orden;
				assert.equal(clave, caben ? 'insertar.cabe' : 'insertar.desborda');
				assert.equal(respuesta, caben ? 0 : 1);
				assert.ok(caben || Number(datos.n.texto) === orden);
			}
		},
		falta({ clave, datos, respuesta }, orden) {
			const falta = Number(datos.n.texto) < Math.ceil(orden / 2) - 1;
			assert.equal(clave.endsWith('.falta'), falta);
			assert.equal(respuesta, falta ? 1 : 0);
		},
		prestar({ clave, datos, respuesta }, orden) {
			if (clave === 'prestar.izquierda' || clave === 'prestar.derecha') {
				const hermano = numeros(datos.hermano);
				assert.ok(hermano.length > Math.ceil(orden / 2) - 1);
				assert.equal(numeros(datos.presta)[0], clave === 'prestar.izquierda' ? hermano.at(-1) : hermano[0]);
				assert.equal(respuesta, clave === 'prestar.izquierda' ? 0 : 1);
			}
		},
		fusion({ clave, datos, respuesta }, orden) {
			const minimo = Math.ceil(orden / 2) - 1;
			if (clave === 'fusion.ver') {
				assert.equal(numeros(datos.nodo).length, minimo - 1);
				assert.equal(numeros(datos.hermano).length, minimo);
				assert.equal(respuesta, 2);
			}
			else {
				assert.equal(numeros(datos.unido).length, 2 * minimo);
			}
		},
		padre({ clave, respuesta }) {
			assert.equal(respuesta, { 'padre.basta': 0, 'padre.raiz': 0, 'padre.falta': 1, 'padre.raizVacia': 2 }[clave]);
		}
	};
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolB, 'clasico', { semilla: semilla + 100, operaciones: 80, parametros: { orden }, revisar: ({ traza }, contexto) => traza.forEach((cuadro, i) => {
				const grupo = /^(quitar|relevo)\.(falta|basta)$/.test(cuadro.clave) ? 'falta' : cuadro.clave.split('.')[0];
				try {
					comprobar[grupo]?.(cuadro, orden);
				}
				catch (error) {
					error.message = `${contexto}, paso ${i + 1} (${cuadro.clave}): ${error.message}`;
					throw error;
				}
			}) });
		}
	}
});

test('el ejemplo clásico de orden 5 con letras', () => {
	const sesion = sesionCon(5, [...'CNGAHEKQMFWLTZDPRXYS'].map(l => l.charCodeAt(0)));
	const letras = ([claves, hijos]) => String.fromCharCode(...claves) + (hijos.length ? `(${hijos.map(letras).join(' ')})` : '');
	assert.equal(letras(forma(sesion.modelo.raiz)), 'M(DG(AC EF HKL) QT(NP RS WXYZ))');
});

test('cada caso del borrado deja el árbol que toca', () => {
	const casos = [
		{ orden: 5, valores: [10, 20, 30, 40, 50, 60], quitar: 40, claves: ['quitar.basta'], queda: [[30], [hoja(10, 20), hoja(50, 60)]] },
		{ orden: 5, valores: [10, 20, 30, 40, 50, 15], quitar: 40, claves: ['prestar.izquierda', 'prestar.gira'], queda: [[20], [hoja(10, 15), hoja(30, 50)]] },
		{ orden: 5, valores: [10, 20, 30, 40, 50, 60], quitar: 10, claves: ['prestar.derecha', 'prestar.gira'], queda: [[40], [hoja(20, 30), hoja(50, 60)]] },
		{ orden: 3, valores: [10, 20, 30, 40, 50, 60, 70, 5, 35], quitar: 30, claves: ['quitar.basta'], queda: [[40], [[[20], [hoja(5, 10), hoja(35)]], [[60], [hoja(50), hoja(70)]]]] },
		// Si pueden los dos hermanos, presta el izquierdo.
		{ orden: 5, valores: [10, 20, 30, 40, 50, 60, 70, 80, 15, 90], quitar: 50, claves: ['prestar.izquierda'], queda: [[20, 60], [hoja(10, 15), hoja(30, 40), hoja(70, 80, 90)]] },
		{ orden: 5, valores: [10, 20, 30, 40, 50], quitar: 50, claves: ['fusion.une', 'padre.raizVacia'], queda: hoja(10, 20, 30, 40) },
		{ orden: 5, valores: [10, 20, 30, 40, 50, 60, 70, 80], quitar: 10, claves: ['fusion.une', 'padre.raiz'], queda: [[60], [hoja(20, 30, 40, 50), hoja(70, 80)]] },
		{ orden: 5, valores: [10, 20, 30, 40, 50, 15], quitar: 30, claves: ['eliminar.interna', 'relevo.sube', 'relevo.basta'], queda: [[20], [hoja(10, 15), hoja(40, 50)]] },
		{ orden: 5, valores: [10, 20, 30, 40, 50], quitar: 30, claves: ['relevo.falta', 'fusion.une', 'padre.raizVacia'], queda: hoja(10, 20, 40, 50) },
		{ orden: 3, valores: [10, 20, 30, 40, 50, 60, 70, 80, 90], quitar: 10, claves: ['fusion.une', 'padre.falta', 'prestar.derecha', 'prestar.giraConHijo'], queda: [[60], [[[40], [hoja(20, 30), hoja(50)]], [[80], [hoja(70), hoja(90)]]]] },
		{ orden: 3, valores: [90, 80, 70, 60, 50, 40, 30, 20, 10], quitar: 90, claves: ['fusion.une', 'padre.falta', 'prestar.izquierda', 'prestar.giraConHijo'], queda: [[40], [[[20], [hoja(10), hoja(30)]], [[60], [hoja(50), hoja(70, 80)]]]] }
	];
	for (const { orden, valores, quitar, claves, queda } of casos) {
		const sesion = sesionCon(orden, valores);
		sesion.ejecutar('eliminar', { valor: quitar });
		const contexto = `orden ${orden}, sin ${quitar}`;
		assert.deepEqual(claves.filter(c => !clavesDe(sesion).includes(c)), [], contexto);
		assert.deepEqual(forma(sesion.modelo.raiz), queda, contexto);
	}
});

test('una división en cascada parte un nodo por nivel', () => {
	const sesion = sesionCon(4, [10, 20, 30, 40, 50, 60, 70, 80, 90]);
	sesion.ejecutar('insertar', { valor: 85 });
	assert.equal(sesion.traza.at(-1).cuenta.divisiones, 2);
	assert.deepEqual(forma(sesion.modelo.raiz), [[40], [[[20], [hoja(10), hoja(30)]], [[60, 80], [hoja(50), hoja(70), hoja(85, 90)]]]]);
});

test('una página que queda libre se vuelve a usar', () => {
	const sesion = sesionCon(5, [10, 20, 30, 40, 50]);
	assert.equal(sesion.modelo.paginas.length, 3);
	sesion.ejecutar('eliminar', { valor: 50 });
	assert.equal(sesion.modelo.paginas.filter(Boolean).length, 1);
	sesion.ejecutar('insertar', { valor: 50 });
	assert.equal(sesion.modelo.paginas.length, 3);
	sesion.ejecutar('vaciar');
	assert.deepEqual(sesion.modelo.paginas, [null, null, null]);
});
