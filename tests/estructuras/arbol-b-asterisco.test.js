import test from 'node:test';
import assert from 'node:assert/strict';
import arbolBAsterisco from '../../sitio/app/estructuras/multicamino/arbol-b-asterisco/index.js';
import { ArbolBAsterisco, MAXIMO_CLAVES, dondeCortar } from '../../sitio/app/estructuras/multicamino/arbol-b-asterisco/modelo.js';
import { arbolB } from '../../sitio/app/estructuras/multicamino/arbol-b-asterisco/comparado.js';
import { ArbolB, MAXIMO_CLAVES as TOPE_B } from '../../sitio/app/estructuras/multicamino/arbol-b/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const ORDENES = [4, 5, 6, 7];
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const ordenados = valores => [...valores].sort((a, b) => a - b);
const decenas = n => Array.from({ length: n }, (_, i) => 10 * (i + 1));

const sesionCon = (orden, valores = []) => {
	const sesion = new Sesion(arbolBAsterisco, { variante: 'clasico', parametros: { orden } });
	valores.forEach(valor => sesion.ejecutar('insertar', { valor }));
	return sesion;
};
/** Un árbol sin dibujo, para las pruebas largas. alPaso recibe la clave de cada paso. */
function arbolSuelto(Modelo, orden, valores = [], alPaso = () => {}) {
	const modelo = new Modelo();
	modelo.crear({ orden });
	modelo.grabador = { pasos: -Infinity, alPaso };
	valores.forEach(valor => modelo.insertar({ valor }));
	return modelo;
}
const clavesDe = sesion => sesion.traza.map(c => c.clave);
const numeros = dato => (dato.texto === 'vacío' ? [] : dato.texto.split(' · ').map(t => Number(t.replace('−', '-'))));

/** El árbol como listas anidadas: [claves, hijos]. */
const forma = nodo => nodo && [nodo.claves.map(c => c.v ?? c), nodo.hijos.map(forma)];
const hoja = (...claves) => [claves, []];
const contar = ([, hijos]) => 1 + hijos.reduce((suma, h) => suma + contar(h), 0);
const recorrer = ([claves, hijos]) => (hijos.length ? hijos.flatMap((h, i) => [...recorrer(h), ...claves.slice(i, i + 1)]) : claves);

