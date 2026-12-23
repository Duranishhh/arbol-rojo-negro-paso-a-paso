import test from 'node:test';
import assert from 'node:assert/strict';
import articulacion from '../../sitio/app/estructuras/grafos/articulacion/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;

// ---- Referencias: quitar de verdad y contar trozos ------------------------------

/** Cuántas partes hay, uniendo etiquetas arista por arista. */
function partes(vertices, aristas) {
	const grupo = Object.fromEntries(vertices.map(v => [v, v]));
	for (const [de, a] of aristas) {
		const [viejo, nuevo] = [grupo[de], grupo[a]];
		vertices.filter(v => grupo[v] === viejo).forEach(v => { grupo[v] = nuevo; });
	}
	return new Set(Object.values(grupo)).size;
}

const ids = m => m.vertices.map(v => v.id);
const pares = m => m.aristas.map(e => [e.de, e.a]);

/** Si era un vértice suelto, al quitarlo hay una parte menos; nunca una más. */
function parteElGrafo(m, v) {
	return partes(ids(m).filter(w => w !== v), pares(m).filter(par => !par.includes(v))) > partes(ids(m), pares(m));
}

const cortaElGrafo = (m, i) => partes(ids(m), pares(m).filter((_, k) => k !== i)) > partes(ids(m), pares(m));

const articulacionesDe = m => ids(m).filter(v => parteElGrafo(m, v));
const puentesDe = m => m.aristas.filter((_, i) => cortaElGrafo(m, i)).map(e => e.id);

/** El alcance por su definición: entre los que cuelgan de v, el salto que llega más atrás. */
function alcanceDe(m, v) {
	const cuelga = w => w === v || (m.llegada[w] !== null && cuelga(m.llegada[w].padre));
	const suyos = ids(m).filter(cuelga);
	const delArbol = new Set(Object.values(m.llegada).filter(Boolean).map(l => l.arista));
	const saltos = m.aristas.filter(e => !delArbol.has(e.id)).flatMap(e => [[e.de, e.a], [e.a, e.de]]);
	return Math.min(m.numero[v], ...saltos.filter(([de]) => suyos.includes(de)).map(([, a]) => m.numero[a]));
}

function abrir(variante, ejemplo) {
	return new Sesion(articulacion, { variante, parametros: { ejemplo } });
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);

// ---- Al azar --------------------------------------------------------------------

for (const [variante, esperados] of [['vertices', articulacionesDe], ['aristas', puentesDe]]) {
	test(`${variante}: encuentra los mismos que quitándolos de uno en uno`, () => {
		let buscados = 0;
		let conAlguno = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(articulacion, variante, { semilla, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre !== 'buscar' || !ids(m).includes(args.origen)) {
					return;
				}
				buscados++;
				conAlguno += m.debiles.length > 0 ? 1 : 0;
				assert.deepEqual([...m.debiles].sort(), esperados(m).sort(), contexto);
				assert.deepEqual(Object.values(m.numero), ids(m).map((_, i) => i + 1), contexto);
				ids(m).forEach(v => assert.equal(m.alcance[v], alcanceDe(m, v), `${contexto}: alcance de ${v}`));
				const { visitas, aristas = 0 } = sesion.traza.at(-1).cuenta;
				assert.deepEqual([visitas, aristas], [m.vertices.length, m.aristas.length], contexto);
			} });
		}
		assert.ok(buscados > 100 && conAlguno > 30, `${buscados} búsquedas, ${conAlguno} con resultado`);
	});
}

test('imaginar un fallo da la respuesta correcta y no toca el grafo', () => {
	let probados = 0;
	for (const ejemplo of ['triangulos', 'pajarita', 'circulo', 'arbol', 'dobles', 'barrio', 'dosPartes']) {
		const [vertices, aristas] = [abrir('vertices', ejemplo), abrir('aristas', ejemplo)];
		const antes = JSON.stringify([vertices.modelo.vertices, vertices.modelo.aristas]);
		for (const v of ids(vertices.modelo)) {
			vertices.ejecutar('fallar', { vertice: v });
			assert.equal(clavesDe(vertices).at(-1) === 'falla.parte', parteElGrafo(vertices.modelo, v), `${ejemplo}: ${v}`);
			probados++;
		}
		aristas.modelo.aristas.forEach((e, i) => {
			aristas.ejecutar('fallar', { de: e.a, a: e.de });
			assert.equal(clavesDe(aristas).at(-1) === 'falla.puente', cortaElGrafo(aristas.modelo, i), `${ejemplo}: ${e.id}`);
			probados++;
		});
		assert.equal(JSON.stringify([vertices.modelo.vertices, vertices.modelo.aristas]), antes);
	}
	assert.ok(probados > 70);
});

