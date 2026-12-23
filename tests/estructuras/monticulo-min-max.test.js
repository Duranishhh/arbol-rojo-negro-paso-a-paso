import test from 'node:test';
import assert from 'node:assert/strict';
import minMax from '../../sitio/app/estructuras/monticulos/monticulo-min-max/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const CAPACIDAD = 31;
const enOrden = valores => [...valores].sort((a, b) => a - b);

// ---- Referencia: un arreglo ordenado, y la definición de cada regla ----------------

/** Lo que cada operación le hace a un arreglo ordenado. */
function aplicar(valores, nombre, args) {
	switch (nombre) {
		case 'insertar': return valores.length < CAPACIDAD ? enOrden([...valores, args.valor]) : valores;
		case 'extraerMin': return valores.slice(1);
		case 'extraerMax': return valores.slice(0, -1);
		case 'construir': return enOrden(args.valores);
		case 'vaciar': return [];
		default: return valores;
	}
}

const debajo = (i, n) => [2 * i + 1, 2 * i + 2].filter(h => h < n).flatMap(h => [h, ...debajo(h, n)]);
const nivel = i => (i === 0 ? 0 : 1 + nivel(Math.floor((i - 1) / 2)));

const REVISAR = {
	/** Cada valor contra todos los que tiene debajo. */
	minMax(v, contexto) {
		v.forEach((valor, i) => debajo(i, v.length).forEach(j => {
			assert.ok(nivel(i) % 2 === 0 ? valor <= v[j] : valor >= v[j], `${contexto}: ${valor} (posición ${i}) y ${v[j]} (posición ${j})`);
		}));
	},
	/** Los nodos van de dos en dos y cada uno abarca a todos los que tiene debajo. */
	intervalos(v, contexto) {
		const nodos = Array.from({ length: Math.ceil(v.length / 2) }, (_, k) => [v[2 * k], v[2 * k + 1] ?? v[2 * k]]);
		nodos.forEach(([a, b], k) => {
			assert.ok(a <= b, `${contexto}: nodo ${k} al revés`);
			debajo(k, nodos.length).forEach(j => assert.ok(a <= nodos[j][0] && nodos[j][1] <= b, `${contexto}: el nodo ${j} no cabe en el ${k}`));
		});
	}
};

const valoresDe = m => m.datos.map(d => d.v);

function comprobar(m, esperado, idVariante, contexto) {
	assert.deepEqual(enOrden(valoresDe(m)), esperado, contexto);
	REVISAR[idVariante](valoresDe(m), contexto);
	if (esperado.length > 0) {
		assert.equal(m.menor.v, esperado[0], `${contexto}: el menor`);
		assert.equal(m.mayor.v, esperado.at(-1), `${contexto}: el mayor`);
	}
}

// ---- Pruebas ---------------------------------------------------------------------

for (const idVariante of ['minMax', 'intervalos']) {
	test(`${idVariante}: siempre salen el menor y el mayor`, () => {
		for (const semilla of SEMILLAS) {
			let esperado = [];
			alAzar(minMax, idVariante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				esperado = aplicar(esperado, nombre, args);
				comprobar(sesion.modelo, esperado, idVariante, contexto);
			} });
		}
	});

	test(`${idVariante}: miles de operaciones sin dibujo, con muchos repetidos`, () => {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 31);
			const m = new minMax.variantes[idVariante].modelo();
			m.crear({});
			let esperado = [];
			for (let k = 0; k < 1500; k++) {
				// Por rachas: unas veces crece y otras mengua, para pasar por todos los tamaños.
				const crece = Math.floor(k / 60) % 2 === 0;
				const nombre = azar.real() < (crece ? 0.75 : 0.3) ? 'insertar' : azar.elegir(['extraerMin', 'extraerMax']);
				const args = { valor: azar.entre(1, semilla % 2 ? 12 : 500) };
				m[nombre](args);
				esperado = aplicar(esperado, nombre, args);
				comprobar(m, esperado, idVariante, `semilla ${semilla}, operación ${k}: ${nombre} ${args.valor}`);
			}
		}
	});

	test(`${idVariante}: vaciarlo por un lado saca los valores en orden`, () => {
		for (const semilla of SEMILLAS) {
			const azar = crearAzar(semilla * 101);
			const valores = Array.from({ length: azar.entre(1, CAPACIDAD) }, () => azar.entre(-50, 50));
			for (const [nombre, extremo, orden] of [['extraerMin', 'menor', enOrden(valores)], ['extraerMax', 'mayor', enOrden(valores).reverse()]]) {
				const m = new minMax.variantes[idVariante].modelo();
				m.crear({});
				valores.forEach(valor => m.insertar({ valor }));
				const salen = [];
				while (m.datos.length > 0) {
					salen.push(m[extremo].v);
					m[nombre]({});
				}
				assert.deepEqual(salen, orden, `semilla ${semilla}, ${nombre}`);
			}
		}
	});
}