/** Las condiciones de Knuth, comprobadas desde cero. Devuelve la altura. */
function revisarArbol([claves, hijos], orden, contexto, esRaiz = true, desde = -Infinity, hasta = Infinity) {
	const menosHijos = esRaiz ? 2 : Math.ceil((2 * orden - 1) / 3);
	const masHijos = esRaiz ? 2 * Math.floor((2 * orden - 2) / 3) + 1 : orden;
	assert.ok(claves.length + 1 >= menosHijos && claves.length + 1 <= masHijos, `${contexto}: un nodo tiene ${claves.length} claves`);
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

// ---- Referencia recursiva sobre listas --------------------------------------
// Baja, cambia la hoja y, al volver, cada padre arregla al hijo que se ha salido
// de los límites. Todo son listas nuevas: nada se comparte con el modelo.

function cambiar([claves, hijos], valor, orden, entra) {
	const i = claves.filter(c => c < valor).length;
	if (hijos.length === 0) {
		return hoja(...(entra ? claves.toSpliced(i, 0, valor) : claves.filter(c => c !== valor)));
	}
	const relevo = claves[i] === valor ? recorrer(hijos[i]).at(-1) : valor;
	const nuevas = claves.map(c => (c === valor ? relevo : c));
	return arreglar([nuevas, hijos.with(i, cambiar(hijos[i], relevo, orden, entra))], i, orden);
}

function arreglar(padre, i, orden) {
	const [, hijos] = padre;
	const [maximo, minimo] = [orden - 1, Math.floor((2 * orden - 2) / 3)];
	const n = k => hijos[k]?.[0].length;
	if (n(i) > maximo) {
		const vecino = [i - 1, i + 1].find(k => n(k) < maximo);
		return vecino === undefined ? rehacer(padre, Math.max(0, i - 1), 2, 3) : rehacer(padre, Math.min(i, vecino), 2, 2);
	}
	if (n(i) < minimo) {
		const vecino = [i - 1, i + 1].find(k => n(k) > minimo);
		if (vecino !== undefined) {
			return rehacer(padre, Math.min(i, vecino), 2, 2);
		}
		if (hijos.length === 2) {
			return rehacer(padre, 0, 2, 1);
		}
		const desde = i === 0 ? 0 : i === hijos.length - 1 ? i - 2 : i - 1;
		return rehacer(padre, desde, 3, [0, 1, 2].some(k => n(desde + k) > minimo) ? 3 : 2);
	}
	return padre;
}

/** Junta unos hijos seguidos y los vuelve a cortar en partes, las más cortas primero. */
function rehacer([claves, hijos], desde, cuantos, partes) {
	const grupo = hijos.slice(desde, desde + cuantos);
	const todas = grupo.flatMap(([c], k) => (k ? [claves[desde + k - 1], ...c] : c));
	const ramas = grupo.flatMap(h => h[1]);
	const [nodos, suben] = [[], []];
	for (let quedan = partes; quedan > 0; quedan--) {
		const largo = Math.floor((todas.length - (quedan - 1)) / quedan);
		nodos.push([todas.splice(0, largo), ramas.splice(0, largo + 1)]);
		suben.push(...todas.splice(0, 1));
	}
	return [claves.toSpliced(desde, cuantos - 1, ...suben), hijos.toSpliced(desde, cuantos, ...nodos)];
}

/** La raíz se arregla sola: se parte en dos o desaparece. */
function cambiarArbol(arbol, valor, orden, entra) {
	const [claves, hijos] = cambiar(arbol, valor, orden, entra);
	const minimo = Math.floor((2 * orden - 2) / 3);
	if (claves.length > 2 * minimo) {
		return [[claves[minimo]], [[claves.slice(0, minimo), hijos.slice(0, minimo + 1)], [claves.slice(minimo + 1), hijos.slice(minimo + 1)]]];
	}
	return claves.length ? [claves, hijos] : hijos[0] ?? null;
}

// ---- Pruebas ----------------------------------------------------------------

test('guarda las mismas claves que un conjunto y cumple siempre las condiciones de Knuth', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const esperado = new Set();
			alAzar(arbolBAsterisco, 'clasico', { semilla, operaciones: 90, parametros: { orden }, revisar(sesion, contexto, nombre, { valor }) {
				const claves = clavesDe(sesion);
				const estaba = esperado.has(valor);
				if (nombre === 'insertar') {
					const cabia = esperado.size < MAXIMO_CLAVES;
					assert.equal(claves[0] === 'lleno', !cabia, contexto);
					assert.equal(claves.includes('insertar.repetida'), estaba && cabia, contexto);
					if (cabia) { esperado.add(valor); }
				}
				if (nombre === 'eliminar') { esperado.delete(valor); }
				if (nombre === 'vaciar') { esperado.clear(); }
				if (nombre === 'buscar') {
					assert.equal(claves.at(-1), estaba ? 'buscar.si' : esperado.size ? 'buscar.no' : 'vacio', contexto);
				}
				assert.deepEqual(sesion.modelo.valores(), ordenados(esperado), contexto);
				assert.deepEqual(ordenados(sesion.modelo.llegadas), ordenados(esperado), contexto);
				if (sesion.modelo.raiz) {
					revisarArbol(forma(sesion.modelo.raiz), orden, contexto);
				}
			} });
		}
	}
});

