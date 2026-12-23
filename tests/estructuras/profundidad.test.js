import test from 'node:test';
import assert from 'node:assert/strict';
import profundidad from '../../sitio/app/estructuras/grafos/profundidad/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar, sinEfecto } from '../kit/bateria.js';

const SEMILLAS = 24;

// ---- Referencias ----------------------------------------------------------------

/** Vecinos por orden alfabético: { A: ['B', 'C'], ... } */
function listas(m) {
	const vecinos = Object.fromEntries(m.vertices.map(v => [v.id, []]));
	for (const { de, a } of m.aristas) {
		vecinos[de].push(a);
		if (!m.dirigido) {
			vecinos[a].push(de);
		}
	}
	Object.values(vecinos).forEach(l => l.sort());
	return vecinos;
}

/** El recorrido de los libros, en pocas líneas. */
function recorrido(vecinos, salidas) {
	const [entran, salen, padre] = [[], [], {}];
	const visitar = v => {
		entran.push(v);
		for (const w of vecinos[v]) {
			if (!entran.includes(w)) {
				padre[w] = v;
				visitar(w);
			}
		}
		salen.push(v);
	};
	salidas.forEach(v => entran.includes(v) || visitar(v));
	return { entran, salen, padre };
}

/** A quién se llega desde cada uno, a fuerza de repetir hasta que nada cambie. */
function alcanzables(vecinos) {
	const llega = Object.fromEntries(Object.entries(vecinos).map(([v, l]) => [v, new Set(l)]));
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const v of Object.keys(llega)) {
			for (const w of [...llega[v]]) {
				for (const x of llega[w]) {
					if (!llega[v].has(x)) {
						llega[v].add(x);
						cambia = true;
					}
				}
			}
		}
	}
	return llega;
}

/** ¿Cuelga v de u en el bosque del recorrido? */
function cuelga(padre, v, u) {
	for (let x = v; x !== undefined; x = padre[x]) {
		if (x === u) {
			return true;
		}
	}
	return false;
}

const ids = m => m.vertices.map(v => v.id);
const existe = (m, args) => ids(m).includes(args.origen);
const claves = sesion => sesion.traza.map(c => c.clave);

// ---- Recursivo ------------------------------------------------------------------

test('el recursivo entra y sale en el orden de los libros', () => {
	let recorridos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(profundidad, 'recursivo', { semilla, revisar(sesion, contexto, nombre, args) {
			const { modelo } = sesion;
			if (sinEfecto(sesion)) {
				return;
			}
			if (nombre !== 'recorrerTodo' && !(nombre === 'recorrer' && existe(modelo, args))) {
				assert.equal(modelo.entran.length, 0, contexto);
				return;
			}
			recorridos++;
			const vecinos = listas(modelo);
			const esperado = recorrido(vecinos, nombre === 'recorrer' ? [args.origen] : ids(modelo));
			assert.deepEqual(modelo.entran, esperado.entran, contexto);
			assert.deepEqual(modelo.salen, esperado.salen, contexto);
			assert.equal(modelo.pila.length, 0, contexto);
			// Por aquí se entró: una arista por cada vértice que tiene padre.
			const porDonde = Object.entries(esperado.padre).map(([v, u]) => modelo.aristaEntre(u, v).id);
			assert.deepEqual([...modelo.arbol].sort(), porDonde.sort(), contexto);
			if (nombre === 'recorrer') {
				assert.deepEqual(new Set(modelo.entran), alcanzables(vecinos)[args.origen].add(args.origen), contexto);
			}
		} });
	}
	assert.ok(recorridos > 200, `solo se han hecho ${recorridos} recorridos`);
});

test('los momentos van de 1 a 2n y dicen quién cuelga de quién', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(profundidad, 'recursivo', { semilla, revisar({ modelo: m }, contexto) {
			const momentos = [...Object.values(m.entrada), ...Object.values(m.salida)].sort((a, b) => a - b);
			assert.deepEqual(momentos, momentos.map((_, i) => i + 1), contexto);
			assert.equal(m.reloj, 2 * m.entran.length, contexto);
			const { padre } = recorrido(listas(m), m.entran);
			for (const u of m.entran) {
				for (const v of m.entran) {
					const dentro = m.entrada[u] <= m.entrada[v] && m.salida[v] <= m.salida[u];
					assert.equal(dentro, cuelga(padre, v, u), `${contexto}: ${v} dentro de ${u}`);
				}
			}
		} });
	}
});

