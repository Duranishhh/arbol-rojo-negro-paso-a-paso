import test from 'node:test';
import assert from 'node:assert/strict';
import dijkstra from '../../sitio/app/estructuras/grafos/dijkstra/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';
import { enumerar } from '../../sitio/app/nucleo/textos.js';

const SEMILLAS = 24;

/**
 * Referencia: Floyd-Warshall, que no se parece en nada a Dijkstra. Da la
 * distancia entre cada par, Infinity si no hay camino y -Infinity si hay una
 * vuelta que resta por medio.
 */
function distanciasEntreTodos(m) {
	const ids = m.vertices.map(v => v.id);
	const d = Object.fromEntries(ids.map(a => [a, Object.fromEntries(ids.map(b => [b, a === b ? 0 : Infinity]))]));
	for (const { de, a, peso } of m.aristas) {
		d[de][a] = Math.min(d[de][a], peso);
		if (!m.dirigido) {
			d[a][de] = Math.min(d[a][de], peso);
		}
	}
	for (const k of ids) {
		for (const a of ids) {
			for (const b of ids) {
				d[a][b] = Math.min(d[a][b], d[a][k] + d[k][b]);
			}
		}
	}
	for (const k of ids.filter(v => d[v][v] < 0)) {
		for (const a of ids) {
			for (const b of ids) {
				if (d[a][k] < Infinity && d[k][b] < Infinity) {
					d[a][b] = -Infinity;
				}
			}
		}
	}
	return d;
}

const claves = sesion => sesion.traza.map(c => c.clave);
const nombrados = (sesion, clave) => sesion.traza.find(c => c.clave === clave)?.datos.falsas.texto ?? '';
const conocida = (m, v) => m.distancia[v]?.v ?? Infinity;

function sumarCamino(m, camino, contexto) {
	return camino.slice(1).reduce((suma, v, i) => {
		const arista = m.aristas.find(e => (e.de === camino[i] && e.a === v) || (!m.dirigido && e.a === camino[i] && e.de === v));
		assert.ok(arista, `${contexto}: entre ${camino[i]} y ${v} no hay arista`);
		return suma + arista.peso;
	}, 0);
}

function sesionCon(variante, parametros, ...acciones) {
	const sesion = new Sesion(dijkstra, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

for (const variante of ['cola', 'repetidas']) {
	test(`${variante}: las distancias son las mínimas y los caminos existen`, () => {
		const vistas = { recorrer: 0, irA: 0, leerCamino: 0 };
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(dijkstra, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				if (sinEfecto(sesion)) {
					return;
				}
				const m = sesion.modelo;
				const paso = claves(sesion);
				if (nombre === 'recorrer' && m.origen) {
					const real = distanciasEntreTodos(m)[args.origen];
					m.vertices.forEach(({ id }) => assert.equal(conocida(m, id), real[id], `${contexto}: distancia de ${id}`));
					assert.equal(paso.at(-1), m.vertices.some(v => real[v.id] === Infinity) ? 'fin.faltan' : 'fin.todos', contexto);
					vistas.recorrer++;
				}
				if (nombre === 'irA' && m.origen) {
					const real = distanciasEntreTodos(m)[args.origen];
					if (real[args.destino] === Infinity) {
						assert.equal(paso.at(-1), 'sinCamino', contexto);
						return;
					}
					assert.equal(m.definitivos.at(-1), args.destino, `${contexto}: se para justo al salir el destino`);
					m.definitivos.forEach(v => assert.equal(conocida(m, v), real[v], `${contexto}: ${v} ya era definitivo`));
				}
				if (m.camino.length > 0) {
					const real = distanciasEntreTodos(m)[m.origen];
					assert.deepEqual([m.camino[0], m.camino.at(-1)], [m.origen, args.destino], contexto);
					assert.equal(sumarCamino(m, m.camino, contexto), real[args.destino], `${contexto}: lo que mide el camino`);
					vistas[nombre]++;
				}
			} });
		}
		assert.ok(vistas.recorrer > 200 && vistas.irA > 50 && vistas.leerCamino > 20, `se han probado pocos casos: ${JSON.stringify(vistas)}`);
	});

	test(`${variante}: cada vértice sale una vez, de menor a mayor distancia`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(dijkstra, variante, { semilla, revisar(sesion, contexto) {
				const m = sesion.modelo;
				const salen = m.definitivos.map(v => conocida(m, v));
				assert.deepEqual(salen, [...salen].sort((a, b) => a - b), contexto);
				assert.equal(new Set(m.definitivos).size, m.definitivos.length, contexto);
			} });
		}
	});
}

