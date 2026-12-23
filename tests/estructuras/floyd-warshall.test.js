import test from 'node:test';
import assert from 'node:assert/strict';
import floyd from '../../sitio/app/estructuras/grafos/floyd-warshall/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const VARIANTE = 'distancias';
const CALCULAR = ['calcular', {}];

/**
 * Referencia: Bellman-Ford desde cada vértice, una flecha más en cada vuelta.
 * Si tras tantas vueltas como vértices algo sigue bajando, hay un ciclo negativo.
 */
function desde({ vertices, aristas }, origen) {
	const d = Object.fromEntries(vertices.map(v => [v.id, v.id === origen ? 0 : Infinity]));
	let cambia = true;
	for (let i = 0; i < vertices.length && cambia; i++) {
		cambia = false;
		for (const { de, a, peso } of aristas) {
			if (d[de] + peso < d[a]) {
				d[a] = d[de] + peso;
				cambia = true;
			}
		}
	}
	return { d, resta: cambia };
}

/** El camino más corto por fuerza bruta: todos los que no repiten vértice. */
function porFuerzaBruta(m, de, a, permitidos, pisados = [de]) {
	if (de === a) {
		return 0;
	}
	const pasos = m.aristas.filter(e => e.de === de && !pisados.includes(e.a) && (e.a === a || permitidos.includes(e.a)));
	return Math.min(Infinity, ...pasos.map(e => e.peso + porFuerzaBruta(m, e.a, a, permitidos, [...pisados, e.a])));
}

const claves = sesion => sesion.traza.map(c => c.clave);
const leer = texto => (texto === '∞' ? Infinity : Number(texto.replace('−', '-')));
const parejas = m => m.vertices.flatMap(v => m.vertices.map(w => [v.id, w.id]));
const medir = (m, camino) => camino.slice(1).reduce((suma, a, i) => suma + m.aristas.find(e => e.de === camino[i] && e.a === a).peso, 0);

function sesionCon(ejemplo, ...acciones) {
	const sesion = new Sesion(floyd, { variante: VARIANTE, parametros: { ejemplo } });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

/** Llama a revisar tras cada operación de muchas partidas al azar. */
const muchasPartidas = revisar => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(floyd, VARIANTE, { semilla, operaciones: 60, revisar });
	}
};

test('las distancias son las mínimas, y se para justo cuando hay un ciclo negativo', () => {
	const vistos = { completas: 0, paradas: 0 };
	muchasPartidas((sesion, contexto, nombre) => {
		const m = sesion.modelo;
		if (nombre !== 'calcular' || m.vertices.length === 0) {
			return;
		}
		const real = Object.fromEntries(m.vertices.map(v => [v.id, desde(m, v.id)]));
		const resta = m.vertices.some(v => real[v.id].resta);
		assert.equal(m.completa, !resta, contexto);
		vistos[resta ? 'paradas' : 'completas']++;
		if (resta) {
			const { vertice, camino } = m.resta;
			assert.deepEqual([camino[0], camino.at(-1)], [vertice, vertice], contexto);
			assert.ok(medir(m, camino) < 0, `${contexto}: la vuelta no resta`);
			assert.equal(medir(m, camino), m.distancia(vertice, vertice), contexto);
			return;
		}
		parejas(m).forEach(([de, a]) => assert.equal(m.distancia(de, a), real[de].d[a], `${contexto}: de ${de} a ${a}`));
	});
	assert.ok(vistos.completas > 50 && vistos.paradas > 20, `se han probado pocos casos: ${JSON.stringify(vistos)}`);
});

test('todos los caminos recuperados existen, no repiten vértices y miden lo que dice la tabla', () => {
	let vistos = 0;
	muchasPartidas((sesion, contexto, nombre, args) => {
		const m = sesion.modelo;
		if (!m.completa) {
			return;
		}
		if (nombre === 'calcular') {
			parejas(m).filter(([de, a]) => m.distancia(de, a) < Infinity).forEach(([de, a]) => {
				const camino = m.ruta(de, a);
				assert.equal(medir(m, camino), m.distancia(de, a), contexto);
				assert.equal(new Set(camino).size, camino.length, `${contexto}: el camino da vueltas`);
				vistos++;
			});
		}
		else if (nombre === 'consultar') {
			const hay = args.de !== args.a && m.distancia(args.de, args.a) < Infinity;
			assert.deepEqual(m.camino, hay ? m.ruta(args.de, args.a) : [], contexto);
			assert.equal(claves(sesion).at(-1), hay ? 'consulta.camino' : args.de === args.a ? 'consulta.propio' : 'consulta.no', contexto);
		}
	});
	assert.ok(vistos > 200);
});