test('insertar y eliminar dan la misma forma que la versión recursiva', () => {
	const vistas = new Set();
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 61 + orden);
			const modelo = arbolSuelto(ArbolBAsterisco, orden, [], clave => vistas.add(clave));
			const dentro = new Set();
			let esperado = null;
			const hacer = (nombre, valor) => {
				modelo[nombre]({ valor });
				esperado = esperado ? cambiarArbol(esperado, valor, orden, nombre === 'insertar') : hoja(valor);
				assert.deepEqual(forma(modelo.raiz), esperado, `orden ${orden}, semilla ${semilla}, ${nombre} ${valor}`);
			};
			while (dentro.size < MAXIMO_CLAVES) {
				const valor = azar.entre(-99, 200);
				if (!dentro.has(valor)) {
					dentro.add(valor);
					hacer('insertar', valor);
				}
			}
			while (dentro.size) {
				const valor = azar.elegir([...dentro]);
				dentro.delete(valor);
				hacer('eliminar', valor);
			}
			assert.equal(modelo.raiz, null);
		}
	}
	// Por el camino han salido todos los casos.
	const casos = Object.keys(arbolBAsterisco.textos).filter(c => /^(sobra|fila|reparto|tres|raiz|falta|dos|uno|quitar|relevo)\./.test(c));
	assert.deepEqual(casos.filter(c => !vistas.has(c)), []);
});

test('la ocupación que se lee es la del dibujo, en todos los pasos', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolBAsterisco, 'clasico', { semilla: semilla + 200, operaciones: 70, parametros: { orden }, revisar: ({ traza }, contexto) => traza.forEach((cuadro, i) => {
				const piezas = [...cuadro.figura.piezas.values()];
				const rotulo = piezas.find(p => p.clave === 'ocupacion');
				const lleva = piezas.filter(p => p.clave.endsWith('.lleva')).map(p => p.texto.split(' de ').map(Number));
				assert.equal(Boolean(rotulo), lleva.length > 0, contexto);
				if (rotulo) {
					const leido = rotulo.texto.match(/(\d+) de (\d+)/).slice(1).map(Number);
					const suma = [0, 1].map(k => lleva.reduce((total, par) => total + par[k], 0));
					assert.deepEqual(leido, suma, `${contexto}, paso ${i + 1} (${cuadro.clave})`);
				}
			}) });
		}
	}
});

test('mientras haya sitio al lado no se crea ningún nodo', () => {
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			let antes = null;
			alAzar(arbolBAsterisco, 'clasico', { semilla: semilla + 60, operaciones: 80, parametros: { orden }, revisar(sesion, contexto, nombre, { valor }) {
				const ahora = forma(sesion.modelo.raiz);
				if (nombre === 'insertar' && antes && ahora && contar(antes) !== contar(ahora)) {
					// Se busca en el árbol de antes la hoja que recibió la clave y a sus hermanas.
					let [nodo, padre, i] = [antes, null, 0];
					while (nodo[1].length) {
						i = nodo[0].filter(c => c < valor).length;
						[nodo, padre] = [nodo[1][i], nodo];
					}
					if (padre) {
						[padre[1][i - 1], nodo, padre[1][i + 1]].filter(Boolean).forEach(([c]) => assert.equal(c.length, orden - 1, `${contexto}: quedaba sitio`));
					}
					else {
						assert.equal(nodo[0].length, 2 * Math.floor((2 * orden - 2) / 3), contexto);
					}
				}
				antes = ahora;
			} });
		}
	}
});

test('dos nodos llenos dan tres con los tamaños que calcula Knuth', () => {
	for (let m = 4; m <= 60; m++) {
		const [a, b] = dondeCortar(2 * m, 3);
		assert.deepEqual([a, b - a - 1, 2 * m - b - 1], [Math.floor((2 * m - 2) / 3), Math.floor((2 * m - 1) / 3), Math.floor(2 * m / 3)]);
	}
});

