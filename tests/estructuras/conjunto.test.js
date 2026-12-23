import test from 'node:test';
import assert from 'node:assert/strict';
import conjunto from '../../sitio/app/estructuras/conjuntos/conjunto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const MAXIMO = 8;
const VARIANTES = ['hash', 'ordenado'];

const numeros = (a, b) => a - b;
const ordenados = valores => [...valores].sort(numeros);
const claves = sesion => sesion.traza.map(c => c.clave);
const cuenta = (sesion, que) => sesion.traza.at(-1).cuenta[que] || 0;
const guardados = (sesion, cual) => sesion.modelo.valores(cual).map(d => d.v);

/** Las operaciones de conjuntos, con los de JavaScript y sin ninguna gracia. */
const REFERENCIA = {
	unir: ({ a, b }) => [...new Set([...a, ...b])],
	cruzar: ({ a, b }) => [...a].filter(v => b.has(v)),
	restar: (c, { orden }) => [...c[orden[0]]].filter(v => !c[orden[1]].has(v)),
	contenido: (c, { orden }) => [...c[orden[0]]].every(v => c[orden[1]].has(v))
};

const hacer = (variante, acciones, inicio = {}) => {
	const sesion = new Sesion(conjunto, { variante, ...inicio });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
};
const con = (a, b) => [...(a.length ? [['cargar', { cual: 'a', valores: a }]] : []), ...(b.length ? [['cargar', { cual: 'b', valores: b }]] : [])];

for (const variante of VARIANTES) {
	test(`${variante}: se comporta como dos conjuntos`, () => {
		const salidas = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const esperado = { a: new Set(), b: new Set() };
			alAzar(conjunto, variante, { semilla, operaciones: 70, revisar(sesion, contexto, nombre, args) {
				const vistas = claves(sesion);
				const ultima = vistas.at(-1);
				const propio = esperado[args.cual];
				if (nombre === 'anadir') {
					assert.equal(ultima === 'anadir.repetido', propio.has(args.valor), contexto);
					assert.equal(ultima === 'lleno', !propio.has(args.valor) && propio.size === MAXIMO, contexto);
					if (propio.size < MAXIMO) { propio.add(args.valor); }
				}
				if (nombre === 'cargar') {
					args.valores.forEach(v => propio.size < MAXIMO && propio.add(v));
				}
				if (nombre === 'consultar') {
					assert.equal(ultima === 'consultar.si', propio.has(args.valor), contexto);
				}
				if (nombre === 'quitar') {
					assert.equal(ultima !== 'quitar.no', propio.delete(args.valor), contexto);
				}
				if (nombre === 'vaciar') {
					esperado.a.clear();
					esperado.b.clear();
				}
				if (['unir', 'cruzar', 'restar'].includes(nombre)) {
					const resultado = REFERENCIA[nombre](esperado, args);
					assert.deepEqual(sesion.modelo.r ? ordenados(guardados(sesion, 'r')) : [], ordenados(resultado), contexto);
				}
				if (nombre === 'contenido') {
					const dentro = REFERENCIA.contenido(esperado, args);
					assert.equal(['contenido.si', 'contenido.vacio'].includes(ultima), dentro, contexto);
				}
				for (const cual of ['a', 'b']) {
					assert.deepEqual(ordenados(guardados(sesion, cual)), ordenados(esperado[cual]), contexto);
				}
				assert.equal(sesion.modelo.viajera, null, contexto);
				salidas.add(ultima);
			} });
		}
		for (const clave of ['consultar.si', 'quitar.no', 'cruzar.fin', 'cruzar.nada', 'restar.fin', 'contenido.falta', 'contenido.noCabe']) {
			assert.ok(salidas.has(clave), `en ninguna semilla ha salido ${clave}`);
		}
	});

	test(`${variante}: combinar dos conjuntos no los cambia en ningún paso`, () => {
		const a = [4, 9, 15, 22, 31];
		const b = [9, 10, 22, 40];
		for (const accion of [['unir', {}], ['cruzar', {}], ['restar', { orden: 'ab' }], ['restar', { orden: 'ba' }], ['contenido', { orden: 'ab' }]]) {
			const sesion = hacer(variante, [...con(a, b), accion]);
			const antes = sesion.trazaDe(1).at(-1).descripcion;
			sesion.trazaDe(2).forEach(c => assert.ok(c.descripcion.startsWith(antes), `${accion}: ${c.descripcion}`));
		}
	});

	test(`${variante}: los casos con conjuntos vacíos`, () => {
		const ultima = (a, b, ...accion) => claves(hacer(variante, [...con(a, b), accion])).at(-1);
		assert.equal(ultima([], [], 'unir', {}), 'unir.vacios');
		assert.equal(ultima([3], [], 'cruzar', {}), 'cruzar.vacio');
		assert.equal(ultima([], [3], 'restar', { orden: 'ab' }), 'restar.vacio');
		assert.equal(ultima([], [], 'contenido', { orden: 'ab' }), 'contenido.vacio');
		assert.equal(ultima([], [3], 'contenido', { orden: 'ab' }), 'contenido.vacio');
		assert.equal(ultima([3], [], 'contenido', { orden: 'ab' }), 'contenido.noCabe');
		assert.equal(ultima([3, 4], [3, 4], 'restar', { orden: 'ab' }), 'restar.nada');
		for (const [a, b] of [[[], [5, 2]], [[5, 2], []]]) {
			assert.deepEqual(ordenados(guardados(hacer(variante, [...con(a, b), ['unir', {}]]), 'r')), [2, 5]);
		}
	});

	test(`${variante}: en los círculos, cada valor sale una vez y dentro de los suyos`, () => {
		for (let semilla = 1; semilla <= 15; semilla++) {
			alAzar(conjunto, variante, { semilla, revisar(sesion, contexto) {
				sesion.ajustar({ vista: 'circulos' });
				sesion.irAlFinal();
				const piezas = [...sesion.cuadro.figura.piezas.values()];
				const nodos = piezas.filter(p => p.tipo === 'nodo');
				const distintos = new Set([...guardados(sesion, 'a'), ...guardados(sesion, 'b')].map(String));
				assert.deepEqual(nodos.map(n => n.texto).filter(t => distintos.has(t)).sort(), [...distintos].sort(), contexto);
				// Fuera de los dos solo puede quedar el valor por el que se pregunta.
				assert.ok(nodos.length <= distintos.size + 1, contexto);
				for (const cual of ['a', 'b']) {
					const c = piezas.find(p => p.id === `circulo:${cual}`);
					const propios = guardados(sesion, cual).map(String);
					nodos.forEach(n => {
						const lejos = Math.hypot(n.x - c.x, n.y - c.y);
						assert.ok(propios.includes(n.texto) ? lejos + n.h / 2 <= c.w / 2 : lejos - n.h / 2 >= c.w / 2, `${contexto}: ${n.texto} y el círculo ${cual}`);
					});
				}
				nodos.forEach((n, i) => nodos.slice(i + 1).forEach(o => assert.ok(Math.hypot(n.x - o.x, n.y - o.y) >= 46, `${contexto}: ${n.texto} y ${o.texto} se pisan`)));
				sesion.ajustar({ vista: undefined });
			} });
		}
	});
}

