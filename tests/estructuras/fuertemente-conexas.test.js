import test from 'node:test';
import assert from 'node:assert/strict';
import conexas from '../../sitio/app/estructuras/grafos/fuertemente-conexas/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const BUENAS = ['kosaraju', 'tarjan'];

/** Referencia: la definición. Quién llega a quién, por cierre transitivo, y se juntan los que tienen ida y vuelta. */
function llegadas({ vertices, aristas }) {
	const ids = vertices.map(v => v.id);
	const llega = new Set([...ids.map(v => `${v}${v}`), ...aristas.map(e => `${e.de}${e.a}`)]);
	for (const k of ids) {
		for (const a of ids) {
			for (const b of ids) {
				if (llega.has(a + k) && llega.has(k + b)) {
					llega.add(a + b);
				}
			}
		}
	}
	return (a, b) => llega.has(a + b);
}

function gruposDeVerdad(m) {
	const llega = llegadas(m);
	const ids = m.vertices.map(v => v.id);
	return [...new Set(ids.map(v => ids.filter(u => llega(u, v) && llega(v, u)).join('')))].sort();
}

const gruposDe = m => m.grupos.map(g => g.miembros.join('')).sort();
const claves = sesion => sesion.traza.map(c => c.clave);

function sesionCon(variante, ejemplo, ...acciones) {
	const sesion = new Sesion(conexas, { variante, parametros: { ejemplo } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

function cadaBusqueda(variante, revisar) {
	let cuantas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(conexas, variante, { semilla, operaciones: 45, revisar(sesion, contexto, nombre, args) {
			if (nombre === 'buscar' && sesion.modelo.vertices.length > 0) {
				cuantas++;
				revisar(sesion, contexto, args);
			}
		} });
	}
	assert.ok(cuantas > 100, `solo se ha buscado ${cuantas} veces`);
}

for (const variante of BUENAS) {
	test(`${variante}: los grupos son los de la definición`, () => {
		const tamanos = new Set();
		cadaBusqueda(variante, (sesion, contexto) => {
			const esperados = gruposDeVerdad(sesion.modelo);
			assert.deepEqual(gruposDe(sesion.modelo), esperados, contexto);
			esperados.forEach(g => tamanos.add(g.length));
			const ultimo = claves(sesion);
			const solos = esperados.filter(g => g.length === 1).length;
			const juntos = sesion.modelo.vertices.length === 1 ? 'fin.unico' : 'fin.uno';
			const fin = esperados.length === 1 ? juntos : solos === esperados.length ? 'fin.solos' : solos > 0 ? 'fin.varios' : 'fin.colores';
			assert.deepEqual(ultimo.filter(clave => clave.startsWith('fin.')), [fin], contexto);
		});
		assert.ok(tamanos.size >= 4, `solo han salido grupos de tamaño ${[...tamanos]}`);
	});

	test(`${variante}: las flechas del resumen son las que hay, y van todas hacia el mismo lado`, () => {
		let vistas = 0;
		cadaBusqueda(variante, (sesion, contexto) => {
			const m = sesion.modelo;
			const lugar = v => m.grupos.findIndex(g => g.miembros.includes(v));
			const esperadas = new Set(m.aristas.filter(e => lugar(e.de) !== lugar(e.a)).map(e => `${lugar(e.de)}>${lugar(e.a)}`));
			const dibujadas = m.puentes().map(p => [p.de, p.a].map(id => m.grupos.findIndex(g => g.id === id)));
			assert.deepEqual(dibujadas.map(p => p.join('>')).sort(), [...esperadas].sort(), contexto);
			assert.ok(dibujadas.every(([de, a]) => (variante === 'kosaraju' ? de < a : de > a)), `${contexto}: ${dibujadas.join(' ')}`);
			vistas += dibujadas.length;
		});
		assert.ok(vistas > 100);
	});

	test(`${variante}: empezar por otro vértice no cambia los grupos`, () => {
		for (const ejemplo of ['cuatro', 'trio', 'circulo', 'tareas']) {
			const { vertices } = sesionCon(variante, ejemplo).modelo;
			const distintos = new Set(vertices.map(v => gruposDe(sesionCon(variante, ejemplo, ['buscar', { origen: v.id }]).modelo).join()));
			assert.equal(distintos.size, 1, ejemplo);
		}
	});
}

test('kosaraju: la pila guarda el orden en que se termina, el de un recorrido recursivo', () => {
	cadaBusqueda('kosaraju', (sesion, contexto, { origen }) => {
		const m = sesion.modelo;
		const [vistos, orden] = [new Set(), []];
		const visitar = v => {
			if (!vistos.has(v)) {
				vistos.add(v);
				m.aristas.filter(e => e.de === v).map(e => e.a).sort().forEach(visitar);
				orden.push(v);
			}
		};
		[origen, ...m.vertices.map(v => v.id)].forEach(visitar);
		const apilados = sesion.traza.filter(c => c.clave.startsWith('termina')).map(c => c.datos.v.texto);
		assert.deepEqual(apilados, orden, contexto);
	});
});

test('kosaraju: mientras las flechas están al revés, el dibujo las enseña al revés', () => {
	const { traza } = sesionCon('kosaraju', 'cuatro', ['buscar', { origen: 'A' }]);
	const sentido = cuadro => { const p = cuadro.figura.piezas.get('B>C'); return `${p.de}${p.a}`; };
	const [gira, devuelve] = ['gira', 'devuelve'].map(clave => traza.findIndex(c => c.clave === clave));
	traza.forEach((cuadro, i) => assert.equal(sentido(cuadro), i >= gira && i < devuelve ? 'CB' : 'BC', cuadro.clave));
});

test('tarjan: el alcance es el que se calcula aparte, y cada uno entra y sale una vez de la pila', () => {
	cadaBusqueda('tarjan', (sesion, contexto, { origen }) => {
		const m = sesion.modelo;
		// El recorrido de los libros, sin pasos de por medio.
		const [indice, low, pila] = [{}, {}, []];
		const visitar = v => {
			indice[v] = low[v] = Object.keys(indice).length + 1;
			pila.push(v);
			for (const w of m.aristas.filter(e => e.de === v).map(e => e.a).sort()) {
				if (!(w in indice)) {
					visitar(w);
					low[v] = Math.min(low[v], low[w]);
				}
				else if (pila.includes(w)) {
					low[v] = Math.min(low[v], indice[w]);
				}
			}
			if (low[v] === indice[v]) {
				pila.length = pila.indexOf(v);
			}
		};
		[origen, ...m.vertices.map(v => v.id)].forEach(v => v in indice || visitar(v));
		assert.deepEqual(m.numero, indice, contexto);
		assert.deepEqual(m.alcance, low, contexto);
		assert.equal(sesion.traza.at(-1).cuenta.visitas, m.vertices.length, contexto);
		assert.equal(sesion.traza.at(-1).cuenta.aristas ?? 0, m.aristas.length, contexto);
		assert.deepEqual([m.pila, m.abiertos], [[], []], contexto);
	});
});

test('tarjan: terminado y cerrado no son lo mismo', () => {
	const { traza } = sesionCon('tarjan', 'trio', ['buscar', { origen: 'A' }]);
	const paso = clave => traza.find(c => c.clave === clave).datos;
	assert.deepEqual([paso('tarjan.vuelve.terminado').w.texto, paso('tarjan.cerrada').w.texto], ['B', 'D']);
});

test('sin girar las flechas, se avisa del error justo cuando los grupos están mal', () => {
	const vistos = { 'error.mezcla': 0, 'error.suerte': 0 };
	cadaBusqueda('error', (sesion, contexto) => {
		const m = sesion.modelo;
		const bien = gruposDe(m).join() === gruposDeVerdad(m).join();
		const ultimo = sesion.traza.at(-1);
		assert.equal(ultimo.clave, bien ? 'error.suerte' : 'error.mezcla', contexto);
		if (!bien) {
			const [v, u] = [ultimo.datos.v.texto, ultimo.datos.u.texto];
			assert.equal(m.grupoDe(v), m.grupoDe(u), contexto);
			assert.ok(!llegadas(m)(v, u), `${contexto}: de ${v} sí se llega a ${u}`);
			assert.ok(llegadas(m)(u, v), `${contexto}: de ${u} no se llega a ${v}`);
		}
		vistos[ultimo.clave]++;
	});
	assert.ok(vistos['error.mezcla'] > 30 && vistos['error.suerte'] > 10, JSON.stringify(vistos));
});

test('la pregunta por una pareja no se contesta con los colores de una búsqueda anterior', () => {
	const { traza } = sesionCon('kosaraju', 'cuatro', ['buscar', { origen: 'A' }], ['idaYVuelta', { de: 'A', a: 'E' }]);
	assert.deepEqual(traza.map(c => c.clave), ['pareja.ida', 'pareja.vuelta']);
	traza.forEach(c => assert.ok(!c.figura.piezas.has('grupo.A'), c.clave));
});

test('la ida y la vuelta de una pareja son caminos de verdad y dicen si van juntos', () => {
	const vistos = { 'pareja.vuelta': 0, 'pareja.sinVuelta': 0, 'pareja.sinIda': 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(conexas, 'tarjan', { semilla, operaciones: 45, revisar(sesion, contexto, nombre, { de, a } = {}) {
			const m = sesion.modelo;
			const ultimo = claves(sesion).at(-1);
			if (nombre !== 'idaYVuelta' || !(ultimo in vistos)) {
				return;
			}
			const llega = llegadas(m);
			vistos[ultimo]++;
			assert.equal(ultimo, !llega(de, a) ? 'pareja.sinIda' : llega(a, de) ? 'pareja.vuelta' : 'pareja.sinVuelta', contexto);
			sesion.traza.filter(c => c.datos.camino?.texto).forEach((c, i) => {
				const paradas = c.datos.camino.texto.split(' → ');
				assert.deepEqual([paradas[0], paradas.at(-1)], i === 0 ? [de, a] : [a, de], contexto);
				paradas.slice(1).forEach((v, k) => assert.ok(m.aristas.some(e => e.de === paradas[k] && e.a === v), `${contexto}: ${paradas[k]} → ${v}`));
			});
		} });
	}
	Object.entries(vistos).forEach(([clave, veces]) => assert.ok(veces > 15, `${clave}: ${veces}`));
});

test('la respuesta correcta de cada pregunta es lo que ocurre después', () => {
	const vistas = {};
	for (const variante of [...BUENAS, 'error']) {
		cadaBusqueda(variante, (sesion, contexto) => {
			for (const { clave, datos, respuesta } of sesion.traza.filter(c => c.respuesta !== undefined)) {
				vistas[clave] = (vistas[clave] || 0) + 1;
				if (clave === 'termina' || clave === 'termina.ultimo' || clave === 'grupo.salta') {
					assert.equal(respuesta.opciones[respuesta.correcta], datos.v.texto, contexto);
				}
				else if (clave.endsWith('.frena')) {
					const esperada = clave === 'grupo.solo.frena' ? 'A nadie' : `Solo a ${datos.otros.texto}`;
					assert.equal(respuesta.opciones[respuesta.correcta], esperada, contexto);
				}
				else if (clave.startsWith('tarjan.vuelve') || clave === 'tarjan.cerrada') {
					assert.equal(respuesta, clave === 'tarjan.cerrada' ? 1 : 0, contexto);
				}
				else {
					assert.equal(respuesta, clave === 'tarjan.queda' ? 1 : 0, `${contexto}: ${clave}`);
				}
			}
		});
	}
	for (const clave of ['termina', 'grupo.salta', 'grupo.forma.frena', 'grupo.solo.frena', 'tarjan.vuelve', 'tarjan.cerrada', 'tarjan.queda', 'tarjan.primero', 'tarjan.solo']) {
		assert.ok(vistas[clave] > 10, `${clave}: ${vistas[clave]}`);
	}
});