test('cada caso deja el árbol que toca', () => {
	const casos = [
		{ valores: decenas(6), hacer: ['insertar', 70], claves: ['sobra.izquierda', 'reparto.hecho'], queda: [[40], [hoja(10, 20, 30), hoja(50, 60, 70)]] },
		{ valores: [...decenas(5), 25], hacer: ['insertar', 15], claves: ['sobra.derecha', 'reparto.hecho'], queda: [[25], [hoja(10, 15, 20), hoja(30, 40, 50)]] },
		{ valores: decenas(7), hacer: ['insertar', 80], claves: ['sobra.llenos', 'tres.cabe'], queda: [[30, 60], [hoja(10, 20), hoja(40, 50), hoja(70, 80)]] },
		{ valores: decenas(4), hacer: ['insertar', 50], claves: ['raiz.elige', 'raiz.parte'], queda: [[30], [hoja(10, 20), hoja(40, 50)]] },
		{ valores: decenas(5), hacer: ['eliminar', 50], claves: ['falta.dosSolos', 'uno.raiz'], queda: hoja(10, 20, 30, 40) },
		{ valores: decenas(6), hacer: ['eliminar', 10], claves: ['falta.derecha', 'reparto.repone'], queda: [[40], [hoja(20, 30), hoja(50, 60)]] },
		{ valores: decenas(8), hacer: ['eliminar', 70], claves: ['falta.nadie', 'dos.basta'], queda: [[40], [hoja(10, 20, 30), hoja(50, 60, 80)]] },
		{ valores: decenas(9), hacer: ['eliminar', 10], claves: ['falta.lejos', 'reparto.entreTres'], queda: [[40, 70], [hoja(20, 30), hoja(50, 60), hoja(80, 90)]] },
		{ valores: decenas(8), hacer: ['eliminar', 60], claves: ['eliminar.interna', 'relevo.falta', 'falta.nadie'], queda: [[40], [hoja(10, 20, 30), hoja(50, 70, 80)]] }
	];
	for (const { valores, hacer: [nombre, valor], claves, queda } of casos) {
		const sesion = sesionCon(4, valores);
		sesion.ejecutar(nombre, { valor });
		assert.deepEqual(claves.filter(c => !clavesDe(sesion).includes(c)), [], `${nombre} ${valor}`);
		assert.deepEqual(forma(sesion.modelo.raiz), queda, `${nombre} ${valor}`);
	}
});

test('el árbol B con el que se compara es de verdad un árbol B, y gasta más nodos', () => {
	for (const orden of ORDENES) {
		let [propios, ajenos] = [0, 0];
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 41 + orden);
			const valores = [...new Set(Array.from({ length: 80 }, () => azar.entre(1, 200)))].slice(0, TOPE_B);
			const otro = forma(arbolB(valores, orden));
			assert.deepEqual(otro, forma(arbolSuelto(ArbolB, orden, valores).raiz), `orden ${orden}, semilla ${semilla}`);
			propios += contar(forma(arbolSuelto(ArbolBAsterisco, orden, valores).raiz));
			ajenos += contar(otro);
		}
		assert.ok(propios < ajenos, `orden ${orden}: ${propios} nodos frente a ${ajenos}`);
	}
});

test('la fila enseña las claves que se van a repartir, y las que se señalan son las que suben', () => {
	let filas = 0;
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolBAsterisco, 'clasico', { semilla: semilla + 30, operaciones: 70, parametros: { orden }, revisar: ({ traza }, contexto) => traza.forEach((cuadro, i) => {
				if (!cuadro.clave.startsWith('fila.')) {
					return;
				}
				filas++;
				const piezas = [...cuadro.figura.piezas.values()];
				const fila = piezas.filter(p => p.tipo === 'valor' && p.clave.startsWith('fila/'));
				const leer = p => Number(p.texto.replace('−', '-'));
				assert.deepEqual(fila.map(leer), ordenados(fila.map(leer)), contexto);
				assert.equal(fila.length, Number(cuadro.datos.n.texto), contexto);
				const suben = fila.filter(p => p.estado === 'activo').map(leer);
				const { primero, segundo, tercero } = traza[i + 1].datos;
				const partes = [primero, segundo, tercero].filter(Boolean).map(numeros);
				assert.deepEqual(partes.flatMap((p, k) => [...p, ...suben.slice(k, k + 1)]), fila.map(leer), contexto);
				assert.ok(Math.max(...partes.map(p => p.length)) - Math.min(...partes.map(p => p.length)) <= 1, `${contexto}: el reparto no es parejo`);
				if (cuadro.respuesta) {
					const buena = cuadro.respuesta.opciones[cuadro.respuesta.correcta].slice(1, -1);
					assert.equal(numeros(cuadro.datos[buena])[0], suben[0], contexto);
					assert.equal(new Set(cuadro.respuesta.opciones).size, 3, contexto);
				}
			}) });
		}
	}
	assert.ok(filas > 100, `solo han salido ${filas} filas`);
});