test('tras probar cada escala están los mejores caminos que solo paran en las probadas', () => {
	for (const ejemplo of ['cuatro', 'negativo', 'sentido', 'escalas']) {
		const sesion = sesionCon(ejemplo, CALCULAR);
		const m = sesion.modelo;
		const escalas = sesion.traza.map((c, i) => [c, i]).filter(([c]) => c.clave.startsWith('escala'));
		escalas.forEach(([, i], ronda) => {
			const probadas = m.vertices.slice(0, ronda).map(v => v.id);
			const casillas = sesion.traza[i].figura.piezas;
			parejas(m).filter(([de, a]) => de !== a).forEach(([de, a]) => {
				const pieza = [...casillas.values()].find(p => p.tipo === 'casilla' && p.clave === `${de}-${a}`);
				const escrito = leer(pieza.texto);
				assert.equal(escrito, porFuerzaBruta(m, de, a, probadas), `${ejemplo}, ronda ${ronda}, de ${de} a ${a}`);
			});
		});
		assert.deepEqual(sesion.traza.flatMap(c => c.reglas).filter(r => !r.cumple), [], ejemplo);
	}
});

test('las respuestas de las preguntas y los números de las frases son ciertos', () => {
	muchasPartidas((sesion, contexto, nombre) => {
		if (nombre !== 'calcular') {
			return;
		}
		sesion.traza.filter(c => c.datos.antes !== undefined).forEach(({ clave, datos, respuesta }) => {
			const [ida, resto, total, antes] = [datos.ida, datos.resto, datos.total, datos.antes].map(d => leer(d.texto));
			assert.equal(total, ida + resto, contexto);
			const mejora = total < antes;
			assert.equal(clave.startsWith('mejora') || clave === 'vuelta.resta', mejora, `${contexto}, ${clave}`);
			assert.equal(respuesta, total === antes ? undefined : mejora ? 0 : 1, `${contexto}, ${clave}`);
		});
	});
});

test('los ejemplos dan los resultados que anuncian', () => {
	const cuatro = sesionCon('cuatro', CALCULAR).modelo;
	assert.equal(cuatro.distancia('A', 'D'), 6);
	assert.deepEqual(cuatro.ruta('A', 'D'), ['A', 'B', 'C', 'D']);
	assert.deepEqual(sesionCon('escalas', CALCULAR).modelo.ruta('A', 'E'), ['A', 'D', 'B', 'C', 'E']);
	const { resta } = sesionCon('resta', CALCULAR).modelo;
	assert.deepEqual([...new Set(resta.camino)].sort(), ['B', 'C', 'D']);
});

test('una vuelta que suma 0 no detiene el cálculo, y una que suma −1 sí', () => {
	const dos = ['C', 'D'].map(vertice => ['quitarVertice', { vertice }]);
	const con = peso => sesionCon('cuatro', ...dos, ['conectar', { de: 'B', a: 'A', peso }], CALCULAR);
	assert.equal(con(-3).modelo.completa, true);
	assert.equal(con(-4).modelo.completa, false);
	assert.ok(claves(con(2)).includes('soloVuelta'));
});

test('cambiar el grafo tira la tabla, y sin tabla no se contesta', () => {
	const sesion = sesionCon('cuatro', CALCULAR, ['conectar', { de: 'B', a: 'D', peso: 1 }], ['consultar', { de: 'A', a: 'D' }]);
	assert.deepEqual(claves(sesion), ['consulta.sinTabla']);
	assert.equal(sesion.modelo.filas, null);
	const sinArreglo = sesionCon('resta', CALCULAR, ['consultar', { de: 'A', a: 'D' }]);
	assert.deepEqual(claves(sinArreglo), ['consulta.resta']);
});

test('el trabajo no pasa del cubo del número de vértices', () => {
	muchasPartidas((sesion, contexto, nombre) => {
		if (nombre === 'calcular') {
			assert.ok((sesion.traza.at(-1).cuenta.comparaciones || 0) <= sesion.modelo.vertices.length ** 3, contexto);
		}
	});
});
