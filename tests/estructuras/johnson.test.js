import test from 'node:test';
import assert from 'node:assert/strict';
import johnson from '../../sitio/app/estructuras/grafos/johnson/index.js';
import { Johnson } from '../../sitio/app/estructuras/grafos/johnson/modelo.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const VARIANTE = 'potenciales';
const CALCULAR = ['calcular', {}];

/** Referencia: Floyd-Warshall. No usa potenciales, ni Dijkstra, ni vértices auxiliares. */
function entreTodos({ vertices, aristas }, pesoDe = e => e.peso) {
	const ids = vertices.map(v => v.id);
	const d = Object.fromEntries(ids.map(a => [a, Object.fromEntries(ids.map(b => [b, a === b ? 0 : Infinity]))]));
	aristas.forEach(e => { d[e.de][e.a] = Math.min(d[e.de][e.a], pesoDe(e)); });
	for (const k of ids) {
		for (const a of ids) {
			for (const b of ids) {
				d[a][b] = Math.min(d[a][b], d[a][k] + d[k][b]);
			}
		}
	}
	return { d, cicloQueResta: ids.some(v => d[v][v] < 0) };
}

/** Todos los caminos sin vértices repetidos entre dos vértices, por fuerza bruta. */
function todosLosCaminos(m, de, a, hechos = []) {
	const pisados = new Set([de, ...hechos.map(e => e.de)]);
	if (de === a) {
		return [hechos];
	}
	return m.aristas.filter(e => e.de === de && !pisados.has(e.a)).flatMap(e => todosLosCaminos(m, e.a, a, [...hechos, e]));
}

const claves = sesion => sesion.traza.map(c => c.clave);
const leer = texto => Number(texto.replace('−', '-').replace('+', ''));
const medir = (camino, pesoDe) => camino.reduce((suma, e) => suma + pesoDe(e), 0);
const sumaDeFlechas = (m, escrito, pesoDe) => {
	const paradas = escrito.split(' → ');
	return medir(paradas.slice(1).map((v, i) => m.aristas.find(e => e.de === paradas[i] && e.a === v)), pesoDe);
};

