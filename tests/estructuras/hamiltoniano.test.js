import test from 'node:test';
import assert from 'node:assert/strict';
import hamiltoniano from '../../sitio/app/estructuras/grafos/hamiltoniano/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

// ---- Referencias ----------------------------------------------------------------

/** El peso entre cada par de vértices, o infinito si no están unidos. */
function tablaDePesos(m) {
	const n = m.vertices.length;
	const puesto = new Map(m.vertices.map((v, i) => [v.id, i]));
	const pesos = Array.from({ length: n }, () => Array(n).fill(Infinity));
	for (const { de, a, peso = 1 } of m.aristas) {
		pesos[puesto.get(de)][puesto.get(a)] = pesos[puesto.get(a)][puesto.get(de)] = peso;
	}
	return { n, puesto, pesos };
}

/** Lo más barato, por subconjuntos (Held y Karp): no se parece en nada a la vuelta atrás. */
function loMasBarato(m, origen, conVuelta) {
	const { n, puesto, pesos } = tablaDePesos(m);
	const inicio = puesto.get(origen);
	const coste = Array.from({ length: 1 << n }, () => Array(n).fill(Infinity));
	coste[1 << inicio][inicio] = 0;
	for (let visitados = 1; visitados < 1 << n; visitados++) {
		for (let fin = 0; fin < n; fin++) {
			for (let otro = 0; coste[visitados][fin] < Infinity && otro < n; otro++) {
				if (!(visitados >> otro & 1)) {
					const junto = visitados | 1 << otro;
					coste[junto][otro] = Math.min(coste[junto][otro], coste[visitados][fin] + pesos[fin][otro]);
				}
			}
		}
	}
	const total = coste.at(-1).map((c, fin) => c + (conVuelta ? pesos[fin][inicio] : 0));
	return conVuelta && n < 3 ? Infinity : Math.min(...total);
}

/** El vecino más cercano, sin adornos. Infinito si no se completa. */
function voraz(m, origen) {
	const { n, puesto, pesos } = tablaDePesos(m);
	const ruta = [puesto.get(origen)];
	let total = 0;
	while (ruta.length < n) {
		const libres = pesos[ruta.at(-1)].map((p, i) => (ruta.includes(i) ? Infinity : p));
		total += Math.min(...libres);
		if (total === Infinity) {
			return Infinity;
		}
		ruta.push(libres.indexOf(Math.min(...libres)));
	}
	return n < 3 ? Infinity : total + pesos[ruta.at(-1)][ruta[0]];
}

const claves = sesion => sesion.traza.map(c => c.clave);
const existe = (m, v) => m.vertices.some(x => x.id === v);
const nueva = (variante, ejemplo) => new Sesion(hamiltoniano, { variante, parametros: { ejemplo } });

function pasaPorTodos(m, contexto) {
	const vistos = m.camino.map(n => n.v);
	assert.deepEqual([...vistos].sort(), m.vertices.map(v => v.id), contexto);
	const { puesto, pesos } = tablaDePesos(m);
	m.ruta().slice(1).forEach((v, i) => assert.ok(pesos[puesto.get(m.ruta()[i])][puesto.get(v)] < Infinity, `${contexto}: no hay arista hasta ${v}`));
}

// ---- Ciclo hamiltoniano ---------------------------------------------------------

test('encuentra ciclo o camino exactamente cuando lo hay', () => {
	const vistos = new Set();
	for (const ejemplo of ['siete', 'completo', 'barrio', 'bandos', 'petersen', 'caballo']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(hamiltoniano, 'vueltaAtras', { semilla, operaciones: 25, parametros: { ejemplo }, revisar(sesion, contexto, nombre, { origen, meta }) {
				const m = sesion.modelo;
				if (nombre !== 'buscar' || !existe(m, origen)) {
					return;
				}
				const hay = loMasBarato(m, origen, meta === 'ciclo') < Infinity;
				assert.equal(m.camino.length > 0, hay, contexto);
				vistos.add(`${meta} ${hay}`);
				if (hay) {
					assert.equal(m.camino[0].v, origen, contexto);
					assert.equal(m.cerrado, meta === 'ciclo', contexto);
					pasaPorTodos(m, contexto);
				}
			} });
		}
	}
	assert.equal(vistos.size, 4);
});

test('Petersen no tiene ciclo, pero al quitarle cualquier vértice sí', () => {
	for (const quitado of 'ABCDEFGHIJ') {
		const sesion = nueva('vueltaAtras', 'petersen');
		assert.ok(sesion.modelo.vertices.every(v => sesion.modelo.vecinos(v.id).length === 3));
		sesion.ejecutar('buscar', { origen: quitado, meta: 'ciclo' });
		assert.equal(claves(sesion).at(-1), 'fin.sin.ciclo');
		sesion.ejecutar('buscar', { origen: quitado, meta: 'camino' });
		assert.equal(claves(sesion).at(-1), 'fin.camino');
		sesion.ejecutar('quitarVertice', { vertice: quitado });
		sesion.ejecutar('buscar', { origen: quitado === 'A' ? 'B' : 'A', meta: 'ciclo' });
		assert.equal(claves(sesion).at(-1), 'fin.ciclo');
	}
});

test('el dodecaedro tiene veinte vértices, treinta aristas y un ciclo que pasa por todos', () => {
	const sesion = nueva('vueltaAtras', 'dodecaedro');
	assert.equal(sesion.modelo.aristas.length, 30);
	assert.ok(sesion.modelo.vertices.every(v => sesion.modelo.vecinos(v.id).length === 3));
	for (const { id } of sesion.modelo.vertices) {
		sesion.ejecutar('buscar', { origen: id, meta: 'ciclo' });
		assert.equal(claves(sesion).at(-1), 'fin.ciclo');
		pasaPorTodos(sesion.modelo, id);
	}
});

