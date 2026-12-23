import test from 'node:test';
import assert from 'node:assert/strict';
import grafo from '../../sitio/app/estructuras/grafos/grafo/index.js';
import { EJEMPLOS, MAX_ARISTAS, MAX_VERTICES } from '../../sitio/app/estructuras/grafos/grafo/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(grafo.variantes);
const SEMILLAS = 20;

// ---- Referencia: vértices en un arreglo y aristas como parejas en un conjunto ----

class Referencia {
	constructor({ ejemplo, dirigido }) {
		this.dirigido = dirigido;
		this.vertices = Object.keys(EJEMPLOS[ejemplo].vertices);
		this.parejas = new Set(EJEMPLOS[ejemplo].aristas.map(par => this.clave(par[0], par[1])));
	}

	/** Sin dirigir, AB y BA son la misma pareja. */
	clave(a, b) {
		return this.dirigido ? a + b : [a, b].sort().join('');
	}

	hay(a, b) {
		return this.parejas.has(this.clave(a, b));
	}

	aplicar(nombre, { de, a, vertice }, nuevo) {
		if (nombre === 'conectar' && de !== a && this.parejas.size < MAX_ARISTAS) {
			this.parejas.add(this.clave(de, a));
		}
		if (nombre === 'desconectar') {
			this.parejas.delete(this.clave(de, a));
		}
		if (nombre === 'agregarVertice' && this.vertices.length < MAX_VERTICES) {
			assert.ok(nuevo && !this.vertices.includes(nuevo), 'el vértice nuevo tiene un nombre libre');
			this.vertices.push(nuevo);
		}
		if (nombre === 'quitarVertice') {
			this.vertices = this.vertices.filter(v => v !== vertice);
			this.parejas = new Set([...this.parejas].filter(p => !p.includes(vertice)));
		}
	}

	/** Todas las parejas [de, a] por las que se puede pasar. */
	pasos() {
		return this.vertices.flatMap(a => this.vertices.filter(b => a !== b && this.hay(a, b)).map(b => a + b)).sort();
	}

	vecinos(v) {
		return this.vertices.filter(w => w !== v && this.hay(v, w)).sort();
	}

	llegan(v) {
		return this.vertices.filter(w => w !== v && this.hay(w, v)).sort();
	}
}

// ---- Leer cada representación sin pasar por los métodos del modelo ----------------

const doble = (m, pares) => (m.dirigido ? pares : pares.flatMap(p => [p, p[1] + p[0]]));

const LEER = {
	matriz: m => m.celdas.flatMap((fila, f) => fila.flatMap((uno, c) => (uno ? [m.nombres[f] + m.nombres[c]] : []))),
	listas: m => m.cabeceras.flatMap(c => {
		const pares = [];
		for (let n = c.primero; n; n = n.sig) {
			pares.push(c.v + n.v);
		}
		return pares;
	}),
	aristas: m => doble(m, m.filas.map(f => f.de.v + f.a.v)),
	incidencia: m => doble(m, m.columnas.map(({ marcas }) => {
		const filas = marcas.flatMap((marca, f) => (marca ? [f] : []));
		assert.equal(filas.length, 2, 'dos marcas por columna');
		const valores = filas.map(f => String(marcas[f].v)).sort();
		assert.deepEqual(valores, m.dirigido ? ['+1', '-1'] : ['1', '1']);
		const de = m.dirigido ? filas.find(f => marcas[f].v === -1) : filas[0];
		return m.nombres[de] + m.nombres[filas.find(f => f !== de)];
	})),
	compacta: m => m.nombres.flatMap((id, k) => m.destinos.slice(m.comienzos[k].v, m.comienzos[k + 1].v).map(d => id + d.v))
};

const NOMBRES = {
	matriz: m => m.nombres, listas: m => m.cabeceras.map(c => c.v), aristas: m => m.nombres.map(d => d.v), incidencia: m => m.nombres, compacta: m => m.nombres
};

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const leidas = sesion => sesion.traza.at(-1).cuenta.accesos || 0;
const HAY = /^(matriz\.si|listas\.esta|tabla\.esta|incidencia\.une|compacta\.esta)$/;
const lista = texto => (!texto || texto === 'ninguno' ? [] : texto.split(/, | [ye] /));

