import test from 'node:test';
import assert from 'node:assert/strict';
import externa from '../../sitio/app/estructuras/ordenacion/ordenacion-externa/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { cajaDe } from '../../sitio/app/vista/figura.js';
import { alAzar } from '../kit/bateria.js';

const ids = datos => datos.map(d => d.id);
const valores = datos => datos.map(d => d.v);
const porValor = (a, b) => a - b;
const suma = lista => lista.reduce((a, b) => a + b, 0);
const CASOS = ['tramos', 'reemplazo'].flatMap(variante => [3, 4].map(memoria => [variante, { memoria }]));

// ---- Referencias ----------------------------------------------------------------

const trocear = (lista, largo) => Array.from({ length: Math.ceil(lista.length / largo) }, (_, i) => lista.slice(i * largo, (i + 1) * largo));

/**
 * Selección por reemplazo contada de otra manera: a cada valor se le apunta el
 * tramo que le toca y sale siempre el de menor tramo y, dentro de él, el menor.
 */
function tramosPorReemplazo(lista, memoria) {
	const dentro = lista.slice(0, memoria).map(v => ({ v, tramo: 0 }));
	const pendientes = lista.slice(memoria);
	const tramos = [];
	while (dentro.length > 0) {
		dentro.sort((a, b) => a.tramo - b.tramo || a.v - b.v);
		const { v, tramo } = dentro.shift();
		(tramos[tramo] ??= []).push(v);
		if (pendientes.length > 0) {
			const siguiente = pendientes.shift();
			dentro.push({ v: siguiente, tramo: siguiente >= v ? tramo : tramo + 1 });
		}
	}
	return tramos;
}

const tramosDe = (variante, lista, memoria) => (variante === 'reemplazo' ? tramosPorReemplazo(lista, memoria) : trocear(lista, memoria).map(t => t.sort(porValor)));