test('al volver atrás se para en el último que tiene algo por probar', () => {
	for (const ejemplo of ['siete', 'bandos', 'caballo', 'petersen']) {
		const sesion = nueva('vueltaAtras', ejemplo);
		sesion.ejecutar('buscar', { origen: 'E', meta: 'ciclo' });
		const orden = [];
		for (const { clave, datos, respuesta } of sesion.traza) {
			if (clave.startsWith('avanza')) {
				assert.equal(orden.at(-1)?.v, datos.actual.texto);
				orden.at(-1).probados.push(datos.vecino.texto);
				orden.push({ v: datos.vecino.texto, probados: [] });
			}
			else if (clave.startsWith('inicio')) {
				orden.push({ v: 'E', probados: [] });
			}
			else if (clave === 'vuelve') {
				const libres = nivel => sesion.modelo.vecinos(nivel.v).map(n => n.vertice.id).filter(v => !nivel.probados.includes(v) && !orden.some(n => n.v === v));
				do {
					orden.pop();
				} while (libres(orden.at(-1)).length === 0);
				assert.equal(datos.actual.texto, orden.at(-1).v);
				assert.ok(!respuesta || respuesta.opciones[respuesta.correcta] === datos.actual.texto);
			}
		}
	}
});

// ---- El viajante ----------------------------------------------------------------

test('la mejor ruta cuesta lo mismo que por subconjuntos, y la rápida nunca menos', () => {
	const vistos = new Set();
	for (const ejemplo of ['cinco', 'cuatro', 'carreteras']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(hamiltoniano, 'viajante', { semilla, parametros: { ejemplo }, revisar(sesion, contexto, nombre, { origen }) {
				const m = sesion.modelo;
				if (!existe(m, origen)) {
					return;
				}
				const mejor = loMasBarato(m, origen, true);
				if (nombre === 'mejorRuta') {
					assert.equal(m.mejor?.coste ?? Infinity, mejor, contexto);
				}
				if (nombre === 'vecinoCercano') {
					const coste = m.cerrado ? m.costeCerrado() : Infinity;
					assert.equal(coste, voraz(m, origen), contexto);
					assert.ok(coste >= mejor, contexto);
					vistos.add(coste === Infinity ? 'atascado' : coste > mejor ? 'peor' : 'igual');
					if (m.cerrado) {
						pasaPorTodos(m, contexto);
					}
				}
			} });
		}
	}
	assert.equal(vistos.size, 3);
});

test('solo se abandona lo que ya no puede mejorar, y todo lo demás se sigue', () => {
	let podas = 0;
	for (const ejemplo of ['cinco', 'cuatro', 'carreteras']) {
		for (const origen of 'ABCD') {
			const sesion = nueva('viajante', ejemplo);
			sesion.ejecutar('mejorRuta', { origen });
			const { pesos, puesto } = tablaDePesos(sesion.modelo);
			let camino = [];
			for (const { clave, datos } of sesion.traza) {
				if (clave === 'ruta.inicio') {
					camino = [origen];
				}
				if (clave.startsWith('ruta.avanza')) {
					camino.push(datos.vecino.texto);
					assert.ok(clave === 'ruta.avanzaLibre' || Number(datos.coste.texto) < Number(datos.mejor.texto));
				}
				if (clave === 'ruta.vuelve' || clave === 'vuelve') {
					camino = camino.slice(0, camino.indexOf(datos.actual.texto) + 1);
				}
				if (clave === 'ruta.poda') {
					podas++;
					const suma = camino.slice(1).reduce((total, v, i) => total + pesos[puesto.get(camino[i])][puesto.get(v)], 0);
					const libres = sesion.modelo.vertices.map(v => v.id).filter(v => !camino.includes(v));
					const minimo = Math.min(...libres.map(v => pesos[puesto.get(camino.at(-1))][puesto.get(v)]));
					assert.equal(Number(datos.seria.texto), suma + minimo);
					assert.ok(suma + minimo >= Number(datos.mejor.texto));
				}
			}
		}
	}
	assert.ok(podas > 0);
});

test('en el ejemplo la regla rápida da 13 y la mejor ruta, 9', () => {
	const sesion = nueva('viajante', 'cinco');
	sesion.ejecutar('vecinoCercano', { origen: 'A' });
	assert.equal(sesion.modelo.costeCerrado(), 13);
	sesion.ejecutar('mejorRuta', { origen: 'A' });
	assert.equal(sesion.modelo.mejor.coste, 9);
	assert.equal(claves(sesion).at(-1), 'fin.mejora');
});

test('si se deja a medias, no se presume de haber terminado', () => {
	const sesion = nueva('viajante', 'cinco');
	const letras = 'ABCDEFGHIJKL';
	Array.from({ length: 7 }, () => sesion.ejecutar('agregarVertice', {}));
	[...letras].forEach((v, i) => [...letras.slice(i + 1)].forEach((w, j) => sesion.ejecutar('conectar', { de: v, a: w, peso: 20 + (i * 7 + j * 5) % 9 })));
	sesion.ejecutar('mejorRuta', { origen: 'A' });
	assert.equal(claves(sesion).at(-1), 'fin.agotadoRuta');
	assert.ok(sesion.modelo.mejor.coste >= loMasBarato(sesion.modelo, 'A', true));
});