/** Recorre operaciones al azar con todas las formas del grafo, llevando la referencia al lado. */
function comparar(variante, revisar) {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const parametros = { ejemplo: Object.keys(EJEMPLOS)[semilla % Object.keys(EJEMPLOS).length], dirigido: semilla % 2 === 1 };
		const ref = new Referencia(parametros);
		alAzar(grafo, variante, { semilla, operaciones: 80, parametros, revisar(sesion, contexto, nombre, args) {
			ref.aplicar(nombre, args, sesion.traza[0].datos.vertice?.texto);
			revisar(sesion, contexto, nombre, args, ref);
		} });
	}
}

// ---- Pruebas ---------------------------------------------------------------------

for (const variante of VARIANTES) {
	test(`${variante}: siempre guarda el mismo grafo que la referencia`, () => {
		comparar(variante, ({ modelo }, contexto, nombre, args, ref) => {
			assert.deepEqual(NOMBRES[variante](modelo), ref.vertices, `${contexto}: vértices`);
			assert.deepEqual(modelo.vertices.map(v => v.id), ref.vertices, `${contexto}: vértices del dibujo`);
			assert.deepEqual(LEER[variante](modelo).sort(), ref.pasos(), `${contexto}: aristas`);
			assert.equal(modelo.aristas.length, ref.parejas.size, `${contexto}: aristas del dibujo`);
		});
	});

	test(`${variante}: contesta bien a las tres preguntas`, () => {
		comparar(variante, (sesion, contexto, nombre, args, ref) => {
			const ultimo = sesion.traza.at(-1);
			if (nombre === 'preguntar' && args.de !== args.a) {
				assert.equal(HAY.test(ultimo.clave), ref.hay(args.de, args.a), `${contexto}: ${ultimo.clave}`);
			}
			if (nombre === 'listar') {
				assert.deepEqual(lista(ultimo.datos.vecinos?.texto).sort(), ref.vecinos(args.vertice), contexto);
			}
			if (nombre === 'grado' && ref.parejas.size > 0) {
				const numero = (paso, dato) => Number(sesion.traza[paso].datos[dato].texto);
				const [salen, llegan] = [ref.vecinos(args.vertice).length, ref.llegan(args.vertice).length];
				if (!ref.dirigido) {
					assert.equal(numero(0, 'grado'), salen, contexto);
				}
				else if (sesion.traza.length === 1) {
					assert.deepEqual([numero(0, 'salen'), numero(0, 'llegan')], [salen, llegan], contexto);
				}
				else {
					assert.deepEqual([numero(0, 'grado'), numero(1, 'grado')], [salen, llegan], contexto);
				}
			}
		});
	});

	test(`${variante}: lo señalado como encontrado son justo los vecinos`, () => {
		comparar(variante, (sesion, contexto, nombre, args, ref) => {
			if (nombre === 'listar') {
				const senalados = sesion.modelo.vertices.filter(v => sesion.traza.at(-1).figura.piezas.get(v.id).estado === 'encontrado');
				assert.deepEqual(senalados.map(v => v.id).sort(), ref.vecinos(args.vertice), contexto);
			}
		});
	});
}

test('cada representación lee lo que promete y ni una casilla más', () => {
	const n = ref => ref.vertices.length;
	const m = ref => ref.parejas.size;
	const promesas = {
		matriz: { preguntar: () => [1, 1], listar: ref => [n(ref), n(ref)] },
		listas: { preguntar: (ref, { de }) => [0, ref.vecinos(de).length], listar: (ref, { vertice }) => Array(2).fill(ref.vecinos(vertice).length) },
		aristas: { preguntar: ref => [0, m(ref)], listar: ref => [m(ref), m(ref)] },
		incidencia: { preguntar: (ref, { de }) => [0, m(ref) + ref.vecinos(de).length], listar: ref => [m(ref), m(ref) * n(ref)] },
		compacta: { preguntar: (ref, { de }) => [2, 2 + ref.vecinos(de).length], listar: (ref, { vertice }) => Array(2).fill(2 + ref.vecinos(vertice).length) }
	};
	for (const variante of VARIANTES) {
		comparar(variante, (sesion, contexto, nombre, args, ref) => {
			const promesa = promesas[variante][nombre];
			if (promesa && (nombre === 'listar' || args.de !== args.a)) {
				const [min, max] = promesa(ref, args);
				assert.ok(leidas(sesion) >= min && leidas(sesion) <= max, `${contexto}: ${leidas(sesion)} lecturas, y se esperaban de ${min} a ${max}`);
			}
		});
	}
});

