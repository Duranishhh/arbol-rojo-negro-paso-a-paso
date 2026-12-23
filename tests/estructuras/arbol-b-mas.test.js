import test from 'node:test';
import assert from 'node:assert/strict';
import arbolBMas from '../../sitio/app/estructuras/multicamino/arbol-b-mas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const ORDENES = [3, 4, 5, 6];
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const ordenados = valores => [...valores].sort((a, b) => a - b);

const sesionCon = (orden, valores = []) => {
	const sesion = new Sesion(arbolBMas, { variante: 'clasico', parametros: { orden } });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
};
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const cuentaDe = sesion => sesion.traza.at(-1).cuenta;
const numeros = dato => (/^vac/.test(dato.texto) ? [] : dato.texto.split(' · ').map(t => Number(t.replace('−', '-'))));

/** El árbol como listas anidadas: [claves, hijos]. */
const forma = nodo => nodo && [nodo.claves.map(c => c.v), nodo.hijos.map(forma)];
const hoja = (...claves) => [claves, []];
const hojasDe = ([claves, hijos]) => (hijos.length ? hijos.flatMap(hojasDe) : [claves]);

/** Lo que se lee saltando de enlace en enlace desde la hoja de más a la izquierda. */
function leerFila(raiz) {
	let nodo = raiz;
	while (nodo.hijos.length) {
		nodo = nodo.hijos[0];
	}
	const fila = [];
	for (; nodo; nodo = nodo.sig) {
		fila.push(nodo.claves.map(c => c.v));
	}
	return fila;
}

/** Comprueba un árbol B+ mirándolo desde cero, sin usar nada del modelo. Devuelve su altura. */
function revisarArbol([claves, hijos], orden, contexto, esRaiz = true, desde = -Infinity, hasta = Infinity) {
	const minimo = esRaiz ? 1 : hijos.length ? Math.ceil(orden / 2) - 1 : Math.ceil((orden - 1) / 2);
	assert.ok(claves.length >= minimo && claves.length <= orden - 1, `${contexto}: un nodo tiene ${claves.length} claves`);
	claves.forEach((c, i) => assert.ok(c >= desde && c < hasta && (i === 0 || claves[i - 1] < c), `${contexto}: ${c} está fuera de sitio`));
	if (hijos.length === 0) {
		return 1;
	}
	assert.equal(hijos.length, claves.length + 1, contexto);
	const cotas = [desde, ...claves, hasta];
	const alturas = new Set(hijos.map((h, i) => revisarArbol(h, orden, contexto, false, cotas[i], cotas[i + 1])));
	assert.equal(alturas.size, 1, `${contexto}: hay hojas a distinto nivel`);
	return 1 + [...alturas][0];
}

/** Inserción recursiva sobre listas. Devuelve [nodo] o, si se ha dividido, [izq, señal, der]. */
function insertarEnListas([claves, hijos], valor, orden) {
	const k = orden >> 1;
	if (hijos.length === 0) {
		const todas = ordenados([...claves, valor]);
		return todas.length < orden ? [hoja(...todas)] : [hoja(...todas.slice(0, k)), todas[k], hoja(...todas.slice(k))];
	}
	const i = claves.filter(c => c <= valor).length;
	const [izq, senal, der] = insertarEnListas(hijos[i], valor, orden);
	if (senal === undefined) {
		return [[claves, hijos.with(i, izq)]];
	}
	const [c, h] = [claves.toSpliced(i, 0, senal), hijos.toSpliced(i, 1, izq, der)];
	return c.length < orden ? [[c, h]] : [[c.slice(0, k), h.slice(0, k + 1)], c[k], [c.slice(k + 1), h.slice(k + 1)]];
}

/** Eliminación recursiva sobre listas. El nodo que devuelve puede quedar corto: lo arregla su padre. */
function eliminarDeListas([claves, hijos], valor, orden) {
	if (hijos.length === 0) {
		return hoja(...claves.filter(c => c !== valor));
	}
	const i = claves.filter(c => c <= valor).length;
	return reponer([claves, hijos.with(i, eliminarDeListas(hijos[i], valor, orden))], i, orden);
}

