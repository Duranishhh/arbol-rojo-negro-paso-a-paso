import test from 'node:test';
import assert from 'node:assert/strict';
import aEstrella from '../../sitio/app/estructuras/grafos/a-estrella/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 16;
const LADOS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

// ---- Referencias: trabajan con un mapa de «fila,columna» a coste de entrar --------

const clave = c => `${c.f},${c.c}`;
const leerPlano = m => new Map(m.todas().filter(c => !c.muro).map(c => [clave(c), c.suelo === 'arena' ? 3 : 1]));
const alrededor = (plano, k) => {
	const [f, c] = k.split(',').map(Number);
	return LADOS.map(([df, dc]) => `${f + df},${c + dc}`).filter(v => plano.has(v));
};

/** Repasa todo el plano hasta que ninguna distancia baja. Ni cola ni estimación. */
function distancias(plano, desde) {
	const d = new Map([...plano.keys()].map(k => [k, k === desde ? 0 : Infinity]));
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const [k, coste] of plano) {
			const mejor = Math.min(...alrededor(plano, k).map(v => d.get(v) + coste));
			if (mejor < d.get(k)) {
				d.set(k, mejor);
				cambia = true;
			}
		}
	}
	return d;
}

/** La búsqueda voraz de los libros, ordenando la lista entera en cada vuelta. */
function voraz(plano, salida, meta) {
	const [mf, mc] = meta.split(',').map(Number);
	const falta = k => k.split(',').map(Number).reduce((s, x, i) => s + Math.abs(x - [mf, mc][i]), 0);
	const espera = [salida];
	const vistas = new Set(espera);
	const salidas = [];
	while (espera.length > 0) {
		espera.sort((a, b) => falta(a) - falta(b));
		const k = espera.shift();
		salidas.push(k);
		if (k === meta) {
			break;
		}
		for (const v of alrededor(plano, k).filter(x => !vistas.has(x))) {
			vistas.add(v);
			espera.push(v);
		}
	}
	return salidas;
}

/** Comprueba que el camino existe y devuelve lo que cuesta. */
function medirCamino(m, plano, contexto) {
	const camino = m.camino.map(clave);
	assert.deepEqual([camino[0], camino.at(-1)], [clave(m.salida), clave(m.meta)], contexto);
	return camino.slice(1).reduce((suma, k, i) => {
		assert.ok(alrededor(plano, camino[i]).includes(k), `${contexto}: de ${camino[i]} no se pasa a ${k}`);
		return suma + plano.get(k);
	}, 0);
}

const claves = sesion => sesion.traza.map(c => c.clave);
const dato = (sesion, nombre) => sesion.traza.at(-1).datos[nombre]?.texto;

/** Hace operaciones al azar y llama a revisar tras cada búsqueda. */
function buscarAlAzar(variante, revisar) {
	const vistas = { conCamino: 0, sinCamino: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		for (const mapa of ['muro', 'arena', 'esquina']) {
			alAzar(aEstrella, variante, { semilla, operaciones: 12, parametros: { mapa }, revisar(sesion, contexto, nombre) {
				if (nombre !== 'buscar') {
					return;
				}
				const m = sesion.modelo;
				const plano = leerPlano(m);
				const real = distancias(plano, clave(m.salida));
				const mejor = real.get(clave(m.meta));
				const salidas = m.salidas.map(s => clave(s.casilla));
				vistas[mejor < Infinity ? 'conCamino' : 'sinCamino']++;
				if (mejor === Infinity) {
					assert.equal(claves(sesion).at(-1), 'sinCamino', contexto);
					assert.equal(new Set(salidas).size, [...real.values()].filter(d => d < Infinity).length, `${contexto}: se queda algo sin mirar`);
					return;
				}
				const coste = medirCamino(m, plano, contexto);
				assert.equal(coste, m.recorrido[m.meta.id], `${contexto}: lo que cuesta el camino`);
				revisar({ sesion, contexto, m, plano, real, mejor, coste, salidas });
			} });
		}
	}
	assert.ok(vistas.conCamino > 150, `se han probado pocos casos: ${JSON.stringify(vistas)}`);
}

