import test from 'node:test';
import assert from 'node:assert/strict';
import kruskal from '../../sitio/app/estructuras/grafos/kruskal/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 30;

// ---- Referencias ------------------------------------------------------------------

const cruza = (dentro, e) => dentro.has(e.de) !== dentro.has(e.a);
const suma = aristas => aristas.reduce((total, e) => total + e.peso, 0);

/** El de Prim, que crece desde un punto. Se repite en cada parte del grafo. */
function prim({ vertices, aristas }) {
	const pendientes = new Set(vertices.map(v => v.id));
	const elegidas = [];
	let partes = 0;
	while (pendientes.size > 0) {
		const [primero] = pendientes;
		const dentro = new Set([primero]);
		for (;;) {
			const salidas = aristas.filter(e => cruza(dentro, e));
			if (salidas.length === 0) {
				break;
			}
			const mejor = salidas.reduce((e, f) => (f.peso < e.peso ? f : e));
			elegidas.push(mejor);
			dentro.add(mejor.de).add(mejor.a);
		}
		dentro.forEach(v => pendientes.delete(v));
		partes++;
	}
	return { peso: suma(elegidas), cuantas: elegidas.length, partes };
}

/** Une una y otra vez los dos grupos más cercanos, buscándolos de cero cada vez. */
function agruparPorCercania({ vertices, aristas }, cuantos) {
	let grupos = vertices.map(v => new Set([v.id]));
	while (grupos.length > cuantos) {
		const grupoDe = v => grupos.find(g => g.has(v));
		const entreGrupos = aristas.filter(e => grupoDe(e.de) !== grupoDe(e.a));
		if (entreGrupos.length === 0) {
			break;
		}
		const cerca = entreGrupos.reduce((e, f) => (f.peso < e.peso ? f : e));
		const [g, h] = [grupoDe(cerca.de), grupoDe(cerca.a)];
		grupos = [...grupos.filter(x => x !== g && x !== h), new Set([...g, ...h])];
	}
	return grupos.map(g => [...g].sort().join('')).sort();
}

/** Prueba todos los subconjuntos de n − 1 aristas y se queda con el que menos pesa. */
function fuerzaBruta({ vertices, aristas }) {
	let mejor = Infinity;
	const elegir = (desde, elegidas) => {
		if (elegidas.length === vertices.length - 1) {
			if (agruparPorCercania({ vertices, aristas: elegidas }, 1).length === 1) {
				mejor = Math.min(mejor, suma(elegidas));
			}
			return;
		}
		for (let i = desde; i < aristas.length; i++) {
			elegir(i + 1, [...elegidas, aristas[i]]);
		}
	};
	elegir(0, []);
	return mejor;
}

const nombres = grupos => grupos.map(g => g.miembros.join('')).sort();

// ---- Pruebas ----------------------------------------------------------------------

test('une cada parte con el mismo peso que Prim y sin una arista de más', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(kruskal, 'ordenadas', { semilla, operaciones: 60, revisar({ modelo, traza }, contexto, nombre) {
			if (nombre !== 'construir' || traza[0].clave.startsWith('nada.')) {
				return;
			}
			const referencia = prim(modelo);
			assert.equal(modelo.pesoTotal(), referencia.peso, contexto);
			assert.equal(modelo.elegidas.length, referencia.cuantas, contexto);
			assert.equal(new Set(modelo.elegidas).size, modelo.elegidas.length, contexto);
			assert.equal(modelo.grupos.length, referencia.partes, contexto);
			assert.deepEqual(nombres(modelo.grupos), agruparPorCercania({ vertices: modelo.vertices, aristas: modelo.elegidas.map(id => modelo.arista(id)) }, 1), contexto);
			assert.equal(traza.at(-1).cuenta.peso ?? 0, referencia.peso, `${contexto}: el contador de peso`);
		} });
	}
});

test('en grafos pequeños, no hay ningún otro árbol más barato', () => {
	for (const ejemplo of ['barrio', 'alejado', 'racimos', 'iguales', 'completo', 'arbol']) {
		const sesion = new Sesion(kruskal, { parametros: { ejemplo } });
		sesion.ejecutar('construir');
		assert.equal(sesion.modelo.pesoTotal(), fuerzaBruta(sesion.modelo), ejemplo);
	}
});

test('formar grupos da lo mismo que juntar siempre los dos más cercanos', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(kruskal, 'ordenadas', { semilla: semilla + 100, operaciones: 60, revisar({ modelo, traza }, contexto, nombre, { grupos } = {}) {
			if (nombre === 'agrupar' && !traza[0].clave.startsWith('nada.')) {
				assert.deepEqual(nombres(modelo.grupos), agruparPorCercania(modelo, grupos), contexto);
			}
		} });
	}
});

test('al formar grupos, ninguna arista entre dos de ellos es más barata que las elegidas', () => {
	for (const ejemplo of ['barrio', 'alejado', 'racimos', 'iguales', 'completo', 'arbol', 'dosPartes']) {
		const cuantos = new Sesion(kruskal, { parametros: { ejemplo } }).modelo.vertices.length;
		for (let grupos = 2; grupos < cuantos; grupos++) {
			const sesion = new Sesion(kruskal, { parametros: { ejemplo } });
			sesion.ejecutar('agrupar', { grupos });
			const { modelo, traza } = sesion;
			const contexto = `${ejemplo}, ${grupos} grupos`;
			assert.equal(modelo.grupos.length, grupos, contexto);
			assert.equal(traza.at(-1).clave, 'fin.grupos', contexto);
			const elegidas = modelo.elegidas.map(id => modelo.arista(id).peso);
			const entreGrupos = modelo.aristas.filter(e => modelo.grupos.every(g => !(g.miembros.includes(e.de) && g.miembros.includes(e.a))));
			entreGrupos.forEach(e => assert.ok(e.peso >= Math.max(...elegidas), `${contexto}: ${e.id}`));
		}
	}
});