function reponer([claves, hijos], i, orden) {
	const enHojas = hijos[i][1].length === 0 && hijos.every(h => h[1].length === 0);
	const minimo = enHojas ? Math.ceil((orden - 1) / 2) : Math.ceil(orden / 2) - 1;
	if (hijos[i][0].length >= minimo) {
		return [claves, hijos];
	}
	const sobra = k => hijos[k]?.[0].length > minimo;
	const s = sobra(i - 1) || (!sobra(i + 1) && i > 0) ? i - 1 : i;
	const [[c, h], [d, g]] = [hijos[s], hijos[s + 1]];
	// Entre hojas la señal no es una clave más; entre nodos de señales, sí.
	const [todas, ramas] = [enHojas ? [...c, ...d] : [...c, claves[s], ...d], [...h, ...g]];
	if (!sobra(i - 1) && !sobra(i + 1)) {
		return [claves.toSpliced(s, 1), hijos.toSpliced(s, 2, [todas, ramas])];
	}
	const k = s === i ? c.length + 1 : c.length - 1;
	const partes = enHojas ? [todas[k], hoja(...todas.slice(0, k)), hoja(...todas.slice(k))] : [todas[k], [todas.slice(0, k), ramas.slice(0, k + 1)], [todas.slice(k + 1), ramas.slice(k + 1)]];
	return [claves.with(s, partes[0]), hijos.toSpliced(s, 2, partes[1], partes[2])];
}

test('guarda las mismas claves que un conjunto y nunca deja de ser un árbol B+', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const esperado = new Set();
			alAzar(arbolBMas, 'clasico', { semilla, operaciones: 80, parametros: { orden }, revisar(sesion, contexto, nombre, { valor, desde, hasta }) {
				const { raiz } = sesion.modelo;
				const claves = clavesDe(sesion);
				const estaba = esperado.has(valor);
				if (nombre === 'insertar') {
					const cabia = esperado.size < 4 * orden;
					assert.equal(claves.includes('insertar.repetida'), estaba && cabia, contexto);
					assert.equal(claves[0] === 'lleno', !cabia, contexto);
					if (cabia) { esperado.add(valor); }
				}
				if (nombre === 'eliminar') { esperado.delete(valor); }
				if (nombre === 'vaciar') { esperado.clear(); }
				if (!raiz) {
					assert.equal(esperado.size, 0, contexto);
					return;
				}
				const arbol = forma(raiz);
				const altura = revisarArbol(arbol, orden, contexto);
				assert.deepEqual(hojasDe(arbol).flat(), ordenados(esperado), contexto);
				assert.deepEqual(leerFila(raiz), hojasDe(arbol), `${contexto}: la fila de hojas no es la del árbol`);
				assert.equal(sesion.modelo.senales().length, hojasDe(arbol).length - 1, `${contexto}: tiene que haber una señal menos que hojas`);
				if (nombre === 'buscar') {
					assert.equal(claves.at(-1) === 'buscar.si', estaba, contexto);
					assert.equal(cuentaDe(sesion).lecturas, altura, `${contexto}: siempre se lee hasta la hoja`);
				}
				if (nombre === 'tramo') {
					const enElTramo = ordenados(esperado).filter(v => v >= desde && v <= hasta);
					const salida = [...sesion.traza.at(-1).figura.piezas.values()].filter(p => p.clave.startsWith('salida/sd')).map(p => Number(p.texto));
					assert.deepEqual(salida, enElTramo, contexto);
					// Una bajada y, después, solo hojas seguidas: hasta la primera que alcanza el final.
					const todas = hojasDe(arbol);
					const primera = todas.findLastIndex((h, i) => i === 0 || arbolLlega(arbol, desde).includes(h));
					const ultima = todas.findIndex((h, i) => i >= primera && (h.at(-1) >= hasta || i === todas.length - 1));
					assert.equal(cuentaDe(sesion).lecturas, altura + ultima - primera, `${contexto}: lecturas`);
				}
			} });
		}
	}
});

/** La hoja a la que llevan las señales, dentro de una lista. */
const arbolLlega = ([claves, hijos], valor, propia = [claves]) => (hijos.length ? arbolLlega(hijos[claves.filter(c => c <= valor).length], valor) : propia);

test('insertar da la misma forma que la inserción recursiva de los libros', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 31 + orden);
			const sesion = sesionCon(orden);
			const vistos = new Set();
			let esperado = null;
			while (vistos.size < 4 * orden) {
				const valor = azar.entre(-99, 200);
				if (!vistos.has(valor)) {
					vistos.add(valor);
					sesion.ejecutar('insertar', { valor });
					const partes = esperado ? insertarEnListas(esperado, valor, orden) : [hoja(valor)];
					esperado = partes.length === 1 ? partes[0] : [[partes[1]], [partes[0], partes[2]]];
					assert.deepEqual(forma(sesion.modelo.raiz), esperado, `orden ${orden}, semilla ${semilla}, al insertar ${valor}`);
				}
			}
		}
	}
});

