import test from 'node:test';
import assert from 'node:assert/strict';
import laberinto from '../../sitio/app/estructuras/grafos/laberinto/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 16;
const LADOS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const ESQUINAS = [[-1, -1], [-1, 1], [1, 1], [1, -1]];

// ---- Referencias: trabajan con un mapa de «fila,columna», sin usar el modelo -----

/** Las casillas libres, con su pintura. */
const leerPlano = m => new Map(m.todas().filter(c => !c.muro).map(c => [`${c.f},${c.c}`, c.suelo]));
const clave = c => `${c.f},${c.c}`;
const mover = (k, [df, dc]) => {
	const [f, c] = k.split(',').map(Number);
	return `${f + df},${c + dc}`;
};

/** Repasa todo el plano una y otra vez hasta que ninguna distancia baja. */
function distancias(plano, desde) {
	const d = new Map([[desde, 0]]);
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const k of plano.keys()) {
			const mejor = Math.min(...LADOS.map(l => (d.get(mover(k, l)) ?? Infinity) + 1));
			if (mejor < (d.get(k) ?? Infinity)) {
				d.set(k, mejor);
				cambia = true;
			}
		}
	}
	return d;
}

/** La profundidad escrita con llamadas a sí misma. Devuelve el camino o null. */
function profundidad(plano, k, meta, vistas = new Set()) {
	if (!plano.has(k) || vistas.has(k)) {
		return null;
	}
	vistas.add(k);
	if (k === meta) {
		return [k];
	}
	for (const lado of LADOS) {
		const resto = profundidad(plano, mover(k, lado), meta, vistas);
		if (resto) {
			return [k, ...resto];
		}
	}
	return null;
}

/** A cada casilla le da un número y va igualando los de las que se tocan. */
function zonas(plano, vecindad) {
	const zona = new Map([...plano.keys()].map((k, i) => [k, i]));
	const lados = vecindad === 8 ? [...LADOS, ...ESQUINAS] : LADOS;
	for (let cambia = true; cambia;) {
		cambia = false;
		for (const [k, color] of plano) {
			for (const v of lados.map(l => mover(k, l))) {
				if (plano.has(v) && plano.get(v) === color && zona.get(v) < zona.get(k)) {
					zona.set(k, zona.get(v));
					cambia = true;
				}
			}
		}
	}
	return zona;
}

const cuantas = zona => new Set(zona.values()).size;

const claves = sesion => sesion.traza.map(c => c.clave);
const paso = (sesion, nombre) => sesion.traza.find(c => c.clave === nombre);

function sesionCon(variante, parametros, ...acciones) {
	const sesion = new Sesion(laberinto, { variante, parametros });
	acciones.forEach(([nombre, args]) => sesion.ejecutar(nombre, args));
	return sesion;
}

const muro = (f, c) => ['muro', { casilla: `m[${f},${c}]` }];
const BUSCAR = ['buscar', {}];

// ---- Anchura --------------------------------------------------------------------

test('anchura: los números son las distancias y el camino es el más corto', () => {
	const vistas = { llega: 0, sinCamino: 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(laberinto, 'anchura', { semilla, revisar(sesion, contexto, nombre) {
			const m = sesion.modelo;
			assert.ok(!m.salida.muro && !m.meta.muro && m.salida !== m.meta, contexto);
			assert.ok(m.casillas[m.salida.id] === m.salida && m.casillas[m.meta.id] === m.meta, contexto);
			if (nombre !== 'buscar') {
				return;
			}
			const pasaron = [...m.visitadas, ...m.cola];
			assert.equal(new Set(pasaron).size, pasaron.length, `${contexto}: alguna ha entrado dos veces en la cola`);
			assert.ok(pasaron.every(c => !c.muro), contexto);
			const plano = leerPlano(m);
			const real = distancias(plano, clave(m.salida));
			for (const [id, numero] of Object.entries(m.numero)) {
				assert.equal(numero, real.get(clave(m.casillas[id])), `${contexto}: número de ${m.casillas[id].v}`);
			}
			const hayCamino = real.has(clave(m.meta));
			assert.equal(claves(sesion).includes('sinCamino'), !hayCamino, contexto);
			vistas[hayCamino ? 'llega' : 'sinCamino']++;
			if (!hayCamino) {
				assert.equal(Object.keys(m.numero).length, real.size, `${contexto}: se queda algo sin mirar`);
				return;
			}
			assert.equal(m.camino.length - 1, real.get(clave(m.meta)), contexto);
			assert.deepEqual([m.camino[0], m.camino.at(-1)], [m.salida, m.meta], contexto);
			m.camino.slice(1).forEach((c, i) => assert.ok(!c.muro && Math.abs(c.f - m.camino[i].f) + Math.abs(c.c - m.camino[i].c) === 1, `${contexto}: camino roto en ${c.v}`));
			// Se para al tocar la meta: nadie más lejano llega a salir de la cola.
			assert.ok(m.visitadas.every(c => m.numero[c.id] < m.numero[m.meta.id]), contexto);
		} });
	}
	assert.ok(vistas.llega > 100 && vistas.sinCamino > 3, `se han probado pocos casos: ${JSON.stringify(vistas)}`);
});

