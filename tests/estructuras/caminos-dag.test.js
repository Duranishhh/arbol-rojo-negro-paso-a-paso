import test from 'node:test';
import assert from 'node:assert/strict';
import caminos from '../../sitio/app/estructuras/grafos/caminos-dag/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const claves = sesion => sesion.traza.map(c => c.clave);

function sesionCon(variante, ejemplo, ...acciones) {
	const sesion = new Sesion(caminos, { variante, parametros: ejemplo ? { ejemplo } : {} });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args || {}));
	return sesion;
}

// ---- Referencias, por fuerza bruta ------------------------------------------

/** Todos los caminos que salen de un vértice, uno a uno. Solo sirve sin ciclos. */
function todosLosCaminos(m, origen) {
	const lista = [];
	const seguir = (camino, peso) => {
		lista.push({ camino, peso });
		m.aristas.filter(e => e.de === camino.at(-1)).forEach(e => seguir([...camino, e.a], peso + e.peso));
	};
	seguir([origen], 0);
	return lista;
}

function tieneCiclo(m) {
	const alcanza = (de, hasta, vistos = new Set()) => m.aristas.some(e => e.de === de && (e.a === hasta || (!vistos.has(e.a) && vistos.add(e.a) && alcanza(e.a, hasta, vistos))));
	return m.vertices.some(v => alcanza(v.id, v.id));
}

function esOrdenValido(m, contexto) {
	assert.deepEqual([...m.orden].sort(), m.vertices.map(v => v.id), `${contexto}: están todos y una sola vez`);
	m.aristas.forEach(e => assert.ok(m.orden.indexOf(e.de) < m.orden.indexOf(e.a), `${contexto}: ${e.id} va hacia la izquierda`));
}

// ---- Caminos ----------------------------------------------------------------

for (const [variante, elegir, nada] of [['corto', Math.min, Infinity], ['largo', Math.max, -Infinity]]) {
	test(`${variante}: distancias y caminos coinciden con probarlos todos`, () => {
		const vistos = { recorrer: 0, leer: 0, ciclo: 0 };
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(caminos, variante, { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
				const m = sesion.modelo;
				if (nombre === 'recorrer') {
					const imposible = tieneCiclo(m);
					assert.equal(claves(sesion).includes('orden.ciclo'), imposible, contexto);
					if (imposible) {
						assert.equal(m.completo, false, contexto);
						vistos.ciclo++;
						return;
					}
					esOrdenValido(m, contexto);
					const real = todosLosCaminos(m, args.origen);
					m.vertices.forEach(({ id }) => {
						const esperado = elegir(nada, ...real.filter(c => c.camino.at(-1) === id).map(c => c.peso));
						assert.equal(m.distancia[id]?.v ?? nada, esperado, `${contexto}: distancia de ${id}`);
					});
					vistos.recorrer++;
				}
				if (nombre === 'leerCamino' && m.camino.length > 0) {
					assert.deepEqual([m.camino[0], m.camino.at(-1)], [m.origen, args.destino], contexto);
					const peso = m.camino.slice(1).reduce((suma, v, i) => suma + m.aristas.find(e => e.de === m.camino[i] && e.a === v).peso, 0);
					assert.equal(peso, m.distancia[args.destino].v, `${contexto}: lo que mide el camino`);
					vistos.leer++;
				}
			} });
		}
		assert.ok(vistos.recorrer > 100 && vistos.leer > 5 && vistos.ciclo > 20, `se han probado pocos casos: ${JSON.stringify(vistos)}`);
	});

	test(`${variante}: cada flecha se mira una vez como mucho, y cada distancia es definitiva cuando le toca`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(caminos, variante, { semilla, revisar(sesion, contexto, nombre) {
				const m = sesion.modelo;
				if (nombre !== 'recorrer' || !m.completo) {
					return;
				}
				const miradas = sesion.traza.at(-1).cuenta.aristas || 0;
				assert.equal(miradas, m.aristas.filter(e => e.de in m.distancia).length, contexto);
				const turnos = sesion.traza.filter(c => c.clave.startsWith('turno'));
				turnos.forEach(c => assert.equal(c.datos.distancia.texto.replace('−', '-'), String(m.distancia[c.datos.actual.texto].v), contexto));
			} });
		}
	});
}

test('acierta donde Dijkstra se equivoca', () => {
	const { modelo } = sesionCon('corto', 'engano', ['recorrer', { origen: 'A' }]);
	assert.deepEqual(['A', 'B', 'C', 'D'].map(v => modelo.distancia[v].v), [0, 1, 5, 4]);
});

test('el orden se aprovecha al cambiar de origen y se olvida al cambiar el grafo', () => {
	const sesion = sesionCon('corto', 'ruta', ['recorrer', { origen: 'D' }], ['recorrer', { origen: 'A' }]);
	assert.equal(claves(sesion)[0], 'orden.yaEsta');
	assert.equal(sesion.modelo.distancia.D, undefined);
	assert.ok(claves(sesion).includes('antes'));
	sesion.ejecutar('conectar', { de: 'D', a: 'F', peso: 1 });
	assert.deepEqual(sesion.modelo.orden, []);
	sesion.ejecutar('recorrer', { origen: 'D' });
	assert.equal(claves(sesion)[0], 'orden.empieza');
});

