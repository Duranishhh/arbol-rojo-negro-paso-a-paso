import test from 'node:test';
import assert from 'node:assert/strict';
import componentes from '../../sitio/app/estructuras/grafos/componentes/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

/**
 * Referencia: cada vértice empieza con su propio nombre y se copia el menor de
 * los que tenga al lado, una y otra vez, hasta que nada cambie. Devuelve los
 * grupos como textos: ['ABDG', 'CF', ...].
 */
function gruposDe(m) {
	const nombre = Object.fromEntries(m.vertices.map(v => [v.id, v.id]));
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const { de, a } of m.aristas) {
			if (nombre[de] !== nombre[a]) {
				nombre[de] = nombre[a] = nombre[de] < nombre[a] ? nombre[de] : nombre[a];
				cambia = true;
			}
		}
	}
	return Object.keys(nombre).filter(v => nombre[v] === v).sort().map(v => Object.keys(nombre).filter(w => nombre[w] === v).sort().join(''));
}

/** Los grupos según el modelo, con la misma forma. */
const segun = {
	recorrido: m => [...new Set(Object.values(m.numero))].map(n => m.miembros(n).sort().join('')).sort(),
	uniones: m => m.raices().map(r => m.miembros(r).join('')).sort()
};

const claves = sesion => sesion.traza.map(c => c.clave);
const nueva = (variante, ejemplo) => new Sesion(componentes, { variante, parametros: { ejemplo } });

for (const variante of ['recorrido', 'uniones']) {
	test(`${variante}: los grupos son los que tienen que ser`, () => {
		let buscadas = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(componentes, variante, { semilla, operaciones: 60, revisar({ modelo }, contexto, nombre) {
				if (nombre === 'buscar') {
					buscadas++;
					assert.ok(modelo.contado, contexto);
				}
				// Mientras la cuenta siga en pie, aunque se haya editado el grafo, tiene que ser exacta.
				const esperados = modelo.contado ? gruposDe(modelo) : [];
				assert.deepEqual(segun[variante](modelo), esperados, contexto);
				assert.equal(modelo.cuantas(), esperados.length, contexto);
			} });
		}
		assert.ok(buscadas > 100, `solo se ha buscado ${buscadas} veces`);
	});

	test(`${variante}: preguntar por dos vértices acierta siempre`, () => {
		const vistas = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(componentes, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, { de, a }) {
				const [clave] = claves(sesion);
				if (nombre !== 'juntos' || !['juntos.si', 'juntos.no', 'juntos.raizSi', 'juntos.raizNo'].includes(clave)) {
					return;
				}
				const juntos = gruposDe(sesion.modelo).some(g => g.includes(de) && g.includes(a));
				assert.equal(/si$/i.test(clave), juntos, `${contexto}: ${clave}`);
				vistas.add(juntos);
			} });
		}
		assert.equal(vistas.size, 2);
	});

	test(`${variante}: el vértice suelto también cuenta`, () => {
		const sesion = nueva(variante, 'grupos');
		sesion.ejecutar('buscar');
		assert.deepEqual(segun[variante](sesion.modelo), ['ABDG', 'CF', 'EHI', 'J']);
		sesion.ejecutar('agregarVertice');
		assert.equal(sesion.modelo.cuantas(), 5);
		sesion.ejecutar('quitarVertice', { vertice: 'J' });
		assert.equal(sesion.modelo.cuantas(), 4);
	});
}

test('las componentes son los vértices menos las aristas que unieron', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(componentes, 'uniones', { semilla, operaciones: 60, revisar({ modelo: m }, contexto) {
			if (!m.contado) {
				return;
			}
			assert.equal(m.unen.length + m.sobran.length, m.aristas.length, contexto);
			assert.equal(m.vertices.length - m.unen.length, gruposDe(m).length, contexto);
			// Con las que unieron basta: las demás se podrían quitar.
			assert.deepEqual(gruposDe({ vertices: m.vertices, aristas: m.aristas.filter(e => m.unen.includes(e.id)) }), gruposDe(m), contexto);
			// Colgando siempre el pequeño, nadie queda a más de log₂ de n saltos.
			for (const raiz of m.raices()) {
				const lejos = Math.max(...m.miembros(raiz).map(v => {
					let saltos = 0;
					for (let x = v; x !== raiz; x = m.padre[x]) {
						saltos++;
					}
					return saltos;
				}));
				assert.ok(2 ** lejos <= m.miembros(raiz).length, contexto);
				assert.equal(m.tamano[raiz], m.miembros(raiz).length, contexto);
			}
		} });
	}
});