test('anchura: con dos huecos gana el que da el camino más corto', () => {
	const antes = sesionCon('anchura', { mapa: 'huecos' }, BUSCAR);
	assert.equal(antes.modelo.camino.length - 1, 10);
	assert.ok(antes.modelo.camino.some(c => c.v === 'F3'));
	const despues = sesionCon('anchura', { mapa: 'huecos' }, muro(2, 5), BUSCAR);
	assert.equal(despues.modelo.camino.length - 1, 14);
	assert.ok(despues.modelo.camino.some(c => c.v === 'F7'));
});

// ---- Profundidad ----------------------------------------------------------------

test('profundidad: da el mismo camino que la versión con llamadas a sí misma', () => {
	const vistas = { 'prof.largo': 0, 'prof.corto': 0, 'prof.sinCamino': 0 };
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(laberinto, 'profundidad', { semilla, revisar(sesion, contexto, nombre) {
			if (nombre !== 'buscar') {
				return;
			}
			const m = sesion.modelo;
			const plano = leerPlano(m);
			const esperado = profundidad(plano, clave(m.salida), clave(m.meta));
			const corto = distancias(plano, clave(m.salida)).get(clave(m.meta));
			const final = claves(sesion).at(-1);
			if (final === 'prof.encerrada') {
				assert.equal(distancias(plano, clave(m.salida)).size, 1, contexto);
				return;
			}
			vistas[final]++;
			assert.deepEqual(m.camino.map(clave), esperado ?? [], contexto);
			assert.equal(final, !esperado ? 'prof.sinCamino' : esperado.length - 1 > corto ? 'prof.largo' : 'prof.corto', contexto);
			if (final === 'prof.largo') {
				assert.equal(sesion.traza.at(-1).datos.corto.texto, String(corto), contexto);
			}
			m.pila.forEach((c, i) => assert.equal(m.numero[c.id], i, `${contexto}: el número de ${c.v} es su sitio en la pila`));
		} });
	}
	assert.ok(Object.values(vistas).every(n => n > 3), `se han probado pocos casos: ${JSON.stringify(vistas)}`);
});

test('en el mismo laberinto, la profundidad da un camino más largo que la anchura', () => {
	assert.equal(sesionCon('anchura', {}, BUSCAR).modelo.camino.length - 1, 14);
	assert.equal(sesionCon('profundidad', {}, BUSCAR).modelo.camino.length - 1, 26);
});

// ---- Relleno --------------------------------------------------------------------

for (const vecinas of [4, 8]) {
	test(`relleno con ${vecinas} vecinas: pinta la zona entera y nada más`, () => {
		const vistos = new Set();
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let antes = null;
			for (const mapa of ['casa', 'gotera', 'islas']) {
				antes = leerPlano(sesionCon('rellenar', { mapa, vecinas }).modelo);
				alAzar(laberinto, 'rellenar', { semilla, operaciones: 24, parametros: { mapa, vecinas }, revisar(sesion, contexto, nombre, args) {
					const m = sesion.modelo;
					const ahora = leerPlano(m);
					if (nombre === 'rellenar') {
						const origen = clave(m.casillas[args.casilla]);
						const zona = antes.has(origen) ? zonas(antes, vecinas) : null;
						const esperado = new Map([...antes].map(([k, color]) => [k, zona && zona.get(k) === zona.get(origen) ? args.color : color]));
						assert.deepEqual(ahora, esperado, contexto);
					}
					if (nombre === 'contarZonas') {
						assert.equal(paso(sesion, 'zonas.fin').datos.zonas.texto, String(cuantas(zonas(ahora, vecinas))), contexto);
						const otras = cuantas(zonas(ahora, vecinas === 4 ? 8 : 4));
						const aviso = paso(sesion, vecinas === 4 ? 'zonas.conEsquinas' : 'zonas.sinEsquinas');
						assert.equal(aviso ? aviso.datos.otras.texto : String(cuantas(zonas(ahora, vecinas))), String(otras), contexto);
					}
					claves(sesion).forEach(c => vistos.add(c));
					antes = ahora;
				} });
			}
		}
		assert.ok(vistos.has(vecinas === 4 ? 'relleno.noPasa' : 'relleno.cuela'));
		assert.ok(!vistos.has(vecinas === 4 ? 'relleno.cuela' : 'relleno.noPasa'));
	});
}