function sesionCon(variante, parametros, ...acciones) {
	const sesion = new Sesion(aEstrella, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const poner = (suelo, f, c) => ['terreno', { casilla: `m[${f},${c}]`, suelo }];
const BUSCAR = ['buscar', {}];

// ---- Cada variante, con lo que promete ----------------------------------------------

test('A*: el camino es el más barato y nunca salen más casillas que con Dijkstra', () => {
	const finales = new Set();
	buscarAlAzar('estrella', ({ sesion, contexto, m, real, mejor, coste, salidas }) => {
		assert.equal(coste, mejor, contexto);
		assert.equal(new Set(salidas).size, salidas.length, `${contexto}: ninguna sale dos veces`);
		m.salidas.forEach(({ casilla, numero }, i) => {
			assert.equal(m.recorrido[casilla.id], real.get(clave(casilla)), `${contexto}: al salir, ${casilla.v} ya tiene su mejor camino`);
			assert.ok(i === 0 || numero >= m.salidas[i - 1].numero, `${contexto}: los números no bajan`);
			assert.ok(numero <= mejor, `${contexto}: ${casilla.v} no tendría que haber salido`);
		});
		// Todas las que están más cerca que la meta salen con Dijkstra, y ninguna más lejana.
		const [mias, otras] = [Number(dato(sesion, 'mias')), Number(dato(sesion, 'otras'))];
		const seguras = [...real.values()].filter(d => d < mejor).length;
		const posibles = [...real.values()].filter(d => d <= mejor).length;
		assert.equal(mias, salidas.length, contexto);
		assert.ok(otras > seguras && otras <= posibles && mias <= otras, `${contexto}: ${mias} y ${otras}`);
		assert.equal(claves(sesion).at(-1), mias < otras ? 'balance.estrella' : 'balance.igual', contexto);
		finales.add(claves(sesion).at(-1));
	});
	assert.ok(finales.has('balance.estrella'));
});

test('Dijkstra: cada casilla sale con su distancia, de menor a mayor', () => {
	buscarAlAzar('dijkstra', ({ sesion, contexto, m, real, mejor, coste, salidas }) => {
		assert.equal(coste, mejor, contexto);
		assert.deepEqual(m.salidas.map(s => s.numero), salidas.map(k => real.get(k)), contexto);
		assert.deepEqual(m.salidas.map(s => s.numero), m.salidas.map(s => s.numero).sort((a, b) => a - b), contexto);
		assert.ok(!claves(sesion).includes('mejora'), `${contexto}: si solo cuenta entrar, el primer camino ya es el bueno`);
	});
});

test('voraz: salen las mismas que en la versión de los libros, y avisa si el camino no es el mejor', () => {
	const finales = new Set();
	buscarAlAzar('voraz', ({ sesion, contexto, m, plano, mejor, coste, salidas }) => {
		assert.deepEqual(salidas, voraz(plano, clave(m.salida), clave(m.meta)), contexto);
		assert.ok(coste >= mejor, contexto);
		assert.equal(claves(sesion).at(-1), coste > mejor ? 'balance.largo' : 'balance.suerte', contexto);
		assert.equal(dato(sesion, 'corto') ?? String(mejor), String(mejor), contexto);
		finales.add(claves(sesion).at(-1));
	});
	assert.equal(finales.size, 2);
});

test('con la estimación por 3, el camino nunca cuesta más del triple', () => {
	const vistas = new Set();
	buscarAlAzar('exagerada', ({ sesion, contexto, mejor, coste }) => {
		assert.ok(coste >= mejor && coste <= 3 * mejor, `${contexto}: ${coste} frente a ${mejor}`);
		assert.equal(claves(sesion).at(-1), coste > mejor ? 'balance.largo' : 'balance.suerte', contexto);
		claves(sesion).forEach(c => vistas.add(c));
	});
	assert.ok(vistas.has('reabre') && vistas.has('balance.largo') && vistas.has('balance.suerte'));
});

test('el camino señalado como mejor existe y cuesta lo que se dice', () => {
	for (const variante of ['voraz', 'exagerada']) {
		const sesion = sesionCon(variante, { mapa: 'rincon' }, BUSCAR);
		const plano = leerPlano(sesion.modelo);
		const mejor = distancias(plano, clave(sesion.modelo.salida)).get(clave(sesion.modelo.meta));
		assert.equal(mejor, 10);
		assert.deepEqual([dato(sesion, 'coste'), dato(sesion, 'corto')], ['14', '10']);
		const senaladas = [...sesion.traza.at(-1).figura.piezas.values()].filter(p => p.tipo === 'casilla' && p.estado === 'comparando');
		assert.equal(senaladas.length, mejor + 1);
	}
});

// ---- La estimación --------------------------------------------------------------------

test('la estimación nunca se pasa ni baja más de lo que cuesta un paso', () => {
	for (const mapa of ['muro', 'arena', 'rincon', 'esquina', 'caracol']) {
		const m = sesionCon('estrella', { mapa }).modelo;
		const plano = leerPlano(m);
		for (const casilla of m.libres()) {
			const real = distancias(plano, clave(casilla)).get(clave(m.meta));
			assert.ok(m.estimar(casilla) <= real, `${mapa}: ${casilla.v} estima ${m.estimar(casilla)} y faltan ${real}`);
			assert.equal(m.loQueFalta()[casilla.id], real, `${mapa}: lo que falta desde ${casilla.v}`);
			for (const vecina of m.vecinas(casilla)) {
				assert.ok(m.estimar(casilla) <= plano.get(clave(vecina)) + m.estimar(vecina), `${mapa}: de ${casilla.v} a ${vecina.v}`);
			}
		}
	}
});

test('sin nada en medio, A* solo saca las casillas del camino', () => {
	const { modelo } = sesionCon('estrella', { mapa: 'vacio' }, BUSCAR);
	assert.deepEqual(modelo.salidas.map(s => s.casilla), modelo.camino);
	assert.equal(modelo.camino.length, 7);
});

test('la arena se rodea si sale a cuenta y se cruza si no hay otra', () => {
	const pisaArena = m => m.camino.some(c => c.suelo === 'arena');
	assert.ok(!pisaArena(sesionCon('estrella', { mapa: 'arena' }, BUSCAR).modelo));
	const franja = Array.from({ length: 7 }, (_, f) => poner('arena', f, 4));
	const { modelo } = sesionCon('estrella', { mapa: 'vacio' }, ...franja, BUSCAR);
	assert.ok(pisaArena(modelo));
	assert.equal(modelo.recorrido[modelo.meta.id], 8);
});

// ---- El plano y las preguntas -----------------------------------------------------------

test('en la salida y en la meta no se puede poner un muro, pero sí arena', () => {
	const sesion = sesionCon('estrella', {}, poner('muro', 3, 1));
	assert.deepEqual(claves(sesion), ['terreno.ocupada']);
	assert.ok(!sesion.modelo.salida.muro);
	sesion.ejecutar(...poner('arena', 3, 7));
	assert.equal(sesion.modelo.meta.suelo, 'arena');
	sesion.ejecutar(...BUSCAR);
	assert.equal(sesion.modelo.recorrido[sesion.modelo.meta.id], 14);
});

test('si la meta es la única que espera, no se dice que haya otras ni se pregunta', () => {
	const mover = (que, f, c) => ['mover', { que, casilla: `m[${f},${c}]` }];
	for (const [variante, balance] of [['estrella', 'balance.igual'], ['dijkstra', 'balance.dijkstraIgual']]) {
		const pasillo = [mover('salida', 0, 0), mover('meta', 0, 2), poner('muro', 1, 0), poner('muro', 1, 1)];
		const sesion = sesionCon(variante, { mapa: 'vacio' }, ...pasillo, BUSCAR);
		const llega = sesion.traza.find(c => c.clave.startsWith('llega'));
		assert.deepEqual([llega.clave, llega.respuesta, claves(sesion).at(-1)], ['llega.sola', undefined, balance]);
	}
});

test('cambiar el plano borra la búsqueda anterior', () => {
	const { modelo } = sesionCon('estrella', {}, BUSCAR, poner('muro', 0, 0));
	assert.deepEqual([modelo.camino, modelo.espera, modelo.salidas, modelo.recorrido], [[], [], [], {}]);
});

test('la respuesta correcta de cada pregunta es lo que ocurre después', () => {
	const vistas = new Set();
	for (const variante of Object.keys(aEstrella.variantes)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(aEstrella, variante, { semilla, operaciones: 14, revisar(sesion, contexto) {
				for (const { clave: paso, datos, respuesta, descripcion } of sesion.traza.filter(c => c.respuesta !== undefined)) {
					vistas.add(paso);
					if (paso === 'llega') {
						assert.equal(respuesta, 0, contexto);
					}
					else if (paso.startsWith('nueva.')) {
						const bueno = variante === 'dijkstra' ? datos.coste : variante === 'voraz' ? datos.estimado : datos.numero;
						assert.equal(respuesta.opciones[respuesta.correcta], bueno.texto, contexto);
						assert.equal(new Set(respuesta.opciones).size, 3, contexto);
					}
					else {
						const [primera, segunda] = [...descripcion.matchAll(/(\w+) con (\d+)/g)].map(([, casilla, numero]) => ({ casilla, numero: Number(numero) }));
						assert.equal(datos[`opcion${respuesta.correcta}`].texto, primera.casilla, contexto);
						assert.ok(!segunda || primera.numero < segunda.numero, `${contexto}: pregunta con un empate`);
					}
				}
			} });
		}
	}
	assert.deepEqual([...vistas].sort(), ['llega', 'nueva.dijkstra', 'nueva.estrella', 'nueva.exagerada', 'nueva.voraz', 'vecinas']);
});