test('hash: solo se compara con los de la misma cubeta', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(conjunto, 'hash', { semilla, revisar(sesion, contexto, nombre, { valor, cual }) {
			if (nombre !== 'consultar') {
				return;
			}
			const juntos = guardados(sesion, cual).filter(v => v % sesion.modelo.cubetas === valor % sesion.modelo.cubetas);
			const donde = juntos.indexOf(valor);
			assert.equal(cuenta(sesion, 'comparaciones'), donde < 0 ? juntos.length : donde + 1, contexto);
		} });
	}
});

test('hash: la intersección hace una pregunta por cada valor del más pequeño', () => {
	for (const [a, b] of [[[1, 2, 3, 4, 5, 6], [3, 9]], [[3, 9], [1, 2, 3, 4, 5, 6]], [[1, 2], [2, 3]]]) {
		const sesion = hacer('hash', [...con(a, b), ['cruzar', {}]]);
		assert.equal(cuenta(sesion, 'calculos'), Math.min(a.length, b.length));
	}
});

test('hash: con cualquier número de cubetas, cada valor queda en la de su resto', () => {
	for (let cubetas = 3; cubetas <= 7; cubetas++) {
		const sesion = hacer('hash', [...con([7, 14, 21, 0, 999], [5, 14]), ['unir', {}]], { parametros: { cubetas } });
		for (const cual of ['a', 'b', 'r']) {
			assert.equal(sesion.modelo[cual].length, cubetas);
			sesion.modelo[cual].forEach((cubeta, i) => cubeta.forEach(d => assert.equal(d.v % cubetas, i)));
		}
	}
});

test('ordenado: todo sale de menor a mayor, también a mitad de una operación', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(conjunto, 'ordenado', { semilla, revisar(sesion, contexto) {
			['a', 'b', 'r'].filter(cual => sesion.modelo[cual]).forEach(cual => assert.deepEqual(guardados(sesion, cual), ordenados(guardados(sesion, cual)), contexto));
			sesion.traza.forEach(c => assert.ok(c.reglas.every(r => r.cumple), `${contexto}, ${c.clave}`));
		} });
	}
});