test('en una cadena la pila llega a tenerlos a todos', () => {
	const sesion = new Sesion(profundidad, { variante: 'recursivo', parametros: { ejemplo: 'cadena' } });
	sesion.ejecutar('recorrer', { origen: 'A' });
	assert.equal(sesion.modelo.masAlta, 7);
	sesion.ejecutar('recorrer', { origen: 'D' });
	assert.equal(sesion.modelo.masAlta, 4);
});

test('en la pila salen en gris los vecinos ya mirados, y solo esos', () => {
	for (const ejemplo of ['barrio', 'arbol', 'completo']) {
		const sesion = new Sesion(profundidad, { variante: 'recursivo', parametros: { ejemplo } });
		sesion.ejecutar('recorrer', { origen: 'A' });
		const vecinos = listas(sesion.modelo);
		for (const { datos, figura } of sesion.traza.filter(c => c.clave === 'baja')) {
			const [actual, vecino] = [datos.actual.texto, datos.vecino.texto];
			const grises = vecinos[actual].filter(v => figura.piezas.get(`marco.${actual}.${v}`).estado === 'descartado');
			assert.deepEqual(grises, vecinos[actual].slice(0, vecinos[actual].indexOf(vecino) + 1), `${ejemplo}: de ${actual} a ${vecino}`);
		}
	}
});

test('ninguna arista vertical tapa los momentos de un vértice', () => {
	for (const ejemplo of ['barrio', 'clases', 'arbol', 'dosPartes']) {
		const sesion = new Sesion(profundidad, { variante: 'recursivo', parametros: { ejemplo } });
		sesion.ejecutar('recorrerTodo');
		const { piezas } = sesion.traza.at(-1).figura;
		for (const { de, a } of sesion.modelo.aristas) {
			for (const [v, w] of [[de, a], [a, de]]) {
				const [vertice, otro, rotulo] = [piezas.get(v), piezas.get(w), piezas.get(`momentos.${v}`)];
				const haciaElRotulo = (otro.y - vertice.y) * (rotulo.y - vertice.y) > 0;
				assert.ok(otro.x !== vertice.x || !haciaElRotulo, `${ejemplo}: ${v} con ${w}`);
			}
		}
	}
});

// ---- Con una pila ---------------------------------------------------------------

test('la pila explícita recorre en profundidad, con los vecinos al derecho o al revés', () => {
	for (const apilar of ['inverso', 'alfabetico']) {
		for (const ejemplo of ['barrio', 'clases', 'completo', 'dosPartes', 'tareas']) {
			for (const dirigido of [false, true]) {
				for (let semilla = 1; semilla <= 4; semilla++) {
					alAzar(profundidad, 'pila', { semilla, parametros: { apilar, ejemplo, dirigido }, revisar({ modelo }, contexto, nombre, args) {
						if (nombre !== 'recorrer' || !existe(modelo, args)) {
							return;
						}
						// Apilar de la Z a la A equivale al recursivo; de la A a la Z, al recursivo con las listas del revés.
						const vecinos = listas(modelo);
						if (apilar === 'alfabetico') {
							Object.values(vecinos).forEach(l => l.reverse());
						}
						const { entran, padre } = recorrido(vecinos, [args.origen]);
						assert.deepEqual(modelo.orden.map(p => p.v), entran, contexto);
						assert.deepEqual(modelo.orden.slice(1).map(p => p.por), entran.slice(1).map(v => padre[v]), contexto);
					} });
				}
			}
		}
	}
});

test('si alguien ya esperaba más abajo, se vuelve a apilar arriba', () => {
	const sesion = new Sesion(profundidad, { variante: 'pila' });
	sesion.ejecutar('recorrer', { origen: 'A' });
	assert.deepEqual(sesion.modelo.orden.map(p => `${p.v}${p.por ?? ''}`), ['A', 'CA', 'EC', 'FE', 'GF', 'DF', 'BD']);
	assert.equal(sesion.traza.at(-1).cuenta.apilados, 9);
});