test('en el dibujo, cada flecha va del vértice al que tiene encima de verdad', () => {
	const sesion = nueva('uniones', 'sueltos');
	sesion.ejecutar('buscar');
	// Dos parejas que se juntan: E cuelga de D, y D, de A.
	for (const [de, a] of [['A', 'B'], ['D', 'E'], ['B', 'E']]) {
		sesion.ejecutar('conectar', { de, a });
	}
	assert.deepEqual(sesion.modelo.padre, { A: 'A', B: 'A', C: 'C', D: 'A', E: 'D', F: 'F' });
	const { piezas } = sesion.traza.at(-1).figura;
	for (const [v, padre] of Object.entries(sesion.modelo.padre)) {
		assert.equal(piezas.get(`aparte.${v}.padre`)?.a, v === padre ? undefined : `aparte.${padre}`, v);
	}
});

test('una arista nueva se resuelve sin volver a mirar las demás; con números hay que repetir', () => {
	const uniones = nueva('uniones', 'grupos');
	uniones.ejecutar('buscar');
	uniones.ejecutar('conectar', { de: 'B', a: 'C' });
	assert.equal(uniones.traza.at(-1).cuenta.aristas, 1);
	assert.equal(uniones.modelo.cuantas(), 3);

	const recorrido = nueva('recorrido', 'grupos');
	recorrido.ejecutar('buscar');
	recorrido.ejecutar('conectar', { de: 'A', a: 'G' });
	assert.ok(recorrido.modelo.contado, 'dentro de una componente la cuenta sigue valiendo');
	recorrido.ejecutar('conectar', { de: 'B', a: 'C' });
	assert.ok(!recorrido.modelo.contado);
});

test('cortar el puente obliga a empezar; cortar una que sobraba, no', () => {
	const sesion = nueva('uniones', 'puente');
	sesion.ejecutar('buscar');
	sesion.ejecutar('desconectar', { de: 'B', a: 'C' });
	assert.ok(sesion.modelo.contado);
	assert.equal(sesion.modelo.cuantas(), 1);
	sesion.ejecutar('desconectar', { de: 'C', a: 'D' });
	assert.ok(!sesion.modelo.contado);
	sesion.ejecutar('buscar');
	assert.deepEqual(segun.uniones(sesion.modelo), ['ABC', 'DEF']);
});

test('el repaso mira cada arista desde sus dos extremos, una vez', () => {
	for (const ejemplo of ['grupos', 'puente', 'barrio', 'dosPartes', 'arbol']) {
		const sesion = nueva('recorrido', ejemplo);
		sesion.ejecutar('buscar');
		assert.equal(sesion.traza.at(-1).cuenta.aristas, 2 * sesion.modelo.aristas.length, ejemplo);
	}
});

test('nunca hay dos grupos del mismo color', () => {
	for (const variante of ['recorrido', 'uniones']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(componentes, variante, { semilla, parametros: { ejemplo: 'sueltos' }, operaciones: 60, revisar({ modelo }, contexto) {
				const colores = segun[variante](modelo).map(g => modelo.grupoDe(g[0]).color).filter(Boolean);
				assert.equal(new Set(colores).size, colores.length, contexto);
				assert.ok(colores.every(c => c >= 1 && c <= 6), contexto);
			} });
		}
	}
});

test('los números se reparten por orden alfabético', () => {
	const sesion = nueva('recorrido', 'grupos');
	sesion.ejecutar('buscar');
	assert.deepEqual(sesion.modelo.numero, { A: 1, B: 1, D: 1, G: 1, C: 2, F: 2, E: 3, H: 3, I: 3, J: 4 });
});

test('quitar un vértice con un solo vecino no estropea los números; con varios, sí', () => {
	const sesion = nueva('recorrido', 'grupos');
	sesion.ejecutar('buscar');
	sesion.ejecutar('quitarVertice', { vertice: 'F' });
	assert.equal(claves(sesion).at(-1), 'cuenta.quitarExtremo');
	assert.deepEqual(segun.recorrido(sesion.modelo), ['ABDG', 'C', 'EHI', 'J']);
	assert.ok(sesion.modelo.grupoDe('C').solo, 'C se ha quedado solo');
	sesion.ejecutar('quitarVertice', { vertice: 'B' });
	assert.equal(claves(sesion).at(-1), 'cuenta.caducaQuitar');
	assert.ok(!sesion.modelo.contado);
});