test('lo que se cuenta es cierto y cada pregunta tiene la respuesta correcta', () => {
	const lado = clave => ({ izquierda: 0, derecha: 1 })[clave.split('.')[1]];
	const comprobar = {
		bajar({ datos, respuesta }) {
			const [claves, valor] = [numeros(datos.nodo), numeros(datos.valor)[0]];
			assert.equal(respuesta.correcta, claves.filter(c => c < valor).length);
			assert.equal(respuesta.opciones.length, claves.length + 1);
		},
		insertar({ clave, datos, respuesta }) {
			if (clave === 'insertar.cabe' || clave === 'insertar.desborda') {
				const caben = numeros(datos.hoja).length < Number(datos.maximo.texto);
				assert.equal(clave, caben ? 'insertar.cabe' : 'insertar.desborda');
				assert.equal(respuesta, caben ? 0 : 1);
			}
		},
		sobra({ clave, datos, respuesta }, maximo) {
			assert.equal(numeros(datos.nodo).length, maximo + 1);
			assert.equal(numeros(datos.hermano).length === maximo, clave === 'sobra.llenos');
			assert.equal(respuesta, lado(clave) ?? 2);
		},
		tres({ clave, datos, respuesta }) {
			const cabe = numeros(datos.padre).length < Number(datos.maximo.texto);
			assert.equal(clave, cabe ? 'tres.cabe' : 'tres.desborda');
			assert.equal(respuesta, cabe ? 0 : 1);
		},
		falta({ clave, datos, respuesta }, maximo, minimo) {
			assert.equal(numeros(datos.nodo).length, minimo - 1);
			assert.ok(!datos.hermano || numeros(datos.hermano).length > minimo);
			assert.ok(!datos.medio || numeros(datos.medio).length === minimo);
			assert.equal(respuesta, clave === 'falta.dosSolos' ? undefined : lado(clave) ?? { 'falta.lejos': 2, 'falta.nadie': 3 }[clave]);
		},
		dos({ clave, datos, respuesta }, maximo, minimo) {
			assert.equal(respuesta, clave === 'dos.falta' ? 1 : 0);
			assert.ok(clave === 'dos.basta' || numeros(datos.padre).length === minimo);
		},
		quitar({ clave, datos, respuesta }, maximo, minimo) {
			if (clave !== 'quitar.raiz') {
				assert.equal(clave.endsWith('.falta'), Number(datos.n.texto) < minimo);
				assert.equal(respuesta, clave.endsWith('.falta') ? 1 : 0);
			}
		}
	};
	for (const orden of ORDENES) {
		for (const semilla of SEMILLAS) {
			alAzar(arbolBAsterisco, 'clasico', { semilla: semilla + 100, operaciones: 80, parametros: { orden }, revisar: ({ traza }, contexto) => traza.forEach((cuadro, i) => {
				try {
					comprobar[cuadro.clave.split('.')[0]]?.(cuadro, orden - 1, Math.floor((2 * orden - 2) / 3));
				}
				catch (error) {
					error.message = `${contexto}, paso ${i + 1} (${cuadro.clave}): ${error.message}`;
					throw error;
				}
			}) });
		}
	}
});