test('ordenado: buscar cuesta lo que promete la búsqueda por mitades', () => {
	const datos = [4, 9, 15, 22, 28, 35, 41, 60];
	for (let n = 1; n <= MAXIMO; n++) {
		const sesion = hacer('ordenado', con(datos.slice(0, n), []));
		for (let valor = 0; valor <= 62; valor++) {
			sesion.ejecutar('consultar', { valor, cual: 'a' });
			assert.ok(cuenta(sesion, 'comparaciones') <= Math.floor(Math.log2(n)) + 1, `${n} valores, buscar ${valor}`);
		}
	}
});

test('ordenado: añadir y quitar mueven exactamente a los mayores', () => {
	const datos = [10, 20, 30, 40, 50];
	for (const valor of [5, 15, 25, 35, 45, 55]) {
		const sesion = hacer('ordenado', [...con(datos, []), ['anadir', { valor, cual: 'a' }]]);
		const mayores = datos.filter(v => v > valor).length;
		assert.equal(cuenta(sesion, 'movimientos'), mayores + 1, `añadir ${valor}`);
		sesion.ejecutar('quitar', { valor, cual: 'a' });
		assert.equal(cuenta(sesion, 'movimientos'), mayores, `quitar ${valor}`);
		assert.deepEqual(guardados(sesion, 'a'), datos);
	}
});

test('ordenado: con dos cursores nunca hay más comparaciones que valores', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(conjunto, 'ordenado', { semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
			const [n, m] = [guardados(sesion, 'a').length, guardados(sesion, 'b').length];
			if (['unir', 'cruzar', 'restar', 'contenido'].includes(nombre)) {
				assert.ok(cuenta(sesion, 'comparaciones') <= Math.max(0, n + m - 1), contexto);
			}
		} });
	}
	const peor = hacer('ordenado', [...con([1, 3, 5, 7], [2, 4, 6, 8]), ['unir', {}]]);
	assert.equal(cuenta(peor, 'comparaciones'), 7);
	const mejor = hacer('ordenado', [...con([1], [2, 4, 6, 8]), ['unir', {}]]);
	assert.equal(cuenta(mejor, 'comparaciones'), 1);
});

test('la pregunta de los cursores acierta con el que avanza', () => {
	const sesion = hacer('ordenado', [...con([1, 5, 9], [2, 5, 7]), ['unir', {}]]);
	const sitio = cuadro => ['a', 'b'].map(cual => cuadro.figura.piezas.get(`puntero:cursor:${cual}`)?.x);
	sesion.traza.forEach((cuadro, i) => {
		if (cuadro.respuesta === undefined) {
			return;
		}
		const [antes, ahora] = [sitio(sesion.traza[i - 1]), sitio(cuadro)];
		const avanza = [0, 1].filter(k => ahora[k] > antes[k]);
		assert.deepEqual(avanza, [[0], [1], [0, 1]][cuadro.respuesta], cuadro.clave);
	});
});

test('al añadir varios, solo se llama repetido a lo que está en el conjunto', () => {
	for (const variante of VARIANTES) {
		const lleno = hacer(variante, con([1, 2, 3, 4, 5, 6, 7, 8], []));
		lleno.ejecutar('cargar', { cual: 'a', valores: [9, 9] });
		assert.deepEqual(claves(lleno), ['lleno']);
		lleno.ejecutar('cargar', { cual: 'a', valores: [9, 9, 3] });
		assert.deepEqual(claves(lleno), ['cargar.repetidos', 'lleno']);
		assert.deepEqual(claves(hacer(variante, con([4, 4], []))), ['cargar.entran', 'cargar.repetidos']);
	}
});

test('ordenado: nunca se manda buscar en un lado en el que no queda ninguno', () => {
	const datos = [10, 20, 30, 40, 50, 60, 70, 80];
	for (let n = 1; n <= MAXIMO; n++) {
		for (let valor = 5; valor <= 85; valor += 5) {
			const vistas = claves(hacer('ordenado', [...con(datos.slice(0, n), []), ['consultar', { valor, cual: 'a' }]]));
			vistas.forEach((clave, i) => {
				if (['mitad.menor', 'mitad.mayor'].includes(clave)) {
					assert.match(vistas[i + 1], /^mitad/, `${n} valores, buscar ${valor}`);
				}
			});
		}
	}
});

test('ordenado: con un conjunto vacío no se habla de su menor valor', () => {
	const primera = (a, b, ...accion) => claves(hacer('ordenado', [...con(a, b), accion]))[0];
	assert.equal(primera([], [3], 'unir', {}), 'unir.conVacio');
	assert.equal(primera([3], [], 'unir', {}), 'unir.conVacio');
	assert.equal(primera([3], [], 'restar', { orden: 'ab' }), 'restar.conVacio');
	assert.equal(primera([3], [4], 'unir', {}), 'unir.empieza');
});