test('decir que no hay arista obliga a leerlo todo, salvo en la matriz', () => {
	const todo = { listas: (ref, v) => ref.vecinos(v).length, aristas: ref => ref.parejas.size, compacta: (ref, v) => 2 + ref.vecinos(v).length, matriz: () => 1 };
	for (const [variante, cuanto] of Object.entries(todo)) {
		comparar(variante, (sesion, contexto, nombre, { de, a }, ref) => {
			if (nombre === 'preguntar' && de !== a && !ref.hay(de, a)) {
				assert.equal(leidas(sesion), cuanto(ref, de), contexto);
			}
		});
	}
});

test('a mitad de una operación sin dirigir la regla se rompe, y al final se cumple', () => {
	for (const [variante, clave] of [['matriz', 'matriz.apunta'], ['listas', 'listas.engancha'], ['compacta', 'compacta.suma']]) {
		const sesion = new Sesion(grafo, { variante });
		sesion.ejecutar('conectar', { de: 'C', a: 'D' });
		assert.equal(sesion.traza.find(c => c.clave === clave).reglas[0].cumple, false, `${variante}: con la mitad apuntada`);
		assert.ok(sesion.traza.at(-1).reglas.every(r => r.cumple), variante);
	}
});

test('en la matriz, quitar un vértice mueve solo lo que iba detrás', () => {
	for (const vertice of 'ABCDEF') {
		const sesion = new Sesion(grafo, { variante: 'matriz' });
		const { modelo } = sesion;
		const antes = new Map(modelo.nombres.flatMap((f, i) => modelo.nombres.map((c, j) => [f + c, [i, j]])));
		sesion.ejecutar('quitarVertice', { vertice });
		const cambian = modelo.nombres.flatMap((f, i) => modelo.nombres.filter((c, j) => String(antes.get(f + c)) !== String([i, j])));
		assert.equal(sesion.traza.at(-1).cuenta.movimientos || 0, cambian.length, vertice);
	}
});

test('en la tabla, cortar mueve como mucho una fila y las demás no cambian de sitio', () => {
	comparar('aristas', (sesion, contexto, nombre) => {
		if (nombre === 'desconectar') {
			assert.ok((sesion.traza.at(-1).cuenta.movimientos || 0) <= 1, contexto);
		}
	});
});

test('en la compacta, los comienzos van de 0 al número de destinos sin bajar nunca', () => {
	comparar('compacta', ({ modelo }, contexto) => {
		const comienzos = modelo.comienzos.map(d => d.v);
		assert.equal(comienzos.length, modelo.nombres.length + 1, contexto);
		assert.equal(comienzos[0], 0, contexto);
		assert.equal(comienzos.at(-1), modelo.destinos.length, contexto);
		assert.ok(comienzos.every((c, i) => i === 0 || c >= comienzos[i - 1]), contexto);
	});
});

test('construir la compacta reparte igual que ordenar las aristas por su origen', () => {
	for (const ejemplo of Object.keys(EJEMPLOS)) {
		for (const dirigido of [false, true]) {
			const sesion = new Sesion(grafo, { variante: 'compacta', parametros: { ejemplo, dirigido } });
			const { modelo } = sesion;
			const salidas = modelo.aristas.flatMap(e => (dirigido ? [[e.de, e.a]] : [[e.de, e.a], [e.a, e.de]]));
			// sort conserva el orden de llegada entre las que salen del mismo sitio.
			const esperado = salidas.sort((p, q) => modelo.nombres.indexOf(p[0]) - modelo.nombres.indexOf(q[0])).map(p => p[1]);
			sesion.ejecutar('construir');
			assert.deepEqual(modelo.destinos.map(d => d.v), esperado, `${ejemplo}, ${dirigido ? 'dirigido' : 'no dirigido'}`);
			assert.equal(modelo.apoyo, null);
		}
	}
});

test('el grado en la compacta son dos lecturas, haya los vecinos que haya', () => {
	comparar('compacta', (sesion, contexto, nombre) => {
		if (nombre === 'grado') {
			assert.equal(sesion.traza[0].cuenta.accesos, 2, contexto);
		}
	});
});

test('la vista sin dibujo sirve para todos los ejemplos', () => {
	for (const variante of VARIANTES) {
		for (const { parametros, preparar = [], mostrar } of grafo.variantes[variante].escenarios) {
			const sesion = new Sesion(grafo, { variante, parametros, ajustes: { vista: 'datos' } });
			sesion.ejecutarVarias([...preparar, ...mostrar]);
			for (const { figura } of sesion.traza) {
				assert.ok(figura.piezas.has('titulo:datos') && !figura.piezas.has('titulo:grafo') && !figura.piezas.has('A'), variante);
			}
		}
	}
});