test('lo apilado se visita o se descarta, y sin ciclos no hay nada que descartar', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(profundidad, 'pila', { semilla, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'recorrer' && existe(sesion.modelo, args)) {
				const { apilados = 0, visitas } = sesion.traza.at(-1).cuenta;
				const sobra = claves(sesion).some(c => c === 'pila.sobra' || c === 'pila.sobran');
				assert.equal(sobra, apilados + 1 > visitas, contexto);
			}
		} });
	}
	const arbol = new Sesion(profundidad, { variante: 'pila', parametros: { ejemplo: 'arbol' } });
	arbol.ejecutar('recorrer', { origen: 'B' });
	assert.equal(arbol.traza.at(-1).cuenta.apilados, 6);
	assert.ok(!claves(arbol).includes('pila.sobra'));
});

// ---- Tipos de arista ------------------------------------------------------------

test('cada arista recibe la clase que le toca según el bosque', () => {
	const vistas = new Set();
	for (const dirigido of [true, false]) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(profundidad, 'aristas', { semilla, parametros: { dirigido, ejemplo: ['clases', 'barrio', 'completo', 'tareas'][semilla % 4] }, revisar({ modelo: m }, contexto, nombre, args) {
				if (nombre !== 'clasificar' || !existe(m, args)) {
					return;
				}
				const vecinos = listas(m);
				const { padre } = recorrido(vecinos, [args.origen, ...ids(m)]);
				assert.equal(Object.keys(m.clase).length, m.aristas.length, contexto);
				for (const { id, de, a } of m.aristas) {
					const esDelArbol = padre[a] === de || (!dirigido && padre[de] === a);
					const esperada = esDelArbol ? 'arbol' : cuelga(padre, de, a) || (!dirigido && cuelga(padre, a, de)) ? 'atras' : cuelga(padre, a, de) ? 'delante' : 'cruzada';
					assert.equal(m.clase[id], esperada, `${contexto}: ${id}`);
					vistas.add(`${dirigido} ${esperada}`);
				}
				// Hay alguna hacia atrás exactamente cuando hay un ciclo.
				const llega = alcanzables(vecinos);
				const partes = new Set(ids(m).map(v => [...llega[v], v].sort()[0])).size;
				const hayCiclo = dirigido ? ids(m).some(v => llega[v].has(v)) : m.aristas.length > m.vertices.length - partes;
				assert.equal(m.cuantas().atras > 0, hayCiclo, contexto);
			} });
		}
	}
	assert.deepEqual([...vistas].sort(), ['false arbol', 'false atras', 'true arbol', 'true atras', 'true cruzada', 'true delante']);
});

test('el ejemplo de las cuatro clases las tiene todas, y cambian con la salida', () => {
	const sesion = new Sesion(profundidad, { variante: 'aristas' });
	sesion.ejecutar('clasificar', { origen: 'A' });
	assert.deepEqual(sesion.modelo.clase, { 'A>B': 'arbol', 'B>E': 'arbol', 'E>D': 'arbol', 'D>B': 'atras', 'A>D': 'delante', 'C>E': 'cruzada', 'C>F': 'arbol' });
	// En el dibujo, cada clase lleva su trazo y su nombre.
	const { piezas } = sesion.traza.at(-1).figura;
	const trazos = ['D>B', 'A>D', 'C>E'].map(id => [piezas.get(id).trazo, piezas.get(id).peso]);
	assert.deepEqual(trazos, [['discontinuo', 'atrás'], ['solido', 'delante'], ['punteado', 'cruzada']]);
	sesion.ejecutar('clasificar', { origen: 'C' });
	assert.equal(sesion.modelo.clase['C>E'], 'arbol');
	assert.equal(sesion.modelo.clase['A>B'], 'cruzada');
});

test('sin aristas no se presume de haberlas clasificado, y con la pila vacía no se promete seguir', () => {
	const suelto = new Sesion(profundidad, { variante: 'aristas', parametros: { ejemplo: 'cadena' } });
	[...'ABCDEF'].forEach(vertice => suelto.ejecutar('quitarVertice', { vertice }));
	suelto.ejecutar('clasificar', { origen: 'G' });
	assert.deepEqual(claves(suelto), ['clase.inicio', 'clase.ultimo', 'clase.finSinAristas']);
	const arbol = new Sesion(profundidad, { variante: 'pila', parametros: { ejemplo: 'arbol' } });
	arbol.ejecutar('recorrer', { origen: 'A' });
	assert.equal(claves(arbol).filter(c => c === 'pila.nadaMas').length, 1);
	assert.equal(claves(arbol).at(-2), 'pila.nadaMas');
});
