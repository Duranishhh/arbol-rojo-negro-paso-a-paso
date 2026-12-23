import test from 'node:test';
import assert from 'node:assert/strict';
import flujo from '../../sitio/app/estructuras/grafos/flujo-maximo/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 24;
const VARIANTES = ['profundidad', 'anchura', 'niveles'];

/**
 * Referencia sin caminos ni marcha atrás: el corte más barato, probando todos los
 * grupos de vértices que contienen la fuente y no el sumidero.
 */
function corteMasBarato({ vertices, aristas, fuente, sumidero }) {
	const otros = vertices.map(v => v.id).filter(v => v !== fuente && v !== sumidero);
	let mejor = Infinity;
	for (let grupo = 0; grupo < 2 ** otros.length; grupo++) {
		const lado = new Set([fuente, ...otros.filter((_, i) => grupo & (1 << i))]);
		mejor = Math.min(mejor, aristas.filter(e => lado.has(e.de) && !lado.has(e.a)).reduce((suma, e) => suma + e.peso, 0));
	}
	return mejor;
}

/** Aristas del camino más corto por donde aún cabe algo, o Infinity. */
function distanciaResidual(m) {
	const lejos = { [m.fuente]: 0 };
	for (let vuelta = 0; vuelta < m.vertices.length; vuelta++) {
		for (const { id, de, a, peso } of m.aristas) {
			const pasa = m.flujo[id] || 0;
			if (pasa < peso && de in lejos) { lejos[a] = Math.min(lejos[a] ?? Infinity, lejos[de] + 1); }
			if (pasa > 0 && a in lejos) { lejos[de] = Math.min(lejos[de] ?? Infinity, lejos[a] + 1); }
		}
	}
	return lejos[m.sumidero] ?? Infinity;
}

function esUnFlujo(m, contexto) {
	const saldo = Object.fromEntries(m.vertices.map(v => [v.id, 0]));
	for (const { id, de, a, peso } of m.aristas) {
		const pasa = m.flujo[id] || 0;
		assert.ok(pasa >= 0 && pasa <= peso, `${contexto}: por ${id} pasan ${pasa} de ${peso}`);
		saldo[de] -= pasa;
		saldo[a] += pasa;
	}
	for (const v of Object.keys(saldo)) {
		if (v !== m.fuente && v !== m.sumidero) {
			assert.equal(saldo[v], 0, `${contexto}: en ${v} no sale lo mismo que entra`);
		}
	}
	return saldo[m.sumidero];
}

const claves = sesion => sesion.traza.map(c => c.clave);
const texto = (cuadro, dato) => cuadro.datos[dato].texto;

function sesionCon(variante, parametros, ...acciones) {
	const sesion = new Sesion(flujo, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

for (const variante of VARIANTES) {
	test(`${variante}: el flujo es válido y vale lo mismo que el corte más barato`, () => {
		let maximos = 0;
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(flujo, variante, { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
				const m = sesion.modelo;
				const llega = esUnFlujo(m, contexto);
				if (!claves(sesion).some(c => c.startsWith('corte'))) {
					return;
				}
				maximos++;
				assert.equal(llega, corteMasBarato(m), contexto);
				assert.equal(m.total(), llega, contexto);
				const cruzan = m.aristas.filter(e => m.lado.includes(e.de) && !m.lado.includes(e.a));
				assert.deepEqual(m.corte, cruzan.map(e => e.id), contexto);
				assert.equal(cruzan.reduce((suma, e) => suma + e.peso, 0), llega, `${contexto}: el corte no suma lo que llega`);
				assert.ok(m.lado.includes(m.fuente) && !m.lado.includes(m.sumidero), contexto);
				if (nombre === 'calcular') {
					assert.equal(m.caminos.reduce((suma, c) => suma + c.cuanto, 0), llega, `${contexto}: la lista de caminos no cuadra`);
				}
			} });
		}
		assert.ok(maximos > 100, `solo se han comprobado ${maximos}`);
	});

	test(`${variante}: ir de uno en uno llega al mismo sitio`, () => {
		const uno = variante === 'niveles' ? 'unaFase' : 'unCamino';
		for (const ejemplo of ['completa', 'rombo', 'cruzada', 'parejas']) {
			const deGolpe = sesionCon(variante, { ejemplo }, ['calcular', {}]).modelo;
			const sesion = sesionCon(variante, { ejemplo }, [uno, {}]);
			while (!claves(sesion).includes('corte')) {
				sesion.ejecutar(uno, {});
				assert.ok(sesion.historial.length < 20, `${ejemplo}: no termina`);
			}
			assert.equal(sesion.modelo.total(), deGolpe.total(), ejemplo);
			assert.deepEqual(sesion.modelo.flujo, deGolpe.flujo, ejemplo);
		}
	});
}