test('las dos formas de llevar la cola dan lo mismo, y cada mejora deja una ficha vieja', () => {
	for (const ejemplo of ['barrio', 'desvio', 'rombo', 'completo', 'dosPartes']) {
		for (const dirigido of [false, true]) {
			for (const origen of ['A', 'B', 'C', 'D', 'E']) {
				const [una, varias] = ['cola', 'repetidas'].map(v => sesionCon(v, { ejemplo, dirigido }, ['recorrer', { origen }]));
				const tabla = s => s.modelo.vertices.map(v => [v.id, conocida(s.modelo, v.id)]);
				assert.deepEqual(tabla(varias), tabla(una), `${ejemplo} desde ${origen}`);
				const cuantas = clave => claves(varias).filter(c => c === clave).length;
				assert.equal(cuantas('sale.vieja'), cuantas('mejora.copia'), `${ejemplo} desde ${origen}`);
			}
		}
	}
});

test('el destino no se da por bueno al descubrirlo, sino al salir de la cola', () => {
	const sesion = sesionCon('cola', { ejemplo: 'desvio' }, ['irA', { origen: 'A', destino: 'E' }]);
	const paso = claves(sesion);
	const aviso = sesion.traza[paso.indexOf('aunNo')];
	assert.equal(aviso.datos.distancia.texto, '10');
	assert.ok(paso.indexOf('aunNo') < paso.lastIndexOf('mejora') && paso.lastIndexOf('mejora') < paso.indexOf('llega'));
	assert.deepEqual(sesion.modelo.camino, ['A', 'B', 'C', 'E']);
	assert.equal(paso.at(-1), 'menosAristas');
});

test('si el destino está cerca, los lejanos se quedan sin mirar', () => {
	const { modelo } = sesionCon('cola', {}, ['irA', { origen: 'A', destino: 'B' }]);
	assert.deepEqual(modelo.definitivos, ['A', 'C', 'B']);
	assert.equal(conocida(modelo, 'G'), Infinity);
});

test('en un empate se queda el camino que ya estaba', () => {
	const sesion = sesionCon('cola', { ejemplo: 'rombo' }, ['recorrer', { origen: 'A' }]);
	assert.ok(claves(sesion).includes('empate'));
	assert.equal(sesion.modelo.previo.D, 'B');
});

test('leer la tabla no repite el trabajo, y sin tabla completa no se lee nada', () => {
	const leer = ['leerCamino', { destino: 'G' }];
	const sesion = sesionCon('cola', {}, ['recorrer', { origen: 'A' }], leer);
	assert.deepEqual(sesion.modelo.camino, ['A', 'C', 'E', 'F', 'G']);
	assert.ok(claves(sesion).every(c => c.startsWith('camino.') || c === 'menosAristas'));
	assert.deepEqual(claves(sesionCon('cola', {}, leer)), ['leer.sinTabla']);
	assert.deepEqual(claves(sesionCon('cola', {}, ['irA', { origen: 'A', destino: 'B' }], leer)), ['leer.sinTabla']);
});

test('cambiar un peso y repetir cambia el resultado', () => {
	const sesion = sesionCon('cola', { ejemplo: 'desvio' }, ['conectar', { de: 'E', a: 'A', peso: 6 }], ['irA', { origen: 'A', destino: 'E' }]);
	assert.equal(sesion.modelo.aristas.length, 6);
	assert.deepEqual(sesion.modelo.camino, ['A', 'E']);
});

test('una distancia falsa no se confunde con una que baja sin fin', () => {
	const sesion = sesionCon('negativos', {}, ['agregarVertice'], ['agregarVertice'],
		['conectar', { de: 'A', a: 'E', peso: 1 }], ['conectar', { de: 'E', a: 'F', peso: -3 }], ['conectar', { de: 'F', a: 'E', peso: 1 }], ['recorrer', { origen: 'A' }]);
	assert.equal(nombrados(sesion, 'negativo.falso'), 'B y D');
	assert.equal(nombrados(sesion, 'negativo.sinFin'), 'E y F');
});