function sesionCon(variante, parametros, lista) {
	const sesion = new Sesion(externa, { variante, parametros });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function listasAlAzar(cuantas) {
	const azar = crearAzar(515);
	return Array.from({ length: cuantas }, (_, k) => Array.from({ length: azar.entre(1, 16) }, () => azar.entre(1, k % 3 === 0 ? 6 : 99)));
}

// ---- Al azar --------------------------------------------------------------------

for (const [variante, parametros] of CASOS) {
	test(`${variante}, memoria de ${parametros.memoria}: ordena como el sort de siempre, también por vueltas`, () => {
		for (let semilla = 1; semilla <= 20; semilla++) {
			let llegada = new Sesion(externa, { variante, parametros }).modelo.origen[0].datos;
			alAzar(externa, variante, { semilla, operaciones: 40, parametros, revisar(sesion, contexto, nombre) {
				const { modelo: m } = sesion;
				if (nombre === 'cargar' || nombre === 'generar') {
					llegada = [...m.origen[0].datos];
					return;
				}
				const escritos = m.destino.flatMap(t => t.datos);
				assert.deepEqual(ids(escritos).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
				assert.ok(m.memoria.every(d => d === null), `${contexto}: queda algo en la memoria`);
				assert.ok(nombre !== 'ordenar' || m.terminado, contexto);
				if (m.terminado) {
					assert.equal(m.destino.length, 1, contexto);
					assert.deepEqual(valores(escritos), valores(llegada).sort(porValor), contexto);
					if (variante === 'tramos') {
						assert.deepEqual(ids(escritos), ids([...llegada].sort((a, b) => a.v - b.v)), `${contexto}: un repetido ha adelantado a otro`);
					}
				}
			} });
		}
	});
}

// ---- Vuelta a vuelta --------------------------------------------------------------

test('cada vuelta deja los tramos que tocan y cuesta las lecturas y escrituras que tocan', () => {
	for (const [variante, parametros] of CASOS) {
		const { memoria } = parametros;
		for (const lista of listasAlAzar(120)) {
			const contexto = `${variante}, memoria ${memoria}, ${lista}`;
			const sesion = sesionCon(variante, parametros, lista);
			const m = sesion.modelo;
			const gasto = () => [sesion.traza.at(-1).cuenta.lecturas ?? 0, sesion.traza.at(-1).cuenta.escrituras ?? 0];
			let tramos = tramosDe(variante, [...lista], memoria);
			sesion.ejecutar('vuelta');
			assert.deepEqual(m.destino.map(t => valores(t.datos)), tramos, contexto);
			assert.deepEqual(gasto(), [lista.length, lista.length], contexto);
			let vueltas = 0;
			while (tramos.length > 1) {
				assert.equal(m.terminado, false, contexto);
				const grupos = trocear(tramos, memoria - 1);
				tramos = grupos.map(g => g.flat().sort(porValor));
				sesion.ejecutar('vuelta');
				vueltas++;
				assert.deepEqual(m.destino.map(t => valores(t.datos)), tramos, contexto);
				// Un tramo sin pareja no se vuelve a leer ni a escribir.
				const movidos = suma(grupos.filter(g => g.length > 1).map(g => g.flat().length));
				assert.deepEqual(gasto(), [movidos, movidos], contexto);
			}
			assert.equal(m.terminado, true, contexto);
			assert.equal(m.vueltas, vueltas, contexto);
			assert.equal(vueltas, m.iniciales === 1 ? 0 : Math.ceil(Math.log(m.iniciales) / Math.log(memoria - 1) - 1e-9), contexto);
		}
	}
});

test('en la memoria nunca hay más valores de los que caben, y uno se reserva para la salida al mezclar', () => {
	for (const [variante, parametros] of CASOS) {
		for (const lista of listasAlAzar(40)) {
			const sesion = sesionCon(variante, parametros, lista);
			sesion.ejecutar('ordenar');
			for (const { clave, figura } of sesion.traza) {
				const piezas = [...figura.piezas.values()];
				const casillas = piezas.filter(p => p.clave.startsWith('memoria['));
				assert.equal(casillas.length, parametros.memoria);
				const dentro = piezas.filter(p => p.tipo === 'valor' && p.y === casillas[0].y);
				assert.ok(dentro.length <= parametros.memoria - (clave.startsWith('mezcla.') ? 1 : 0), `${clave}: ${dentro.length} en la memoria`);
				assert.equal(piezas.filter(p => p.tipo === 'valor').length, lista.length, `${clave}: falta o sobra algún valor en el dibujo`);
			}
		}
	}
});

// ---- Selección por reemplazo --------------------------------------------------------

test('por reemplazo, ningún tramo sale más corto que la memoria, salvo el último', () => {
	const azar = crearAzar(99);
	for (const memoria of [3, 4]) {
		let primeros = 0;
		for (let k = 0; k < 400; k++) {
			const lista = Array.from({ length: 16 }, () => azar.entre(1, 99));
			const sesion = sesionCon('reemplazo', { memoria }, lista);
			sesion.ejecutar('vuelta');
			const largos = sesion.modelo.destino.map(t => t.datos.length);
			assert.ok(largos.slice(0, -1).every(n => n >= memoria), `${lista}: ${largos}`);
			primeros += largos[0];
		}
		// Knuth: el primer tramo mide de media e − 1 veces la memoria; los demás tienden al doble.
		assert.ok(Math.abs(primeros / 400 / memoria - (Math.E - 1)) < 0.25, `memoria ${memoria}: ${primeros / 400}`);
	}
});

test('por reemplazo, los casi ordenados dan un tramo y los que van al revés, los peores', () => {
	for (const memoria of [3, 4]) {
		const creciente = Array.from({ length: 16 }, (_, i) => i + 1);
		const cambiados = creciente.map((v, i) => (i % 2 ? v - 1 : v + 1));
		for (const lista of [creciente, cambiados]) {
			const sesion = sesionCon('reemplazo', { memoria }, lista);
			sesion.ejecutar('ordenar');
			assert.equal(sesion.modelo.iniciales, 1);
			assert.deepEqual([sesion.modelo.total.lecturas, sesion.modelo.vueltas], [16, 0]);
		}
		const alReves = sesionCon('reemplazo', { memoria }, [...creciente].reverse());
		alReves.ejecutar('vuelta');
		assert.equal(alReves.modelo.iniciales, Math.ceil(16 / memoria));
	}
});

// ---- Lo que se cuenta ---------------------------------------------------------------

test('la opción correcta de cada pregunta es lo que pasa de verdad', () => {
	const vistas = new Set();
	for (const [variante, parametros] of CASOS) {
		for (const lista of listasAlAzar(80)) {
			const sesion = sesionCon(variante, parametros, lista);
			sesion.ejecutar('ordenar');
			for (const { clave, datos, respuesta: r } of sesion.traza) {
				if (r === undefined) {
					continue;
				}
				vistas.add(clave);
				const opciones = externa.textos[clave].pregunta.opciones ?? r.opciones;
				const buena = rellenar(opciones[r.correcta ?? r], datos);
				if (clave.startsWith('mezcla.')) {
					assert.equal(buena, datos.menor.texto);
					assert.equal(Math.min(...opciones.map(Number)), Number(buena), `${clave}: ${opciones}`);
				}
				else if (clave.startsWith('reemplazo.')) {
					assert.equal(buena.startsWith('Sí'), Number(datos.siguiente.texto) >= Number(datos.menor.texto));
				}
				else {
					assert.ok(buena.startsWith(String(parametros.memoria - 1)), buena);
				}
			}
		}
	}
	assert.deepEqual([...vistas].sort(), ['mezcla.agota', 'mezcla.elige', 'mezcla.sigue', 'reemplazo.cabe', 'reemplazo.espera', 'vuelta.reparto']);
});

/** En cada frase, «el menor» lo es de verdad entre los que se nombran, y los empates se cuentan como empates. */
test('lo que se dice del menor es cierto con lo que hay en la memoria', () => {
	const vistas = new Set();
	for (const [variante, parametros] of CASOS) {
		for (const lista of listasAlAzar(120)) {
			const sesion = sesionCon(variante, parametros, lista);
			sesion.ejecutar('ordenar');
			sesion.traza.forEach(({ clave, datos }) => {
				if (!datos.enMemoria) {
					return;
				}
				vistas.add(clave);
				const dentro = datos.enMemoria.texto.match(/\d+/g).map(Number);
				const menor = Number(datos.menor.texto);
				assert.equal(menor, Math.min(...dentro), clave);
				assert.equal(clave.startsWith('mezcla.empate'), dentro.filter(v => v === menor).length > 1, `${clave}: ${dentro}`);
			});
		}
	}
	assert.deepEqual([...vistas].sort(), ['mezcla.agota', 'mezcla.empate', 'mezcla.empateAgota', 'mezcla.sigue']);
});

test('con un solo valor las frases van en singular', () => {
	const sesion = sesionCon('tramos', { memoria: 3 }, [5]);
	const frase = ({ clave, datos }) => rellenar(externa.textos[clave].t, datos);
	assert.match(frase(sesion.traza.at(-1)), /^Un archivo de 1 valor,/);
	sesion.ejecutar('ordenar');
	assert.deepEqual(sesion.traza.map(c => c.clave), ['tramo.cabe', 'tramo.uno', 'tramo.unico', 'fin.unTramo']);
	assert.match(frase(sesion.traza[0]), /basta una lectura/);
});

test('el último paso da las cuentas del trabajo entero, aunque se haya hecho por vueltas', () => {
	for (const lista of listasAlAzar(40)) {
		const deUnaVez = sesionCon('tramos', { memoria: 3 }, lista);
		deUnaVez.ejecutar('ordenar');
		const { datos, cuenta } = deUnaVez.traza.at(-1);
		assert.deepEqual([datos.lecturas.texto, datos.escrituras.texto], [String(cuenta.lecturas), String(cuenta.escrituras)]);
		const aTrozos = sesionCon('tramos', { memoria: 3 }, lista);
		while (!aTrozos.modelo.terminado) {
			aTrozos.ejecutar('vuelta');
		}
		assert.deepEqual(aTrozos.traza.at(-1).datos, datos, `${lista}`);
	}
});

test('los nombres de la izquierda no pisan las zonas, por corto que sea el archivo', () => {
	for (const [variante, parametros] of CASOS) {
		for (let n = 1; n <= 16; n++) {
			const { figura } = sesionCon(variante, parametros, Array.from({ length: n }, (_, i) => i + 1)).traza[0];
			const piezas = [...figura.piezas.values()];
			const borde = Math.min(...piezas.filter(p => p.tipo === 'region').map(p => cajaDe(p).x1));
			piezas.filter(p => p.clave.startsWith('nombre')).forEach(p => assert.ok(cajaDe(p).x2 < borde, `${n} valores: ${p.texto}`));
		}
	}
});