test('eliminar da la misma forma que la eliminación recursiva, hasta dejarlo vacío', () => {
	const vistas = new Set();
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 97 + orden);
			const quedan = new Set(Array.from({ length: 60 }, () => azar.entre(-60, 60)).slice(0, 4 * orden));
			const sesion = sesionCon(orden, [...quedan]);
			while (quedan.size) {
				const valor = azar.elegir([...quedan]);
				quedan.delete(valor);
				const [claves, hijos] = eliminarDeListas(forma(sesion.modelo.raiz), valor, orden);
				sesion.ejecutar('eliminar', { valor });
				clavesDe(sesion).forEach(c => vistas.add(c));
				const contexto = `orden ${orden}, semilla ${semilla}, al eliminar ${valor}`;
				assert.deepEqual(forma(sesion.modelo.raiz), claves.length ? [claves, hijos] : hijos[0] ?? null, contexto);
				if (quedan.size) {
					assert.deepEqual(leerFila(sesion.modelo.raiz).flat(), ordenados(quedan), contexto);
				}
			}
			assert.equal(sesion.modelo.raiz, null);
		}
	}
	// Por el camino han salido todos los casos del borrado.
	const casos = Object.keys(arbolBMas.textos).filter(c => /^(quitar|prestar|unir|girar|juntar|padre)\./.test(c));
	assert.deepEqual(casos.filter(c => !vistas.has(c)), []);
});

test('el ejemplo de Ramakrishnan y Gehrke, paso por paso', () => {
	const libro = arbolBMas.variantes.clasico.escenarios.find(e => e.titulo === 'El ejemplo de los libros');
	const sesion = new Sesion(arbolBMas, { variante: 'clasico', parametros: libro.parametros });
	sesion.ejecutarVarias(libro.preparar, Infinity);
	const [A, B] = [hoja(14, 16), hoja(33, 34, 38, 39)];
	assert.deepEqual(forma(sesion.modelo.raiz), [[13, 17, 24, 30], [hoja(2, 3, 5, 7), A, hoja(19, 20, 22), hoja(24, 27, 29), B]]);

	sesion.ejecutar('insertar', { valor: 8 });
	const izquierda = [[5, 13], [hoja(2, 3), hoja(5, 7, 8), A]];
	assert.deepEqual(forma(sesion.modelo.raiz), [[17], [izquierda, [[24, 30], [hoja(19, 20, 22), hoja(24, 27, 29), B]]]]);
	assert.ok(clavesDe(sesion).includes('copia.desborda') && clavesDe(sesion).includes('sube.raiz'));

	sesion.ejecutar('eliminar', { valor: 19 });
	sesion.ejecutar('eliminar', { valor: 20 });
	assert.deepEqual(forma(sesion.modelo.raiz), [[17], [izquierda, [[27, 30], [hoja(22, 24), hoja(27, 29), B]]]]);

	sesion.ejecutar('eliminar', { valor: 24 });
	assert.deepEqual(forma(sesion.modelo.raiz), [[5, 13, 17, 30], [hoja(2, 3), hoja(5, 7, 8), A, hoja(22, 27, 29), B]]);
});

test('al dividir, una hoja copia y un nodo de señales sube', () => {
	const sesion = sesionCon(4, [10, 20, 30, 40, 50, 60, 70, 80, 45, 35]);
	const nivel = (nodo, k) => (k === 0 ? nodo.claves.map(c => c.v) : nodo.hijos.flatMap(h => nivel(h, k - 1)));
	const { raiz } = sesion.modelo;
	assert.deepEqual(nivel(raiz, 0), [50]);
	assert.deepEqual(nivel(raiz, 1), [30, 40, 70], 'el 50 subió y no dejó copia');
	assert.ok(nivel(raiz, 2).includes(40), 'el 40 se copió: sigue siendo un dato');
	assert.ok(nivel(raiz, 2).includes(50), 'el dato 50 no se ha movido de su hoja');
});

test('mientras se divide una hoja, los enlaces dibujados nunca pierden el resto de la fila', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolBMas, 'clasico', { semilla: semilla + 40, operaciones: 60, parametros: { orden }, revisar({ traza }, contexto) {
				const enlaces = cuadro => new Map([...cuadro.figura.piezas.values()].filter(p => p.tipo === 'arista' && p.clave.endsWith('.sig')).map(p => [p.de, p.a]));
				traza.forEach((cuadro, i) => {
					if (cuadro.clave !== 'hoja.enlaza') {
						return;
					}
					const [antes, parte, ahora] = [traza[i - 2], traza[i - 1], cuadro].map(enlaces);
					const [vieja, nueva] = [cuadro.datos.hoja.id, cuadro.datos.nueva.id];
					assert.equal(parte.get(vieja), antes.get(vieja), `${contexto}: primero solo cambia la nueva`);
					assert.equal(parte.get(nueva), antes.get(vieja), `${contexto}: la nueva apunta a la que seguía`);
					assert.equal(ahora.get(vieja), nueva, contexto);
					assert.equal(ahora.get(nueva), antes.get(vieja), contexto);
					// Todavía no cuelga de nadie.
					assert.ok(![...cuadro.figura.piezas.values()].some(p => p.tipo === 'arista' && p.a === nueva && !p.clave.endsWith('.sig')), contexto);
				});
			} });
		}
	}
});