test('los límites de vértices y de aristas se respetan', () => {
	for (const variante of VARIANTES) {
		const sesion = new Sesion(grafo, { variante, parametros: { ejemplo: 'completo' } });
		for (let k = 0; k < 6; k++) {
			sesion.ejecutar('agregarVertice');
		}
		assert.deepEqual(clavesDe(sesion), ['lleno']);
		assert.equal(sesion.modelo.vertices.length, MAX_VERTICES);
		for (const a of 'BCDE') {
			sesion.ejecutar('conectar', { de: 'F', a });
		}
		assert.deepEqual(clavesDe(sesion), ['sinSitio']);
		assert.equal(sesion.modelo.aristas.length, MAX_ARISTAS);
	}
});

// ---- Verdad de lo que se cuenta ----------------------------------------------------

const pasoDe = (sesion, clave) => sesion.traza.find(c => c.clave === clave);
const sePregunta = (sesion, clave) => pasoDe(sesion, clave).respuesta !== undefined;

/** Deja un grafo de cero con estos vértices (A, B, C…) y estas aristas. */
function montar(variante, dirigido, vertices, aristas) {
	const sesion = new Sesion(grafo, { variante, parametros: { ejemplo: 'vacio', dirigido } });
	for (let k = 0; k < vertices; k++) {
		sesion.ejecutar('agregarVertice');
	}
	for (const [de, a] of aristas) {
		sesion.ejecutar('conectar', { de, a });
	}
	return sesion;
}

test('no se pregunta cuando dos respuestas serían la misma', () => {
	const casos = [
		// [variante, dirigido, vértices, aristas, operación, argumentos, paso, ¿se pregunta?]
		['listas', false, 3, ['AB', 'AC'], 'quitarVertice', { vertice: 'A' }, 'listas.guia', false],
		['listas', false, 3, ['AB', 'AC'], 'quitarVertice', { vertice: 'B' }, 'listas.guia', true],
		['listas', true, 2, ['AB'], 'quitarVertice', { vertice: 'A' }, 'listas.barrido', false],
		['listas', true, 2, ['AB'], 'quitarVertice', { vertice: 'B' }, 'listas.barrido', true],
		['aristas', false, 4, ['AB', 'BC', 'CD'], 'desconectar', { de: 'B', a: 'C' }, 'tabla.tapa', false],
		['aristas', false, 4, ['AB', 'BC', 'CD'], 'desconectar', { de: 'A', a: 'B' }, 'tabla.tapa', true],
		['aristas', true, 4, ['AB', 'BC'], 'conectar', { de: 'B', a: 'D' }, 'tabla.anadeDirigida', false],
		['aristas', true, 4, ['AB', 'BC'], 'conectar', { de: 'A', a: 'D' }, 'tabla.anadeDirigida', true],
		['incidencia', false, 2, [], 'conectar', { de: 'A', a: 'B' }, 'incidencia.extremos', false],
		['incidencia', false, 3, [], 'conectar', { de: 'A', a: 'B' }, 'incidencia.extremos', true],
		['matriz', false, 1, [], 'listar', { vertice: 'A' }, 'matriz.fila', false],
		['matriz', false, 2, [], 'listar', { vertice: 'A' }, 'matriz.fila', true]
	];
	for (const [variante, dirigido, vertices, aristas, operacion, args, clave, esperado] of casos) {
		const sesion = montar(variante, dirigido, vertices, aristas);
		sesion.ejecutar(operacion, args);
		assert.equal(sePregunta(sesion, clave), esperado, `${variante}, ${clave}, ${JSON.stringify(args)}`);
	}
});

test('en la incidencia dirigida, cortar la ida deja la vuelta', () => {
	const sesion = montar('incidencia', true, 3, ['BA', 'AB']);
	sesion.ejecutar('desconectar', { de: 'A', a: 'B' });
	assert.equal(pasoDe(sesion, 'incidencia.buscaSentido').datos.nombre.texto, 'e2');
	// Dos casillas de la fila de A y, solo en la columna que sale de A, la de B.
	assert.equal(leidas(sesion), 3);
	assert.deepEqual(LEER.incidencia(sesion.modelo), ['BA']);
});

test('en la incidencia, añadir una fila copia todas las casillas que había', () => {
	const sesion = new Sesion(grafo, { variante: 'incidencia' });
	sesion.ejecutar('agregarVertice');
	assert.equal(sesion.traza.at(-1).cuenta.copias, 6 * 7);
});