test('pedir tantos grupos como vértices, o más, no une nada', () => {
	for (const grupos of [7, 8, 40]) {
		const sesion = new Sesion(kruskal);
		sesion.ejecutar('construir');
		sesion.ejecutar('agrupar', { grupos });
		assert.deepEqual(sesion.traza.map(c => c.clave), ['nada.demasiados']);
		assert.deepEqual([sesion.modelo.elegidas, sesion.modelo.grupos], [[], []], 'no quedan restos del árbol anterior');
	}
});

test('cambiar un peso cambia el árbol, y repetirlo no añade otra arista', () => {
	const sesion = new Sesion(kruskal);
	const { modelo } = sesion;
	sesion.ejecutar('conectar', { de: 'E', a: 'C', peso: 4 });
	assert.equal(sesion.traza.at(-1).clave, 'grafo.pesoCambia');
	sesion.ejecutar('conectar', { de: 'C', a: 'E', peso: 4 });
	assert.equal(sesion.traza.at(-1).clave, 'grafo.yaUnidos');
	assert.equal(modelo.aristas.length, 9);
	sesion.ejecutar('construir');
	assert.ok(modelo.elegidas.includes('C>E'));
	assert.equal(modelo.pesoTotal(), 13);
});

test('con dos vértices basta una arista, y con uno no hace falta ninguna', () => {
	const sesion = new Sesion(kruskal);
	['A', 'B', 'C', 'D', 'E'].forEach(vertice => sesion.ejecutar('quitarVertice', { vertice }));
	sesion.ejecutar('construir');
	assert.deepEqual(sesion.modelo.elegidas, ['F>G']);
	assert.equal(sesion.traza.at(-1).clave, 'fin.justas');
	sesion.ejecutar('desconectar', { de: 'F', a: 'G' });
	sesion.ejecutar('construir');
	assert.equal(sesion.traza.at(-1).clave, 'nada.sinAristas');
	sesion.ejecutar('quitarVertice', { vertice: 'F' });
	sesion.ejecutar('construir');
	assert.equal(sesion.traza.at(-1).clave, 'nada.unSolo');
	sesion.ejecutar('quitarVertice', { vertice: 'G' });
	sesion.ejecutar('construir');
	assert.equal(sesion.traza.at(-1).clave, 'nada.vacio');
});

test('mira las aristas de menor a mayor, decide bien cada una y se detiene a tiempo', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(kruskal, 'ordenadas', { semilla: semilla + 200, operaciones: 50, revisar({ modelo, traza }, contexto, nombre) {
			const miradas = traza.filter(c => c.clave === 'mira');
			if (miradas.length === 0) {
				return;
			}
			const pesos = miradas.map(c => Number(c.datos.peso.texto));
			assert.deepEqual(pesos, [...pesos].sort((a, b) => a - b), contexto);
			assert.equal(miradas.length, modelo.elegidas.length + modelo.descartadas.length, contexto);

			// Lo elegido hasta cada momento dice si la arista une o cierra un ciclo.
			const elegidas = [];
			for (const paso of traza.filter(c => c.clave === 'elige' || c.clave === 'descarta')) {
				const arista = modelo.arista(paso.datos.arista.id);
				const grupos = agruparPorCercania({ vertices: modelo.vertices, aristas: elegidas }, 1);
				const juntos = grupos.some(g => g.includes(arista.de) && g.includes(arista.a));
				assert.equal(paso.clave, juntos ? 'descarta' : 'elige', `${contexto}: ${arista.id}`);
				if (!juntos) {
					elegidas.push(arista);
				}
			}
			if (nombre === 'construir' && modelo.grupos.length === 1) {
				assert.equal(modelo.elegidas.length, modelo.vertices.length - 1, contexto);
				assert.equal(traza.at(-2).clave, 'elige', `${contexto}: tenía que haber parado antes`);
			}
		} });
	}
});

test('cada arista descartada es la más cara del ciclo que cerraría', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(kruskal, 'ordenadas', { semilla: semilla + 300, operaciones: 50, revisar({ modelo }, contexto) {
			for (const id of modelo.descartadas) {
				const arista = modelo.arista(id);
				const camino = modelo.aristasDe(modelo.caminoElegido(arista.de, arista.a));
				assert.ok(camino.length >= 2, contexto);
				camino.forEach(e => assert.ok(e.peso <= arista.peso, `${contexto}: ${e.id} pesa más que ${id}`));
			}
		} });
	}
});

test('dos grupos distintos nunca comparten color, ni con doce vértices en parejas', () => {
	const sesion = new Sesion(kruskal, { parametros: { ejemplo: 'dosPartes' } });
	for (let i = 0; i < 5; i++) {
		sesion.ejecutar('agregarVertice');
	}
	for (const { de, a } of [...sesion.modelo.aristas]) {
		sesion.ejecutar('desconectar', { de, a });
	}
	['AB', 'CD', 'EF', 'GH', 'IJ', 'KL'].forEach(([de, a], i) => sesion.ejecutar('conectar', { de, a, peso: i + 1 }));
	sesion.ejecutar('construir');
	const tonos = sesion.modelo.grupos.map(g => g.tono);
	assert.equal(tonos.length, 6);
	assert.equal(new Set(tonos).size, 6);
	assert.ok(tonos.every(Boolean));
});