test('una señal puede quedarse sin su dato, y buscarlo dice la verdad', () => {
	const sesion = sesionCon(4, [10, 20, 30, 40, 50, 60, 70, 80, 45]);
	sesion.ejecutar('eliminar', { valor: 30 });
	assert.equal(clavesDe(sesion).at(-1), 'eliminar.quedaSenal');
	assert.deepEqual(forma(sesion.modelo.raiz)[0], [30, 50, 70]);
	sesion.ejecutar('buscar', { valor: 30 });
	assert.deepEqual(clavesDe(sesion), ['bajar.igual', 'buscar.soloSenal']);
	sesion.ejecutar('insertar', { valor: 30 });
	assert.deepEqual(forma(sesion.modelo.raiz)[1][1], hoja(30, 40, 45), 'si vuelve, vuelve a la derecha de su señal');
});

test('lo que se cuenta es cierto y cada pregunta tiene la respuesta correcta', () => {
	const comprobar = {
		bajar({ clave, datos, respuesta }) {
			const [claves, valor] = [numeros(datos.nodo), numeros(datos.valor)[0]];
			const i = claves.filter(c => c <= valor).length;
			assert.equal(clave, `bajar.${claves.includes(valor) ? 'igual' : i === 0 ? 'primero' : i === claves.length ? 'ultimo' : 'medio'}`);
			assert.equal(respuesta.correcta, i);
			assert.equal(respuesta.opciones.length, claves.length + 1 + (claves.includes(valor) ? 1 : 0));
		},
		insertar({ clave, datos, respuesta, figura }, orden) {
			if (/^insertar\.(cabe|cabeRaiz|desborda)$/.test(clave)) {
				const caben = numeros(datos.hoja).length + 1 < orden;
				const haySenales = [...figura.piezas.values()].some(p => p.clave === 'senales');
				assert.equal(clave, !caben ? 'insertar.desborda' : haySenales ? 'insertar.cabe' : 'insertar.cabeRaiz');
				assert.equal(respuesta, caben ? 0 : 1);
			}
		},
		copia({ clave, datos }, orden) {
			assert.equal(numeros(datos.senal)[0], numeros(datos.derecha)[0], 'la copia es la primera de la hoja nueva');
			if (clave !== 'copia.raiz') {
				assert.equal(numeros(datos.padre).length === orden - 1, clave === 'copia.desborda');
			}
		},
		sube({ clave, datos }, orden) {
			assert.ok(!numeros(datos.derecha).includes(numeros(datos.senal)[0]) && !numeros(datos.izquierda).includes(numeros(datos.senal)[0]), 'la señal no se queda en ninguna mitad');
			if (clave !== 'sube.raiz') {
				assert.equal(numeros(datos.padre).length === orden - 1, clave === 'sube.desborda');
			}
		},
		quitar({ clave, datos, respuesta }, orden) {
			if (clave !== 'quitar.raiz') {
				const falta = Number(datos.n.texto) < Math.ceil((orden - 1) / 2);
				assert.equal(clave, falta ? 'quitar.falta' : 'quitar.basta');
				assert.equal(respuesta, falta ? 1 : 0);
			}
		},
		prestar({ clave, datos, respuesta }, orden) {
			if (clave === 'prestar.izquierda' || clave === 'prestar.derecha') {
				assert.ok(numeros(datos.hermana).length > Math.ceil((orden - 1) / 2));
				assert.equal(numeros(datos.presta)[0], numeros(datos.hermana).at(clave === 'prestar.izquierda' ? -1 : 0));
				assert.equal(respuesta, clave === 'prestar.izquierda' ? 0 : 1);
			}
			if (clave === 'prestar.senal') {
				assert.equal(numeros(datos.senal)[0], numeros(datos.derecha)[0]);
			}
		},
		tramo({ clave, datos }) {
			const [hasta, ultima] = [datos.hasta, datos.ultima].map(d => d && numeros(d)[0]);
			if (clave === 'tramo.sigue' || clave === 'tramo.sePasa') {
				assert.ok(ultima < hasta);
				assert.equal(clave === 'tramo.sePasa', numeros(datos.hoja)[0] > hasta);
			}
			if (clave === 'tramo.fin') {
				assert.ok(ultima >= hasta);
			}
		}
	};
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolBMas, 'clasico', { semilla: semilla + 100, operaciones: 80, parametros: { orden }, revisar: ({ traza }, contexto) => traza.forEach((cuadro, i) => {
				try {
					comprobar[cuadro.clave.split('.')[0]]?.(cuadro, orden);
				}
				catch (error) {
					error.message = `${contexto}, paso ${i + 1} (${cuadro.clave}): ${error.message}`;
					throw error;
				}
			}) });
		}
	}
});