// ---- Los casos de los libros ----------------------------------------------------

test('empezar por uno o por otro no cambia el resultado', () => {
	const casos = { triangulos: [['C', 'D'], ['C>D']], pajarita: [['C'], []], circulo: [[], []], dobles: [['B', 'C'], ['B>C']], barrio: [['F'], ['F>G']], dosPartes: [[], []] };
	for (const [ejemplo, [puntos, puentes]] of Object.entries(casos)) {
		const [vertices, aristas] = [abrir('vertices', ejemplo), abrir('aristas', ejemplo)];
		for (const origen of ids(vertices.modelo)) {
			vertices.ejecutar('buscar', { origen });
			aristas.ejecutar('buscar', { origen });
			assert.deepEqual([...vertices.modelo.debiles].sort(), puntos, `${ejemplo} desde ${origen}`);
			assert.deepEqual(aristas.modelo.debiles, puentes, `${ejemplo} desde ${origen}`);
		}
	}
});

test('en un árbol todas las aristas son puentes, y las hojas no son puntos de articulación', () => {
	const [vertices, aristas] = [abrir('vertices', 'arbol'), abrir('aristas', 'arbol')];
	vertices.ejecutar('buscar', { origen: 'D' });
	aristas.ejecutar('buscar', { origen: 'D' });
	assert.deepEqual([...vertices.modelo.debiles].sort(), ['A', 'B', 'C']);
	assert.equal(aristas.modelo.debiles.length, 6);
	assert.equal(clavesDe(aristas).at(-1), 'fin.todas');
});

test('al cortar una de dos aristas iguales, la otra pasa a ser un puente', () => {
	const sesion = abrir('aristas', 'dobles');
	sesion.ejecutar('desconectar', { de: 'A', a: 'B' });
	sesion.ejecutar('buscar', { origen: 'A' });
	assert.deepEqual([...sesion.modelo.debiles].sort(), ['B>A', 'B>C']);
});

test('el dibujo enseña los números y los caminos de vuelta de cada momento', () => {
	const sesion = abrir('vertices', 'triangulos');
	sesion.ejecutar('buscar', { origen: 'A' });
	const { piezas } = sesion.traza.at(-1).figura;
	for (const v of ids(sesion.modelo)) {
		const esperada = `${sesion.modelo.numero[v]}/${sesion.modelo.alcance[v]}`;
		assert.deepEqual([piezas.get(v).insignia, piezas.get(`recorrido/${v}`).insignia], [esperada, esperada]);
	}
	const aTrazos = sesion.modelo.aristas.map(e => e.id).filter(id => piezas.get(id).trazo === 'discontinuo');
	assert.deepEqual(aTrazos, ['A>C', 'D>F']);
	assert.deepEqual(['C', 'D', 'A'].map(v => piezas.get(v).estado), ['encontrado', 'encontrado', 'visitado']);
});

test('en un grafo de dos partes, los trozos son solo los de la parte donde está el fallo', () => {
	const vertices = abrir('vertices', 'dosPartes');
	vertices.ejecutar('desconectar', { de: 'C', a: 'D' });
	vertices.ejecutar('fallar', { vertice: 'A' });
	assert.deepEqual(vertices.modelo.prueba.trozos, [['B', 'D'], ['C']]);
	const aristas = abrir('aristas', 'dosPartes');
	aristas.ejecutar('desconectar', { de: 'C', a: 'D' });
	aristas.ejecutar('fallar', { de: 'A', a: 'B' });
	assert.deepEqual(aristas.modelo.prueba.trozos, [['A', 'C'], ['B', 'D']]);
});