test('construir deja un mín-máx correcto con cualquier cantidad', () => {
	for (const semilla of SEMILLAS) {
		const azar = crearAzar(semilla * 7);
		for (let n = 1; n <= 15; n++) {
			const valores = Array.from({ length: n }, () => azar.entre(1, 40));
			const m = new minMax.variantes.minMax.modelo();
			m.crear({});
			m.construir({ valores });
			comprobar(m, enOrden(valores), 'minMax', `construir ${valores}`);
		}
	}
});

// ---- Casos especiales ------------------------------------------------------------

function claves(idVariante, valores, ...operaciones) {
	const sesion = new Sesion(minMax, { variante: idVariante });
	sesion.ejecutarVarias([...valores.map(valor => ['insertar', { valor }]), ...operaciones.map(nombre => [nombre, {}])], Infinity);
	return { m: sesion.modelo, claves: sesion.traza.map(c => c.clave) };
}

test('el mayor con tres, dos y un valor', () => {
	assert.ok(claves('minMax', [20, 35, 50], 'extraerMax').claves.includes('sacar.sinHueco'));
	const dos = claves('minMax', [20, 50], 'extraerMax');
	assert.deepEqual(dos.claves, ['sacar.mayorUnHijo', 'sacar.sinHueco', 'uno']);
	assert.deepEqual(valoresDe(dos.m), [20]);
	assert.deepEqual(claves('minMax', [20], 'extraerMax').claves, ['sacar.unico']);
	assert.deepEqual(claves('minMax', [], 'extraerMax').claves, ['vacio']);
});

test('al bajar a un nieto se comprueba el nuevo padre, y a veces se cambian', () => {
	const { m, claves: vistas } = claves('minMax', [57, 62, 15, 80, 78, 54, 51, 48, 63, 84, 68], 'extraerMin', 'extraerMin');
	assert.ok(vistas.includes('extra.cambio'));
	REVISAR.minMax(valoresDe(m), 'tras el cambio de más');
});

test('un valor sube solo por niveles del mismo tipo después del padre', () => {
	const { m, claves: vistas } = claves('minMax', [57, 62, 15, 80, 78, 54, 51, 3]);
	assert.deepEqual(vistas, ['insertar.final', 'padre.cambia', 'padre.cambio', 'abuelo.gana', 'abuelo.cambio', 'abuelo.noHay', 'fin']);
	assert.equal(m.datos[0].v, 3);
});

test('en el de intervalos, el nodo a medias cuenta por los dos lados', () => {
	const { m } = claves('intervalos', [10, 90, 50]);
	assert.deepEqual(valoresDe(m), [10, 90, 50]);
	assert.deepEqual(valoresDe(claves('intervalos', [10, 90, 50], 'extraerMax').m), [10, 50]);
	assert.deepEqual(valoresDe(claves('intervalos', [10, 90, 50], 'extraerMin').m), [50, 90]);
	assert.deepEqual(valoresDe(claves('intervalos', [10, 90, 95]).m), [10, 95, 90]);
	assert.deepEqual(valoresDe(claves('intervalos', [10, 90, 5]).m), [5, 90, 10]);
});

// ---- Las preguntas ---------------------------------------------------------------

test('con empates no se pregunta nada que tenga dos respuestas buenas', () => {
	const pregunta = (idVariante, valores, operacion, clave) => {
		const sesion = new Sesion(minMax, { variante: idVariante });
		sesion.ejecutarVarias([...valores.map(valor => ['insertar', { valor }]), [operacion, {}]], Infinity);
		const paso = sesion.traza.find(c => c.clave === clave);
		assert.ok(paso, `${valores}: falta el paso ${clave}`);
		return paso.respuesta != null;
	};
	assert.ok(pregunta('minMax', [1, 9, 8], 'extraerMax', 'sacar.mayor'));
	assert.ok(!pregunta('minMax', [1, 9, 9], 'extraerMax', 'sacar.mayor'));
	assert.ok(pregunta('minMax', [1, 9, 8, 3], 'consultar', 'consultar.niveles'));
	assert.ok(!pregunta('minMax', [1, 9, 8], 'consultar', 'consultar.niveles'));
	assert.ok(!pregunta('minMax', [1, 9, 5, 6, 7, 5, 5, 8], 'extraerMin', 'bajar.nieto'));
	assert.ok(pregunta('intervalos', [1, 90, 5, 50, 6, 50, 40], 'extraerMin', 'lado.pierde'));
	assert.ok(!pregunta('intervalos', [1, 90, 5, 50, 5, 50, 40], 'extraerMin', 'lado.pierde'));
});