function sesionCon(ejemplo, ...acciones) {
	const sesion = new Sesion(johnson, { variante: VARIANTE, parametros: { ejemplo } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

/** Todos los «Calcular» de muchas partidas al azar: cómo quedó el modelo y qué se contó. */
const CALCULOS = [];
for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
	alAzar(johnson, VARIANTE, { semilla, operaciones: 50, revisar(sesion, contexto, nombre) {
		if (nombre === 'calcular' && sesion.modelo.vertices.length > 0) {
			CALCULOS.push({ contexto, foto: sesion.modelo.fotografiar(), pasos: sesion.traza.map(({ clave, datos, respuesta }) => ({ clave, datos, respuesta })) });
		}
	} });
}
const cadaCalculo = revisar => CALCULOS.forEach(({ contexto, foto, pasos }) => {
	const m = Object.assign(new Johnson(), foto);
	revisar(m, pasos, contexto, entreTodos(m));
});

/** Hace una operación sobre un grafo ya preparado y devuelve lo que se cuenta. */
function desde(foto, nombre, args) {
	const sesion = new Sesion(johnson, { variante: VARIANTE });
	sesion.modelo.restaurar(foto);
	sesion.ejecutar(nombre, args);
	return sesion.traza;
}

test('la tabla tiene la distancia más corta entre cada pareja, y se detiene si un ciclo resta', () => {
	const vistos = { fin: 0, 'ciclo.fin': 0 };
	cadaCalculo((m, pasos, contexto, { d, cicloQueResta }) => {
		const ultimo = pasos.at(-1).clave;
		vistos[ultimo]++;
		assert.equal(ultimo, cicloQueResta ? 'ciclo.fin' : 'fin', contexto);
		assert.equal(m.completo, !cicloQueResta, contexto);
		if (!cicloQueResta) {
			m.vertices.forEach(v => m.vertices.forEach(w => assert.equal(m.distancia(v.id, w.id), d[v.id][w.id], `${contexto}: de ${v.id} a ${w.id}`)));
		}
	});
	assert.ok(vistos.fin > 100 && vistos['ciclo.fin'] > 30, `se han probado pocos casos: ${JSON.stringify(vistos)}`);
});

test('cada potencial es lo más barato que cuesta llegar desde cualquier sitio, o 0', () => {
	let negativos = 0;
	cadaCalculo((m, pasos, contexto, { d, cicloQueResta }) => {
		if (cicloQueResta) {
			assert.equal(m.potencial, null, contexto);
			return;
		}
		m.vertices.forEach(({ id }) => {
			const esperado = Math.min(0, ...m.vertices.map(u => d[u.id][id]));
			assert.equal(m.potencial[id], esperado, `${contexto}: potencial de ${id}`);
			negativos += esperado < 0 ? 1 : 0;
		});
	});
	assert.ok(negativos > 100);
});

test('los pesos nuevos no son negativos y todos los caminos entre dos vértices cambian lo mismo', () => {
	cadaCalculo((m, pasos, contexto, { cicloQueResta }) => {
		if (cicloQueResta || m.aristas.length > 14) {
			return;
		}
		m.aristas.forEach(e => assert.ok(m.nuevos[e.id] >= 0, `${contexto}: ${e.id} pesa ${m.nuevos[e.id]}`));
		for (const de of m.vertices) {
			for (const a of m.vertices.filter(v => v !== de)) {
				const cambios = todosLosCaminos(m, de.id, a.id).map(c => medir(c, e => m.nuevos[e.id]) - medir(c, e => e.peso));
				assert.ok(cambios.every(c => c === m.potencial[de.id] - m.potencial[a.id]), `${contexto}: de ${de.id} a ${a.id}, ${cambios}`);
			}
		}
	});
});

test('el ciclo que se señala existe, se cierra y suma menos de cero', () => {
	let vistos = 0;
	cadaCalculo((m, pasos, contexto) => {
		const paso = pasos.find(c => c.clave === 'ciclo');
		if (paso) {
			const paradas = paso.datos.ciclo.texto.split(' → ');
			assert.equal(paradas[0], paradas.at(-1), contexto);
			assert.equal(new Set(paradas).size, paradas.length - 1, `${contexto}: el ciclo repite vértice`);
			const suma = sumaDeFlechas(m, paso.datos.ciclo.texto, e => e.peso);
			assert.ok(suma < 0, `${contexto}: suma ${suma}`);
			assert.equal(leer(paso.datos.suma.texto), suma, contexto);
			vistos++;
		}
	});
	assert.ok(vistos > 30);
});

test('el camino que se enseña es el mejor, y el otro es el segundo', () => {
	const vistos = { camino: 0, otro: 0 };
	cadaCalculo((m, pasos, contexto) => {
		if (!m.completo || m.aristas.length > 14) {
			return;
		}
		const parejas = m.vertices.flatMap((v, i) => m.vertices.filter((w, k) => k !== i && (i + k) % 3 === 0).map(w => [v.id, w.id]));
		for (const [de, a] of parejas) {
			const traza = desde(m.fotografiar(), 'consultar', { de, a });
			const donde = `${contexto}, de ${de} a ${a}`;
			const largos = todosLosCaminos(m, de, a).map(c => medir(c, e => e.peso)).sort((p, q) => p - q);
			if (largos.length === 0) {
				assert.equal(traza.at(-1).clave, 'consulta.no', donde);
				continue;
			}
			const { camino, real, nuevo } = traza[0].datos;
			assert.equal(leer(real.texto), largos[0], donde);
			assert.equal(sumaDeFlechas(m, camino.texto, e => e.peso), largos[0], donde);
			assert.equal(sumaDeFlechas(m, camino.texto, e => m.nuevos[e.id]), leer(nuevo.texto), donde);
			vistos.camino++;
			const otro = traza.find(c => c.clave.startsWith('consulta.otro'));
			assert.equal(Boolean(otro), largos.length > 1, donde);
			if (otro) {
				assert.equal(leer(otro.datos.antes.texto), largos[1], donde);
				assert.equal(leer(otro.datos.despues.texto) - largos[1], leer(nuevo.texto) - largos[0], donde);
				assert.equal(otro.clave === 'consulta.otroIgual', nuevo.texto === real.texto, donde);
				assert.notEqual(otro.datos.otro.texto, camino.texto, donde);
				vistos.otro++;
			}
		}
	});
	assert.ok(vistos.camino > 200 && vistos.otro > 80, `se han probado pocos casos: ${JSON.stringify(vistos)}`);
});

test('sumar lo mismo a todas falla justo cuando algún mejor camino deja de serlo', () => {
	const vistos = { 'truco.falla': 0, 'truco.suerte': 0, 'truco.ciclo': 0, 'truco.sobra': 0 };
	cadaCalculo((m, pasos, contexto, { d, cicloQueResta }) => {
		if (m.aristas.length > 14) {
			return;
		}
		const ultimo = desde(m.fotografiar(), 'sumarConstante').at(-1);
		vistos[ultimo.clave]++;
		const minimo = Math.min(0, ...m.aristas.map(e => e.peso));
		assert.equal(ultimo.clave === 'truco.sobra', minimo === 0, contexto);
		assert.equal(ultimo.clave === 'truco.ciclo', cicloQueResta, contexto);
		if (ultimo.clave === 'truco.falla') {
			const { bueno, malo, real, totalBueno, totalMalo } = Object.fromEntries(Object.entries(ultimo.datos).map(([k, v]) => [k, v.texto]));
			const paradas = bueno.split(' → ');
			assert.equal(leer(real), d[paradas[0]][paradas.at(-1)], contexto);
			assert.ok(sumaDeFlechas(m, malo, e => e.peso) > leer(real), `${contexto}: ${malo} no era peor`);
			assert.equal(leer(totalMalo), sumaDeFlechas(m, malo, e => e.peso - minimo), contexto);
			assert.ok(leer(totalMalo) < leer(totalBueno), `${contexto}: con el truco no gana ${malo}`);
		}
		if (ultimo.clave === 'truco.suerte') {
			// En cada pareja, alguno de los mejores de verdad sigue siéndolo con el truco.
			for (const [de, a] of m.vertices.flatMap(v => m.vertices.filter(w => w !== v).map(w => [v.id, w.id]))) {
				const caminos = todosLosCaminos(m, de, a);
				const conTruco = c => medir(c, e => e.peso - minimo);
				const menor = Math.min(...caminos.map(conTruco));
				assert.ok(caminos.length === 0 || caminos.some(c => conTruco(c) === menor && medir(c, e => e.peso) === d[de][a]), `${contexto}: de ${de} a ${a}`);
			}
		}
	});
	Object.entries(vistos).forEach(([clave, veces]) => assert.ok(veces > 5, `${clave} solo ha salido ${veces} veces`));
});

test('la respuesta correcta de cada pregunta es lo que dice el paso', () => {
	const vistas = {};
	cadaCalculo((m, pasos, contexto) => {
		for (const { clave, datos, respuesta } of pasos.filter(c => c.respuesta?.opciones)) {
			const elegida = respuesta.opciones[respuesta.correcta];
			vistas[clave] = (vistas[clave] || 0) + 1;
			if (clave === 'repesar.flecha') {
				assert.equal(leer(elegida), leer(datos.nuevo.texto), contexto);
			}
			else if (clave === 'deshacer') {
				assert.equal(leer(elegida), m.distancia(datos.origen.texto, datos.destino.texto), contexto);
			}
			else {
				assert.equal(elegida, datos.v.texto, contexto);
			}
		}
	});
	assert.ok(vistas['repesar.flecha'] > 100 && vistas.deshacer > 40 && vistas['dijkstra.sale'] > 20, JSON.stringify(vistas));
});

test('el auxiliar se dice necesario solo si nadie llega a todos', () => {
	cadaCalculo((m, pasos, contexto) => {
		const { d } = entreTodos(m, () => 1);
		const alguno = m.vertices.some(v => m.vertices.every(w => d[v.id][w.id] < Infinity));
		assert.equal(pasos.some(c => c.clave === 'auxiliar.necesario'), !alguno, contexto);
	});
});

test('en el ejemplo principal salen los potenciales y los pesos previstos', () => {
	const { modelo } = sesionCon('descuentos', CALCULAR);
	assert.deepEqual(modelo.potencial, { A: 0, B: -4, C: 0, D: -1, E: -3 });
	assert.deepEqual(modelo.nuevos, { 'A>B': 6, 'A>C': 3, 'B>D': 0, 'C>B': 0, 'D>C': 1, 'D>E': 0, 'E>C': 1 });
});

test('el vértice auxiliar solo está mientras hace falta, y nunca entre los del grafo', () => {
	const sesion = sesionCon('descuentos', CALCULAR);
	const conQ = sesion.traza.filter(c => c.figura.piezas.has('Q')).map(c => c.clave);
	assert.equal(conQ[0], 'auxiliar');
	assert.equal(conQ.at(-1), 'repesar.flecha');
	assert.equal(sesion.modelo.vertices.length, 5);
});

test('sin pesos negativos no se toca nada, y sin tabla no se consulta', () => {
	const sesion = sesionCon('positivos', CALCULAR);
	assert.ok(claves(sesion).includes('potencial.ceros') && !claves(sesion).some(c => c === 'repesar.flecha' || c === 'deshacer'));
	assert.deepEqual(claves(sesionCon('descuentos', ['consultar', { de: 'A', a: 'B' }])), ['consulta.sinTabla']);
	assert.deepEqual(claves(sesionCon('descuentos', CALCULAR, ['conectar', { de: 'A', a: 'B', peso: 9 }], ['consultar', { de: 'A', a: 'B' }])), ['consulta.sinTabla']);
	assert.deepEqual(claves(sesionCon('descuentos', CALCULAR, ['consultar', { de: 'C', a: 'C' }])), ['consulta.mismo']);
});

test('las frases valen también con una sola flecha negativa y con un solo vértice', () => {
	const frases = sesion => sesion.traza.map(c => rellenar(johnson.textos[c.clave].t, c.datos));
	assert.match(frases(sesionCon('resta', CALCULAR))[0], /hay un peso negativo: C → D\. Con él,/);
	assert.match(frases(sesionCon('partes', CALCULAR))[0], /hay pesos negativos: A → C y C → D\. Con ellos,/);
	const quitar = ['B', 'C', 'D'].map(vertice => ['quitarVertice', { vertice }]);
	assert.ok(frases(sesionCon('positivos', ...quitar, CALCULAR)).some(f => f.endsWith('está a 0 de sí mismo, y no hay nadie más.')));
});