test('una flecha de un vértice inalcanzable no cuenta', () => {
	const { modelo } = sesionCon('corto', 'dosSalidas', ['recorrer', { origen: 'A' }]);
	assert.deepEqual(Object.keys(modelo.distancia).sort(), ['A', 'C', 'E']);
	assert.equal(modelo.distancia.E.v, 5);
});

test('el ciclo que se enseña es un ciclo de verdad', () => {
	for (const [variante, op] of [['corto', ['recorrer', { origen: 'A' }]], ['critica', ['calcular', {}]]]) {
		let vistos = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			const sesion = alAzar(caminos, variante, { semilla, operaciones: 25 });
			if (sesion.modelo.vertices.length === 0 || !tieneCiclo(sesion.modelo)) {
				continue;
			}
			sesion.ejecutar(op[0], op[1].origen ? { origen: sesion.modelo.vertices[0].id } : {});
			const ciclo = sesion.traza.at(-1).datos.ciclo.texto.split(' → ');
			assert.equal(ciclo[0], ciclo.at(-1));
			assert.equal(new Set(ciclo).size, ciclo.length - 1);
			ciclo.slice(1).forEach((v, i) => assert.ok(sesion.modelo.aristas.some(e => e.de === ciclo[i] && e.a === v), `${ciclo[i]} → ${v}`));
			vistos++;
		}
		assert.ok(vistos > 3, `${variante}: pocos ciclos probados (${vistos})`);
	}
});

// ---- Ruta crítica -----------------------------------------------------------

/** Lo más largo que se puede encadenar acabando (o empezando) en una tarea, contándola. */
function cadena(m, id, haciaAtras) {
	const juntas = m.aristas.filter(e => (haciaAtras ? e.a : e.de) === id).map(e => (haciaAtras ? e.de : e.a));
	return m.dura(id) + Math.max(0, ...juntas.map(otra => cadena(m, otra, haciaAtras)));
}

/** Cuándo acaba el proyecto si una tarea empieza unos días más tarde. */
function finalConRetraso(m, tarea, dias) {
	const comienzo = id => Math.max(0, ...m.aristas.filter(e => e.a === id).map(e => comienzo(e.de) + m.dura(e.de))) + (id === tarea ? dias : 0);
	return Math.max(...m.vertices.map(v => comienzo(v.id) + m.dura(v.id)));
}

test('critica: comienzos, final y holguras coinciden con medir todas las cadenas', () => {
	let vistos = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(caminos, 'critica', { semilla, operaciones: 60, revisar(sesion, contexto, nombre) {
			const m = sesion.modelo;
			if (nombre !== 'calcular' || m.vertices.length === 0) {
				return;
			}
			assert.equal(claves(sesion).includes('orden.imposible'), tieneCiclo(m), contexto);
			if (!m.completo) {
				return;
			}
			esOrdenValido(m, contexto);
			const total = Math.max(...m.vertices.map(v => cadena(m, v.id, true)));
			assert.equal(m.total, total, contexto);
			for (const { id } of m.vertices) {
				assert.equal(m.pronto[id], cadena(m, id, true) - m.dura(id), `${contexto}: ${id}, lo más pronto`);
				assert.equal(m.tarde[id], total - cadena(m, id, false), `${contexto}: ${id}, lo más tarde`);
				assert.equal(m.criticas.includes(id), m.holgura(id) === 0, contexto);
			}
			m.rutasCriticas().forEach(r => assert.equal(r.reduce((s, id) => s + m.dura(id), 0), total, `${contexto}: ${r.join('')}`));
			vistos++;
		} });
	}
	assert.ok(vistos > 60, `se han probado pocos proyectos: ${vistos}`);
});

test('critica: un retraso mueve el final justo en lo que no cabe en la holgura', () => {
	for (const ejemplo of ['obra', 'empate']) {
		const base = sesionCon('critica', ejemplo, ['calcular']);
		for (const { id } of base.modelo.vertices) {
			for (const dias of [1, 2, 3, 7]) {
				const sesion = sesionCon('critica', ejemplo, ['calcular'], ['retrasar', { tarea: id, dias }]);
				const m = sesion.modelo;
				const final = Math.max(...m.vertices.map(v => m.fin(v.id)));
				const contexto = `${ejemplo}, ${id} ${dias} días`;
				assert.equal(final, finalConRetraso(m, id, dias), contexto);
				assert.equal(final, m.total + Math.max(0, dias - m.holgura(id)), contexto);
				assert.equal(claves(sesion).at(-1), dias > m.holgura(id) ? 'retraso.alarga' : 'retraso.cabe', contexto);
				const empujadas = claves(sesion).filter(c => c === 'retraso.empuja').length;
				assert.equal(empujadas, m.vertices.filter(v => v.id !== id && m.empieza[v.id] !== m.pronto[v.id]).length, contexto);
			}
		}
	}
});