test('el tejado en diagonal detiene la pintura con cuatro vecinas y no con ocho', () => {
	const pintar = ['rellenar', { casilla: 'm[3,5]', color: 'azul' }];
	const pintadas = vecinas => sesionCon('rellenar', { vecinas }, pintar).modelo.libres().filter(c => c.suelo === 'azul').length;
	assert.equal(pintadas(4), 17);
	assert.equal(pintadas(8), 57);
});

test('pintar del mismo color no hace nada, y sobre un muro tampoco', () => {
	const pintar = casilla => ['rellenar', { casilla, color: 'verde' }];
	assert.deepEqual(claves(sesionCon('rellenar', {}, pintar('m[3,5]'), pintar('m[3,5]'))), ['relleno.igual']);
	assert.deepEqual(claves(sesionCon('rellenar', {}, pintar('m[0,5]'))), ['relleno.muro']);
});

test('con la meta pegada a la salida se cuenta una sola vez que se llega', () => {
	const pegada = ['mover', { que: 'meta', casilla: 'm[2,1]' }];
	assert.deepEqual(claves(sesionCon('anchura', {}, pegada, BUSCAR)), ['inicio', 'sale.primera', 'mira.muro', 'llega', 'camino.empieza', 'camino.fin']);
	assert.deepEqual(claves(sesionCon('profundidad', {}, pegada, BUSCAR)), ['prof.inicio', 'avanza', 'prof.llega', 'prof.corto']);
});

test('sin nada libre junto a la salida, la profundidad no dice que haya vuelto', () => {
	const mover = ['mover', { que: 'salida', casilla: 'm[0,0]' }];
	assert.deepEqual(claves(sesionCon('profundidad', {}, mover, muro(0, 1), BUSCAR)), ['prof.inicio', 'prof.encerrada']);
});

// ---- El plano -------------------------------------------------------------------

test('un laberinto nuevo une todas las casillas libres sin ninguna vuelta', () => {
	const distintos = new Set();
	const sesion = new Sesion(laberinto, { variante: 'anchura' });
	for (let i = 0; i < 25; i++) {
		sesion.ejecutar('generar', {});
		const plano = leerPlano(sesion.modelo);
		const aristas = [...plano.keys()].flatMap(k => LADOS.map(l => mover(k, l))).filter(k => plano.has(k)).length / 2;
		assert.equal(cuantas(zonas(plano, 4)), 1);
		assert.equal(aristas, plano.size - 1);
		assert.ok(!sesion.modelo.salida.muro && !sesion.modelo.meta.muro);
		distintos.add([...plano.keys()].join(' '));
	}
	assert.ok(distintos.size > 20);
});

test('cambiar el plano borra la búsqueda anterior', () => {
	const { modelo } = sesionCon('anchura', {}, BUSCAR, muro(0, 0));
	assert.deepEqual([modelo.camino, modelo.cola, modelo.numero], [[], [], {}]);
});

// ---- Las preguntas --------------------------------------------------------------

test('la respuesta correcta de cada pregunta es lo que ocurre después', () => {
	const elegida = ({ datos, respuesta }) => datos[`opcion${respuesta.correcta}`].texto;
	const rotulos = { 'arriba': 0, 'a la derecha': 1, 'abajo': 2, 'a la izquierda': 3 };
	const comprobar = {
		'sale': c => assert.equal(String(c.respuesta), c.datos.cuantas.texto),
		'sale.nada': c => assert.equal(c.respuesta, 0),
		'camino.empieza': c => assert.equal(c.respuesta, 1),
		'retrocede': c => assert.equal(elegida(c), c.datos.cruce.texto),
		'zonas.nueva': c => assert.equal(elegida(c), c.datos.casilla.texto),
		'avanza': c => assert.equal(c.respuesta, rotulos[c.datos.lado.texto]),
		'avanza.arriba': c => assert.equal(c.respuesta, 0),
		'llega': c => assert.equal(c.respuesta, 0),
		'relleno.cuela': c => assert.equal(c.respuesta, 0),
		'relleno.noPasa': c => assert.equal(c.respuesta, 1)
	};
	const vistas = new Set();
	for (const variante of Object.keys(laberinto.variantes)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			// Mitad de las veces con cuatro vecinas y mitad con ocho: solo lo usa el relleno.
			alAzar(laberinto, variante, { semilla, operaciones: 30, parametros: { vecinas: semilla % 2 ? 4 : 8 }, revisar(sesion) {
				for (const cuadro of sesion.traza.filter(c => c.respuesta !== undefined)) {
					comprobar[cuadro.clave](cuadro);
					vistas.add(cuadro.clave);
				}
			} });
		}
	}
	assert.deepEqual(Object.keys(comprobar).filter(k => !vistas.has(k)), []);
});