test('cada empujón es el cuello de botella: al menos una arista queda llena o vacía', () => {
	for (const variante of VARIANTES) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(flujo, variante, { semilla, operaciones: 25, revisar(sesion, contexto) {
				sesion.traza.filter(c => c.clave === 'cuello' && c.respuesta).forEach(c => {
					assert.equal(c.respuesta.opciones[c.respuesta.correcta], texto(c, 'cuanto'), contexto);
				});
				sesion.traza.filter(c => c.clave === 'empujar').forEach(c => assert.notEqual(texto(c, 'llenas'), '', contexto));
			} });
		}
	}
});

test('anchura: usa siempre un camino de longitud mínima, y nunca se acortan', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let espera = null;
		alAzar(flujo, 'anchura', { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
			const m = sesion.modelo;
			if (nombre === 'unCamino' && espera !== null && !claves(sesion).includes('extremos.faltan')) {
				const usado = claves(sesion).some(c => c.startsWith('sinCamino')) ? Infinity : m.caminos.at(-1).tramos;
				assert.equal(usado, espera, contexto);
			}
			espera = m.tieneExtremos() ? distanciaResidual(m) : null;
			const largos = m.caminos.map(c => c.tramos);
			assert.deepEqual(largos, [...largos].sort((a, b) => a - b), contexto);
		} });
	}
});

test('niveles: el sumidero baja de nivel en cada fase, y una fase agota los caminos de su longitud', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(flujo, 'niveles', { semilla, operaciones: 40, revisar(sesion, contexto, nombre) {
			const m = sesion.modelo;
			if (nombre === 'calcular') {
				const fases = sesion.traza.filter(c => c.clave === 'fase.fin').map(c => Number(texto(c, 'n')));
				assert.ok(fases.every((n, i) => i === 0 || n > fases[i - 1]), `${contexto}: ${fases}`);
				assert.ok(fases.length < Math.max(1, m.vertices.length), contexto);
			}
			if (nombre === 'unaFase' && claves(sesion).includes('fase.fin')) {
				assert.ok(distanciaResidual(m) > m.nivel[m.sumidero], `${contexto}: quedaba un camino igual de corto`);
			}
		} });
	}
});

test('la arista estrecha hunde a la profundidad por turnos y no a las demás', () => {
	const caminos = (variante, orden) => {
		const sesion = sesionCon(variante, { ejemplo: 'estrecha', ...(orden && { orden }) }, ['calcular', {}]);
		assert.equal(sesion.modelo.total(), 2000);
		return sesion.traza.at(-1).cuenta.caminos;
	};
	assert.equal(caminos('profundidad', 'turnos'), 2000);
	assert.equal(caminos('anchura'), 2);
	assert.equal(caminos('niveles'), 2);
});

test('con capacidades muy desiguales y probando por turnos, también se llega al máximo', () => {
	const peso = { completa: [1, 1000, 3], rombo: [1000, 1, 500], estrecha: [2, 1000, 997], cruzada: [1000, 3, 1] };
	for (const [ejemplo, pesos] of Object.entries(peso)) {
		for (let giro = 0; giro < pesos.length; giro++) {
			const sesion = sesionCon('profundidad', { ejemplo, orden: 'turnos' });
			sesion.modelo.aristas.map(e => [e.de, e.a]).forEach(([de, a], i) => sesion.ejecutar('conectar', { de, a, peso: pesos[(i * i + giro) % pesos.length] }));
			sesion.ejecutar('calcular', {});
			const m = sesion.modelo;
			assert.equal(esUnFlujo(m, ejemplo), corteMasBarato(m), `${ejemplo}, ${giro}`);
			assert.equal(m.caminos.reduce((suma, c) => suma + c.cuanto, 0), m.total(), `${ejemplo}, ${giro}`);
			assert.ok(sesion.traza.length < 100, `${ejemplo}: ${sesion.traza.length} pasos son demasiados`);
		}
	}
});

test('sin devolver nada, la red con marcha atrás se quedaría corta', () => {
	for (const variante of VARIANTES) {
		const sesion = sesionCon(variante, { ejemplo: 'cruzada' }, ['calcular', {}]);
		assert.ok(claves(sesion).includes('vuelta'), variante);
		const antes = sesion.traza.find(c => c.clave === 'empujar');
		assert.ok(Number(texto(antes, 'total')) < sesion.modelo.total(), variante);
	}
});

test('en la red de personas y tareas, el flujo es un reparto sin repetir a nadie', () => {
	const m = sesionCon('niveles', { ejemplo: 'parejas' }, ['calcular', {}]).modelo;
	const reparto = m.aristas.filter(e => 'ABC'.includes(e.de) && m.flujo[e.id]);
	assert.equal(reparto.length, 3);
	assert.equal(new Set(reparto.map(e => e.de)).size, 3);
	assert.equal(new Set(reparto.map(e => e.a)).size, 3);
});

test('sin camino posible, el máximo es cero y se dice', () => {
	for (const variante of VARIANTES) {
		const sesion = sesionCon(variante, { ejemplo: 'rombo' }, ['desconectar', { de: 'A', a: 'S' }], ['desconectar', { de: 'B', a: 'S' }], ['calcular', {}]);
		assert.equal(sesion.modelo.total(), 0);
		assert.equal(claves(sesion).at(-1), 'corte.nada');
	}
});