test('critica: probar dos retrasos seguidos no los suma', () => {
	const sesion = sesionCon('critica', 'obra', ['calcular'], ['retrasar', { tarea: 'C', dias: 4 }], ['retrasar', { tarea: 'B', dias: 1 }]);
	assert.equal(sesion.modelo.empieza.C, sesion.modelo.pronto.C);
	assert.equal(claves(sesion).at(-1), 'retraso.cabe');
});

test('critica: el segundo retraso avisa de que quita el primero, y repetir la duración no borra el plan', () => {
	const sesion = sesionCon('critica', 'obra', ['calcular'], ['retrasar', { tarea: 'C', dias: 4 }], ['retrasar', { tarea: 'B', dias: 1 }]);
	assert.equal(claves(sesion)[0], 'retraso.deshace');
	sesion.ejecutar('cambiarDuracion', { tarea: 'B', dias: 2 });
	assert.deepEqual(claves(sesion), ['duracion.igual']);
	assert.equal(sesion.modelo.completo, true);
	sesion.ejecutar('cambiarDuracion', { tarea: 'B', dias: 3 });
	assert.deepEqual([claves(sesion)[0], sesion.modelo.completo], ['duracion.cambia', false]);
	sesion.ejecutar('cambiarDuracion', { tarea: 'B', dias: 4 });
	assert.deepEqual(claves(sesion), ['duracion.cambiaSinPlan']);
});

test('no se habla de flechas donde no las hay', () => {
	const sesion = sesionCon('corto', 'dosSalidas', ['recorrer', { origen: 'A' }]);
	assert.deepEqual(sesion.traza.filter(c => c.clave.startsWith('salta')).map(c => [c.datos.actual.texto, c.clave]), [['B', 'salta'], ['D', 'salta'], ['F', 'salta.sinFlechas']]);
	sesion.ejecutar('recorrer', { origen: 'F' });
	assert.equal(claves(sesion).at(-1), 'fin.sinFlechas');
	'ABCDE'.split('').forEach(vertice => sesion.ejecutar('quitarVertice', { vertice }));
	sesion.ejecutar('recorrer', { origen: 'F' });
	assert.deepEqual(claves(sesion).slice(-4), ['orden.filaSinFlechas', 'inicio.solo', 'turno.sinFlechas', 'fin.sinFlechas']);
});

test('en un empate se conserva el camino de antes y no se pregunta', () => {
	const sesion = sesionCon('corto', 'engano', ['conectar', { de: 'C', a: 'B', peso: -3 }], ['recorrer', { origen: 'A' }]);
	const empate = sesion.traza.find(c => c.clave === 'empate');
	assert.equal(empate.respuesta, undefined);
	assert.equal(sesion.modelo.previo.B, 'A');
});

test('critica: el proyecto de ejemplo, con los números hechos a mano', () => {
	const { modelo: m } = sesionCon('critica', 'obra', ['calcular']);
	assert.equal(m.total, 15);
	assert.deepEqual(m.criticas, ['A', 'C', 'E', 'G']);
	assert.deepEqual(m.pronto, { A: 0, B: 0, C: 3, D: 3, E: 7, F: 5, G: 12, H: 5 });
	assert.deepEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(v => m.holgura(v)), [0, 2, 0, 1, 0, 1, 0, 6]);
	const { modelo: dos } = sesionCon('critica', 'empate', ['calcular']);
	assert.deepEqual(dos.rutasCriticas(), [['A', 'B', 'E', 'F'], ['A', 'C', 'E', 'F']]);
});

test('una tarea quitada y vuelta a añadir no recuerda sus días', () => {
	const { modelo } = sesionCon('critica', 'obra', ['quitarVertice', { vertice: 'E' }], ['agregarVertice']);
	assert.ok(modelo.vertice('E'));
	assert.equal(modelo.dura('E'), 1);
});

test('la respuesta de cada pregunta es lo que pasa después', () => {
	const vistas = new Map();
	for (const variante of ['corto', 'largo', 'critica']) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(caminos, variante, { semilla, revisar(sesion, contexto) {
				for (const c of sesion.traza.filter(x => x.respuesta !== undefined)) {
					vistas.set(c.clave, (vistas.get(c.clave) || 0) + 1);
					if (c.respuesta.opciones) {
						const opciones = c.respuesta.opciones.map((_, i) => c.datos[`opcion${i}`].texto);
						assert.equal(new Set(opciones).size, opciones.length, `${contexto}: opciones repetidas`);
						assert.equal(opciones[c.respuesta.correcta], (c.clave.startsWith('pronto') ? c.datos.dia : c.datos.limite).texto, contexto);
					}
					else if (['mejora', 'mejora.largo', 'peor', 'peor.largo'].includes(c.clave)) {
						assert.equal(c.respuesta, c.clave.startsWith('mejora') ? 0 : 1, contexto);
					}
				}
			} });
		}
	}
	for (const clave of ['mejora', 'mejora.largo', 'peor', 'peor.largo', 'salta', 'pronto.varias', 'tarde.varias']) {
		assert.ok(vistas.get(clave) > 10, `${clave} se ha preguntado poco: ${vistas.get(clave)}`);
	}
});