test('la respuesta correcta de cada pregunta es lo que ocurre después', () => {
	const vistas = { sale: 0, 'camino.atras': 0 };
	for (const variante of ['cola', 'repetidas']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(dijkstra, variante, { semilla, revisar(sesion, contexto) {
				for (const { clave, datos, respuesta } of sesion.traza.filter(c => c.respuesta?.opciones)) {
					const elegida = datos[`opcion${respuesta.correcta}`].texto;
					assert.equal(elegida, (clave === 'sale' ? datos.actual : datos.previo).texto, contexto);
					assert.equal(new Set(respuesta.opciones.map((_, i) => datos[`opcion${i}`].texto)).size, respuesta.opciones.length, `${contexto}: opciones repetidas`);
					vistas[clave]++;
				}
			} });
		}
	}
	assert.ok(vistas.sale > 200 && vistas['camino.atras'] > 50, `se han probado pocas preguntas: ${JSON.stringify(vistas)}`);
});

test('sin aristas que mirar se dice, y con un solo vértice no se habla de caminos', () => {
	const aislado = sesionCon('cola', {}, ['agregarVertice'], ['recorrer', { origen: 'H' }]);
	assert.deepEqual(claves(aislado), ['inicio', 'sale.origen', 'sinVecinos', 'fin.faltan']);
	const solo = sesionCon('cola', {}, ...[...'ABCDEF'].map(vertice => ['quitarVertice', { vertice }]), ['recorrer', { origen: 'G' }]);
	assert.equal(claves(solo).at(-1), 'fin.solo');
	assert.deepEqual(claves(sesionCon('cola', {}, ['irA', { origen: 'A', destino: 'A' }])), ['inicio', 'sale.origen', 'llega', 'camino.mismo']);
});

test('cada arista se cuenta al mirarla: una vez si es dirigida y dos si no lo es', () => {
	const cuantas = dirigido => sesionCon('cola', { dirigido }, ['recorrer', { origen: 'A' }]).traza.at(-1).cuenta.aristas;
	assert.equal(cuantas(true), 9);
	assert.equal(cuantas(false), 18);
});

test('con pesos negativos avisa justo cuando se equivoca, y dice lo que miden de verdad', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= 60; semilla++) {
		alAzar(dijkstra, 'negativos', { semilla, operaciones: 50, revisar(sesion, contexto, nombre, args) {
			const m = sesion.modelo;
			if (nombre !== 'recorrer' || !m.origen) {
				return;
			}
			const real = distanciasEntreTodos(m)[args.origen];
			const falsas = m.vertices.map(v => v.id).filter(v => conocida(m, v) !== real[v]);
			const paso = claves(sesion);
			vistos.add(paso.at(-1));
			assert.equal(paso.includes('tarde'), falsas.length > 0, `${contexto}: solo hay error si alguna mejora llegó tarde`);
			assert.deepEqual(Object.keys(m.propuestas).sort(), falsas, contexto);
			falsas.forEach(v => assert.equal(m.propuestas[v].v, real[v], `${contexto}: distancia real de ${v}`));
			assert.equal(paso.at(-1) === 'negativo.sinFin', falsas.some(v => real[v] === -Infinity), contexto);
			assert.equal(nombrados(sesion, 'negativo.sinFin'), enumerar(falsas.filter(v => real[v] === -Infinity)), `${contexto}: a quién le falta el camino más corto`);
			assert.equal(nombrados(sesion, 'negativo.falso'), enumerar(falsas.filter(v => real[v] !== -Infinity)), `${contexto}: a quién se le da una distancia falsa`);
			assert.equal(paso.at(-1) === 'negativo.suerte', falsas.length === 0 && m.aristas.some(e => e.peso < 0), contexto);
		} });
	}
	for (const final of ['negativo.falso', 'negativo.sinFin', 'negativo.suerte', 'fin.todos', 'fin.faltan']) {
		assert.ok(vistos.has(final), `ninguna semilla ha acabado en ${final}`);
	}
});
